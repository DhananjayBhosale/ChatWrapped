import React from 'react';
import type { Analysis, MediaKind } from '../../types';
import type { CardSpec } from '../../utils/card';
import { formatDuration } from '../../utils/analyze';
import { extraSlides } from './extraSlides';
import { Burst, CAL_LEVELS, Calendar, Clock, Odometer, Rise, fmt, fmtDate, fmtDateY, fmtHour, plural } from './parts';

export interface Slide {
  id: string;
  bg: string;
  ink: string;
  accent: string;
  /** How long it stays before moving on by itself (ms). */
  duration: number;
  /** Has buttons or a list to read: does not move on by itself. */
  interactive?: boolean;
  /** A small buzz on Android: true at 420 ms, or a time in ms. */
  haptic?: boolean | number;
  /** A headline slide: arrives with a wipe from the corner instead of the push. */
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

/** The two surfaces and the one accent. See docs/design.md. */
const ACCENT = '#ff5a36';
const PAPER = { bg: '#f6f5f1', ink: '#121212', accent: ACCENT };
const INK = { bg: '#121212', ink: '#f6f5f1', accent: ACCENT };

/** Keeps "1 d 17 h" and "50% · 50%" together on one line. */
const nb = (s: string) => s.replace(/ /g, '\u00a0');

const DAYS = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
const DAYS_HI = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MEDIA_LABEL: Record<MediaKind, [string, string]> = {
  photo: ['Photo', 'Photos'], video: ['Video', 'Videos'], voice: ['Voice note', 'Voice notes'], sticker: ['Sticker', 'Stickers'], gif: ['GIF', 'GIFs'],
  document: ['Document', 'Documents'], contact: ['Contact', 'Contacts'], location: ['Location', 'Locations'], media: ['Photo or video', 'Photos or videos'],
};

const HERO = 'text-[clamp(3.2rem,min(22cqw,13svh),8.5rem)]';
const HERO_MD = 'text-[clamp(2.8rem,min(17cqw,10svh),6rem)]';
const HERO_SM = 'text-[clamp(2.4rem,min(13cqw,8svh),4.75rem)]';
/** A long number gets a smaller size, so it stays on one line. */
const heroFor = (text: string) => (text.length <= 5 ? HERO : text.length <= 7 ? HERO_MD : HERO_SM);

const Kicker: React.FC<{ children: React.ReactNode; delay?: number }> = ({ children, delay = 0 }) => (
  // The dimming is on an inner element: the rise animation ends at full opacity and holds it.
  <Rise as="p" delay={delay} className="text-[clamp(0.9375rem,min(4.2cqw,2.6svh),1.0625rem)] font-medium leading-snug"><span className="opacity-[0.65]">{children}</span></Rise>
);
/** The headline. pop: a word or phrase that pops in instead of rising. */
const Big: React.FC<{ children: React.ReactNode; delay?: number; size?: string; accent?: boolean; className?: string; pop?: boolean }> = ({ children, delay = 80, size = HERO, accent, className = '', pop }) => pop ? (
  <div className={`pop origin-left font-semibold ${size} leading-[0.95] tracking-[-0.045em] mt-3 mb-4 short:mt-2 short:mb-3 break-words ${className}`} style={{ animationDelay: `${delay}ms`, ...(accent ? { color: ACCENT } : null) }}>{children}</div>
) : (
  <Rise delay={delay} className={`font-semibold ${size} leading-[0.95] tracking-[-0.045em] mt-3 mb-4 short:mt-2 short:mb-3 break-words ${className}`} style={accent ? { color: ACCENT } : undefined}>{children}</Rise>
);
const Sub: React.FC<{ children: React.ReactNode; delay?: number }> = ({ children, delay = 160 }) => (
  <Rise as="p" delay={delay} className="text-[clamp(1rem,min(4.4cqw,2.8svh),1.125rem)] leading-snug max-w-[34ch]">{children}</Rise>
);
/** When a one-liner's bubble has landed, for a typing beat that starts at `delay`: used for the haptic. */
const landed = (delay = 450) => delay + 700;
/**
 * A one-liner about the number above it, as a chat message: three typing dots for half a second, then a small
 * flat bubble lands in their place. The bubble is the slide's text colour, its text the slide's background.
 */
const Note: React.FC<{ children: React.ReactNode; delay?: number; typing?: boolean }> = ({ children, delay = 450, typing = false }) => (
  <div className="grid justify-items-start mt-6 short:mt-4" style={{ ['--d' as string]: `${delay}ms`, ['--t' as string]: typing ? '500ms' : '0ms' }}>
    {typing && <span className="s-bubble s-typing [grid-area:1/1] self-end" aria-hidden="true"><span><i /><i /><i /></span></span>}
    <div className="s-bubble s-land [grid-area:1/1]"><p className="text-[0.9375rem] font-medium leading-snug break-words">{children}</p></div>
  </div>
);
/** Rows of a list arrive one at a time. */
const step = (i: number, from = 320, by = 70): React.CSSProperties => ({ animationDelay: `${from + Math.min(i, 6) * by}ms` });
/** A slide's text column. It stays between the free bands at the top and bottom (see --band-top in index.css). */
const Body: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`relative flex-1 flex flex-col justify-center px-5 pt-[var(--band-top)] pb-[var(--band-bottom)] ${className}`}>{children}</div>
);
/** A label and a value on one line, with a 1px line above. */
const ROW = 's-rule-t flex justify-between items-baseline gap-4 py-2 short:py-1.5';
const ListTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => <p className="text-sm font-medium opacity-[0.65] mb-2">{children}</p>;

