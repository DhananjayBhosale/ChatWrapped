import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CAL_COLORS, calLevels, calMonths } from '../../utils/calendar';
import { DIAL, MOON, SUN_RAYS, isNight, reach, slot } from '../../utils/dial';

export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A phone with little memory or few cores: draw fewer moving pieces. */
export const lowEnd = () => {
  if (typeof navigator === 'undefined') return false;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return (mem !== undefined && mem <= 2) || (navigator.hardwareConcurrency || 8) <= 4;
};

/** Keeps a number and its unit, or a date and a time, together: a line never breaks inside "7:51 pm", "9 Jan 2026" or "43 times". */
export const nb = (s: string) => s.replace(/[ \u202f]/g, '\u00a0');
export const fmt = (n: number) => Math.round(n).toLocaleString('en-IN');
export const fmtHour = (h: number) => nb(`${h % 12 || 12} ${h >= 12 ? 'PM' : 'AM'}`);
export const fmtDate = (d: Date) => nb(d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }));
export const fmtDateY = (d: Date) => nb(d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }));
export const fmtTime = (d: Date) => nb(d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }));
export const plural = (n: number, one: string, many = one + 's') => `${fmt(n)} ${n === 1 ? one : many}`;
/** The same in one piece, for a slide or a heading: "43 times" never ends one line and starts the next. */
export const plural1 = (n: number, one: string, many?: string) => nb(plural(n, one, many));

/** True once `value` has been different from what it was when the screen opened: a change by the user, not an arrival. */
export const useChanged = (value: unknown) => {
  const [first] = useState(value);
  const [changed, setChanged] = useState(false);
  if (!changed && value !== first) setChanged(true);
  return changed;
};

/**
 * Digits that roll into place like a meter: 750 ms, each digit 70 ms after the one before. When the value changes
 * later, each digit rolls on to its new place (400 ms). settled: the first value is simply there, only a change rolls.
 */
export const Odometer: React.FC<{ value: number; delay?: number; className?: string; suffix?: string; settled?: boolean }> = ({ value, delay = 250, className = '', suffix = '', settled = false }) => {
  const text = fmt(value);
  const [go, setGo] = useState(() => settled || reducedMotion());
  const changed = useChanged(value);
  useEffect(() => {
    if (go) return;
    const t = setTimeout(() => setGo(true), delay);
    return () => clearTimeout(t);
  }, [delay, go]);
  let digit = 0;
  return (
    <span className={`inline-flex ${changed ? 'odo-change' : ''} ${className}`}>
      <span className="sr-only">{text}{suffix}</span>
      {[...text].map((ch, i) => {
        // Counted from the right, so the units stay the units when a number gets longer or shorter.
        const key = text.length - i;
        if (!/\d/.test(ch)) return <span key={key} aria-hidden="true">{ch}</span>;
        const d = Number(ch);
        const k = digit++;
        return (
          <span key={key} className="odo" aria-hidden="true">
            <b>{d}</b>
            <span style={{ transform: `translateY(-${go ? d : 0}em)`, ['--k' as string]: Math.min(k, 5) }}>
              {Array.from({ length: 10 }, (_, n) => <i key={n}>{n}</i>)}
            </span>
          </span>
        );
      })}
      {suffix && <span aria-hidden="true">{suffix}</span>}
    </span>
  );
};

/**
 * Your day as a 24-hour dial. The middle says the busiest hour, in ink, with a moon or a sun; its bar grows out of the
 * middle like the hand of a clock. The other 23 hours are bars in the text colour at 30%, each in its own slot, so an
 * empty hour is seen too. The hand sweeps round once and each bar grows as it passes; the busiest one lands last.
 */
