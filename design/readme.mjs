// Draws the pictures in README.md and .github/social-preview.png from real screens of the app.
//   node design/readme.mjs <folder with the screens> <path to playwright>     (Node 22.18 or newer, and cwebp)
// The screens: 390×844 at device scale 2, taken with a made-up chat, never a real one.
//   s01.png … s23.png the slides, card03.png … the share images, everyone, hunter, quiz2, h2h, landing, menu.
// docs/readme/story.webp is a screen recording of the first slides (440 px wide, 20 frames a second), made with img2webp.
// Design: docs/design.md. Same paper, pastels, ink, Onest and scenes as the app.
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { INK, PAPER, PIECES, paint } from '../utils/scenes.ts';

const [, , shots, playwright = 'playwright'] = process.argv;
const root = resolve(import.meta.dirname, '..');
const OUT = join(root, 'docs/readme');
const { chromium } = createRequire(import.meta.url)(playwright);
const PEACH = '#f6c9b4', SKY = '#c4dcf5', BUTTER = '#f7e3a1', MINT = '#bfe3d0', LILAC = '#d9cdf3';
const b64 = (file, type) => `data:${type};base64,${readFileSync(file).toString('base64')}`;
const FONT = `@font-face{font-family:Onest;src:url(${b64(join(root, 'public/fonts/onest-latin.woff2'), 'font/woff2')}) format('woff2');font-weight:400 700}`;
const shot = name => b64(join(shots, `${name}.png`), 'image/png');
const webp = (png, out, q, width) => { execFileSync('cwebp', ['-quiet', '-q', q, '-m', '6', '-sharp_yuv', ...(width ? ['-resize', width, '0'] : []), png, '-o', out]); };

/** One of the app's own little drawings. */
const piece = (name, width, bg, two, style = '') => {
  const { w, h, marks } = PIECES[name], c = paint(bg, two);
  return `<svg viewBox="0 0 ${w} ${h}" width="${width}" style="overflow:visible;display:block;${style}">${marks.map(([role, d, line]) => line
    ? `<path d="${d}" fill="none" stroke="${c[role]}" stroke-width="${line}" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="${d}" fill="${c[role]}"/>`).join('')}</svg>`;
};
const LOGO = '<rect width="64" height="64" rx="16" fill="#ff5a36"/><path d="M15 22c0-5 4-9 9-9h16c5 0 9 4 9 9v12c0 5-4 9-9 9H29l-9 8v-8.6A9 9 0 0 1 15 34z" fill="#fff"/><g fill="#ff5a36"><circle cx="25" cy="28" r="3"/><circle cx="32" cy="28" r="3"/><circle cx="39" cy="28" r="3"/></g>';

const browser = await chromium.launch();
const draw = async (name, w, h, css, html, q = 88) => {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.setContent(`<style>${FONT}*{box-sizing:border-box;margin:0}body{width:${w}px;height:${h}px;overflow:hidden;background:transparent;color:${INK};font-family:Onest;-webkit-font-smoothing:antialiased}
    .card{position:relative;width:100%;height:100%;border-radius:48px;overflow:hidden}h2{font-weight:600;letter-spacing:-.035em;line-height:1.05}${css}</style>${html}`);
  await page.evaluate(() => Promise.all([document.fonts.load('600 20px Onest'), document.fonts.ready, ...[...document.images].map(i => i.decode())]));
  const png = join(OUT, `${name}.png`);
  await page.screenshot({ path: png, omitBackground: true });
  await page.close();
  if (q) { webp(png, join(OUT, `${name}.webp`), q); rmSync(png); }
  return png;
};