/** A thin bar: the accent for the one that matters, the text colour at 30% for the rest. */
const Bar: React.FC<{ pct: number; lead: boolean; delay: number }> = ({ pct, lead, delay }) => (
  <span className="block h-2 w-full" aria-hidden="true">
    <span className="s-bar block h-full rounded-[2px]" style={{ width: `${Math.max(2, pct)}%`, background: lead ? ACCENT : 'currentColor', opacity: lead ? 1 : 0.3, animationDelay: `${delay}ms` }} />
  </span>
);
const Leader: React.FC<{ name: string; value: string; pct: number; lead: boolean; delay: number }> = ({ name, value, pct, lead, delay }) => (
  <Rise delay={delay} className="mb-4 short:mb-2.5">
    <div className="flex justify-between items-baseline gap-4 mb-1.5 text-lg short:text-base">
      <span className="truncate font-medium">{name}</span><span className="font-semibold tnum shrink-0">{value}</span>
    </div>
    <Bar pct={pct} lead={lead} delay={delay + 80} />
  </Rise>
);

/**
 * Who talks more: the two percentages as big numerals over one thin split bar. The bar starts at 50/50 and
 * slides to the real share with one overshoot; the percentages count up.
 */
const Split: React.FC<{ left: { name: string; messages: number; pct: number }; right: { name: string; messages: number; pct: number } }> = ({ left, right }) => {
  const to = Math.min(98, Math.max(2, left.pct)) / 100;
  const over = Math.min(0.99, Math.max(0.01, to + (to >= 0.5 ? 0.05 : -0.05)));
  return (
    <div className="mt-3">
      <div className={`flex justify-between items-end font-semibold ${HERO_MD} leading-[0.95] tracking-[-0.045em]`}>
        <Rise delay={80} style={{ color: ACCENT }}><Odometer value={left.pct} suffix="%" delay={300} /></Rise>
        <Rise delay={140}><span className="opacity-[0.45]"><Odometer value={right.pct} suffix="%" delay={300} /></span></Rise>
      </div>
      <div className="relative mt-4 short:mt-3 h-2.5 rounded-[2px] overflow-hidden fade-in" style={{ animationDelay: '160ms', ['--to' as string]: to, ['--over' as string]: over }} aria-hidden="true">
        <span className="absolute inset-0" style={{ background: 'currentColor', opacity: 0.3 }} />
        <span className="s-tug-fill absolute inset-0" style={{ background: ACCENT }} />
        <span className="s-tug-line absolute inset-0"><span className="block h-full w-[2px] -ml-px" style={{ background: 'var(--s-bg)' }} /></span>
      </div>
      <Rise delay={240} className="flex justify-between gap-4 mt-3">
        <div className="min-w-0"><p className="font-semibold text-lg truncate">{left.name}</p><p className="text-sm opacity-[0.65] tnum">{fmt(left.messages)} messages</p></div>
        <div className="min-w-0 text-right"><p className="font-semibold text-lg truncate">{right.name}</p><p className="text-sm opacity-[0.65] tnum">{fmt(right.messages)} messages</p></div>
      </Rise>
    </div>
  );
};

/** Two ticks, as on a message that was read. They start grey and turn blue with a pop. */
const Ticks: React.FC = () => {
  const d = 'M1 7.5l3.2 3.2L11 3.5M7.2 10.7L14 3.5';
  return (
    <svg viewBox="0 0 15 13" className="inline-block w-[1.3em] h-[0.95em] align-[-0.1em] overflow-visible" fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} stroke="currentColor" strokeOpacity={0.5} />
      <path d={d} stroke="#53bdeb" className="s-ticks-blue" style={{ transformOrigin: '7.5px 6.5px' }} />
    </svg>
  );
};