export const Clock: React.FC<{ hourly: number[]; peak: number; /** Only the dial, without the hours around it: for a very small one. */ mini?: boolean }> = ({ hourly, peak, mini }) => {
  const max = Math.max(1, ...hourly);
  const SWEEP = 850, START = 150;
  return (
    <svg viewBox={mini ? '-162 -162 324 324' : '-214 -190 428 380'} className="block w-full max-h-[min(calc(100svh-19rem),23.5rem)] md:max-h-[min(calc(100svh-26rem),23.5rem)]" role="img" aria-label={`Messages by hour; busiest at ${fmtHour(peak)}`} fontFamily="Onest, system-ui, sans-serif" fill="currentColor">
      {hourly.map((_, h) => <path key={h} d={slot(h, DIAL.from, DIAL.to)} opacity={0.08} />)}
      {hourly.map((n, h) => h !== peak && n > 0 && (
        <path key={h} d={slot(h, DIAL.from, reach(n, max))} opacity={0.32} className="s-spoke" style={{ animationDelay: `${START + (h / 24) * SWEEP}ms` }} />
      ))}
      <path d={slot(peak, DIAL.hub - 6, DIAL.to)} className="s-peak" style={{ animationDelay: `${START + SWEEP - 100}ms` }} />
      {/* The hand: one sweep, then it fades away. */}
      <path d={`M0 -${DIAL.hub}V-${DIAL.to}`} className="s-sweep" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" style={{ transformOrigin: '0 0', animationDelay: `${START}ms` }} aria-hidden="true" />
      <circle r={DIAL.hub} />
      <g style={{ color: 'var(--s-bg)' }} fill="currentColor" textAnchor="middle">
        <g transform="translate(0 -44) scale(1.5)">{isNight(peak) ? <path d={MOON} /> : <><circle r={5.6} /><path d={SUN_RAYS} stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" /></>}</g>
        <text y={27} fontSize={57} fontWeight={600} letterSpacing="-0.045em">{fmtHour(peak)}</text>
      </g>
      {!mini && ([[0, 0, -171, 'middle'], [6, 170, 6, 'start'], [12, 0, 183, 'middle'], [18, -170, 6, 'end']] as const).map(([h, x, y, anchor]) => (
        <text key={h} x={x} y={y} textAnchor={anchor} fontSize={16} fontWeight={500} opacity={0.75}>{fmtHour(h)}</text>
      ))}
    </svg>
  );
};

/**
 * The year as twelve small months in greens, on a paper card: a square per day, darker for a busier day. The busiest day has
 * an ink ring. Months pop in one after another (a month moves as one piece, never day by day); then the ring closes in.
 */
export const Calendar: React.FC<{ start: Date; counts: number[] }> = ({ start, counts }) => {
  const max = Math.max(1, ...counts);
  const peak = counts.indexOf(max);
  const levels = useMemo(() => calLevels(counts), [counts]);
  const months = useMemo(() => calMonths(start, counts.length), [start, counts]);
  // 3 months a row only on screens tall enough for it (height more than 19/9 of the width, e.g. up to 440x928 it is
  // 4). With 3 a row the year, the line under it and the key ran under the Share button at 440x761 to 440x800
  // (Safari on a 6.9" iPhone) and only just cleared it at 440x820.
  return (
    <div className="grid grid-cols-3 short:grid-cols-4 [@media(min-aspect-ratio:9/19)]:grid-cols-4 md:grid-cols-4 gap-x-4 short:gap-x-3 gap-y-3 short:gap-y-2 w-full" role="img"
      aria-label={`Talked on ${counts.filter(n => n > 0).length} of ${counts.length} days. Busiest day: ${fmtDate(new Date(start.getFullYear(), start.getMonth(), start.getDate() + peak))}, ${fmt(max)} messages.`}>
      {months.map((m, mi) => (
        <div key={m.key} className="s-pop-soft" style={{ animationDelay: `${120 + mi * 45}ms` }}>
          <p className="text-xs font-medium leading-none mb-1.5 opacity-[0.75]">{m.label}</p>
          <div className="grid grid-cols-7 gap-[2px]">
            {Array.from({ length: m.lead }, (_, k) => <span key={`l${k}`} />)}
            {m.days.map(i => (
              <span key={i} className={`relative block aspect-square rounded-[2px] ${i === peak && counts[i] > 0 ? 'z-10 shadow-[0_0_0_2.5px_#fbf7f0]' : ''}`} style={{ background: CAL_COLORS[levels[i]] }}>
                {/* A paper gap, then an ink ring: the busiest day stands out from the days next to it, and its own green stays as it is. */}
                {i === peak && counts[i] > 0 && <span className="s-ring absolute -inset-[4.5px] rounded-[6px] border-[2.5px] border-ink" style={{ animationDelay: `${300 + months.length * 45}ms` }} />}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

/** Fades and rises into place once. Delays step by 60–90 ms so a slide builds piece by piece. */
export const Rise: React.FC<{ children: React.ReactNode; delay?: number; className?: string; style?: React.CSSProperties; as?: 'div' | 'p' | 'h2' }> = ({ children, delay = 0, className = '', style, as = 'div' }) =>
  React.createElement(as, { className: `rise ${className}`, style: { ...style, animationDelay: `${delay}ms` } }, children);

/** Counts network requests made since a moment: proof that nothing is being sent. */
export const useRequestCount = (since: number) => {
  const [n, setN] = useState(0);
  const seen = useRef(0);
  useEffect(() => {
    if (!('PerformanceObserver' in window)) return;
    const count = () => {
      const list = performance.getEntriesByType('resource').filter(e => performance.timeOrigin + e.startTime > since && !/^(data|blob):/.test(e.name));
      if (list.length !== seen.current) { seen.current = list.length; setN(list.length); }
    };
    count();
    const obs = new PerformanceObserver(count);
    try { obs.observe({ type: 'resource', buffered: true }); } catch { /* old browsers */ }
    return () => obs.disconnect();
  }, [since]);
  return n;
};

/**
 * One short burst when the summary lands: small dots and squares in the accent and the text colour, and a few
 * of the chat's top emoji. Once, 1.2 s; fewer pieces on a low-end phone; not drawn with reduced motion.
 */
export const Burst: React.FC<{ emoji?: string; accent: string; delay?: number }> = ({ emoji, accent, delay = 1450 }) => {
  if (reducedMotion()) return null;
  const n = lowEnd() ? 10 : 16;
  return (
    <div className="absolute left-1/2 top-[34%] pointer-events-none" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + 0.3;
        const r = 110 + (i % 3) * 55;
        const style = { ['--x' as string]: `${Math.round(Math.cos(a) * r)}px`, ['--y' as string]: `${Math.round(Math.sin(a) * r - 30)}px`, animationDelay: `${delay + (i % 4) * 40}ms` } as React.CSSProperties;
        if (emoji && i % 4 === 0) return <span key={i} className="s-burst text-2xl leading-none" style={style}>{emoji}</span>;
        const sz = 6 + (i % 3) * 3;
        return <span key={i} className={`s-burst ${i % 2 ? 'rounded-full' : 'rounded-[2px]'}`} style={{ ...style, width: sz, height: sz, background: i % 3 === 0 ? 'currentColor' : accent }} />;
      })}
    </div>
  );
};
