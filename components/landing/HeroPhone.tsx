import React, { useEffect, useRef, useState } from 'react';
import { reducedMotion } from '../story/parts';

/** How long one slide stays, including the 450ms push that brings it in. */
const SLIDE_MS = 2600;

/** A number whose digits roll up into place, like a meter. */
const Roll: React.FC<{ text: string }> = ({ text }) => (
  <span className="hp-roll tnum">
    {text.split('').map((c, k) => /\d/.test(c)
      ? (
        <span key={k} className="hp-digit">
          <span style={{ animationDelay: `${180 + k * 70}ms` }}>
            {Array.from({ length: 6 }, (_, j) => <i key={j}>{(+c + 5 + j) % 10}</i>)}
          </span>
        </span>
      )
      : <span key={k}>{c}</span>)}
  </span>
);

/** The sample chat's day: quiet before dawn, busiest at midnight. */
const HOURLY = [1, 0.8, 0.45, 0.2, 0.1, 0.08, 0.1, 0.2, 0.35, 0.4, 0.45, 0.5, 0.55, 0.5, 0.45, 0.4, 0.45, 0.5, 0.55, 0.6, 0.7, 0.8, 0.9, 0.95];

const MiniClock: React.FC = () => (
  <svg viewBox="0 0 100 100" className="w-24 h-24 md:w-32 md:h-32 mt-5 -ml-2 text-ink" fill="none" strokeLinecap="round">
    {HOURLY.map((v, h) => (
      <g key={h} transform={`rotate(${h * 15} 50 50)`}>
        <line x1="50" y1="36" x2="50" y2={36 - 6 - v * 26} className="hp-spoke" strokeWidth={h === 0 ? 2.5 : 1.5}
          stroke={h === 0 ? '#ff5a36' : 'currentColor'} strokeOpacity={h === 0 ? 1 : 0.35} style={{ animationDelay: `${250 + h * 22}ms` }} />
      </g>
    ))}
  </svg>
);

const d = (ms: number): React.CSSProperties => ({ animationDelay: `${ms}ms` });

const SLIDES: { tone: 'ink' | 'paper'; body: React.ReactNode }[] = [
  {
    tone: 'ink',
    body: (
      <>
        <p className="text-label text-paper/65 rise" style={d(120)}>You two sent</p>
        <p className="font-semibold text-accent text-[4.5rem] leading-[0.95] tracking-[-0.045em] mt-2"><Roll text="8,289" /></p>
        <p className="mt-2 rise" style={d(420)}>messages in 2025</p>
      </>
    ),
  },
  {
    tone: 'paper',
    body: (
      <>
        <p className="text-label text-muted rise" style={d(120)}>Who talks more</p>
        <p className="tnum font-semibold text-[2.75rem] leading-none tracking-[-0.04em] mt-3 rise" style={d(200)}>50% · 50%</p>
        <div className="flex gap-0.5 h-1.5 mt-6 overflow-hidden rounded-[2px]">
          <span className="flex-1 bg-accent rounded-[2px] hp-from-left" />
          <span className="flex-1 bg-ink/25 rounded-[2px] hp-from-right" />
        </div>
        <p className="flex justify-between text-label text-muted mt-3 rise" style={d(700)}><span>Meera</span><span>Aarav</span></p>
      </>
    ),
  },
  {
    tone: 'paper',
    body: (
      <>
        <p className="text-label text-muted rise" style={d(120)}>You talk the most at</p>
        <p className="tnum font-semibold text-[3.25rem] leading-none tracking-[-0.04em] mt-2 rise" style={d(200)}>12 AM</p>
        <MiniClock />
      </>
    ),
  },
  {
    tone: 'paper',
    body: (
      <>
        <p className="text-label text-muted rise" style={d(120)}>Top emoji</p>
        <p className="text-[4rem] leading-none mt-3 pop" style={d(260)}>😂</p>
        <div className="h-1.5 mt-6"><span className="block h-full w-4/5 bg-accent rounded-[2px] origin-left hp-grow" /></div>
        <p className="mt-3 rise" style={d(700)}><span className="tnum font-semibold">1,653</span> <span className="text-muted">times</span></p>
      </>
    ),
  },
  {
    tone: 'ink',
    body: (
      <>
        <p className="text-label text-paper/65 rise" style={d(120)}>Ghost of 2025</p>
        <p className="font-semibold text-accent text-[3.5rem] leading-[0.95] tracking-[-0.045em] mt-2 rise" style={d(220)}>Meera</p>
        <p className="mt-3 rise" style={d(420)}>kept Aarav waiting a day or more, <span className="tnum">43</span> times</p>
      </>
    ),
  },
];