/** Rapid fire: small chat bubbles in two colours that pop in over the number's place, then clear away. */
const BubbleBurst: React.FC<{ n: number }> = ({ n }) => (
  <div className="s-clear-up absolute inset-0 flex flex-wrap content-center items-center gap-1.5 pointer-events-none" aria-hidden="true">
    {Array.from({ length: Math.min(12, Math.max(6, n)) }, (_, i) => (
      <span key={i} className={`pop block h-5 ${i % 2 ? 'rounded-[10px_10px_3px_10px] ml-3' : 'rounded-[10px_10px_10px_3px]'}`}
        style={{ width: 30 + ((i * 17) % 34), background: i % 2 ? 'currentColor' : ACCENT, opacity: i % 2 ? 0.3 : 1, animationDelay: `${80 + i * 40}ms` }} />
    ))}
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
  // --s-bg: the slide's own background, for a bubble's text and the gap in the split bar.
  const add = (s: Omit<Slide, 'duration'> & { duration?: number }) => slides.push({
    duration: 7000, ...s,
    render: () => <div className="contents" style={{ ['--s-bg' as string]: s.bg }}>{s.render()}</div>,
  });

  // ---- Intro
  add({
    id: 'intro', ...INK, duration: 5000,
    render: () => (
      <Body>
        <Kicker>{ctx.isSample ? 'Sample chat · ' : ''}{chatName}</Kicker>
        <Big size="text-[clamp(2.8rem,min(17cqw,10svh),5.5rem)]">Chat<br />Wrapped<br /><span style={{ color: ACCENT }}>{yearLabel}</span></Big>
        <Sub>Your chat in numbers. Made on your phone, and it stays there.</Sub>
        <Rise delay={240} className="mt-6 short:mt-4">{ctx.badge}</Rise>
        <Rise delay={320} className="s-rule-t mt-6 short:mt-4 pt-3">
          <p className="text-sm leading-snug opacity-[0.65]">Tap the right side for next, left to go back. Hold, or press P, to pause.</p>
        </Rise>
      </Body>
    ),
  });

  // ---- First message
  if (a.firstMessage && a.year !== null) {
    const f = a.firstMessage;
    add({
      id: 'first', ...PAPER, haptic: 900,
      render: () => (
        <Body>
          <Kicker>The first thing said in {yearLabel}</Kicker>
          {/* Someone is typing… then the first message lands where the dots were. */}
          <div className="grid justify-items-start mt-4 mb-4" style={{ ['--d' as string]: '200ms' }}>
            <span className="s-bubble s-typing [grid-area:1/1] self-start !px-4 !py-3" aria-hidden="true"><span><i /><i /><i /></span></span>
            <div className="s-bubble s-land [grid-area:1/1] !px-5 !py-4 !rounded-[20px_20px_20px_4px]">
              <p className="font-semibold text-[clamp(1.375rem,min(6.6cqw,3.9svh),2rem)] leading-[1.14] tracking-[-0.025em] break-words line-clamp-6">“{f.content.length > 160 ? f.content.slice(0, 157) + '…' : f.content}”</p>
            </div>
          </div>
          <Sub delay={980}>{f.sender}, {fmtDateY(f.date)}, {f.date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</Sub>
        </Body>
      ),
    });
  }

  // ---- Total
  const spanDays = Math.max(1, Math.round((a.dateRange.end.getTime() - a.dateRange.start.getTime()) / 86_400_000) + 1);
  const daily = a.total / spanDays;
  const totalQuip = pick(a.total, [[500, 'Chhota sa chat, bada pyaar.'], [5000, 'Kaafi baatein ho gayi.'], [20000, 'Itna typing? Ungliyaan theek hai?']], 'Yeh chat nahi, novel hai.');
  add({
    id: 'total', ...INK, haptic: landed(650), wipe: true,
    render: () => (
      <Body>
        <Kicker>{we} sent</Kicker>
        <Big accent size={heroFor(fmt(a.total))}><Odometer value={a.total} /></Big>
        <Sub>messages{a.year !== null ? ` in ${a.year}` : ''}. That’s about {fmt(Math.max(1, daily))} a day.</Sub>
        {a.vsLastYear !== null && (
          <Rise as="p" delay={240} className="mt-2 text-[0.9375rem] font-medium tnum">
            <span className="opacity-[0.65]">{a.vsLastYear >= 0 ? 'Up' : 'Down'} {Math.abs(Math.round(a.vsLastYear))}% on {a.vsSameDays ? 'the same days of ' : ''}{(a.year ?? 0) - 1}</span>
          </Rise>
        )}
        <Note delay={650} typing>{totalQuip}</Note>
      </Body>
    ),
    card: () => ({ ...INK, title, kicker: a.isGroup || solo ? `${we} sent` : 'We sent', big: fmt(a.total), sub: [`messages${a.year !== null ? ` in ${a.year}` : ''}`, `about ${fmt(Math.max(1, daily))} a day`] }),
  });

  // ---- Who talks most
  if (!a.isGroup && u1 && u2) {
    const p1 = Math.round((u1.messages / a.total) * 100);
    const p2 = 100 - p1;
    add({
      id: 'volume', ...PAPER, haptic: 1050,
      render: () => (
        <Body>
          <Kicker>Who talks more</Kicker>
          <Split left={{ name: u1.name, messages: u1.messages, pct: p1 }} right={{ name: u2.name, messages: u2.messages, pct: p2 }} />
          <Note delay={900}>{Math.abs(p1 - p2) <= 6 ? 'Barabar ki takkar.' : `${p1 > p2 ? u1.name : u2.name} ki baatein khatam hi nahi hoti.`}</Note>
        </Body>
      ),
      card: nm => ({ ...PAPER, title, kicker: 'Who talks more', big: nb(`${p1}% · ${p2}%`), sub: [`${nm(u1.name)} and ${nm(u2.name)}`], rows: [[nm(u1.name), fmt(u1.messages)], [nm(u2.name), fmt(u2.messages)]] }),
    });
  }
  if (a.isGroup) {
    const max = Math.max(1, top[0]?.messages ?? 1);
    const others = a.users.slice(5).reduce((s, u) => s + u.messages, 0);
    add({
      id: 'leaders', ...PAPER, duration: 9000,
      render: () => (
        <Body>
          <Kicker>Top talkers</Kicker>
          <div className="mt-5 short:mt-3">
            {top.map((u, i) => <Leader key={u.name} name={`${i + 1}. ${u.name}`} value={fmt(u.messages)} pct={(u.messages / max) * 100} lead={i === 0} delay={120 + i * 90} />)}
            {others > 0 && <Rise as="p" delay={620} className="s-rule-t pt-3 text-[0.9375rem] tnum"><span className="opacity-[0.65]">{a.users.length - 5} others sent {fmt(others)} messages</span></Rise>}
          </div>
        </Body>
      ),
      card: nm => ({ ...PAPER, title, kicker: 'Top talkers', big: nm(top[0].name), sub: [`${fmt(top[0].messages)} messages`], rows: top.slice(1, 5).map((u, i) => [`${i + 2}. ${nm(u.name)}`, fmt(u.messages)]) }),
    });
  }

  // ---- Biggest day
  if (a.biggestDay && a.biggestDay.n >= 20) {
    const b = a.biggestDay;
    add({
      id: 'biggest', ...PAPER, haptic: landed(), wipe: true,
      render: () => (
        <Body>
          <Kicker>Your biggest day</Kicker>
          <Big accent pop size={HERO_MD}>{nb(fmtDate(b.date))}</Big>
          <Sub>{fmt(b.n)} messages{b.times >= 1.5 ? `, ${Math.round(b.times)}× a normal day` : ''}.</Sub>
          <Note>{b.times >= 5 ? 'Us din kya hua tha?' : 'Normal se thoda zyada.'}</Note>
        </Body>
      ),
      card: () => ({ ...PAPER, title, kicker: 'Our biggest day', big: fmtDate(b.date), sub: [`${fmt(b.n)} messages`, b.times >= 1.5 ? `${Math.round(b.times)}× a normal day` : ''].filter(Boolean) }),
    });
  }

  // ---- Streak
  if (a.streak.days >= 3) {
    const s = a.streak;
    add({
      id: 'streak', ...PAPER, haptic: landed(650),
      render: () => (
        <Body>
          <Kicker>Longest streak</Kicker>
          <Big accent><Odometer value={s.days} /></Big>
          <Sub>days in a row{s.start && s.end ? `, ${fmtDate(s.start)} – ${fmtDate(s.end)}` : ''}.</Sub>
          <Note delay={650}>{pick(s.days, [[7, 'Accha start tha.'], [30, 'Ek bhi din chhutti nahi.']], 'Yeh rishta pakka hai.')}</Note>
        </Body>
      ),
      card: () => ({ ...PAPER, title, kicker: 'Longest streak', big: `${s.days} days`, sub: ['in a row, not a day missed'] }),
    });
  }

  // ---- Calendar
  const talked = a.calendar.counts.filter(n => n > 0).length;
  if (a.activeDays >= 20) {
    const counts = a.calendar.counts;
    const peakI = counts.indexOf(Math.max(...counts));
    const peakDay = new Date(a.calendar.start.getFullYear(), a.calendar.start.getMonth(), a.calendar.start.getDate() + peakI);
    add({
      id: 'calendar', ...INK, duration: 8000, haptic: 1000,
      render: () => (
        <Body>
          <Kicker>{a.year !== null ? `Your ${a.year}, day by day` : 'Your last 12 months, day by day'}</Kicker>
          <div className="mt-4 short:mt-3"><Calendar start={a.calendar.start} counts={counts} accent={ACCENT} /></div>
          <div className="mt-4 short:mt-3"><Sub delay={700}>You talked on <b className="font-semibold tnum">{talked}</b> of {counts.length} days.</Sub></div>
          <Rise delay={780} className="s-rule-t flex flex-wrap items-center justify-between gap-x-4 gap-y-1 mt-3 pt-3 text-sm">
            <span className="inline-flex items-center gap-2 tnum"><span className="w-2.5 h-2.5 rounded-[1.5px]" style={{ background: ACCENT }} aria-hidden="true" />Busiest: {fmtDate(peakDay)}, {fmt(counts[peakI])}</span>
            <span className="inline-flex items-center gap-1.5 opacity-[0.65]">Quiet {CAL_LEVELS.map(o => <span key={o} className="w-2.5 h-2.5 rounded-[1.5px]" style={{ background: 'currentColor', opacity: o }} aria-hidden="true" />)} Busy</span>
          </Rise>
        </Body>
      ),
      card: () => ({ ...INK, title, kicker: 'We talked on', big: `${talked} days`, sub: [`out of ${counts.length}`] }),
    });
  }

  // ---- Clock
  const h = a.peakHour;
  const night = h >= 22 || h < 4;
  add({
    id: 'clock', ...PAPER, haptic: 1000,
    render: () => (
      <Body>
        <Kicker>You talk the most at</Kicker>
        <Big size={HERO_MD} className="!mb-1">{nb(fmtHour(h))}</Big>
        <Rise delay={140} className="-ml-3"><Clock hourly={a.hourly} peak={h} ink="currentColor" accent={ACCENT} /></Rise>
        <Note delay={900}>{night ? 'Raat ke ullu.' : h < 12 ? 'Subah subah shuru.' : h < 17 ? 'Lunch break = chat break.' : 'Shaam ki chai, chat ke saath.'}</Note>
      </Body>
    ),
    card: () => ({ ...PAPER, title, kicker: 'We talk the most at', big: fmtHour(h), sub: [night ? 'night owls' : 'our busiest hour'] }),
  });

  // ---- Weekday
  const maxDay = Math.max(1, ...a.weekday);
  const bd = a.weekday.indexOf(maxDay);
  add({
    id: 'weekday', ...PAPER, haptic: landed(750),
    render: () => (
      <Body>
        <Kicker>Busiest day of the week</Kicker>
        <Big pop size={HERO_SM}>{DAYS[bd]}</Big>
        <div className="flex h-[clamp(5.5rem,17svh,9rem)] mt-2" aria-hidden="true">
          {a.weekday.map((n, i) => (
            <div key={i} className="flex-1 flex flex-col h-full">
              <div className="flex-1 min-h-0 flex items-end">
                <div className="s-grow w-2.5 rounded-[2px]" style={{ height: `${Math.max(3, (n / maxDay) * 100)}%`, background: i === bd ? ACCENT : 'currentColor', opacity: i === bd ? 1 : 0.3, animationDelay: `${160 + i * 70}ms` }} />
              </div>
              <span className="mt-2 w-2.5 text-center text-sm font-medium opacity-[0.65]">{'SMTWTFS'[i]}</span>
            </div>
          ))}
        </div>
        <Note delay={750}>{bd === 0 || bd === 6 ? 'Weekend = full baatein.' : `${DAYS_HI[bd]} ko kya hi ho jaata hai.`}</Note>
      </Body>
    ),
    card: () => ({ ...PAPER, title, kicker: 'Our busiest day', big: DAYS[bd], sub: [`${fmt(maxDay)} messages on ${DAYS[bd]}`] }),
  });

  // ---- Silence
  if (a.silence) {
    const s = a.silence;
    const days = Math.floor(s.hours / 24);
    const starters = [...a.users].sort((x, y) => y.starts - x.starts).slice(0, 3);
    add({
      id: 'silence', ...PAPER,
      render: () => (
        <Body>
          <Kicker>Longest silence</Kicker>
          <Big size={HERO_MD}>{nb(formatDuration(s.hours * 3600))}</Big>
          <Sub>{s.start && s.end ? `${fmtDate(s.start)} – ${fmtDate(s.end)}. ` : ''}Then <b className="font-semibold">{s.breaker}</b> broke it.</Sub>
          <div className="mt-6 short:mt-4">
            <Rise delay={240}><ListTitle>Who restarts the chat most</ListTitle></Rise>
            {starters.map((u, i) => <p key={u.name} style={step(i)} className={`rise ${ROW} tiny:[&:nth-of-type(n+4)]:hidden`}><span className="truncate">{u.name}</span><span className="font-semibold tnum shrink-0">{plural(u.starts, 'time')}</span></p>)}
          </div>
          <Note delay={700}>{days >= 30 ? 'Itna lamba break?' : days >= 7 ? 'Ek hafte ki chuppi.' : 'Thoda sa break.'}</Note>
        </Body>
      ),
      card: nm => ({ ...PAPER, title, kicker: 'Longest silence', big: nb(formatDuration(s.hours * 3600)), sub: [`then ${nm(s.breaker)} broke it`] }),
    });
  }

  // ---- Ghost
  if (a.ghost) {
    const g = a.ghost;
    add({
      id: 'ghost', ...INK, haptic: 1250, wipe: true,
      render: () => (
        <Body>
          <div className="s-float-up">
          <Kicker>Ghost of {yearLabel}</Kicker>
          <Big accent size={HERO_MD}><span className="s-fade-once inline-block max-w-full">{g.name}</span></Big>
          <Sub>left {g.other} on read <Ticks /> for a day or more <b className="font-semibold">{plural(g.count, 'time')}</b>.</Sub>
          <Sub delay={240}>Longest wait: {nb(formatDuration(g.longestWaitHours * 3600))}.</Sub>
          <Note delay={550} typing>Seen karke bhool gaye?</Note>
          </div>
        </Body>
      ),
      card: nm => ({ ...INK, title, kicker: `Ghost of ${yearLabel}`, big: nm(g.name), sub: [`left ${nm(g.other)} on read ${plural(g.count, 'time')}`] }),
    });
  }

  // ---- Reply speed
  const timed = a.users.filter(u => u.replyMedianSec !== null).slice(0, a.isGroup ? 0 : 2);
  if (!a.isGroup && timed.length === 2) {
    const [f, s] = [...timed].sort((x, y) => x.replyMedianSec! - y.replyMedianSec!);
    add({
      id: 'speed', ...PAPER, haptic: landed(550),
      render: () => (
        <Body>
          <Kicker>Usually replies in</Kicker>
          {[f, s].map((u, i) => (
            <Rise key={u.name} delay={100 + i * 160} className={`mt-5 short:mt-3 ${i ? 's-rule-t pt-5 short:pt-3' : ''}`}>
              <p className="font-medium truncate">{u.name}</p>
              <p className={`font-semibold ${HERO_SM} leading-[0.95] tracking-[-0.045em] mt-1`} style={i === 0 ? { color: ACCENT } : undefined}>{nb(formatDuration(u.replyMedianSec!))}</p>
            </Rise>
          ))}
          <Note delay={550}>{formatDuration(f.replyMedianSec!) === formatDuration(s.replyMedianSec!) ? 'Dono hi fast ho.' : `${f.name} toh flash hai.`}</Note>
        </Body>
      ),
      card: nm => ({ ...PAPER, title, kicker: 'Usually replies in', big: nb(formatDuration(f.replyMedianSec!)), sub: [`${nm(f.name)} (fastest)`], rows: [[nm(f.name), nb(formatDuration(f.replyMedianSec!))], [nm(s.name), nb(formatDuration(s.replyMedianSec!))]] }),
    });
  }

  // ---- Good morning / good night
  if (a.gmTotal + a.gnTotal >= 10) {
    const people = a.users.slice(0, a.isGroup ? 4 : 2);
    add({
      id: 'greet', ...PAPER, haptic: 1000,
      render: () => (
        <Body>
          <Kicker>Good mornings and good nights</Kicker>
          <Big accent size={heroFor(fmt(a.gmTotal + a.gnTotal))}><Odometer value={a.gmTotal + a.gnTotal} /></Big>
          <Sub>times. {fmt(a.gmTotal)} good mornings, {fmt(a.gnTotal)} good nights.</Sub>
          <div className="mt-6 short:mt-4">
            <p className="rise flex justify-end gap-4 text-sm font-medium opacity-[0.65] mb-2" style={step(0, 240)}><span className="w-16 text-right">Morning</span><span className="w-16 text-right">Night</span></p>
            {people.map((u, i) => (
              <p key={u.name} style={step(i)} className={`rise ${ROW} tiny:[&:nth-of-type(n+4)]:hidden`}><span className="truncate flex-1">{u.name}</span><span className="w-16 text-right font-semibold tnum shrink-0">{fmt(u.gm)}</span><span className="w-16 text-right font-semibold tnum shrink-0">{fmt(u.gn)}</span></p>
            ))}
          </div>
          <Note delay={750}>{a.gmTotal > a.gnTotal ? 'Good morning wale log.' : 'Good night bole bina neend nahi.'}</Note>
        </Body>
      ),
      card: nm => ({ ...PAPER, title, kicker: 'Good mornings and good nights', big: fmt(a.gmTotal + a.gnTotal), sub: [`${fmt(a.gmTotal)} mornings · ${fmt(a.gnTotal)} nights`], rows: people.map(u => [nm(u.name), nb(`${fmt(u.gm)} · ${fmt(u.gn)}`)]) }),
    });
  }

  // ---- Emojis
  if (a.emojiTotal >= 10 && a.topEmojis.length) {
    const t3 = a.topEmojis.slice(0, 3);
    const maxE = t3[0].n;
    const e0 = t3[0].key;
    const favourites = a.users.slice(0, a.isGroup ? 4 : 2).filter(u => u.emojis[0]);
    add({
      id: 'emojis', ...PAPER, haptic: 950,
      render: () => (
        <Body>
          <Kicker>Top emojis</Kicker>
          <div className="mt-4 short:mt-2">
            {t3.map((e, i) => (
              <Rise key={e.key} delay={80 + i * 70} className={`flex items-center gap-4 py-3 short:py-2 ${i ? 's-rule-t' : ''}`}>
                <span className={`${i === 0 ? 'text-5xl short:text-4xl' : 'text-4xl short:text-3xl'} leading-none w-14 shrink-0`}><span className={`s-drop ${i === 0 ? 's-hop' : ''}`} style={{ ['--d' as string]: `${200 + (t3.length - 1 - i) * 150}ms` }}>{e.key}</span></span>
                <span className="flex-1 min-w-0"><Bar pct={(e.n / maxE) * 100} lead={i === 0} delay={350 + (t3.length - 1 - i) * 150} /></span>
                <span className={`font-semibold tnum shrink-0 min-w-[4ch] text-right ${i === 0 ? 'text-3xl short:text-2xl tracking-[-0.03em]' : 'text-xl'}`}>{fmt(e.n)}</span>
              </Rise>
            ))}
          </div>
          {favourites.length > 0 && (
            <div className="mt-5 short:mt-3">
              <Rise delay={500}><ListTitle>Favourites</ListTitle></Rise>
              {favourites.map((u, i) => (
                <p key={u.name} style={step(i, 580)} className={`rise ${ROW} !items-center tiny:[&:nth-of-type(n+4)]:hidden`}><span className="truncate">{u.name}</span><span className="text-2xl leading-none shrink-0">{u.emojis[0].key}</span></p>
              ))}
            </div>
          )}
          <Note delay={900}>{e0.startsWith('😂') || e0.startsWith('🤣') ? 'Sab kuch funny hai.' : e0.startsWith('❤') ? 'Pyaar hi pyaar.' : `${e0} ka fan club.`}</Note>
        </Body>
      ),
      card: () => ({ ...PAPER, title, kicker: 'Our top emoji', big: nb(`${e0} × ${fmt(t3[0].n)}`), sub: t3.slice(1).map(e => `${e.key} × ${fmt(e.n)}`) }),
    });
  }

  // ---- Laughs
  if (a.laughs.total >= 20) {
    const lu = [...a.users].sort((x, y) => y.laughs - x.laughs)[0];
    add({
      id: 'laughs', ...PAPER, haptic: landed(650),
      render: () => (
        <Body>
          <Kicker>Laughed</Kicker>
          <Big accent size={heroFor(fmt(a.laughs.total))}><Odometer value={a.laughs.total} /></Big>
          <Sub>times, counting every haha, lol and laughing emoji. {lu.name} laughs the most.</Sub>
          {a.laughs.longest.length >= 8 && (
            <Rise delay={240} className="mt-6 short:mt-4">
              <ListTitle>Longest laugh, by {a.laughs.longestBy}</ListTitle>
              <p className="font-semibold text-2xl short:text-xl tracking-[-0.02em] break-all leading-tight">“{a.laughs.longest.slice(0, 40)}”</p>
            </Rise>
          )}
          <Note delay={650}>Hasi ruk nahi rahi.</Note>
        </Body>
      ),
      card: nm => ({ ...PAPER, title, kicker: 'We laughed', big: `${fmt(a.laughs.total)} times`, sub: [`${nm(lu.name)} laughs the most`] }),
    });
  }

  // ---- Signature words
  const sigUsers = a.users.slice(0, a.isGroup ? 4 : 2).filter(u => u.signature.length >= 2);
  if (sigUsers.length >= 2) {
    add({
      id: 'words', ...PAPER, duration: 8000,
      render: () => (
        <Body>
          <Kicker>Signature words</Kicker>
          <Sub delay={80}>Words each of you uses far more than anyone else.</Sub>
          <div className="mt-5 short:mt-3">
            {sigUsers.map((u, i) => (
              <Rise key={u.name} delay={160 + i * 110} className="s-rule-t py-3 short:py-2 short:[&:nth-child(n+4)]:hidden">
                <p className="text-sm font-medium opacity-[0.65] mb-1.5 truncate">{u.name}</p>
                <p className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5 font-semibold text-[1.75rem] short:text-2xl tracking-[-0.03em] leading-[1.15]">
                  {u.signature.map((w, k) => <span key={w} className={`${k === 0 ? 'pop origin-left' : 'rise'} inline-block max-w-full break-all`} style={{ animationDelay: `${240 + i * 110 + k * 80}ms`, ...(i === 0 && k === 0 ? { color: '#c2361a' } : null) }}>{w}</span>)}
                </p>
              </Rise>
            ))}
          </div>
        </Body>
      ),
      card: nm => ({ ...PAPER, title, kicker: 'Signature words', big: sigUsers[0].signature[0], sub: [`(${nm(sigUsers[0].name)})`], rows: sigUsers.map(u => [nm(u.name), u.signature.slice(0, 3).join(', ')]) }),
    });
  }

  // ---- Phrase on repeat
  if (a.topPhrase) {
    const p = a.topPhrase;
    add({
      id: 'phrase', ...INK, haptic: 450, wipe: true,
      render: () => (
        <Body>
          <Kicker>On repeat</Kicker>
          <Big accent pop delay={160} size={HERO_SM}>“{p.phrase}”</Big>
          <Sub delay={320}>{fmt(p.n)} times, mostly by {p.by}.</Sub>
        </Body>
      ),
      card: nm => ({ ...INK, title, kicker: 'On repeat', big: `“${p.phrase}”`, sub: [`${fmt(p.n)} times, mostly ${nm(p.by)}`] }),
    });
  }

  // ---- Media
  if (a.mediaTotal >= 10) {
    const kinds = (Object.entries(a.mediaTotals) as [MediaKind, number][]).sort((x, y) => y[1] - x[1]);
    const typed = kinds.some(([k]) => k !== 'media');
    const mu = [...a.users].sort((x, y) => y.mediaTotal - x.mediaTotal)[0];
    const voice = a.mediaTotals.voice || 0;
    add({
      id: 'media', ...PAPER, haptic: 1000,
      render: () => (
        <Body>
          <Kicker>Shared</Kicker>
          <Big accent size={heroFor(fmt(a.mediaTotal))}><Odometer value={a.mediaTotal} /></Big>
          <Sub>{typed ? 'photos, videos, voice notes and more' : 'photos, videos and stickers'}. {mu.name} sent the most ({fmt(mu.mediaTotal)}).</Sub>
          {typed && (
            <div className="mt-5 short:mt-3">
              {kinds.slice(0, 4).map(([k, n], i) => (
                <p key={k} style={step(i, 260)} className={`rise ${ROW} short:[&:nth-of-type(n+4)]:hidden tiny:[&:nth-of-type(n+3)]:hidden`}><span className="truncate">{MEDIA_LABEL[k][n === 1 ? 0 : 1]}</span><span className="font-semibold tnum shrink-0">{fmt(n)}</span></p>
              ))}
            </div>
          )}
          <Note delay={700}>{voice > a.mediaTotal / 3 ? 'Type karna mana hai?' : 'Memes ka godown.'}</Note>
        </Body>
      ),
      card: nm => ({ ...PAPER, title, kicker: 'We shared', big: fmt(a.mediaTotal), sub: [typed ? 'photos, videos & voice notes' : 'photos, videos & stickers', `most by ${nm(mu.name)}`] }),
    });
  }

  // ---- Rapid fire
  if (a.rapid.n >= 10 && a.rapid.date) {
    const r = a.rapid;
    add({
      id: 'rapid', ...PAPER, haptic: 1550,
      render: () => (
        <Body>
          <Kicker>Rapid fire</Kicker>
          <div className="relative">
            <BubbleBurst n={r.n} />
            <Big accent delay={700}><Odometer value={r.n} delay={800} /></Big>
          </div>
          <Sub delay={850}>messages in a single minute, on {fmtDateY(r.date!)} at {r.date!.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}.</Sub>
          <Note delay={1000} typing>Ungliyaan garam.</Note>
        </Body>
      ),
      card: () => ({ ...PAPER, title, kicker: 'Rapid fire', big: `${r.n} in 1 min`, sub: [`on ${fmtDateY(r.date!)}`] }),
    });
  }

  // ---- Longest message
  if (a.longestMessage && a.longestMessage.words >= 40) {
    const l = a.longestMessage;
    add({
      id: 'essay', ...PAPER, duration: 9000,
      render: () => (
        <Body>
          <Kicker>The longest message</Kicker>
          <Rise delay={80} className="mt-4 short:mt-3 mb-4">
            <div className="bg-surface border border-line rounded-card px-5 py-4 short:py-3 text-base leading-normal break-words line-clamp-[9] short:line-clamp-6 tiny:line-clamp-4">
              {l.content.slice(0, 420)}{l.content.length > 420 ? '…' : ''}
            </div>
          </Rise>
          <Sub><b className="font-semibold tnum">{fmt(l.words)}</b> words, by {l.sender}.</Sub>
          <Note delay={550}>Yeh message nahi, essay hai.</Note>
        </Body>
      ),
    });
  }

  // ---- Group awards
  if (a.isGroup && a.awards.length >= 2) {
    // As many awards as fit the height: 5, or 4 on shorter screens. The share image has the rest.
    const hideAt = (i: number) => (i >= 5 ? 'hidden' : i >= 4 ? 'short:hidden' : '');
    const more = (n: number) => `${a.awards.length - n} more in the share image`;
    add({
      id: 'awards', ...PAPER, duration: 10000,
      render: () => (
        <Body>
          <Kicker>The group awards</Kicker>
          <ul className="mt-4 short:mt-3">
            {a.awards.map((w, i) => (
              <li key={w.title} className={`rise s-rule-t py-2.5 short:py-1.5 ${hideAt(i)}`} style={{ animationDelay: `${100 + Math.min(i, 5) * 90}ms` }}>
                <span className="block text-sm font-medium opacity-[0.65]">{w.title}</span>
                <span className="block font-semibold text-xl short:text-lg tracking-[-0.02em] leading-tight truncate">{w.name}</span>
                <span className="block text-sm opacity-[0.65] leading-snug">{w.detail}</span>
              </li>
            ))}
            {a.awards.length > 5 && <li className="short:hidden s-rule-t pt-2.5 text-sm opacity-[0.65]">{more(5)}</li>}
            {a.awards.length > 4 && <li className="hidden short:block s-rule-t pt-1.5 text-sm opacity-[0.65]">{more(4)}</li>}
          </ul>
        </Body>
      ),
      card: nm => ({ ...PAPER, title, kicker: 'This group’s', big: 'Awards', rows: a.awards.slice(0, 6).map(w => [w.title, w.name.split(' & ').map(nm).join(' & ')]) }),
    });
  }

  // ---- More slides, kept in their own file
  for (const s of extraSlides(ctx)) add(s);

  // ---- Chat type
  const p = a.personality;
  add({
    id: 'type', ...PAPER, haptic: 500, duration: 8000, wipe: true,
    render: () => (
      <Body>
        <Kicker>{a.isGroup || solo ? `${we} is` : 'You two are'}</Kicker>
        <Big pop delay={160} size={HERO_SM}>{p.title}</Big>
        <Sub delay={320}>{p.line}</Sub>
        <div className="s-rule-t mt-6 short:mt-4 pt-3 short:pt-2.5">
          <p className="text-[0.9375rem] leading-snug break-words">
            {p.traits.map((t, i) => <span key={t} className="rise inline-block whitespace-pre-wrap" style={step(i, 480, 90)}><span className="opacity-[0.7]">{i ? ' · ' : ''}{t}</span></span>)}
          </p>
        </div>
      </Body>
    ),
    card: () => ({ ...PAPER, title, kicker: a.isGroup || solo ? `${we} is` : 'We are', big: p.title, sub: [p.line, ...p.traits.slice(0, 3)] }),
  });

  // ---- Summary
  const summaryRows = (nm: (n: string) => string): [string, string][] => [
    ['Messages', fmt(a.total)],
    ...(a.streak.days >= 2 ? [['Longest streak', `${a.streak.days} days`] as [string, string]] : []),
    ['Busiest hour', fmtHour(a.peakHour)],
    ...(a.topEmojis[0] ? [['Top emoji', a.topEmojis[0].key] as [string, string]] : []),
    ['Top chatter', nm(u1?.name ?? '-')],
    ...(a.ghost ? [['Ghost', nm(a.ghost.name)] as [string, string]] : []),
    ['Chat type', p.title.replace(/^The /, '')],
  ];
  add({
    id: 'summary', ...INK, interactive: true, haptic: 300,
    render: () => (
      <Body className="!justify-start short:!pt-[4.75rem]">
        <Burst emoji={a.topEmojis[0]?.key} accent={ACCENT} />
        <div className="s-stamp">
        <p className="text-[clamp(0.9375rem,min(4.2cqw,2.6svh),1.0625rem)] font-medium leading-snug"><span className="opacity-[0.65]">{title}</span></p>
        <h2 className="font-semibold text-[1.75rem] short:text-2xl leading-[1.15] tracking-[-0.02em] mt-2 mb-5 short:mb-3 break-words line-clamp-2">{chatName}</h2>
        {summaryRows(n => n).map(([k, v], i) => (
          <div key={k} className={`${ROW} rise`} style={step(i, 380, 80)}>
            <span className="opacity-[0.65] shrink-0">{k}</span>
            <span className="font-semibold text-xl short:text-lg tnum text-right leading-tight max-w-[62%] break-words" style={i === 0 ? { color: ACCENT } : undefined}>{v}</span>
          </div>
        ))}
        <Rise as="p" delay={960} className="s-rule-t pt-3 text-sm"><span className="opacity-[0.65]">Made on this device. Nothing was uploaded.</span></Rise>
        <Rise delay={1040} className="mt-3 tiny:hidden">{ctx.badge}</Rise>
        </div>
      </Body>
    ),
    card: (nm, hidden) => ({ ...INK, title, kicker: !hidden ? chatName : a.isGroup ? 'Our group chat' : solo ? nm(u1?.name ?? '') : `${nm(u1?.name ?? '')} & ${nm(u2?.name ?? '')}`, big: fmt(a.total), sub: ['messages'], rows: summaryRows(nm).slice(1) }),
  });

  // ---- What next
  add({ id: 'end', ...INK, interactive: true, render: () => ctx.end });

  return slides;
};
