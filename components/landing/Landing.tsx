import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Download, Lock, Play, ShieldCheck, Upload, UserX, WifiOff } from 'lucide-react';
import { FAQS } from '../../utils/faq';
import { useInstall } from '../../utils/install';
import { useRequestCount } from '../story/parts';
import HeroPhone from './HeroPhone';
import { useReveal } from './useReveal';

interface Props {
  onFile: (f: File) => void;
  onSample: () => void;
  error: { title: string; body: string } | null;
}

const isTouch = () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

/** The page column: 20px gutter on phones, 32px from md. */
const COLUMN = 'max-w-5xl mx-auto px-5 md:px-8';

/** A section under a 1px line: heading in the left column, content on the right from md. */
const Section: React.FC<{ id?: string; title: string; children: React.ReactNode }> = ({ id, title, children }) => {
  const ref = useReveal<HTMLElement>();
  return (
    <section ref={ref} id={id} className="border-t border-line">
      <div className={`${COLUMN} py-16 md:py-24 md:grid md:grid-cols-12 md:gap-8`}>
        <h2 className="rv text-section max-md:text-[1.5rem] md:col-span-4">{title}</h2>
        <div className="rv mt-8 md:mt-0 md:col-span-8" style={{ '--d': '80ms' } as React.CSSProperties}>{children}</div>
      </div>
    </section>
  );
};

/** Sets a row's place in its list, for the one-at-a-time reveal. */
const row = (i: number) => ({ '--i': i } as React.CSSProperties);

/** Counts from 1.5s after the page finished loading, so its own files are not counted. Kept for the whole visit. */
let watchingSince: number | null = null;

/** Live proof that nothing is sent: the real number of network requests since the page loaded. */
const LiveRequests: React.FC = () => {
  const [since, setSince] = useState(watchingSince);
  useEffect(() => {
    if (watchingSince !== null) return;
    let t = 0;
    const arm = () => { t = window.setTimeout(() => { watchingSince = watchingSince ?? Date.now(); setSince(watchingSince); }, 1500); };
    if (document.readyState === 'complete') arm(); else window.addEventListener('load', arm, { once: true });
    return () => { window.clearTimeout(t); window.removeEventListener('load', arm); };
  }, []);
  const n = useRequestCount(since ?? Infinity);
  return (
    <p className="label tnum flex items-center gap-2 mt-3 rise" style={{ animationDelay: '640ms' }} title="Counts everything this page asks the network for.">
      <span className="live-dot" aria-hidden="true" />
      {since === null ? 'Watching the network…' : `${n} ${n === 1 ? 'request' : 'requests'} since this page loaded`}
      <span className="sr-only">. Counts everything this page asks the network for.</span>
    </p>
  );
};

/** Two lines: the question in ink, the answer in the accent. */
const HEADLINE = ['Who kept the chat alive?', 'Find out, slide by slide.'];
const wordsBefore = (line: number) => HEADLINE.slice(0, line).join(' ').split(' ').filter(Boolean).length;

const INSIDE = [
  'Messages and who talks more', 'Longest streak', 'Your chat clock', 'Every day of the year',
  'Ghost of the year', 'Top emojis and laughs', 'Good mornings vs good nights', 'Signature words',
  'Group awards', 'Your chat type', 'Word Hunter', 'Compare years',
];

type App = 'whatsapp' | 'arattai';
type Phone = 'android' | 'iphone';
const STEPS: Record<App, Record<Phone, React.ReactNode[]>> = {
  whatsapp: {
    android: ['Open the chat in WhatsApp.', <>Tap <b>⋮</b> (top right) → <b>More</b> → <b>Export chat</b>.</>, <>Choose <b>Without media</b>.</>, <>Pick <b>ChatWrapped</b> if you’ve added it to your home screen, or save the file (Files or Drive).</>, <>Come back here and tap <b>Choose your chat file</b>.</>],
    iphone: ['Open the chat in WhatsApp.', <>Tap the <b>name</b> at the top.</>, <>Scroll down → <b>Export Chat</b> → <b>Without Media</b>.</>, <>Tap <b>Save to Files</b>. No need to open the zip.</>, <>Come back here and tap <b>Choose your chat file</b>.</>],
  },
  arattai: {
    android: ['Open the chat in Arattai.', <>Tap <b>⋮</b> (top right) → <b>More</b> → <b>Export chat</b>.</>, <>Choose <b>Without media</b>.</>, <>Pick <b>ChatWrapped</b> if you’ve added it to your home screen, or save the zip.</>, <>Come back here and tap <b>Choose your chat file</b>.</>],
    iphone: ['Open the chat in Arattai.', <>Tap the <b>name</b> at the top.</>, <>Scroll down → <b>Export chat</b> → <b>Export without media</b>.</>, <>Tap <b>Save to Files</b>. No need to open the zip.</>, <>Come back here and tap <b>Choose your chat file</b>.</>],
  },
};