/**
 * A short loop of story slides with the sample chat's numbers. A wide card on phones, a phone frame from md.
 * Decorative: hidden from assistive tech and not focusable; a tap or click skips to the next slide. Stops while the tab is hidden or the preview is off screen.
 */
const HeroPhone: React.FC = () => {
  const root = useRef<HTMLDivElement>(null);
  const [reduced] = useState(reducedMotion);
  const [step, setStep] = useState<{ i: number; prev: number | null; run: number }>({ i: 0, prev: null, run: 0 });
  const [active, setActive] = useState(true);

  // Play only while someone can see it.
  useEffect(() => {
    if (reduced) return;
    let onScreen = true;
    const sync = () => setActive(onScreen && !document.hidden);
    document.addEventListener('visibilitychange', sync);
    let io: IntersectionObserver | undefined;
    if ('IntersectionObserver' in window && root.current) {
      io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }, { threshold: 0.1 });
      io.observe(root.current);
    }
    sync();
    return () => { document.removeEventListener('visibilitychange', sync); io?.disconnect(); };
  }, [reduced]);

  // Coming back from a pause: start the current slide again so its bar and its timer agree.
  const wasActive = useRef(true);
  useEffect(() => {
    if (active && !wasActive.current) setStep(s => ({ i: s.i, prev: null, run: s.run + 1 }));
    wasActive.current = active;
  }, [active]);

  useEffect(() => {
    if (reduced || !active) return;
    const t = window.setTimeout(() => setStep(s => ({ i: (s.i + 1) % SLIDES.length, prev: s.i, run: s.run + 1 })), SLIDE_MS);
    return () => window.clearTimeout(t);
  }, [reduced, active, step.run]);

  // A tap skips ahead: the next slide comes in at once, and its timer and bar start over.
  const next = () => setStep(s => ({ i: (s.i + 1) % SLIDES.length, prev: reduced ? null : s.i, run: s.run + 1 }));

  const { i, prev, run } = step;
  const layer = (n: number, cls: string, key: string) => (
    <div key={key} className={`absolute inset-0 px-6 flex flex-col justify-center ${SLIDES[n].tone === 'ink' ? 'bg-ink text-paper' : 'bg-paper text-ink'} ${cls}`}>
      {SLIDES[n].body}
    </div>
  );

  return (
    <div ref={root} aria-hidden="true" style={d(200)} onClick={next}
      className={`hp-tap rise w-full max-w-md md:w-[272px] md:rounded-[28px] md:border md:border-line md:bg-surface md:p-2 ${active ? '' : 'hp-paused'}`}>
      <div className="hp-screen relative aspect-[5/4] md:aspect-[9/18] rounded-card md:rounded-[20px] overflow-hidden bg-ink border border-ink/15">
        {prev !== null && layer(prev, 'hp-out', `s${run - 1}`)}
        {layer(i, prev !== null ? 'hp-in' : '', `s${run}`)}
        {(['paper', 'ink'] as const).map(c => (
          <div key={c} className={`hp-segs absolute top-4 inset-x-4 z-10 flex gap-1 ${c === 'paper' ? 'text-paper' : 'text-ink'}`}
            style={{ opacity: (SLIDES[i].tone === 'ink') === (c === 'paper') ? 1 : 0 }}>
            {SLIDES.map((_, k) => (
              <span key={k} className="relative flex-1 h-0.5 rounded-full overflow-hidden">
                <span className="absolute inset-0 bg-current opacity-30" />
                <span key={k === i ? `r${run}` : 'still'} className={`absolute inset-0 bg-current origin-left ${k === i ? 'hp-fill' : ''}`}
                  style={k === i ? undefined : { transform: `scaleX(${k < i ? 1 : 0})` }} />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

export default HeroPhone;
