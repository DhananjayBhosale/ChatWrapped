import React, { useEffect, useMemo, useRef, useState } from 'react';

export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A phone with little memory or few cores: draw fewer moving pieces. */
export const lowEnd = () => {
  if (typeof navigator === 'undefined') return false;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return (mem !== undefined && mem <= 2) || (navigator.hardwareConcurrency || 8) <= 4;
};

export const fmt = (n: number) => Math.round(n).toLocaleString('en-IN');
export const fmtHour = (h: number) => `${h % 12 || 12} ${h >= 12 ? 'PM' : 'AM'}`;
export const fmtDate = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
export const fmtDateY = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
export const plural = (n: number, one: string, many = one + 's') => `${fmt(n)} ${n === 1 ? one : many}`;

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
 * Your day as a 24-hour clock: a spoke per hour, longer = more messages. The busiest hour is in the accent
 * colour; the rest are the text colour at 30%. A hand sweeps round once and each spoke grows as it passes;
 * the busiest one lands last.
 */
export const Clock: React.FC<{ hourly: number[]; peak: number; ink: string; accent: string }> = ({ hourly, peak, ink, accent }) => {
  const max = Math.max(1, ...hourly);
  const S = 260, c = S / 2;
  const SWEEP = 850, START = 150;
  return (
    <svg viewBox={`-28 0 ${S + 56} ${S}`} className="block w-full max-w-[min(280px,34svh)] mx-auto" role="img" aria-label={`Messages by hour; busiest at ${fmtHour(peak)}`}>
      {hourly.map((n, h) => {
        const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
        const r0 = 44, r1 = 46 + (n / max) * 68;
        const isPeak = h === peak;
        return (
          <line key={h} x1={c + Math.cos(a) * r0} y1={c + Math.sin(a) * r0} x2={c + Math.cos(a) * r1} y2={c + Math.sin(a) * r1}
            stroke={isPeak ? accent : ink} strokeOpacity={isPeak ? 1 : 0.3} strokeWidth={5} strokeLinecap="round"
            className={isPeak ? 'pop' : 's-spoke'} style={{ animationDelay: `${isPeak ? START + SWEEP : START + (h / 24) * SWEEP}ms`, transformOrigin: `${c}px ${c}px` }} />
        );
      })}
      {/* The hand: one sweep, then it fades away. */}
      <g className="s-sweep" style={{ transformOrigin: `${c}px ${c}px`, animationDelay: `${START}ms` }} aria-hidden="true">
        <line x1={c} y1={c - 40} x2={c} y2={c - 116} stroke={accent} strokeWidth={1.5} strokeLinecap="round" />
      </g>
      {[['12 AM', 0], ['6 AM', 6], ['12 PM', 12], ['6 PM', 18]].map(([t, h]) => {
        const a = ((h as number) / 24) * Math.PI * 2 - Math.PI / 2;
        return <text key={t as string} x={c + Math.cos(a) * 126} y={c + Math.sin(a) * 126 + 4} textAnchor="middle" fontSize="12" fontWeight="500" fill={ink} fillOpacity={0.65} fontFamily="Onest, system-ui, sans-serif">{t}</text>;
      })}
    </svg>
  );
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** How strongly a day is drawn, from its share of the busiest day. Also used for the legend. */
export const CAL_LEVELS = [0.25, 0.45, 0.7, 1];

/**
 * The year as small month blocks: a square per day in the text colour, stronger for busier days.
 * The busiest day is a filled square in the accent colour. Months pop in one after another (a month moves as
 * one piece, never day by day); then a ring closes in on the busiest day.
 */
export const Calendar: React.FC<{ start: Date; counts: number[]; accent: string }> = ({ start, counts, accent }) => {
  const max = Math.max(1, ...counts);
  const peak = counts.indexOf(max);
  const lvl = (n: number) => (n <= 0 ? 0.1 : n < max * 0.15 ? CAL_LEVELS[0] : n < max * 0.35 ? CAL_LEVELS[1] : n < max * 0.6 ? CAL_LEVELS[2] : CAL_LEVELS[3]);
  const months = useMemo(() => {
    const out: { key: string; label: string; lead: number; days: { n: number; i: number }[] }[] = [];
    counts.forEach((n, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      let m = out[out.length - 1];
      if (!m || m.key !== key) {
        const first = new Date(d.getFullYear(), d.getMonth(), 1);
        m = { key, label: MONTHS[d.getMonth()], lead: first.getDay() + (d.getDate() - 1), days: [] };
        out.push(m);
      }
      m.days.push({ n, i });
    });
    return out;
  }, [start, counts]);
  // 3 months a row only on screens tall enough for it (height more than 19/9 of the width, e.g. up to 440x928 it is
  // 4). With 3 a row the year, the line under it and the key ran under the Share button at 440x761 to 440x800
  // (Safari on a 6.9" iPhone) and only just cleared it at 440x820.
  return (
    <div className="grid grid-cols-3 short:grid-cols-4 [@media(min-aspect-ratio:9/19)]:grid-cols-4 md:grid-cols-4 gap-x-4 gap-y-3 short:gap-y-2 w-full" role="img"
      aria-label={`Talked on ${counts.filter(n => n > 0).length} of ${counts.length} days. Busiest day: ${fmtDate(new Date(start.getFullYear(), start.getMonth(), start.getDate() + peak))}, ${fmt(max)} messages.`}>
      {months.map((m, mi) => (
        <div key={m.key} className="s-pop-soft" style={{ animationDelay: `${120 + mi * 45}ms` }}>
          <p className="text-xs font-medium leading-none mb-1.5 opacity-[0.65]">{m.label}</p>
          <div className="grid grid-cols-7 gap-[2px]">
            {Array.from({ length: m.lead }, (_, k) => <span key={`l${k}`} />)}
            {m.days.map(({ n, i }) => (
              i === peak && n > 0
                ? <span key={i} className="relative block aspect-square rounded-[1.5px]" style={{ background: accent }}>
                    <span className="s-ring absolute -inset-[3px] rounded-[3px]" style={{ border: `1.5px solid ${accent}`, animationDelay: `${300 + months.length * 45}ms` }} />
                  </span>
                : <span key={i} className="block aspect-square rounded-[1.5px]" style={{ background: 'currentColor', opacity: lvl(n) }} />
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

/**
 * Two flat pastel shapes behind a slide's text, as in the Pastel blocks look: a large circle hanging off one edge
 * and a quarter circle in a corner, in two other pastels (`shapes`). They scale in once and then drift a few pixels
 * very slowly. Without `shapes`, the old quiet shape in the text colour is drawn. Not drawn with reduced motion.
 */
export const Ambient: React.FC<{ ink: string; accent: string; variant: number; quiet?: boolean; shapes?: [string, string] }> = ({ ink, accent, variant, quiet, shapes }) => {
  // Slides with buttons or a list to read stay clear.
  if (quiet || reducedMotion()) return null;
  const v = ((variant % 4) + 4) % 4;
  const el = (key: string, style: React.CSSProperties, delay: number, dur: number, o: number) => (
    <div key={key} aria-hidden="true" className="ambient" style={{ ['--o' as string]: o, ...style, animationDelay: `${delay}ms, ${800 + delay}ms`, animationDuration: `700ms, ${dur}ms` }} />
  );
  const [c1, c2] = shapes ?? [ink, accent];
  const o = shapes ? 1 : 0.05;
  // The circle sits off the right or left edge, the quarter circle in the opposite bottom corner.
  const disc = 'min(78vmin,520px)', q = 'min(34vmin,220px)';
  const right = v % 2 === 0;
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {el('disc', { width: disc, height: disc, borderRadius: '50%', background: c1, top: v < 2 ? '18%' : '30%', [right ? 'right' : 'left']: `calc(${disc} * -0.42)` }, 0, 12000, o)}
      {el('quarter', { width: q, height: q, background: c2, bottom: '-32px', [right ? 'left' : 'right']: '-16px', borderRadius: right ? `0 ${q} 0 0` : `${q} 0 0 0` }, 120, 14000, o)}
    </div>
  );
};