/** A two-way switch (WhatsApp / Arattai, Android / iPhone). */
const Segmented = <T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) => (
  <div className="relative inline-grid grid-cols-2 bg-surface border border-line rounded-control" role="tablist" aria-label={label}>
    <span aria-hidden="true" className="seg-thumb absolute inset-y-0 left-0 w-1/2 rounded-[11px] bg-ink"
      style={{ transform: `translateX(${Math.max(0, options.findIndex(o => o[0] === value)) * 100}%)` }} />
    {options.map(([v, text]) => (
      <button key={v} type="button" role="tab" aria-selected={value === v} onClick={() => onChange(v)}
        className={`relative h-11 min-w-[6rem] px-4 rounded-[11px] text-label transition-colors duration-150 focus-visible:z-10 ${value === v ? 'text-paper' : 'text-ink hover:bg-ink/5'}`}>{text}</button>
    ))}
  </div>
);

const ExportSteps: React.FC = () => {
  const [app, setApp] = useState<App>('whatsapp');
  const [phone, setPhone] = useState<Phone>(() => (/iPhone|iPad|iPod/.test(navigator.userAgent) ? 'iphone' : 'android'));
  const [swapped, setSwapped] = useState(false);
  return (
    <Section id="how" title="How to export a chat">
      <div className="flex flex-wrap gap-3">
        <Segmented label="Chat app" value={app} options={[['whatsapp', 'WhatsApp'], ['arattai', 'Arattai']]} onChange={v => { setApp(v); setSwapped(true); }} />
        <Segmented label="Your phone" value={phone} options={[['android', 'Android'], ['iphone', 'iPhone']]} onChange={v => { setPhone(v); setSwapped(true); }} />
      </div>
      {/* The panel is a wrapper: role="tabpanel" on the <ol> itself would hide from screen readers that it is a list. */}
      <div role="tabpanel">
        <ol key={`${app}-${phone}`} className={`mt-8 border-b border-line [&_b]:font-semibold ${swapped ? 'steps-swapped' : ''}`}>
          {STEPS[app][phone].map((s, i) => (
            <li key={i} className="rv-row flex gap-5 py-4 border-t border-line" style={row(i)}>
              <span className="tnum shrink-0 w-4 text-muted">{i + 1}</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      </div>
      <p key={app} className={`mt-6 text-muted max-w-[60ch] ${swapped ? 'fade-in' : ''}`}>
        {app === 'whatsapp'
          ? 'Group chats work too. Use “Without media”: ChatWrapped only needs the text, and the file stays small.'
          : 'Arattai exports one-to-one chats only. Use “Without media”: ChatWrapped only needs the text, and the file stays small.'}
      </p>
    </Section>
  );
};

const InstallSection: React.FC = () => {
  const { state, install, android } = useInstall();
  if (state === 'installed') return null;
  return (
    <Section id="install" title="Add it to your phone">
      <p className="max-w-[60ch]">
        No app store, no APK. It installs from this page, opens like an app and works offline.
        {state === 'ios' ? '' : ' On Android it also shows up in WhatsApp’s and Arattai’s share menu, so you can send an exported chat straight to it.'}
      </p>
      {state === 'prompt' && (
        <button type="button" onClick={install} className="btn-primary mt-6 w-full sm:w-auto">
          <Download size={18} aria-hidden="true" /> Install ChatWrapped
        </button>
      )}
      {state === 'ios' && (
        <p className="card mt-6 p-5 max-w-[60ch] [&_b]:font-semibold">
          In Safari, tap <b>Share</b> → <b>Add to Home Screen</b>. iPhone doesn’t let web apps appear in the share menu, so save the export to Files and choose it in ChatWrapped.
        </p>
      )}
      {state === 'manual' && (
        <p className="card mt-6 p-5 max-w-[60ch] [&_b]:font-semibold">
          {android
            ? <>Open this page in <b>Chrome</b>, tap <b>⋮</b> → <b>Install app</b> (or <b>Add to Home screen</b>).</>
            : <>In Chrome or Edge, use the <b>install</b> icon in the address bar. On a phone, open this page in Chrome (Android) or Safari (iPhone).</>}
        </p>
      )}
    </Section>
  );
};

const Landing: React.FC<Props> = ({ onFile, onSample, error }) => {
  const input = useRef<HTMLInputElement>(null);
  const [touch] = useState(isTouch);
  const [dragging, setDragging] = useState(false);
  const errRef = useRef<HTMLDivElement>(null);
  const footRef = useReveal<HTMLElement>();
  // The drop overlay stays mounted for a moment after the file leaves, so it can fade out.
  const [overlay, setOverlay] = useState(false);
  useEffect(() => {
    if (dragging) { setOverlay(true); return; }
    const t = window.setTimeout(() => setOverlay(false), 160);
    return () => window.clearTimeout(t);
  }, [dragging]);

  // Drop a file anywhere on the page (not just the box), so a near-miss never opens the chat as text.
  useEffect(() => {
    let depth = 0;
    const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types || []).includes('Files');
    const enter = (e: DragEvent) => { if (!hasFiles(e)) return; e.preventDefault(); depth++; setDragging(true); };
    const over = (e: DragEvent) => { if (hasFiles(e)) e.preventDefault(); };
    const leave = () => { depth = Math.max(0, depth - 1); if (!depth) setDragging(false); };
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault(); depth = 0; setDragging(false);
      const f = e.dataTransfer?.files?.[0];
      if (f) onFile(f);
    };
    window.addEventListener('dragenter', enter); window.addEventListener('dragover', over);
    window.addEventListener('dragleave', leave); window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragenter', enter); window.removeEventListener('dragover', over);
      window.removeEventListener('dragleave', leave); window.removeEventListener('drop', drop);
    };
  }, [onFile]);

  useEffect(() => { if (error) errRef.current?.focus(); }, [error]);

  return (
    <div className="min-h-screen bg-paper text-ink overflow-x-hidden">
      <header className="border-b border-line">
        <div className={`${COLUMN} h-16 flex items-center justify-between`}>
          <a href="/" className="inline-flex items-center gap-2.5 min-h-[44px] font-semibold tracking-[-0.01em]">
            <img src="/favicon.svg" alt="" width={24} height={24} /> ChatWrapped
          </a>
          <a href="https://github.com/DhananjayBhosale/ChatWrapped" target="_blank" rel="noopener noreferrer" className="link text-label inline-flex items-center min-h-[44px]">GitHub</a>
        </div>
      </header>

      <main>
        <section className={`${COLUMN} pt-8 pb-16 md:py-24 grid md:grid-cols-12 gap-x-8 gap-y-6 md:gap-y-8 items-center`}>
          <div className="md:col-span-7 md:row-start-1 md:self-end">
            <p className="label flex items-center gap-2 rise"><Lock size={15} aria-hidden="true" /> Your chat never leaves your phone</p>
            <h1 className="text-title mt-4" aria-label={HEADLINE.join(' ')}>
              <span aria-hidden="true">
                {HEADLINE.map((line, l) => (
                  <span key={l} className={`block [text-wrap:balance] ${l ? 'text-accent' : ''}`}>
                    {line.split(' ').map((w, i) => <React.Fragment key={i}>{i > 0 && ' '}<span className="lp-word" style={{ animationDelay: `${80 + (wordsBefore(l) + i) * 50}ms` }}>{w}</span></React.Fragment>)}
                  </span>
                ))}
              </span>
            </h1>
            <p className="mt-4 text-muted max-w-[60ch] rise" style={{ animationDelay: '320ms' }}>
              Who talks more, who replies late, and the hour you both stay up. WhatsApp or Arattai. The file stays on this phone.
            </p>

            <div className="mt-6">
              <input ref={input} id="file-input" type="file" accept=".txt,.zip,text/plain,application/zip" className="sr-only" tabIndex={-1} aria-label="Choose your chat file"
                onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onFile(f); }} />
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="rise" style={{ animationDelay: '400ms' }}>
                  <button type="button" onClick={() => input.current?.click()} className="btn-primary lp-cta w-full sm:w-auto">
                    <Upload size={18} className="lp-cta-icon" aria-hidden="true" /> Choose your chat file
                  </button>
                </div>
                <div className="rise" style={{ animationDelay: '460ms' }}>
                  <button type="button" onClick={onSample} className="btn-secondary w-full sm:w-auto">
                    <Play size={16} aria-hidden="true" /> See a sample story
                  </button>
                </div>
              </div>
              {!touch && <p className="label mt-3 rise" style={{ animationDelay: '520ms' }}>Or drop the .txt or .zip anywhere on this page.</p>}
            </div>

            {error && (
              <div ref={errRef} tabIndex={-1} role="alert" className="card border-accent-ink mt-4 p-4 max-w-[60ch] rise">
                <p className="font-semibold">{error.title}</p>
                <p className="mt-1 text-muted">{error.body}</p>
              </div>
            )}

          </div>
          <div className="md:col-span-5 md:col-start-8 md:row-start-1 md:row-span-2 md:justify-self-end"><HeroPhone /></div>
          <div className="md:col-span-7 md:row-start-2 md:self-start">
            <ul className="label flex flex-col sm:flex-row sm:flex-wrap gap-x-6 gap-y-2 rise" style={{ animationDelay: '560ms' }} aria-label="Privacy">
              {[[<ShieldCheck key="a" size={16} aria-hidden="true" />, 'Never uploaded'], [<UserX key="b" size={16} aria-hidden="true" />, 'No sign-up'], [<WifiOff key="c" size={16} aria-hidden="true" />, 'Works offline']].map(([i, t]) => (
                <li key={t as string} className="inline-flex items-center gap-2">{i}{t}</li>
              ))}
            </ul>
            <LiveRequests />
            <a href="#how" className="link text-label mt-1 inline-flex items-center min-h-[44px] rise" style={{ animationDelay: '720ms' }}>How do I export a chat?</a>
          </div>
        </section>

        <Section title="What’s inside your story">
          <ul className="grid sm:grid-cols-2 gap-x-8 border-b border-line sm:border-b-0">
            {INSIDE.map((t, i) => <li key={t} className="rv-row lp-nudge-row py-3.5 border-t border-line sm:last:border-b sm:[&:nth-last-child(2)]:border-b" style={row(i)}><span className="lp-nudge">{t}</span></li>)}
          </ul>
        </Section>

        <ExportSteps />

        <InstallSection />

        <Section title="How your chat stays private">
          <div className="border-b border-line">
            {FAQS.map((f, i) => (
              <details key={f.q} className="rv-row group border-t border-line" style={row(i)}>
                <summary className="flex items-center justify-between gap-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden min-h-[56px] py-4 font-medium">
                  {f.q}<ChevronDown size={18} className="faq-chevron shrink-0 text-muted" aria-hidden="true" />
                </summary>
                <p className="faq-body pb-5 pr-8 text-muted max-w-[60ch]">{f.a}</p>
              </details>
            ))}
          </div>
        </Section>
      </main>

      <footer ref={footRef} className="border-t border-line">
        <div className={`rv ${COLUMN} py-8 flex flex-wrap items-center gap-x-6 gap-y-1 text-label text-muted`}>
          <a className="link inline-flex items-center min-h-[44px]" href="https://www.instagram.com/dhananjay_tech/" target="_blank" rel="noopener noreferrer">Made by @Dhananjay_Tech</a>
          <a className="link inline-flex items-center min-h-[44px]" href="https://dhananjaytech.app" target="_blank" rel="noopener noreferrer">More apps</a>
          <a className="link inline-flex items-center min-h-[44px]" href="https://dhananjaytech.com" target="_blank" rel="noopener noreferrer">Deals & gadgets</a>
          <span className="w-full md:w-auto md:ml-auto py-2">Not affiliated with WhatsApp, Meta, Arattai or Zoho.</span>
        </div>
      </footer>

      {(dragging || overlay) && (
        <div className={`drop-overlay ${dragging ? '' : 'is-leaving'} fixed inset-0 z-50 bg-ink/[0.92] grid place-items-center pointer-events-none`}>
          <span className="drop-outline absolute inset-4 border border-paper rounded-card" aria-hidden="true" />
          <p className="drop-msg text-section text-paper px-6">Drop your chat file</p>
        </div>
      )}
    </div>
  );
};

export default Landing;
