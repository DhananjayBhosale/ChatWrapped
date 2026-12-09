import React, { useEffect, useMemo, useRef, useState } from 'react';

export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const fmt = (n: number) => Math.round(n).toLocaleString('en-IN');
export const fmtHour = (h: number) => `${h % 12 || 12} ${h >= 12 ? 'PM' : 'AM'}`;
export const fmtDate = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
export const fmtDateY = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
export const plural = (n: number, one: string, many = one + 's') => `${fmt(n)} ${n === 1 ? one : many}`;

/** Digits that roll into place like a meter. */
export const Odometer: React.FC<{ value: number; delay?: number; className?: string }> = ({ value, delay = 250, className = '' }) => {
  const text = fmt(value);
  const [go, setGo] = useState(reducedMotion());
  useEffect(() => {
    if (go) return;
    const t = setTimeout(() => setGo(true), delay);
    return () => clearTimeout(t);
  }, [delay, go]);
  let digit = 0;
  return (
    <span className={`tnum inline-flex ${className}`}>
      <span className="sr-only">{text}</span>
      {[...text].map((ch, i) => {
        if (!/\d/.test(ch)) return <span key={i} aria-hidden="true">{ch}</span>;
        const d = Number(ch);
        const k = digit++;
        return (
          <span key={i} className="odo" aria-hidden="true">
            <span style={{ transform: `translateY(-${go ? d : 0}em)`, transitionDelay: `${k * 70}ms` }}>
              {Array.from({ length: 10 }, (_, n) => <i key={n}>{n}</i>)}
            </span>
          </span>
        );
      })}
    </span>
  );
};

/** Flat shapes in the slide's accent colour. Purely decorative. */
export const Shapes: React.FC<{ accent: string; variant: number }> = ({ accent, variant }) => {
  const v = variant % 4;
  const s = (style: React.CSSProperties, cls: string, r = 0, delay = 0) => (
    <div aria-hidden="true" className={`absolute shape ${cls}`} style={{ background: accent, ['--r' as string]: `${r}deg`, animationDelay: `${delay}ms, ${800 + delay}ms`, ...style }} />
  );
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {v === 0 && <>{s({ width: '62vmin', height: '62vmin', right: '-18vmin', top: '-14vmin' }, 'rounded-full')}{s({ width: '34vmin', height: '34vmin', left: '-10vmin', bottom: '-8vmin' }, 'rounded-[18%]', -20, 120)}</>}
      {v === 1 && <>{s({ width: '48vmin', height: '48vmin', left: '-14vmin', top: '8vh' }, 'rounded-[22%]', 18)}{s({ width: '40vmin', height: '40vmin', right: '-12vmin', bottom: '-10vmin' }, 'rounded-full', 0, 120)}</>}
      {v === 2 && <>{s({ width: '70vmin', height: '35vmin', right: '-20vmin', bottom: '-4vmin', borderRadius: '35vmin 35vmin 0 0' }, '', 0)}{s({ width: '20vmin', height: '20vmin', left: '8vmin', top: '12vh' }, 'rounded-full', 0, 120)}</>}
      {v === 3 && <>{s({ width: '56vmin', height: '56vmin', right: '-20vmin', top: '18vh', background: 'transparent', border: `9vmin solid ${accent}` }, 'rounded-full')}{s({ width: '26vmin', height: '26vmin', left: '-6vmin', bottom: '14vh' }, 'rounded-[20%]', 30, 120)}</>}
    </div>
  );
};

/** A few chat-bubble outlines drifting in the background. */
export const Bubbles: React.FC<{ ink: string }> = ({ ink }) => {
  const items = useMemo(() => [
    { l: '8%', t: '22%', w: 46, d: 0 }, { l: '78%', t: '34%', w: 34, d: -2 }, { l: '14%', t: '70%', w: 56, d: -4 }, { l: '70%', t: '78%', w: 30, d: -1 },
  ], []);
  return (
    <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
      {items.map((b, i) => (
        <div key={i} className="absolute" style={{
          left: b.l, top: b.t, width: b.w, height: b.w * 0.72, border: `2px solid ${ink}`, opacity: 0.14,
          borderRadius: '40% 40% 40% 8%', animation: `drift ${8 + i}s ease-in-out ${b.d}s infinite`,
        }} />
      ))}
    </div>
  );
};

