import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Download, Upload } from 'lucide-react';
import { FAQS } from '../../utils/faq';
import { useInstall } from '../../utils/install';

interface Props {
  onFile: (f: File) => void;
  onSample: () => void;
  error: { title: string; body: string } | null;
}

const isTouch = () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
const isIPhone = () => /iPhone|iPad|iPod/.test(navigator.userAgent);

/** Section heading, the same everywhere on the page. */
const H2: React.FC<{ children: React.ReactNode; id?: string }> = ({ children, id }) => (
  <h2 id={id} className="font-bold text-[clamp(1.7rem,6vw,2.4rem)] leading-tight tracking-[-0.01em] text-center">{children}</h2>
);

/** Two-way switch (WhatsApp / Arattai, Android / iPhone). */
const Toggle = <T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) => (
  <div className="grid grid-cols-2 w-[16rem] bg-white rounded-full p-1" role="tablist" aria-label={label}>
    {options.map(([v, text]) => (
      <button key={v} type="button" role="tab" aria-selected={value === v} onClick={() => onChange(v)}
        className={`h-11 rounded-full font-semibold transition-colors ${value === v ? 'bg-ink text-cream' : ''}`}>{text}</button>
    ))}
  </div>
);

/** Three example slides, side by side. */
const Preview: React.FC = () => (
  <div className="grid grid-cols-3 gap-3 sm:gap-4 max-w-xl mx-auto" aria-hidden="true">
    {[
      ['bg-peach', 'Messages in 2026', '4,671'],
      ['bg-sky', 'Busiest hour', '11 PM'],
      ['bg-blush', 'Most used emoji', '😂'],
    ].map(([bg, k, v]) => (
      <div key={k} className={`${bg} rounded-[22px] aspect-[9/14] flex flex-col items-center justify-center text-center px-2`}>
        <p className="text-[clamp(0.7rem,2.6vw,0.9rem)] font-semibold opacity-70 leading-tight">{k}</p>
        <p className="font-bold text-[clamp(1.5rem,7vw,2.4rem)] leading-tight mt-1 tnum">{v}</p>
      </div>
    ))}
  </div>
);

type App = 'whatsapp' | 'arattai';
type Phone = 'android' | 'iphone';
const STEPS: Record<App, Record<Phone, React.ReactNode[]>> = {
  whatsapp: {
    android: ['Open the chat in WhatsApp.', <>Tap <b>⋮</b> at the top right, then <b>More</b>, then <b>Export chat</b>.</>, <>Choose <b>Without media</b>.</>, <>Pick <b>ChatWrapped</b> if it is installed, or save the file.</>, <>Come back here and tap <b>Choose your chat file</b>.</>],
    iphone: ['Open the chat in WhatsApp.', <>Tap the <b>name</b> at the top.</>, <>Scroll down, tap <b>Export Chat</b>, then <b>Without Media</b>.</>, <>Tap <b>Save to Files</b>. No need to open the zip.</>, <>Come back here and tap <b>Choose your chat file</b>.</>],
  },
  arattai: {
    android: ['Open the chat in Arattai.', <>Tap <b>⋮</b> at the top right, then <b>More</b>, then <b>Export chat</b>.</>, <>Choose <b>Without media</b>.</>, <>Pick <b>ChatWrapped</b> if it is installed, or save the zip.</>, <>Come back here and tap <b>Choose your chat file</b>.</>],
    iphone: ['Open the chat in Arattai.', <>Tap the <b>name</b> at the top.</>, <>Scroll down, tap <b>Export chat</b>, then <b>Export without media</b>.</>, <>Tap <b>Save to Files</b>. No need to open the zip.</>, <>Come back here and tap <b>Choose your chat file</b>.</>],
  },
};

