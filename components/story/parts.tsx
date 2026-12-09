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

/** Digits that roll into place like a meter. */
export const Odometer: React.FC<{ value: number; delay?: number; className?: string; suffix?: string }> = ({ value, delay = 250, className = '', suffix = '' }) => {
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
      <span className="sr-only">{text}{suffix}</span>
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
      {suffix && <span aria-hidden="true">{suffix}</span>}
    </span>
  );
};

/**
 * Your day as a 24-hour clock: a spoke per hour, longer = more messages.
 * A hand sweeps round once and each spoke grows as the hand passes; the busiest one lands last.
 */
export const Clock: React.FC<{ hourly: number[]; peak: number; ink: string; accent: string }> = ({ hourly, peak, ink, accent }) => {
  const max = Math.max(1, ...hourly);
  const S = 260, c = S / 2;
  const SWEEP = 850, START = 150;
  return (
    <svg viewBox={`-28 0 ${S + 56} ${S}`} className="w-full max-w-[min(300px,36svh)] mx-auto block" role="img" aria-label={`Messages by hour; busiest at ${fmtHour(peak)}`}>
      <circle cx={c} cy={c} r={34} fill="#ffffff" fillOpacity={0.75} />
      {hourly.map((n, h) => {
        const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
        const r0 = 42, r1 = 42 + (n / max) * 72;
        const isPeak = h === peak;
        return (
          <line key={h} x1={c + Math.cos(a) * r0} y1={c + Math.sin(a) * r0} x2={c + Math.cos(a) * r1} y2={c + Math.sin(a) * r1}
            stroke={isPeak ? accent : ink} strokeOpacity={isPeak ? 1 : 0.3} strokeWidth={9} strokeLinecap="round"
            className={isPeak ? 'pop' : 'spoke'} style={{ animationDelay: `${isPeak ? START + SWEEP : START + (h / 24) * SWEEP}ms`, transformOrigin: `${c}px ${c}px` }} />
        );
      })}
      {/* The hand: one sweep, then it fades away. */}
      <g className="sweep" style={{ transformOrigin: `${c}px ${c}px`, animationDuration: `${SWEEP}ms`, animationDelay: `${START}ms` }} aria-hidden="true">
        <line x1={c} y1={c} x2={c} y2={c - 118} stroke={accent} strokeWidth={4} strokeLinecap="round" />
      </g>
      {[['12 AM', 0], ['6 AM', 6], ['12 PM', 12], ['6 PM', 18]].map(([t, h]) => {
        const a = ((h as number) / 24) * Math.PI * 2 - Math.PI / 2;
        return <text key={t as string} x={c + Math.cos(a) * 124} y={c + Math.sin(a) * 124 + 4} textAnchor="middle" fontSize="13" fontWeight="600" fill={ink} fillOpacity={0.75}>{t}</text>;
      })}
    </svg>
  );
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * The year as small month blocks (a square per day, brighter for busier days). Months pop in from January
 * to December; the busiest day gets a ring.
 */
export const Calendar: React.FC<{ start: Date; counts: number[]; color: string; empty: string; ring: string }> = ({ start, counts, color, empty, ring }) => {
  const max = Math.max(1, ...counts);
  const peak = counts.indexOf(max);
  const lvl = (n: number) => (n <= 0 ? 0 : n < max * 0.15 ? 0.3 : n < max * 0.35 ? 0.5 : n < max * 0.6 ? 0.75 : 1);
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
  return (
    <div className="grid grid-cols-3 short:grid-cols-4 gap-x-3 gap-y-2 w-full" role="img"
      aria-label={`Talked on ${counts.filter(n => n > 0).length} of ${counts.length} days. Busiest day: ${fmtDate(new Date(start.getFullYear(), start.getMonth(), start.getDate() + peak))}, ${fmt(max)} messages.`}>
      {months.map((m, mi) => (
        <div key={m.key} className="pop-soft" style={{ animationDelay: `${250 + mi * 45}ms` }}>
          <p className="text-xs font-bold leading-none mb-1 opacity-80">{m.label}</p>
          <div className="grid grid-cols-7 gap-[2px]">
            {Array.from({ length: m.lead }, (_, k) => <span key={`l${k}`} />)}
            {m.days.map(({ n, i }) => (
              <span key={i} className="relative block aspect-square rounded-[2px]" style={{ background: n === 0 ? empty : color, opacity: n > 0 ? lvl(n) : 1 }}>
                {i === peak && <span className="absolute -inset-[3px] rounded-full border-2 ring-in" style={{ borderColor: ring, animationDelay: `${250 + months.length * 45 + 250}ms` }} />}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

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
