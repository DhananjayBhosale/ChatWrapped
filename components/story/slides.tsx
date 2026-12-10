import React from 'react';
import type { Analysis, MediaKind } from '../../types';
import type { CardSpec } from '../../utils/card';
import { formatDuration } from '../../utils/analyze';
import { Calendar, Clock, EmojiBurst, Odometer, Rise, Sticker, fmt, fmtDate, fmtDateY, fmtHour, plural } from './parts';

export interface Slide {
  id: string;
  bg: string;
  ink: string;
  accent: string;
  /** How long it stays before moving on by itself (ms). */
  duration: number;
  /** Has buttons or a list to read: does not move on by itself. */
  interactive?: boolean;
  /** A small buzz on Android: true at 420 ms, or a time in ms (when the sticker lands). */
  haptic?: boolean | number;
  /** A headline slide: arrives with a colour wipe instead of the push. */
  wipe?: boolean;
  render: () => React.ReactNode;
  /** The share image. nm() hides names when the user asks; hidden says whether it does. */
  card?: (nm: (n: string) => string, hidden: boolean) => CardSpec;
}

export interface SlideCtx {
  a: Analysis;
  chatName: string;
  yearLabel: string;
  isSample: boolean;
  badge: React.ReactNode;
  end: React.ReactNode;
}

const C = { ink: '#141414', cream: '#f6f1e7', tomato: '#ff5a36', sun: '#ffd84d', cobalt: '#2f5bff', mint: '#2ee6a6', lilac: '#b9a2ff', bubble: '#ff8ac0', ghost: '#e7e3f1', white: '#ffffff' };

/** Keeps "1 d 17 h" and "50% · 50%" together on one line. */
const nb = (s: string) => s.replace(/ /g, ' ');

const DAYS = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
const DAYS_HI = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MEDIA_LABEL: Record<MediaKind, [string, string]> = {
  photo: ['photo', '📷'], video: ['video', '🎬'], voice: ['voice note', '🎙️'], sticker: ['sticker', '🐸'], gif: ['GIF', '🌀'],
  document: ['document', '📄'], contact: ['contact', '👤'], location: ['location', '📍'], media: ['photo or video', '🖼️'],
};

const Kicker: React.FC<{ children: React.ReactNode; delay?: number }> = ({ children, delay = 80 }) => (
  <Rise as="p" delay={delay} className="font-display font-bold text-[clamp(1.15rem,min(5.5cqw,3.4svh),1.6rem)] leading-tight">{children}</Rise>
);
const Big: React.FC<{ children: React.ReactNode; delay?: number; size?: string; className?: string }> = ({ children, delay = 180, size = 'text-[clamp(3.2rem,min(23cqw,13svh),8.5rem)]', className = '' }) => (
  <Rise delay={delay} className={`font-display font-extrabold ${size} leading-[0.92] tracking-[-0.04em] my-2 break-words ${className}`}>{children}</Rise>
);
const Sub: React.FC<{ children: React.ReactNode; delay?: number }> = ({ children, delay = 320 }) => (
  <Rise as="p" delay={delay} className="text-[clamp(1rem,min(4.6cqw,2.9svh),1.3rem)] font-semibold leading-snug">{children}</Rise>
);
/** A slide's text column. It stays between the free bands at the top and bottom (see --band-top in index.css). */
const Body: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`relative flex-1 flex flex-col justify-center px-7 tiny:px-6 pt-[var(--band-top)] pb-[var(--band-bottom)] ${className}`}>{children}</div>
);
const Row: React.FC<{ name: string; value: string; pct: number; color: string; delay: number; track: string }> = ({ name, value, pct, color, delay, track }) => (
  <Rise delay={delay} className="mb-3 short:mb-2">
    <div className="flex justify-between items-baseline gap-3 font-semibold text-lg short:text-base">
      <span className="truncate">{name}</span><span className="font-display font-extrabold tnum shrink-0">{value}</span>
    </div>
    <div className="h-3 short:h-2.5 rounded-full overflow-hidden" style={{ background: track }}>
      <div className="h-full rounded-full origin-left" style={{ width: `${Math.max(3, pct)}%`, background: color, animation: `fill 0.9s var(--ease-out) ${delay + 150}ms both` }} />
    </div>
  </Rise>
);

/** Who talks more, as a tug of war: one bar that starts at 50/50 and slides to the real split. */
const TugOfWar: React.FC<{ left: { name: string; messages: number; pct: number }; right: { name: string; messages: number; pct: number } }> = ({ left, right }) => {
  const to = left.pct / 100;
  // One pull past the real split and back; at least 4 points, so even 50/50 gets a tug.
  const over = Math.min(0.97, Math.max(0.03, to + (to >= 0.5 ? 1 : -1) * Math.max(0.04, Math.abs(to - 0.5) * 0.14)));
  const vars = { ['--to' as string]: to, ['--over' as string]: over } as React.CSSProperties;
  return (
    <div className="mt-6 short:mt-4">
      <div className="flex justify-between items-end font-display font-extrabold text-[clamp(3rem,min(17cqw,9svh),5.5rem)] leading-none tracking-tight tnum">
        <Rise delay={150}>{left.pct}%</Rise>
        <Rise delay={200}>{right.pct}%</Rise>
      </div>
      <div className="relative mt-3 h-16 short:h-12 rounded-2xl overflow-hidden border-[3px] border-ink" style={{ background: C.cobalt }} aria-hidden="true">
        <div className="absolute inset-0 tug-fill" style={{ ...vars, background: C.ink }} />
        <div className="absolute inset-0 tug-line" style={vars}><div className="absolute left-0 -ml-[3px] top-0 bottom-0 w-[6px] bg-white" /></div>
      </div>
      <div className="flex justify-between gap-4 mt-2">
        <div className="min-w-0"><p className="font-bold text-lg truncate">{left.name}</p><p className="text-sm font-semibold opacity-75 tnum">{fmt(left.messages)} messages</p></div>
        <div className="min-w-0 text-right"><p className="font-bold text-lg truncate">{right.name}</p><p className="text-sm font-semibold opacity-75 tnum">{fmt(right.messages)} messages</p></div>
      </div>
    </div>
  );
};