// ---- The hero: the slides glide past under the headline. An SVG, so it is sharp and small, and stands still for reduced motion.
const ROW = ['s13', 's07', 's21', 's05', 's09', 's08', 's16', 's15', 's03', 's02', 's06', 's19'];
const W = 216, H = 467, STEP = W + 26, LOOP = STEP * ROW.length;
const slides = ROW.map((s, i) => {
  const f = join(OUT, `${s}.tmp.webp`);
  webp(join(shots, `${s}.png`), f, 82, W * 2);
  const img = `<image href="${b64(f, 'image/webp')}" x="${i * STEP}" y="${i % 2 ? 30 : 0}" width="${W}" height="${H}" clip-path="inset(0 round 26px)"/>`;
  rmSync(f);
  return img;
}).join('');
writeFileSync(join(OUT, 'hero.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900" role="img" aria-label="ChatWrapped. Who kept the chat alive? Find out, slide by slide.">
<style>${FONT}
text{font-family:Onest,system-ui,sans-serif;fill:${INK};text-anchor:middle}
.h{font-weight:600;font-size:96px;letter-spacing:-.04em}
.row{animation:go 70s linear infinite}
@keyframes go{to{transform:translateX(-${LOOP}px)}}
@media (prefers-reduced-motion:reduce){.row{animation:none}}
</style>
<clipPath id="c"><rect width="1600" height="900" rx="48"/></clipPath>
<g clip-path="url(#c)">
<rect width="1600" height="900" fill="${PAPER}"/>
<g transform="translate(662 44) scale(.8)">${LOGO}</g><text x="826" y="80" style="font-weight:600;font-size:32px;letter-spacing:-.02em">ChatWrapped</text>
<text class="h" x="800" y="206">Who kept the chat alive?</text>
<rect x="262" y="236" width="1076" height="116" rx="22" fill="${PEACH}"/><text class="h" x="800" y="322">Find out, slide by slide.</text>
<g transform="translate(-60 416)"><g class="row"><g id="s">${slides}</g><use href="#s" x="${LOOP}"/></g></g>
</g></svg>`);

// ---- The four tools, in the colours of the app's menu.
const tile = (name, bg, title, text, screen, top) => draw(name, 800, 900,
  `.card{background:${bg};padding:56px 40px 0;text-align:center}h2{font-size:72px}p{font-size:33px;line-height:1.3;margin-top:16px}
   .ph{position:absolute;left:110px;right:110px;top:290px;height:900px;border:12px solid ${INK};border-radius:64px;overflow:hidden;background:${PAPER}}.ph img{display:block;width:100%;margin-top:${top}px}`,
  `<div class="card"><h2>${title}</h2><p>${text}</p><div class="ph"><img src="${shot(screen)}"></div></div>`);

const jobs = [
  tile('everyone', MINT, 'Everyone', 'Every person, every count.<br>Sort by anything.', 'everyone', -74),
  tile('word-hunter', PEACH, 'Word Hunter', 'Who says it most,<br>and who said it first.', 'hunter', 0),
  tile('who-said-it', SKY, 'Who said it?', 'Ten real messages.<br>Guess who sent each one.', 'quiz2', -74),
  tile('head-to-head', LILAC, 'Head to head', 'Pick two people.<br>See every count side by side.', 'h2h', -74),

  // ---- Share images, as the app draws them.
  draw('share', 1600, 860, `.card{background:${PAPER}}h2{font-size:84px;text-align:center;padding-top:60px}p{font-size:34px;text-align:center;margin-top:16px}
    .r{position:absolute;left:0;right:0;top:272px;display:flex;gap:30px;justify-content:center;align-items:flex-start}.r img{width:270px;border-radius:26px;display:block}.r img:nth-child(even){margin-top:46px}`,
    `<div class="card"><h2>Share any slide.</h2><p>Drawn on your phone. One tap turns names into initials.</p>
     <div class="r">${['card13', 'card07', 'card16', 'card08', 'card05'].map(c => `<img src="${shot(c)}">`).join('')}</div></div>`),

  // ---- The promise.
  draw('zero', 1600, 560, `.card{background:${INK};color:${PAPER}}b{position:absolute;left:110px;top:30px;font-weight:600;font-size:480px;line-height:1;letter-spacing:-.05em}
    h2{position:absolute;left:470px;top:150px;font-size:80px}p{position:absolute;left:474px;top:346px;font-size:35px;line-height:1.4;color:rgba(251,247,240,.72)}.pals{position:absolute;right:70px;bottom:-6px}`,
    `<div class="card"><b>0</b><h2>requests sent since<br>you opened your chat</h2><p>No server, no accounts, no trackers.<br>Turn the internet off and it still works.</p><div class="pals">${piece('pals', 330, INK, [BUTTER, PEACH])}</div></div>`),

  // ---- The button under the hero. Peach, so it reads on GitHub's light and dark pages.
  draw('open', 640, 128, `a{display:flex;align-items:center;justify-content:center;height:128px;border-radius:32px;background:${PEACH};font-weight:600;font-size:44px;letter-spacing:-.02em}`, '<a>Open ChatWrapped</a>', 92),

  // ---- .github/social-preview.png (upload it in the repository's settings).
  draw('social', 1280, 640, `.card{border-radius:0;background:${PAPER};text-align:center}h2{font-size:78px;letter-spacing:-.04em;line-height:1.22;margin-top:54px}h2 span{background:${PEACH};border-radius:.2em;padding:0 .14em}
    .r{position:absolute;left:-40px;right:-40px;top:296px;display:flex;gap:22px;justify-content:center;align-items:flex-start}.r img{width:176px;border-radius:22px;display:block}.r img:nth-child(even){margin-top:26px}`,
    `<div class="card"><h2>Who kept the chat alive?<br><span>Find out, slide by slide.</span></h2><div class="r">${['s13', 's07', 's21', 's05', 's09', 's08', 's16'].map(s => `<img src="${shot(s)}">`).join('')}</div></div>`, 0)
    .then(png => { writeFileSync(join(root, '.github/social-preview.png'), readFileSync(png)); rmSync(png); }),
];
await Promise.all(jobs);
// ---- The plain screens, with round corners.
for (const s of ['landing', 'menu']) await draw(s, 780, 1688, '.card{border-radius:64px}img{display:block;width:100%}', `<div class="card"><img src="${shot(s)}"></div>`);
await browser.close();
