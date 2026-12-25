import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { FAQS } from './utils/faq.ts';

// Only this app may be contacted. Blocks analytics beacons and any other connection,
// so "your chat never leaves your device" is enforced by the browser, not just promised.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const faqJsonLd = () => {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  return `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
};

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap(f => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

/** Writes dist/sw.js with the list of built files, so the app opens offline after the first visit. */
const offline = (): Plugin => ({
  name: 'chatwrapped-offline',
  apply: 'build',
  transformIndexHtml(html) {
    return html
      .replace('<!--FAQ_JSONLD-->', faqJsonLd())
      .replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`);
  },
  closeBundle() {
    const dist = join(import.meta.dirname, 'dist');
    const skip = /(^|\/)(_headers|_redirects|sw\.js|og-image\.png|robots\.txt|sitemap\.xml|OFL\.txt)$/;
    const files = walk(dist).map(f => '/' + relative(dist, f).split('\\').join('/')).filter(f => !skip.test(f));
    // A file that imports the worker back makes Safari run a second, empty worker, and the chat is lost.
    const back = files.find(f => f.endsWith('.js') && /(from|import)\s*\(?\s*["'`]\.\/worker-/.test(readFileSync(join(dist, f), 'utf8')));
    if (back) this.error(`${back} imports the worker file. Import that module at the top of utils/worker.ts instead.`);
    const hash = createHash('sha256');
    for (const f of files) hash.update(f).update(readFileSync(join(dist, f)));
    const version = hash.digest('hex').slice(0, 12);
    const shell = ['/', ...files.filter(f => f !== '/index.html')];
    const src = readFileSync(join(import.meta.dirname, 'sw/sw.js'), 'utf8')
      .replace('__VERSION__', version)
      .replace('__FILES__', JSON.stringify(shell));
    writeFileSync(join(dist, 'sw.js'), src);
  },
});

export default defineConfig({
  plugins: [react(), offline()],
  worker: { format: 'es' },
  build: { outDir: 'dist', sourcemap: false, target: 'es2020' },
});
