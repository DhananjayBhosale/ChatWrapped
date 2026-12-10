import React, { useEffect, useMemo, useRef, useState } from 'react';

export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const fmt = (n: number) => Math.round(n).toLocaleString('en-IN');
export const fmtHour = (h: number) => `${h % 12 || 12} ${h >= 12 ? 'PM' : 'AM'}`;
export const fmtDate = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
export const fmtDateY = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
export const plural = (n: number, one: string, many = one + 's') => `${fmt(n)} ${n === 1 ? one : many}`;

/** Digits that count up once into place. */
export const Odometer: React.FC<{ value: number; delay?: number; className?: string; suffix?: string }> = ({ value, delay = 120, className = '', suffix = '' }) => {
  const text = fmt(value);
  const [go, setGo] = useState(reducedMotion());
  useEffect(() => {
    if (go) return;
    const t = setTimeout(() => setGo(true), delay);
    return () => clearTimeout(t);
  }, [delay, go]);
  let digit = 0;
  return (
    <span className={`inline-flex ${className}`}>
      <span className="sr-only">{text}{suffix}</span>
      {[...text].map((ch, i) => {
        if (!/\d/.test(ch)) return <span key={i} aria-hidden="true">{ch}</span>;
        const d = Number(ch);
        const k = digit++;
        return (
          <span key={i} className="odo" aria-hidden="true">
            <b>{d}</b>
            <span style={{ transform: `translateY(-${go ? d : 0}em)`, transitionDelay: `${Math.min(k, 4) * 40}ms` }}>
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
 * colour; the rest are the text colour at 30%.
 */
export const Clock: React.FC<{ hourly: number[]; peak: number; ink: string; accent: string }> = ({ hourly, peak, ink, accent }) => {
  const max = Math.max(1, ...hourly);
  const S = 260, c = S / 2;
  return (
    <svg viewBox={`-28 0 ${S + 56} ${S}`} className="block w-full max-w-[min(280px,34svh)] mx-auto" role="img" aria-label={`Messages by hour; busiest at ${fmtHour(peak)}`}>
      {hourly.map((n, h) => {
        const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
        const r0 = 44, r1 = 46 + (n / max) * 68;
        const isPeak = h === peak;
        return (
          <line key={h} x1={c + Math.cos(a) * r0} y1={c + Math.sin(a) * r0} x2={c + Math.cos(a) * r1} y2={c + Math.sin(a) * r1}
            stroke={isPeak ? accent : ink} strokeOpacity={isPeak ? 1 : 0.3} strokeWidth={5} strokeLinecap="round"
            className="fade-in" style={{ animationDelay: `${60 + h * 12}ms` }} />
        );
      })}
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
 * The busiest day is a filled square in the accent colour.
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
  return (
    <div className="grid grid-cols-3 short:grid-cols-4 gap-x-4 gap-y-3 short:gap-y-2 w-full" role="img"
      aria-label={`Talked on ${counts.filter(n => n > 0).length} of ${counts.length} days. Busiest day: ${fmtDate(new Date(start.getFullYear(), start.getMonth(), start.getDate() + peak))}, ${fmt(max)} messages.`}>
      {months.map((m, mi) => (
        <div key={m.key} className="rise" style={{ animationDelay: `${60 + mi * 30}ms` }}>
          <p className="text-xs font-medium leading-none mb-1.5 opacity-[0.65]">{m.label}</p>
          <div className="grid grid-cols-7 gap-[2px]">
            {Array.from({ length: m.lead }, (_, k) => <span key={`l${k}`} />)}
            {m.days.map(({ n, i }) => (
              <span key={i} className="block aspect-square rounded-[1.5px]" style={i === peak && n > 0 ? { background: accent } : { background: 'currentColor', opacity: lvl(n) }} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

/** Fades and rises into place once. Delays stay small: a slide is fully there within about half a second. */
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