/** Two WhatsApp ticks: grey (delivered), then blue (read). */
const Ticks: React.FC = () => {
  const path = 'M1 7.5l3.2 3.2L11 3.5M7.2 10.7L14 3.5';
  return (
    <span className="relative inline-block w-[1.5em] h-[1.05em] align-[-0.15em]" aria-hidden="true">
      <svg viewBox="0 0 15 13" className="absolute inset-0 w-full h-full" fill="none" stroke="#8a8a8a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>
      <svg viewBox="0 0 15 13" className="absolute inset-0 w-full h-full ticks-blue" fill="none" stroke="#1d9bf0" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>
    </span>
  );
};

/** Rapid fire: a burst of small bubbles in the two (or top two) people's colours. */
const BubbleBurst: React.FC<{ n: number; colors: [string, string] }> = ({ n, colors }) => (
  <div className="absolute inset-x-7 top-[var(--band-top)] h-[30svh] pointer-events-none clear-up" aria-hidden="true">
    {Array.from({ length: Math.min(10, n) }, (_, i) => {
      const left = i % 2 === 0;
      return (
        <span key={i} className="absolute pop block h-7 rounded-2xl border-2 border-ink" style={{
          background: colors[i % 2], width: `${3.5 + ((i * 7) % 5)}rem`, top: `${i * 9}%`,
          [left ? 'left' : 'right']: `${(i * 13) % 18}%`, borderRadius: left ? '1rem 1rem 1rem 0.25rem' : '1rem 1rem 0.25rem 1rem',
          animationDelay: `${80 + i * 45}ms`,
        }} />
      );
    })}
  </div>
);

const pick = <T,>(n: number, tiers: [number, T][], last: T) => { for (const [lim, v] of tiers) if (n < lim) return v; return last; };

