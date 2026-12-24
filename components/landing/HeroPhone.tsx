import React, { useEffect, useRef, useState } from 'react';
import { Clock, reducedMotion } from '../story/parts';
import { pastelFor } from '../story/bits';
import { SceneContext, SceneSlot } from '../story/Scene';
import type { SceneName } from '../../utils/scenes';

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
const HOURLY = [100, 80, 45, 20, 10, 8, 10, 20, 35, 40, 45, 50, 55, 50, 45, 40, 45, 50, 55, 60, 70, 80, 90, 95];

const d = (ms: number): React.CSSProperties => ({ animationDelay: `${ms}ms` });

/** Each slide's scene, as in the story. */
const SCENE: SceneName[] = ['bubbles', 'pair', 'night', 'hearts', 'flames'];

const SLIDES: React.ReactNode[] = [
  <>
    <p className="text-label opacity-65 rise" style={d(120)}>You two sent</p>
    <p className="font-semibold text-[4.25rem] w300:text-[min(4.25rem,26cqw)] leading-[0.95] tracking-[-0.045em] mt-2"><Roll text="8,289" /></p>
    <p className="mt-2 rise" style={d(420)}>messages in 2025</p>
  </>,
  <>
    <p className="text-label opacity-65 rise" style={d(120)}>Who talks more</p>
    <p className="tnum font-semibold text-[2.25rem] w300:text-[min(2.25rem,13cqw)] whitespace-nowrap leading-none tracking-[-0.04em] mt-3 rise" style={d(200)}>50% · 50%</p>
    <div className="flex gap-1 h-2 mt-6 overflow-hidden rounded-full">
      <span className="flex-1 bg-ink rounded-full hp-from-left" />
      <span className="flex-1 bg-ink/25 rounded-full hp-from-right" />
    </div>
    <p className="flex justify-between text-label mt-3 rise" style={d(700)}><span>Meera</span><span>Aarav</span></p>
  </>,
  <>
    <p className="text-label opacity-65 rise" style={d(120)}>You talk the most at</p>
    <div className="w-36 w300:w-24 md:w-44 mt-3 mx-auto rise" style={d(160)}><Clock hourly={HOURLY} peak={0} mini /></div>
  </>,
  <>
    <p className="text-label opacity-65 rise" style={d(120)}>Top emoji</p>
    <p className="text-[4rem] leading-none mt-3 pop" style={d(260)}>😂</p>
    <p className="mt-4 rise" style={d(600)}><span className="tnum font-semibold">1,653</span> times</p>
  </>,
  <>
    <p className="text-label opacity-65 rise" style={d(120)}>Longest streak</p>
    <p className="tnum font-semibold text-[4.25rem] w300:text-[min(4.25rem,26cqw)] leading-[0.95] tracking-[-0.045em] mt-2"><Roll text="25" /></p>
    <p className="mt-2 rise" style={d(420)}>days in a row</p>
  </>,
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
    <SceneContext.Provider key={key} value={{ name: SCENE[n], ...pastelFor(n) }}>
      <div className={`absolute inset-0 overflow-hidden text-ink flex flex-col pt-8 ${cls}`} style={{ background: pastelFor(n).bg, ['--s-bg' as string]: pastelFor(n).bg }}>
        <SceneSlot part="sky" />
        <div className="relative px-6 text-center">{SLIDES[n]}</div>
        <SceneSlot part="land" />
      </div>
    </SceneContext.Provider>
  );

  return (
    <div ref={root} aria-hidden="true" style={d(200)} onClick={next}
      className={`hp-tap rise w-full max-w-md md:w-[280px] md:rounded-[36px] md:bg-canvas md:p-2.5 ${active ? '' : 'hp-paused'}`}>
      <div className="hp-screen relative aspect-[5/4] w300:aspect-square [container-type:inline-size] md:aspect-[9/18] [--head:0px] [--band-top:0px] [--band-bottom:0px] [--ground:52px] md:[--ground:76px] [--k:0.6] rounded-tile overflow-hidden bg-peach">
        {prev !== null && layer(prev, 'hp-out', `s${run - 1}`)}
        {layer(i, prev !== null ? 'hp-in' : '', `s${run}`)}
        <div className="absolute top-4 inset-x-4 z-10 flex gap-1 text-ink">
          {SLIDES.map((_, k) => (
            <span key={k} className="relative flex-1 h-1 rounded-full overflow-hidden">
              <span className="absolute inset-0 bg-current opacity-25" />
              <span key={k === i ? `r${run}` : 'still'} className={`absolute inset-0 bg-current origin-left ${k === i ? 'hp-fill' : ''}`}
                style={k === i ? undefined : { transform: `scaleX(${k < i ? 1 : 0})` }} />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HeroPhone;
