import React, { useEffect, useRef, useState } from 'react';
import { Download, Github, Lock, ShieldCheck, Upload, WifiOff, UserX, ChevronDown } from 'lucide-react';
import { FAQS } from '../../utils/faq';
import { useInstall } from '../../utils/install';

interface Props {
  onFile: (f: File) => void;
  onSample: () => void;
  error: { title: string; body: string } | null;
}

const isTouch = () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

/** A little phone that plays a few slides on a loop. */
const PreviewPhone: React.FC = () => {
  const slides = [
    { bg: '#ff5a36', ink: '#141414', k: 'You two sent', b: '4,671', s: 'messages in 2025' },
    { bg: '#2f5bff', ink: '#ffffff', k: 'You talk the most at', b: '11 PM', s: 'Raat ke ullu 🦉' },
    { bg: '#ff8ac0', ink: '#141414', k: 'Top emoji', b: '😂', s: '1,204 times' },
    { bg: '#e7e3f1', ink: '#141414', k: 'Ghost of 2025 👻', b: 'Aarav', s: 'left Meera on read 23 times' },
  ];
  return (
    <div className="relative w-[230px] aspect-[9/18.5] rounded-[38px] border-[7px] border-ink bg-ink shadow-[10px_10px_0_#141414] overflow-hidden mx-auto rotate-[3deg]" aria-hidden="true">
      <div className="flex h-full" style={{ animation: 'loop4 14s var(--ease-out) infinite' }}>
        {[...slides, slides[0]].map((s, i) => (
          <div key={i} className="relative shrink-0 w-full h-full px-5 flex flex-col justify-center overflow-hidden" style={{ background: s.bg, color: s.ink }}>
            <div className="absolute -right-10 -top-8 w-36 h-36 rounded-full" style={{ background: i % 2 ? '#ffd84d' : '#141414', opacity: i % 2 ? 1 : 0.9 }} />
            <div className="absolute flex gap-1 top-3 inset-x-3">{slides.map((_, j) => <span key={j} className="flex-1 h-1 rounded-full" style={{ background: s.ink, opacity: j <= i % 4 ? 1 : 0.3 }} />)}</div>
            <p className="relative font-display font-bold text-sm">{s.k}</p>
            <p className="relative font-display font-extrabold text-[3.4rem] leading-none tracking-tight my-1 break-words">{s.b}</p>
            <p className="relative font-semibold text-sm">{s.s}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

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

/** A row of pill buttons (WhatsApp / Arattai, Android / iPhone). */
const Pills = <T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) => (
  <div className="flex gap-2" role="tablist" aria-label={label}>
    {options.map(([v, text]) => (
      <button key={v} type="button" role="tab" aria-selected={value === v} onClick={() => onChange(v)}
        className={`h-12 px-6 rounded-full font-bold border-2 border-ink ${value === v ? 'bg-ink text-cream' : 'bg-white'}`}>{text}</button>
    ))}
  </div>
);

const ExportSteps: React.FC = () => {
  const [app, setApp] = useState<App>('whatsapp');
  const [phone, setPhone] = useState<Phone>(() => (/iPhone|iPad|iPod/.test(navigator.userAgent) ? 'iphone' : 'android'));
  return (
    <section id="how" className="max-w-3xl mx-auto px-6 py-14">
      <h2 className="font-display font-extrabold text-4xl tracking-tight">How to export a chat</h2>
      <div className="flex flex-wrap gap-x-5 gap-y-2 mt-5">
        <Pills label="Chat app" value={app} options={[['whatsapp', 'WhatsApp'], ['arattai', 'Arattai']]} onChange={setApp} />
        <Pills label="Your phone" value={phone} options={[['android', 'Android'], ['iphone', 'iPhone']]} onChange={setPhone} />
      </div>
      <ol className="mt-6 space-y-3" role="tabpanel">
        {STEPS[app][phone].map((s, i) => (
          <li key={i} className="flex gap-4 items-start bg-white border-2 border-ink rounded-2xl px-4 py-3 text-lg">
            <span className="shrink-0 w-9 h-9 rounded-full bg-sun border-2 border-ink grid place-items-center font-display font-extrabold">{i + 1}</span>
            <span className="pt-1">{s}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-base">
        {app === 'whatsapp'
          ? 'Group chats work too. Use “Without media”: ChatWrapped only needs the text, and the file stays small.'
          : 'Arattai exports one-to-one chats only. Use “Without media”: ChatWrapped only needs the text, and the file stays small.'}
      </p>
    </section>
  );
};

const InstallSection: React.FC = () => {
  const { state, install, android } = useInstall();
  if (state === 'installed') return null;
  return (
    <section id="install" className="bg-mint border-y-2 border-ink">
      <div className="max-w-3xl mx-auto px-6 py-14">
        <h2 className="font-display font-extrabold text-4xl tracking-tight">Add it to your phone 📲</h2>
        <p className="mt-4 text-lg font-medium max-w-2xl">
          No app store, no APK. It installs from this page, opens like an app and works offline.
          {state === 'ios' ? '' : ' On Android it also shows up in WhatsApp’s and Arattai’s share menu, so you can send an exported chat straight to it.'}
        </p>
        {state === 'prompt' && (
          <button type="button" onClick={install}
            className="mt-6 w-full sm:w-auto inline-flex items-center justify-center gap-3 h-16 px-8 rounded-2xl bg-ink text-cream font-bold text-xl shadow-[5px_5px_0_#ff5a36] hover:-translate-y-0.5 active:translate-y-[3px] active:shadow-[2px_2px_0_#ff5a36] transition-transform">
            <Download size={24} aria-hidden="true" /> Install ChatWrapped
          </button>
        )}
        {state === 'ios' && (
          <p className="mt-6 bg-white border-2 border-ink rounded-2xl px-5 py-4 text-lg max-w-xl">
            In Safari, tap <b>Share</b> → <b>Add to Home Screen</b>. iPhone doesn’t let web apps appear in the share menu, so save the export to Files and choose it in ChatWrapped.
          </p>
        )}
        {state === 'manual' && (
          <p className="mt-6 bg-white border-2 border-ink rounded-2xl px-5 py-4 text-lg max-w-xl">
            {android
              ? <>Open this page in <b>Chrome</b>, tap <b>⋮</b> → <b>Install app</b> (or <b>Add to Home screen</b>).</>
              : <>In Chrome or Edge, use the <b>install</b> icon in the address bar. On a phone, open this page in Chrome (Android) or Safari (iPhone).</>}
          </p>
        )}
      </div>
    </section>
  );
};

const Landing: React.FC<Props> = ({ onFile, onSample, error }) => {
  const input = useRef<HTMLInputElement>(null);
  const [touch] = useState(isTouch);
  const [dragging, setDragging] = useState(false);
  const errRef = useRef<HTMLDivElement>(null);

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
    <div className="min-h-screen bg-cream text-ink overflow-x-hidden">
      <header className="max-w-6xl mx-auto px-6 pt-5 flex items-center justify-between">
        <a href="/" className="flex items-center gap-2 font-display font-extrabold text-xl">
          <img src="/favicon.svg" alt="" width={30} height={30} /> ChatWrapped
        </a>
        <a href="https://github.com/DhananjayBhosale/ChatWrapped" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 h-11 px-3 rounded-full font-semibold hover:bg-black/5">
          <Github size={20} aria-hidden="true" /> <span>Open source</span>
        </a>
      </header>

      <main>
        <section className="max-w-6xl mx-auto px-6 pt-8 pb-12 grid md:grid-cols-[1.25fr_1fr] gap-10 items-center">
          <div>
            <p className="inline-flex items-center gap-2 bg-mint border-2 border-ink rounded-full px-3 py-1 font-bold text-sm rise"><Lock size={15} aria-hidden="true" /> Your chat never leaves your phone</p>
            <h1 className="font-display font-extrabold text-[clamp(3rem,11vw,6.2rem)] leading-[0.9] tracking-[-0.045em] mt-5 rise" style={{ animationDelay: '60ms' }}>
              Your WhatsApp year, <span className="relative inline-block"><span className="relative z-10">Wrapped.</span><span className="absolute left-0 right-0 bottom-[0.08em] h-[0.28em] bg-tomato -z-0" aria-hidden="true" /></span>
            </h1>
            <p className="text-[clamp(1.1rem,3.6vw,1.35rem)] font-medium mt-5 max-w-xl rise" style={{ animationDelay: '120ms' }}>
              Top emojis, busiest hours, longest streak, the ghost of the year and your chat’s personality — as a story you can share. Works with WhatsApp and Arattai chats.
            </p>

            <div className="mt-7 rise" style={{ animationDelay: '180ms' }}>
              <input ref={input} id="file-input" type="file" accept=".txt,.zip,text/plain,application/zip" className="sr-only" tabIndex={-1}
                onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onFile(f); }} />
              <button type="button" onClick={() => input.current?.click()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-3 h-16 px-8 rounded-2xl bg-ink text-cream font-bold text-xl shadow-[5px_5px_0_#ff5a36] hover:-translate-y-0.5 active:translate-y-[3px] active:shadow-[2px_2px_0_#ff5a36] transition-transform">
                <Upload size={24} aria-hidden="true" /> Choose your chat file
              </button>
              {!touch && <p className="mt-3 font-medium">…or drop the .txt or .zip anywhere on this page.</p>}
              <button type="button" onClick={onSample} className="mt-3 inline-flex items-center h-12 font-bold text-lg underline decoration-[3px] decoration-tomato underline-offset-[6px] hover:decoration-ink">
                Not ready? Try a sample chat →
              </button>
            </div>

            {error && (
              <div ref={errRef} tabIndex={-1} role="alert" className="mt-5 bg-white border-[3px] border-tomato rounded-2xl p-4 max-w-xl">
                <p className="font-bold text-lg">{error.title}</p>
                <p className="mt-1">{error.body}</p>
              </div>
            )}

            <ul className="flex flex-wrap gap-2 mt-7" aria-label="Privacy">
              {[[<ShieldCheck key="a" size={16} />, 'Never uploaded'], [<UserX key="b" size={16} />, 'No sign-up'], [<WifiOff key="c" size={16} />, 'Works offline']].map(([i, t]) => (
                <li key={t as string} className="inline-flex items-center gap-1.5 bg-white border-2 border-ink rounded-full px-3 py-1.5 font-semibold text-sm">{i}{t}</li>
              ))}
            </ul>
            <a href="#how" className="mt-6 inline-flex items-center gap-1 font-semibold py-2">How do I export a chat? <ChevronDown size={18} aria-hidden="true" /></a>
          </div>
          <div className="py-4"><PreviewPhone /></div>
        </section>

        <section className="bg-ink text-cream">
          <div className="max-w-6xl mx-auto px-6 py-12">
            <h2 className="font-display font-extrabold text-3xl">What’s inside your story</h2>
            <ul className="mt-5 flex flex-wrap gap-2.5">
              {['💬 Messages & who talks more', '🔥 Longest streak', '🕚 Your chat clock', '📅 Every day of the year', '👻 Ghost of the year', '😂 Top emojis & laughs', '☀️ Good mornings vs good nights', '🗣️ Signature words', '🏆 Group awards', '🌙 Your chat type', '🔎 Word Hunter', '📊 Compare years'].map(t => (
                <li key={t} className="rounded-full border-2 border-cream/30 px-4 py-2 font-semibold">{t}</li>
              ))}
            </ul>
          </div>
        </section>

        <ExportSteps />

        <InstallSection />

        <section className="max-w-3xl mx-auto px-6 py-14">
          <h2 className="font-display font-extrabold text-4xl tracking-tight">How your chat stays private</h2>
          <div className="mt-5 space-y-2">
            {FAQS.map(f => (
              <details key={f.q} className="group bg-white border-2 border-ink rounded-2xl">
                <summary className="flex items-center justify-between gap-3 cursor-pointer list-none px-5 min-h-[56px] py-3 font-bold text-lg">
                  {f.q}<ChevronDown size={20} className="shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="px-5 pb-4 text-base leading-relaxed">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t-2 border-ink">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-wrap gap-x-6 gap-y-2 font-semibold">
          <a className="py-1 underline underline-offset-4" href="https://www.instagram.com/dhananjay_tech/" target="_blank" rel="noopener noreferrer">Made by @Dhananjay_Tech</a>
          <a className="py-1 underline underline-offset-4" href="https://dhananjaytech.app" target="_blank" rel="noopener noreferrer">More apps</a>
          <a className="py-1 underline underline-offset-4" href="https://dhananjaytech.com" target="_blank" rel="noopener noreferrer">Deals & gadgets</a>
          <span className="py-1 opacity-75 font-medium">Not affiliated with WhatsApp, Meta, Arattai or Zoho.</span>
        </div>
      </footer>

      {dragging && (
        <div className="fixed inset-0 z-50 bg-tomato/95 grid place-items-center pointer-events-none fade-in">
          <p className="font-display font-extrabold text-5xl text-ink text-center px-6">Drop your chat here 💬</p>
        </div>
      )}
    </div>
  );
};

export default Landing;