export const buildSlides = (ctx: SlideCtx): Slide[] => {
  const { a, chatName, yearLabel } = ctx;
  const title = `ChatWrapped ${yearLabel}`;
  const top = a.users.slice(0, a.isGroup ? 5 : 2);
  const [u1, u2] = a.users;
  // A chat with yourself, or a year when only one of the two wrote.
  const solo = !a.isGroup && !u2;
  const we = a.isGroup ? 'This group' : solo ? 'This chat' : 'You two';
  const slides: Slide[] = [];
  const add = (s: Omit<Slide, 'duration'> & { duration?: number }) => slides.push({ duration: 7000, ...s });

  // ---- Intro
  add({
    id: 'intro', bg: C.ink, ink: C.cream, accent: C.tomato, duration: 5000,
    render: () => (
      <Body>
        <Kicker>{ctx.isSample ? 'Sample chat · ' : ''}{chatName}</Kicker>
        <Big delay={160} size="text-[clamp(2.8rem,min(18cqw,10svh),5.6rem)]">Chat<br />Wrapped<br /><span style={{ color: C.sun }}>{yearLabel}</span></Big>
        <Sub>Honest stats. Zero fluff. Made on your phone.</Sub>
        <Rise delay={500} className="mt-6 short:mt-4">{ctx.badge}</Rise>
        <Rise as="p" delay={700} className="mt-6 short:mt-4 text-sm font-semibold opacity-70">Tap the right side for next, left to go back. Hold, or press P, to pause.</Rise>
      </Body>
    ),
  });

  // ---- First message
  if (a.firstMessage && a.year !== null) {
    const f = a.firstMessage;
    add({
      id: 'first', bg: C.cream, ink: C.ink, accent: C.lilac,
      render: () => (
        <Body>
          <Kicker>The first thing said in {yearLabel}</Kicker>
          <div className="mt-5 self-start max-w-[92%] grid">
            {/* Someone is typing… then the first message pops in where the dots were. */}
            <div className="[grid-area:1/1] self-start w-fit bg-white border-[2.5px] border-ink rounded-3xl rounded-bl-md px-5 py-4 shadow-[5px_5px_0_#141414] typing-out" aria-hidden="true">
              <span className="dots flex gap-1.5"><i className="block w-2.5 h-2.5 rounded-full bg-ink" /><i className="block w-2.5 h-2.5 rounded-full bg-ink" /><i className="block w-2.5 h-2.5 rounded-full bg-ink" /></span>
            </div>
            <div className="[grid-area:1/1] bg-white border-[2.5px] border-ink rounded-3xl rounded-bl-md px-5 py-4 text-xl font-semibold shadow-[5px_5px_0_#141414] break-words line-clamp-6 pop" style={{ animationDelay: '650ms' }}>
              {f.content.length > 160 ? f.content.slice(0, 157) + '…' : f.content}
            </div>
          </div>
          <Sub delay={900}>— {f.sender}, {fmtDateY(f.date)}, {f.date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</Sub>
        </Body>
      ),
    });
  }

  // ---- Total
  const spanDays = Math.max(1, Math.round((a.dateRange.end.getTime() - a.dateRange.start.getTime()) / 86_400_000) + 1);
  const daily = a.total / spanDays;
  const totalQuip = pick(a.total, [[500, 'Chhota sa chat, bada pyaar 🤏'], [5000, 'Kaafi baatein ho gayi 😌'], [20000, 'Itna typing? Ungliyaan theek hai? 😮‍💨']], 'Yeh chat nahi, novel hai 📚');
  add({
    id: 'total', bg: C.tomato, ink: C.ink, accent: C.sun, haptic: 725, wipe: true,
    render: () => (
      <Body>
        <Kicker>{we} sent</Kicker>
        <Big><Odometer value={a.total} /></Big>
        <Sub>messages{a.year !== null ? ` in ${a.year}` : ''}. That’s about {fmt(Math.max(1, daily))} a day.</Sub>
        {a.vsLastYear !== null && (
          <Rise delay={450} className="mt-4 self-start bg-ink text-cream rounded-full px-4 py-1.5 font-bold">
            {a.vsLastYear >= 0 ? '▲' : '▼'} {Math.abs(Math.round(a.vsLastYear))}% vs {a.vsSameDays ? 'the same days of ' : ''}{(a.year ?? 0) - 1}
          </Rise>
        )}
        <div><Sticker>{totalQuip}</Sticker></div>
      </Body>
    ),
    card: () => ({ bg: C.tomato, ink: C.ink, accent: C.sun, title, kicker: a.isGroup || solo ? `${we} sent` : 'We sent', big: fmt(a.total), sub: [`messages${a.year !== null ? ` in ${a.year}` : ''}`, `about ${fmt(Math.max(1, daily))} a day`] }),
  });

  // ---- Who talks most
  if (!a.isGroup && u1 && u2) {
    const p1 = Math.round((u1.messages / a.total) * 100);
    const p2 = 100 - p1;
    add({
      id: 'volume', bg: C.sun, ink: C.ink, accent: C.cobalt,
      render: () => (
        <Body>
          <Kicker>Who talks more?</Kicker>
          <TugOfWar left={{ name: u1.name, messages: u1.messages, pct: p1 }} right={{ name: u2.name, messages: u2.messages, pct: p2 }} />
          <div><Sticker delay={1000}>{Math.abs(p1 - p2) <= 6 ? 'Barabar ki takkar 🤝' : `${p1 > p2 ? u1.name : u2.name} ki baatein khatam hi nahi hoti 🗣️`}</Sticker></div>
        </Body>
      ),
      card: nm => ({ bg: C.sun, ink: C.ink, accent: C.cobalt, title, kicker: 'Who talks more?', big: nb(`${p1}% · ${p2}%`), sub: [`${nm(u1.name)} vs ${nm(u2.name)}`], rows: [[nm(u1.name), fmt(u1.messages)], [nm(u2.name), fmt(u2.messages)]] }),
    });
  }
  if (a.isGroup) {
    const max = Math.max(1, top[0]?.messages ?? 1);
    const others = a.users.slice(5).reduce((s, u) => s + u.messages, 0);
    add({
      id: 'leaders', bg: C.cobalt, ink: C.white, accent: C.sun, duration: 9000,
      render: () => (
        <Body>
          <Kicker>Top talkers</Kicker>
          <div className="mt-5 short:mt-3">
            {top.map((u, i) => <Row key={u.name} name={`${i + 1}. ${u.name}`} value={fmt(u.messages)} pct={(u.messages / max) * 100} color={i === 0 ? C.sun : C.white} track="rgba(255,255,255,0.2)" delay={200 + i * 110} />)}
            {others > 0 && <Rise delay={800} className="mt-2 font-semibold opacity-80">+ {a.users.length - 5} others: {fmt(others)} messages</Rise>}
          </div>
        </Body>
      ),
      card: nm => ({ bg: C.cobalt, ink: C.white, accent: C.sun, title, kicker: 'Top talkers', big: nm(top[0].name), sub: [`${fmt(top[0].messages)} messages`], rows: top.slice(1, 5).map((u, i) => [`${i + 2}. ${nm(u.name)}`, fmt(u.messages)]) }),
    });
  }

  // ---- Biggest day
  if (a.biggestDay && a.biggestDay.n >= 20) {
    const b = a.biggestDay;
    add({
      id: 'biggest', bg: C.lilac, ink: C.ink, accent: C.sun, haptic: 725, wipe: true,
      render: () => (
        <Body>
          <Kicker>Your biggest day</Kicker>
          <Big>{fmtDate(b.date)}</Big>
          <Sub>{fmt(b.n)} messages{b.times >= 1.5 ? ` — ${Math.round(b.times)}× a normal day` : ''}.</Sub>
          <div><Sticker>{b.times >= 5 ? 'Us din kya hua tha?? 👀' : 'Normal se thoda zyada 😄'}</Sticker></div>
        </Body>
      ),
      card: () => ({ bg: C.lilac, ink: C.ink, accent: C.sun, title, kicker: 'Our biggest day', big: fmtDate(b.date), sub: [`${fmt(b.n)} messages`, b.times >= 1.5 ? `${Math.round(b.times)}× a normal day` : ''].filter(Boolean) }),
    });
  }

  // ---- Streak
  if (a.streak.days >= 3) {
    const s = a.streak;
    add({
      id: 'streak', bg: C.sun, ink: C.ink, accent: C.tomato, haptic: 725,
      render: () => (
        <Body>
          <Kicker>Longest streak 🔥</Kicker>
          <Big><Odometer value={s.days} /></Big>
          <Sub>days in a row{s.start && s.end ? `, ${fmtDate(s.start)} – ${fmtDate(s.end)}` : ''}.</Sub>
          <div><Sticker>{pick(s.days, [[7, 'Accha start tha 👀'], [30, 'Ek bhi din chhutti nahi 💪']], 'Yeh rishta pakka hai 🔥')}</Sticker></div>
        </Body>
      ),
      card: () => ({ bg: C.sun, ink: C.ink, accent: C.tomato, title, kicker: 'Longest streak', big: `${s.days} days`, sub: ['in a row, not a day missed'], emoji: '🔥' }),
    });
  }

  // ---- Calendar
  const talked = a.calendar.counts.filter(n => n > 0).length;
  if (a.activeDays >= 20) {
    const counts = a.calendar.counts;
    const peakI = counts.indexOf(Math.max(...counts));
    const peakDay = new Date(a.calendar.start.getFullYear(), a.calendar.start.getMonth(), a.calendar.start.getDate() + peakI);
    add({
      id: 'calendar', bg: C.ink, ink: C.cream, accent: C.tomato, duration: 8000,
      render: () => (
        <Body>
          <Kicker>{a.year !== null ? `Your ${a.year}, day by day` : 'Your last 12 months, day by day'}</Kicker>
          <Rise delay={150} className="mt-4 short:mt-3"><Calendar start={a.calendar.start} counts={counts} color={C.tomato} empty="rgba(246,241,231,0.14)" ring={C.sun} /></Rise>
          <Sub delay={850}>You talked on <b className="font-display text-2xl" style={{ color: C.sun }}>{talked}</b> of {counts.length} days.</Sub>
          <Rise delay={1100} className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-sm font-semibold">
            <span className="inline-flex items-center gap-1.5"><span className="w-3.5 h-3.5 rounded-full border-2" style={{ borderColor: C.sun }} aria-hidden="true" />Busiest: {fmtDate(peakDay)} · {fmt(counts[peakI])}</span>
            <span className="inline-flex items-center gap-1.5 opacity-80">Quiet {[0.3, 0.5, 0.75, 1].map(o => <span key={o} className="w-3.5 h-3.5 rounded-sm" style={{ background: C.tomato, opacity: o }} aria-hidden="true" />)} Busy</span>
          </Rise>
        </Body>
      ),
      card: () => ({ bg: C.ink, ink: C.cream, accent: C.tomato, title, kicker: 'We talked on', big: `${talked} days`, sub: [`out of ${counts.length}`] }),
    });
  }

  // ---- Clock
  const h = a.peakHour;
  const night = h >= 22 || h < 4;
  add({
    id: 'clock', bg: C.cobalt, ink: C.white, accent: C.sun, haptic: 1325,
    render: () => (
      <Body>
        <Kicker>You talk the most at</Kicker>
        <Big>{fmtHour(h)}</Big>
        <Rise delay={150} className="my-2"><Clock hourly={a.hourly} peak={h} ink={C.white} accent={C.sun} /></Rise>
        <div><Sticker delay={1100}>{night ? 'Raat ke ullu 🦉' : h < 12 ? 'Subah subah shuru 🌅' : h < 17 ? 'Lunch break = chat break 🍱' : 'Shaam ki chai, chat ke saath ☕'}</Sticker></div>
      </Body>
    ),
    card: () => ({ bg: C.cobalt, ink: C.white, accent: C.sun, title, kicker: 'We talk the most at', big: fmtHour(h), sub: [night ? 'certified night owls 🦉' : 'peak chat hour'] }),
  });

  // ---- Weekday
  const maxDay = Math.max(1, ...a.weekday);
  const bd = a.weekday.indexOf(maxDay);
  add({
    id: 'weekday', bg: C.mint, ink: C.ink, accent: C.cobalt,
    render: () => (
      <Body>
        <Kicker>Busiest day of the week</Kicker>
        <Big size="text-[clamp(2.4rem,min(14.5cqw,8svh),5.4rem)]">{DAYS[bd]}</Big>
        <div className="flex items-end gap-2 h-[clamp(6rem,19svh,10rem)] mt-4 short:mt-2" aria-hidden="true">
          {a.weekday.map((n, i) => (
            <div key={i} className="flex-1 flex flex-col items-center justify-end h-full">
              <div className="grow-y w-full rounded-t-lg" style={{ height: `${Math.max(4, (n / maxDay) * 100)}%`, background: i === bd ? C.cobalt : C.ink, opacity: i === bd ? 1 : 0.8, animationDelay: `${250 + i * 60}ms` }} />
              <span className="mt-1 text-sm font-bold">{'SMTWTFS'[i]}</span>
            </div>
          ))}
        </div>
        <div><Sticker delay={800}>{bd === 0 || bd === 6 ? 'Weekend = full baatein 🎉' : `${DAYS_HI[bd]} ko kya hi ho jaata hai 😭`}</Sticker></div>
      </Body>
    ),
    card: () => ({ bg: C.mint, ink: C.ink, accent: C.cobalt, title, kicker: 'Our busiest day', big: DAYS[bd], sub: [`${fmt(maxDay)} messages on ${DAYS[bd]}`] }),
  });

  // ---- Silence
  if (a.silence) {
    const s = a.silence;
    const days = Math.floor(s.hours / 24);
    const starters = [...a.users].sort((x, y) => y.starts - x.starts).slice(0, 3);
    add({
      id: 'silence', bg: C.cream, ink: C.ink, accent: C.cobalt,
      render: () => (
        <Body>
          <Kicker>Longest silence 🤐</Kicker>
          <Big>{nb(formatDuration(s.hours * 3600))}</Big>
          <Sub>{s.start && s.end ? `${fmtDate(s.start)} – ${fmtDate(s.end)}. ` : ''}Then <b>{s.breaker}</b> broke it.</Sub>
          <Rise delay={500} className="mt-6 short:mt-4">
            <p className="font-bold mb-1">Who restarts the chat most</p>
            {starters.map(u => <p key={u.name} className="flex justify-between gap-3 font-semibold text-lg short:text-base tiny:[&:nth-of-type(n+4)]:hidden"><span className="truncate">{u.name}</span><span className="tnum shrink-0">{plural(u.starts, 'time')}</span></p>)}
          </Rise>
          <div><Sticker delay={700}>{days >= 30 ? 'Itna lamba break?! 😶' : days >= 7 ? 'Ek hafte ki chuppi 🤐' : 'Thoda sa break 😴'}</Sticker></div>
        </Body>
      ),
      card: nm => ({ bg: C.cream, ink: C.ink, accent: C.cobalt, title, kicker: 'Longest silence', big: nb(formatDuration(s.hours * 3600)), sub: [`then ${nm(s.breaker)} broke it`] }),
    });
  }

  // ---- Ghost
  if (a.ghost) {
    const g = a.ghost;
    add({
      id: 'ghost', bg: C.ghost, ink: C.ink, accent: C.lilac, haptic: 1025, wipe: true,
      render: () => (
        <Body>
          <div className="text-7xl short:text-6xl mb-2 float-up"><span className="inline-block ambient" style={{ animation: 'drift 4s ease-in-out 0.9s infinite' }}>👻</span></div>
          <Kicker>Ghost of {yearLabel}</Kicker>
          <Big size="text-[clamp(2.8rem,min(16cqw,9svh),6rem)]"><span className="inline-block fade-once">{g.name}</span></Big>
          <Sub>left {g.other} on read <Ticks /> for a day or more <b>{plural(g.count, 'time')}</b>.</Sub>
          <Sub delay={450}>Longest wait: {nb(formatDuration(g.longestWaitHours * 3600))}.</Sub>
          <div><Sticker delay={800}>Seen karke bhool gaye? 👻</Sticker></div>
        </Body>
      ),
      card: nm => ({ bg: C.ghost, ink: C.ink, accent: C.lilac, title, kicker: `Ghost of ${yearLabel}`, big: nm(g.name), sub: [`left ${nm(g.other)} on read ${plural(g.count, 'time')}`], emoji: '👻' }),
    });
  }

  // ---- Reply speed
  const timed = a.users.filter(u => u.replyMedianSec !== null).slice(0, a.isGroup ? 0 : 2);
  if (!a.isGroup && timed.length === 2) {
    const [f, s] = [...timed].sort((x, y) => x.replyMedianSec! - y.replyMedianSec!);
    add({
      id: 'speed', bg: C.tomato, ink: C.ink, accent: C.white,
      render: () => (
        <Body>
          <Kicker>Usually replies in</Kicker>
          {[f, s].map((u, i) => (
            <Rise key={u.name} delay={200 + i * 180} className="mt-4 short:mt-2">
              <p className="font-bold text-lg truncate">{u.name}</p>
              <p className="font-display font-extrabold text-[clamp(2.6rem,min(14cqw,8svh),5rem)] leading-none tracking-tight">{nb(formatDuration(u.replyMedianSec!))}</p>
            </Rise>
          ))}
          <div><Sticker delay={650}>{formatDuration(f.replyMedianSec!) === formatDuration(s.replyMedianSec!) ? 'Dono hi fast ho ⚡' : `${f.name} toh flash hai ⚡`}</Sticker></div>
        </Body>
      ),
      card: nm => ({ bg: C.tomato, ink: C.ink, accent: C.white, title, kicker: 'Usually replies in', big: nb(formatDuration(f.replyMedianSec!)), sub: [`${nm(f.name)} (fastest)`], rows: [[nm(f.name), nb(formatDuration(f.replyMedianSec!))], [nm(s.name), nb(formatDuration(s.replyMedianSec!))]] }),
    });
  }

  // ---- Good morning / good night
  if (a.gmTotal + a.gnTotal >= 10) {
    const people = a.users.slice(0, a.isGroup ? 4 : 2);
    add({
      id: 'greet', bg: C.sun, ink: C.ink, accent: C.tomato,
      render: () => (
        <Body>
          <Kicker>Good morning ☀️ & good night 🌙</Kicker>
          <Big size="text-[clamp(3rem,min(17cqw,10svh),6.5rem)]"><Odometer value={a.gmTotal + a.gnTotal} /></Big>
          <Sub>times. {fmt(a.gmTotal)} good mornings, {fmt(a.gnTotal)} good nights.</Sub>
          <Rise delay={450} className="mt-5 short:mt-3">
            {people.map(u => (
              <p key={u.name} className="flex justify-between gap-3 text-lg short:text-base font-semibold tiny:[&:nth-child(n+3)]:hidden"><span className="truncate">{u.name}</span><span className="tnum shrink-0">☀️ {fmt(u.gm)} · 🌙 {fmt(u.gn)}</span></p>
            ))}
          </Rise>
          <div><Sticker delay={650}>{a.gmTotal > a.gnTotal ? 'Good morning wale log ☀️' : 'Good night bole bina neend nahi 🌙'}</Sticker></div>
        </Body>
      ),
      card: nm => ({ bg: C.sun, ink: C.ink, accent: C.tomato, title, kicker: 'Good mornings & good nights', big: fmt(a.gmTotal + a.gnTotal), sub: [`☀️ ${fmt(a.gmTotal)} · 🌙 ${fmt(a.gnTotal)}`], rows: people.map(u => [nm(u.name), `☀️ ${fmt(u.gm)} · 🌙 ${fmt(u.gn)}`]) }),
    });
  }

  // ---- Emojis
  if (a.emojiTotal >= 10 && a.topEmojis.length) {
    const t3 = a.topEmojis.slice(0, 3);
    const order = [t3[1], t3[0], t3[2]].filter(Boolean);
    const maxE = t3[0].n;
    const e0 = t3[0].key;
    // Columns rise first; then the emoji drop on: 2nd, 3rd, and the winner last with a hop.
    const dropAt = (e: typeof t3[0]) => (e === t3[0] ? 850 : e === t3[1] ? 550 : 680);
    add({
      id: 'emojis', bg: C.bubble, ink: C.ink, accent: C.sun, haptic: 1425,
      render: () => (
        <Body>
          <Kicker>Top emojis</Kicker>
          <div className="flex items-end justify-center gap-4 h-[clamp(9.5rem,27svh,16rem)] mt-4 short:mt-2">
            {order.map((e, i) => (
              <div key={e.key} className="flex flex-col items-center justify-end h-full w-24">
                <div className="drop" style={{ animationDelay: `${dropAt(e)}ms` }}>
                  <div className={`text-5xl short:text-4xl mb-2 ${e === t3[0] ? 'hop' : ''}`} style={{ animationDelay: `${dropAt(e) + 450}ms` }}>{e.key}</div>
                </div>
                <div className="grow-y w-full rounded-t-2xl bg-ink text-cream flex justify-center pt-2 font-display font-extrabold text-xl tnum" style={{ height: `${Math.max(24, (e.n / maxE) * 100)}%`, animationDelay: `${200 + i * 120}ms` }}>{fmt(e.n)}</div>
              </div>
            ))}
          </div>
          <Rise delay={700} className="mt-5 short:mt-3 space-y-1">
            {a.users.slice(0, a.isGroup ? 4 : 2).filter(u => u.emojis[0]).map(u => (
              <p key={u.name} className="flex justify-between gap-3 text-lg short:text-base font-semibold tiny:[&:nth-child(n+3)]:hidden"><span className="truncate">{u.name}’s favourite</span><span className="text-2xl shrink-0">{u.emojis[0].key}</span></p>
            ))}
          </Rise>
          <div><Sticker delay={1200}>{e0.startsWith('😂') || e0.startsWith('🤣') ? 'Sab kuch funny hai 😂' : e0.startsWith('❤') ? 'Pyaar hi pyaar ❤️' : `${e0} ka fan club`}</Sticker></div>
        </Body>
      ),
      card: () => ({ bg: C.bubble, ink: C.ink, accent: C.sun, title, kicker: 'Our top emoji', big: nb(`${e0} × ${fmt(t3[0].n)}`), sub: t3.slice(1).map(e => `${e.key} × ${fmt(e.n)}`) }),
    });
  }

  // ---- Laughs
  if (a.laughs.total >= 20) {
    const lu = [...a.users].sort((x, y) => y.laughs - x.laughs)[0];
    add({
      id: 'laughs', bg: C.mint, ink: C.ink, accent: C.sun,
      render: () => (
        <Body>
          <Kicker>Laughed</Kicker>
          <Big><Odometer value={a.laughs.total} /></Big>
          <Sub>times 😂 hahas, lols and 🤣s. {lu.name} laughs the most.</Sub>
          {a.laughs.longest.length >= 8 && (
            <Rise delay={480} className="mt-5 short:mt-3">
              <p className="font-bold">Longest laugh, by {a.laughs.longestBy}</p>
              <p className="font-display font-extrabold text-3xl short:text-2xl break-all leading-tight">“{a.laughs.longest.slice(0, 40)}”</p>
            </Rise>
          )}
          <div><Sticker delay={650}>Hasi ruk nahi rahi 🤣</Sticker></div>
        </Body>
      ),
      card: nm => ({ bg: C.mint, ink: C.ink, accent: C.sun, title, kicker: 'We laughed', big: `${fmt(a.laughs.total)} times`, sub: [`${nm(lu.name)} laughs the most`], emoji: '😂' }),
    });
  }

  // ---- Signature words
  const sigUsers = a.users.slice(0, a.isGroup ? 4 : 2).filter(u => u.signature.length >= 2);
  if (sigUsers.length >= 2) {
    add({
      id: 'words', bg: C.lilac, ink: C.ink, accent: C.mint, duration: 8000,
      render: () => (
        <Body>
          <Kicker>Signature words</Kicker>
          <Sub delay={150}>Words each of you uses way more than anyone else.</Sub>
          <div className="mt-4 short:mt-3 space-y-4 short:space-y-2.5">
            {sigUsers.map((u, i) => (
              <Rise key={u.name} delay={300 + i * 150} className="short:[&:nth-child(n+4)]:hidden">
                <p className="font-bold mb-1.5 truncate">{u.name}</p>
                <div className="flex flex-wrap gap-2">
                  {u.signature.map(w => <span key={w} className="max-w-full break-all bg-white border-2 border-ink rounded-full px-3 py-1 short:py-0.5 font-display font-bold text-lg short:text-base">{w}</span>)}
                </div>
              </Rise>
            ))}
          </div>
        </Body>
      ),
      card: nm => ({ bg: C.lilac, ink: C.ink, accent: C.mint, title, kicker: 'Signature words', big: sigUsers[0].signature[0], sub: [`(${nm(sigUsers[0].name)})`], rows: sigUsers.map(u => [nm(u.name), u.signature.slice(0, 3).join(', ')]) }),
    });
  }

  // ---- Phrase on repeat
  if (a.topPhrase) {
    const p = a.topPhrase;
    add({
      id: 'phrase', bg: C.ink, ink: C.cream, accent: C.mint,
      render: () => (
        <Body>
          <Kicker>On repeat 🔁</Kicker>
          <Big size="text-[clamp(2.6rem,min(14cqw,9svh),5.5rem)]">“{p.phrase}”</Big>
          <Sub>{fmt(p.n)} times, mostly by {p.by}.</Sub>
        </Body>
      ),
      card: nm => ({ bg: C.ink, ink: C.cream, accent: C.mint, title, kicker: 'On repeat', big: `“${p.phrase}”`, sub: [`${fmt(p.n)} times, mostly ${nm(p.by)}`] }),
    });
  }

  // ---- Media
  if (a.mediaTotal >= 10) {
    const kinds = (Object.entries(a.mediaTotals) as [MediaKind, number][]).sort((x, y) => y[1] - x[1]);
    const typed = kinds.some(([k]) => k !== 'media');
    const mu = [...a.users].sort((x, y) => y.mediaTotal - x.mediaTotal)[0];
    const voice = a.mediaTotals.voice || 0;
    add({
      id: 'media', bg: C.cobalt, ink: C.white, accent: C.bubble,
      render: () => (
        <Body>
          <Kicker>Shared</Kicker>
          <Big><Odometer value={a.mediaTotal} /></Big>
          <Sub>{typed ? 'photos, videos, voice notes and more' : 'photos, videos and stickers'}. {mu.name} sent the most ({fmt(mu.mediaTotal)}).</Sub>
          {typed && (
            <Rise delay={450} className="flex flex-wrap gap-2 mt-4">
              {kinds.slice(0, 5).map(([k, n]) => <span key={k} className="bg-white/15 rounded-full px-3 py-1.5 font-semibold">{MEDIA_LABEL[k][1]} {plural(n, MEDIA_LABEL[k][0])}</span>)}
            </Rise>
          )}
          <div><Sticker delay={650}>{voice > a.mediaTotal / 3 ? 'Type karna mana hai? 🎙️' : 'Memes ka godown 📦'}</Sticker></div>
        </Body>
      ),
      card: nm => ({ bg: C.cobalt, ink: C.white, accent: C.bubble, title, kicker: 'We shared', big: fmt(a.mediaTotal), sub: [typed ? 'photos, videos & voice notes' : 'photos, videos & stickers', `most by ${nm(mu.name)}`] }),
    });
  }

  // ---- Rapid fire
  if (a.rapid.n >= 10 && a.rapid.date) {
    const r = a.rapid;
    add({
      id: 'rapid', bg: C.tomato, ink: C.ink, accent: C.sun,
      render: () => (
        <Body>
          <BubbleBurst n={r.n} colors={[u1?.color === C.tomato ? C.sun : C.white, C.cobalt]} />
          <Kicker delay={550}>Rapid fire ⚡</Kicker>
          <Big delay={650}><Odometer value={r.n} delay={750} /></Big>
          <Sub delay={800}>messages in a single minute, on {fmtDateY(r.date!)} at {r.date!.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}.</Sub>
          <div><Sticker delay={1200}>Ungliyaan garam 🔥</Sticker></div>
        </Body>
      ),
      card: () => ({ bg: C.tomato, ink: C.ink, accent: C.sun, title, kicker: 'Rapid fire', big: `${r.n} in 1 min`, sub: [`on ${fmtDateY(r.date!)}`], emoji: '⚡' }),
    });
  }

  // ---- Longest message
  if (a.longestMessage && a.longestMessage.words >= 40) {
    const l = a.longestMessage;
    add({
      id: 'essay', bg: C.cream, ink: C.ink, accent: C.tomato, duration: 9000,
      render: () => (
        <Body>
          <Kicker>The longest message ✍️</Kicker>
          <Rise delay={200} className="mt-4 short:mt-3">
            <div className="bg-white border-[2.5px] border-ink rounded-3xl rounded-bl-md px-5 py-4 short:py-3 text-base font-medium shadow-[5px_5px_0_#141414] break-words line-clamp-[9] short:line-clamp-6 tiny:line-clamp-4">
              {l.content.slice(0, 420)}{l.content.length > 420 ? '…' : ''}
            </div>
          </Rise>
          <Sub delay={400}>{fmt(l.words)} words, by {l.sender}.</Sub>
          <div><Sticker delay={600}>Yeh message nahi, essay hai 📜</Sticker></div>
        </Body>
      ),
    });
  }

  // ---- Group awards
  if (a.isGroup && a.awards.length >= 2) {
    // As many awards as fit the height: 5, or 4 on shorter screens. The share image has the rest.
    const hideAt = (i: number) => (i >= 5 ? 'hidden' : i >= 4 ? 'short:hidden' : '');
    const more = (n: number) => `+ ${a.awards.length - n} more in the share image`;
    add({
      id: 'awards', bg: C.ink, ink: C.cream, accent: C.sun, duration: 10000,
      render: () => (
        <Body>
          <Kicker>The group awards 🏆</Kicker>
          <ul className="mt-4 short:mt-3 space-y-2 short:space-y-1.5">
            {a.awards.map((w, i) => (
              <li key={w.title} className={`rise flex gap-3 items-center bg-white/10 rounded-2xl px-4 py-2 short:py-1.5 ${hideAt(i)}`} style={{ animationDelay: `${200 + i * 110}ms` }}>
                <span className="text-3xl short:text-2xl" aria-hidden="true">{w.emoji}</span>
                <span className="min-w-0"><span className="block text-sm font-bold" style={{ color: C.sun }}>{w.title}</span><span className="block font-display font-extrabold text-xl short:text-lg leading-tight truncate">{w.name}</span><span className="block text-sm opacity-80 leading-snug">{w.detail}</span></span>
              </li>
            ))}
            {a.awards.length > 5 && <li className="short:hidden text-sm font-semibold opacity-80 pl-1">{more(5)}</li>}
            {a.awards.length > 4 && <li className="hidden short:block text-sm font-semibold opacity-80 pl-1">{more(4)}</li>}
          </ul>
        </Body>
      ),
      card: nm => ({ bg: C.ink, ink: C.cream, accent: C.sun, title, kicker: 'The group awards', big: '🏆', rows: a.awards.slice(0, 6).map(w => [`${w.emoji} ${w.title}`, w.name.split(' & ').map(nm).join(' & ')]) }),
    });
  }

  // ---- Chat type
  const p = a.personality;
  add({
    id: 'type', bg: C.lilac, ink: C.ink, accent: C.tomato, haptic: true, duration: 8000, wipe: true,
    render: () => (
      <Body>
        <Kicker>{a.isGroup || solo ? `${we} is` : 'You two are'}</Kicker>
        <Rise delay={150} className="text-7xl short:text-6xl my-2">{p.emoji}</Rise>
        <Big size="text-[clamp(2.6rem,min(13cqw,8svh),5rem)]">{p.title}</Big>
        <Sub>{p.line}</Sub>
        <Rise delay={500} className="flex flex-wrap gap-2 mt-5 short:mt-3">
          {p.traits.map(t => <span key={t} className="bg-white border-2 border-ink rounded-full px-3 py-1 font-semibold">{t}</span>)}
        </Rise>
      </Body>
    ),
    card: () => ({ bg: C.lilac, ink: C.ink, accent: C.tomato, title, kicker: a.isGroup || solo ? `${we} is` : 'We are', big: p.title, sub: [p.line, ...p.traits.slice(0, 3)], emoji: p.emoji }),
  });

  // ---- Summary
  const summaryRows = (nm: (n: string) => string): [string, string][] => [
    ['Messages', fmt(a.total)],
    ...(a.streak.days >= 2 ? [['Longest streak', `${a.streak.days} days`] as [string, string]] : []),
    ['Busiest hour', fmtHour(a.peakHour)],
    ...(a.topEmojis[0] ? [['Top emoji', a.topEmojis[0].key] as [string, string]] : []),
    ['Top chatter', nm(u1?.name ?? '-')],
    ...(a.ghost ? [['Ghost', nm(a.ghost.name)] as [string, string]] : []),
    ['Chat type', `${p.emoji} ${p.title.replace(/^The /, '')}`],
  ];
  add({
    id: 'summary', bg: C.cream, ink: C.ink, accent: C.tomato, interactive: true, haptic: true,
    render: () => (
      <Body className="!justify-start short:!pt-[4.75rem]">
        {a.topEmojis[0] && <EmojiBurst emoji={a.topEmojis[0].key} />}
        <div className="stamp bg-white border-[3px] border-ink rounded-[28px] p-6 short:p-4 shadow-[6px_6px_0_#141414] mt-2 short:mt-0" style={{ animationDelay: '150ms' }}>
          <p className="font-display font-bold text-sm uppercase tracking-wider">{title}</p>
          <p className="font-display font-extrabold text-3xl short:text-2xl leading-tight mt-1 mb-4 short:mb-2 break-words line-clamp-2">{chatName}</p>
          {summaryRows(n => n).map(([k, v], i) => (
            <div key={k} className="flex justify-between items-baseline gap-3 border-t-2 border-dashed border-ink/25 py-2 short:py-1 rise" style={{ animationDelay: `${450 + i * 70}ms` }}>
              <span className="font-semibold shrink-0">{k}</span><span className="font-display font-extrabold text-xl short:text-lg text-right leading-tight max-w-[62%] break-words">{v}</span>
            </div>
          ))}
          <p className="text-xs font-semibold opacity-60 mt-3 short:mt-2">Made on this device. Nothing was uploaded.</p>
        </div>
        <Rise delay={900} className="mt-4 short:mt-3 tiny:hidden">{ctx.badge}</Rise>
      </Body>
    ),
    card: (nm, hidden) => ({ bg: C.cream, ink: C.ink, accent: C.tomato, title, kicker: !hidden ? chatName : a.isGroup ? 'Our group chat' : solo ? nm(u1?.name ?? '') : `${nm(u1?.name ?? '')} & ${nm(u2?.name ?? '')}`, big: fmt(a.total), sub: ['messages'], rows: summaryRows(nm).slice(1) }),
  });

  // ---- What next
  add({ id: 'end', bg: C.ink, ink: C.cream, accent: C.tomato, interactive: true, render: () => ctx.end });

  return slides;
};