/** Your day as a 24-hour clock: a spoke per hour, longer = more messages. */
export const Clock: React.FC<{ hourly: number[]; peak: number; ink: string; accent: string }> = ({ hourly, peak, ink, accent }) => {
  const max = Math.max(1, ...hourly);
  const S = 260, c = S / 2;
  return (
    <svg viewBox={`-28 0 ${S + 56} ${S}`} className="w-full max-w-[300px] mx-auto" role="img" aria-label={`Messages by hour; busiest at ${fmtHour(peak)}`}>
      <circle cx={c} cy={c} r={34} fill={ink} />
      <text x={c} y={c + 6} textAnchor="middle" fontSize="17" fontWeight="800" fill={accent} fontFamily="Bricolage Grotesque, sans-serif">{fmtHour(peak)}</text>
      {hourly.map((n, h) => {
        const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
        const r0 = 42, r1 = 42 + (n / max) * 72;
        return (
          <line key={h} x1={c + Math.cos(a) * r0} y1={c + Math.sin(a) * r0} x2={c + Math.cos(a) * r1} y2={c + Math.sin(a) * r1}
            stroke={h === peak ? accent : ink} strokeOpacity={h === peak ? 1 : 0.85} strokeWidth={9} strokeLinecap="round"
            className="pop" style={{ animationDelay: `${200 + h * 25}ms`, transformOrigin: `${c}px ${c}px` }} />
        );
      })}
      {[['12 AM', 0], ['6 AM', 6], ['12 PM', 12], ['6 PM', 18]].map(([t, h]) => {
        const a = ((h as number) / 24) * Math.PI * 2 - Math.PI / 2;
        return <text key={t as string} x={c + Math.cos(a) * 124} y={c + Math.sin(a) * 124 + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill={ink}>{t}</text>;
      })}
    </svg>
  );
};

/** A square per day, brighter for busier days. */
export const Calendar: React.FC<{ start: Date; counts: number[]; color: string; empty: string }> = ({ start, counts, color, empty }) => {
  const max = Math.max(1, ...counts);
  const lead = start.getDay();
  const cells = [...Array(lead).fill(-1), ...counts];
  const weeks = Math.ceil(cells.length / 7);
  const lvl = (n: number) => (n <= 0 ? 0 : n < max * 0.15 ? 0.3 : n < max * 0.35 ? 0.5 : n < max * 0.6 ? 0.75 : 1);
  return (
    <div className="grid gap-[2px] w-full" style={{ gridTemplateColumns: `repeat(${weeks}, 1fr)`, gridTemplateRows: 'repeat(7, auto)', gridAutoFlow: 'column' }}
      role="img" aria-label={`Talked on ${counts.filter(n => n > 0).length} of ${counts.length} days`}>
      {cells.map((n, i) => (
        <span key={i} className="block aspect-square rounded-[2px]" style={{
          background: n < 0 ? 'transparent' : n === 0 ? empty : color, opacity: n > 0 ? lvl(n) : 1,
        }} />
      ))}
    </div>
  );
};

/** One short burst of an emoji (the chat's favourite) when the summary lands. */
export const EmojiBurst: React.FC<{ emoji: string }> = ({ emoji }) => {
  const bits = useMemo(() => Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    const r = 120 + (i % 3) * 60;
    return { x: `${Math.cos(a) * r}px`, y: `${Math.sin(a) * r - 40}px`, rot: `${(i % 2 ? 1 : -1) * (20 + i * 7)}deg`, d: (i % 4) * 40 };
  }), []);
  if (reducedMotion()) return null;
  return (
    <div className="absolute left-1/2 top-[38%] pointer-events-none" aria-hidden="true">
      {bits.map((b, i) => (
        <span key={i} className="absolute text-4xl" style={{
          ['--x' as string]: b.x, ['--y' as string]: b.y, ['--rot' as string]: b.rot,
          animation: `burst 1.3s var(--ease-out) ${300 + b.d}ms both`,
        }}>{emoji}</span>
      ))}
    </div>
  );
};

/** A tilted sticker with a one-liner. */
export const Sticker: React.FC<{ children: React.ReactNode; delay?: number; tilt?: number }> = ({ children, delay = 500, tilt = -3 }) => (
  <div className="rise inline-block mt-6" style={{ animationDelay: `${delay}ms` }}>
    <div className="bg-white text-ink border-[2.5px] border-ink rounded-2xl px-4 py-2 text-lg font-semibold shadow-[4px_4px_0_#141414]" style={{ transform: `rotate(${tilt}deg)` }}>
      {children}
    </div>
  </div>
);

export const Rise: React.FC<{ children: React.ReactNode; delay?: number; className?: string; as?: 'div' | 'p' | 'h2' }> = ({ children, delay = 0, className = '', as = 'div' }) =>
  React.createElement(as, { className: `rise ${className}`, style: { animationDelay: `${delay}ms` } }, children);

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