const ExportSteps: React.FC = () => {
  const [app, setApp] = useState<App>('whatsapp');
  const [phone, setPhone] = useState<Phone>(() => (isIPhone() ? 'iphone' : 'android'));
  return (
    <section className="max-w-2xl mx-auto px-6 py-14" aria-labelledby="how">
      <H2 id="how">How to export a chat</H2>
      <div className="flex flex-wrap justify-center gap-3 mt-6">
        <Toggle label="App" value={app} options={[['whatsapp', 'WhatsApp'], ['arattai', 'Arattai']]} onChange={setApp} />
        <Toggle label="Phone" value={phone} options={[['android', 'Android'], ['iphone', 'iPhone']]} onChange={setPhone} />
      </div>
      <ol className="mt-6 space-y-2" role="tabpanel">
        {STEPS[app][phone].map((s, i) => (
          <li key={i} className="flex gap-4 items-center bg-white rounded-2xl px-4 py-3 text-[1.05rem]">
            <span className="shrink-0 w-8 h-8 rounded-full bg-butter grid place-items-center font-semibold">{i + 1}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-center opacity-80">
        {app === 'whatsapp'
          ? 'Group chats work too. “Without media” keeps the file small; only the text is needed.'
          : 'Arattai exports one-to-one chats only. “Without media” keeps the file small; only the text is needed.'}
      </p>
    </section>
  );
};

const InstallSection: React.FC = () => {
  const { state, install, android } = useInstall();
  if (state === 'installed') return null;
  return (
    <section className="bg-mint" aria-labelledby="install">
      <div className="max-w-2xl mx-auto px-6 py-14 text-center">
        <H2 id="install">Add it to your phone</H2>
        <p className="mt-3 text-[1.05rem] max-w-lg mx-auto">
          ChatWrapped installs from this page, with no app store and no APK. It opens like an app and works offline.
          {state === 'ios' ? '' : ' On Android it also shows up in WhatsApp’s and Arattai’s share menu, so you can send an exported chat straight to it.'}
        </p>
        {state === 'prompt' && (
          <button type="button" onClick={install} className="mt-6 inline-flex items-center justify-center gap-2 h-14 px-8 rounded-full bg-ink text-cream font-semibold text-lg">
            <Download size={20} aria-hidden="true" /> Install ChatWrapped
          </button>
        )}
        {state === 'ios' && (
          <p className="mt-6 bg-white/70 rounded-2xl px-5 py-4 max-w-md mx-auto">
            In Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>. iPhone doesn’t let web apps appear in the share menu, so save the export to Files and choose it in ChatWrapped.
          </p>
        )}
        {state === 'manual' && (
          <p className="mt-6 bg-white/70 rounded-2xl px-5 py-4 max-w-md mx-auto">
            {android
              ? <>Open this page in <b>Chrome</b>, tap <b>⋮</b>, then <b>Install app</b> (or <b>Add to Home screen</b>).</>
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
      <header className="max-w-5xl mx-auto px-6 pt-6 flex justify-center">
        <a href="/" className="flex items-center gap-2 font-bold text-xl">
          <img src="/favicon.svg" alt="" width={28} height={28} /> ChatWrapped
        </a>
      </header>

      <main>
        <section className="max-w-2xl mx-auto px-6 pt-12 pb-14 text-center">
          <h1 className="font-bold text-[clamp(2.6rem,10vw,4.4rem)] leading-[1.05] tracking-[-0.02em] rise">Your chat, summed up</h1>
          <p className="text-[clamp(1.05rem,3.6vw,1.25rem)] mt-5 max-w-xl mx-auto rise" style={{ animationDelay: '60ms' }}>
            A short story of plain numbers from your WhatsApp or Arattai chat: messages, busiest hours, days in a row and most used emojis. It is made on your phone and nothing is uploaded.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3 rise" style={{ animationDelay: '120ms' }}>
            <input ref={input} id="file-input" type="file" accept=".txt,.zip,text/plain,application/zip" className="sr-only" tabIndex={-1}
              onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onFile(f); }} />
            <button type="button" onClick={() => input.current?.click()}
              className="inline-flex items-center justify-center gap-2 h-14 px-8 rounded-full bg-ink text-cream font-semibold text-lg active:scale-[0.98] transition-transform">
              <Upload size={20} aria-hidden="true" /> Choose your chat file
            </button>
            <button type="button" onClick={onSample}
              className="inline-flex items-center justify-center h-14 px-8 rounded-full bg-white font-semibold text-lg active:scale-[0.98] transition-transform">
              Try a sample chat
            </button>
          </div>
          {!touch && <p className="mt-4 opacity-70">You can also drop the .txt or .zip file anywhere on this page.</p>}

          {error && (
            <div ref={errRef} tabIndex={-1} role="alert" className="mt-6 bg-blush rounded-2xl p-4 max-w-lg mx-auto text-left">
              <p className="font-semibold text-lg">{error.title}</p>
              <p className="mt-1">{error.body}</p>
            </div>
          )}

          <p className="mt-8 font-medium text-sm opacity-75">Never uploaded · No sign-up · Works offline</p>
        </section>

        <section className="px-6 pb-14"><Preview /></section>

        <section className="bg-white/60">
          <div className="max-w-3xl mx-auto px-6 py-14">
            <H2>What it shows</H2>
            <ul className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              {['Messages per person', 'Busiest day and hour', 'Days in a row', 'Every day of the year', 'Most used emojis', 'Words each person uses', 'Count any word', 'Compare years'].map(t => (
                <li key={t} className="bg-cream rounded-2xl px-3 py-4 font-medium leading-snug grid place-items-center">{t}</li>
              ))}
            </ul>
          </div>
        </section>

        <ExportSteps />

        <InstallSection />

        <section className="max-w-2xl mx-auto px-6 py-14" aria-labelledby="faq">
          <H2 id="faq">Privacy and questions</H2>
          <div className="mt-6 space-y-2">
            {FAQS.map(f => (
              <details key={f.q} className="group bg-white rounded-2xl">
                <summary className="flex items-center justify-between gap-3 cursor-pointer list-none px-5 min-h-[56px] py-3 font-semibold text-[1.05rem]">
                  {f.q}<ChevronDown size={20} className="shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="px-5 pb-4 leading-relaxed opacity-90">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t" style={{ borderColor: 'rgba(47,42,51,0.1)' }}>
        <div className="max-w-5xl mx-auto px-6 py-8 flex flex-wrap justify-center gap-x-6 gap-y-2 font-medium text-center">
          <a className="py-1 underline underline-offset-4" href="https://www.instagram.com/dhananjay_tech/" target="_blank" rel="noopener noreferrer">Made by @Dhananjay_Tech</a>
          <a className="py-1 underline underline-offset-4" href="https://github.com/DhananjayBhosale/ChatWrapped" target="_blank" rel="noopener noreferrer">Open source</a>
          <a className="py-1 underline underline-offset-4" href="https://dhananjaytech.app" target="_blank" rel="noopener noreferrer">More apps</a>
          <a className="py-1 underline underline-offset-4" href="https://dhananjaytech.com" target="_blank" rel="noopener noreferrer">Deals and gadgets</a>
          <span className="py-1 opacity-70 w-full">Not affiliated with WhatsApp, Meta, Arattai or Zoho.</span>
        </div>
      </footer>

      {dragging && (
        <div className="fixed inset-0 z-50 bg-peach/95 grid place-items-center pointer-events-none fade-in">
          <p className="font-bold text-4xl text-center px-6">Drop your chat file here</p>
        </div>
      )}
    </div>
  );
};

export default Landing;
