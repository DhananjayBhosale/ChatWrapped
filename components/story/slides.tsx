import React from 'react';
import type { Analysis, MediaKind } from '../../types';
import type { CardSpec } from '../../utils/card';
import { formatDuration } from '../../utils/analyze';
import { Calendar, Clock, Odometer, Rise, fmt, fmtDate, fmtDateY, fmtHour, plural } from './parts';

// Every slide says what was counted, plainly. No labels about what kind of person someone is,
// and no guesses about what a message was (a photo is a photo, not a meme).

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

/** Pastel slide colours. Text is always the same soft ink; accent is the darker shade of the background. */
export const INK = '#2f2a33';
export const P = {
  cream: { bg: '#f7f3ec', accent: '#c4b49b' },
  peach: { bg: '#fbe4d8', accent: '#e39d7e' },
  butter: { bg: '#f8eec8', accent: '#d3ad45' },
  mint: { bg: '#d9efe3', accent: '#6fb994' },
  sky: { bg: '#dbe7f6', accent: '#7ca3d4' },
  lilac: { bg: '#e7dff5', accent: '#9f88cf' },
  blush: { bg: '#f6dde7', accent: '#d58aa8' },
} as const;
type Tone = keyof typeof P;
const LINE_COLOR = 'rgba(47,42,51,0.1)';

/** Keeps "1 d 17 h" and "50% · 50%" together on one line. */
const nb = (s: string) => s.replace(/ /g, ' ');

const DAYS = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
const MEDIA_LABEL: Record<MediaKind, string> = {
  photo: 'photo', video: 'video', voice: 'voice note', sticker: 'sticker', gif: 'GIF',
  document: 'document', contact: 'contact', location: 'location', media: 'photo or video',
};
const time = (d: Date) => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

const Kicker: React.FC<{ children: React.ReactNode; delay?: number }> = ({ children, delay = 80 }) => (
  <Rise as="p" delay={delay} className="font-semibold text-[clamp(1.05rem,min(5cqw,3.1svh),1.4rem)] leading-snug opacity-75">{children}</Rise>
);
const Big: React.FC<{ children: React.ReactNode; delay?: number; size?: string }> = ({ children, delay = 160, size = 'text-[clamp(3rem,min(21cqw,12svh),7.5rem)]' }) => (
  <Rise delay={delay} className={`font-bold ${size} leading-[1] tracking-[-0.02em] my-3 break-words tnum`}>{children}</Rise>
);
const Sub: React.FC<{ children: React.ReactNode; delay?: number }> = ({ children, delay = 300 }) => (
  <Rise as="p" delay={delay} className="text-[clamp(1rem,min(4.4cqw,2.8svh),1.2rem)] font-medium leading-snug max-w-[22rem] mx-auto">{children}</Rise>
);
/** A slide's text column, centred. It stays between the free bands at the top and bottom (see --band-top in index.css). */
const Body: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`relative flex-1 flex flex-col justify-center items-center text-center px-7 tiny:px-6 pt-[var(--band-top)] pb-[var(--band-bottom)] ${className}`}>{children}</div>
);
/** A white panel for lists, so every list on every slide looks the same. */
const Panel: React.FC<{ children: React.ReactNode; delay?: number; className?: string }> = ({ children, delay = 400, className = '' }) => (
  <Rise delay={delay} className={`w-full mt-6 short:mt-4 bg-white/60 rounded-3xl px-5 py-3 short:py-2 text-left ${className}`}>{children}</Rise>
);
/** One line of a list: name on the left, number on the right. */
const Line: React.FC<{ k: React.ReactNode; v: React.ReactNode; className?: string }> = ({ k, v, className = '' }) => (
  <p className={`flex justify-between items-baseline gap-3 py-1.5 short:py-1 text-[1.05rem] short:text-base font-medium border-b last:border-0 ${className}`} style={{ borderColor: LINE_COLOR }}>
    <span className="truncate">{k}</span><span className="font-semibold tnum shrink-0">{v}</span>
  </p>
);
const Bar: React.FC<{ name: string; value: string; pct: number; color: string; delay: number }> = ({ name, value, pct, color, delay }) => (
  <Rise delay={delay} className="mb-3 short:mb-2 w-full text-left">
    <div className="flex justify-between items-baseline gap-3 font-medium text-[1.05rem] short:text-base">
      <span className="truncate">{name}</span><span className="font-semibold tnum shrink-0">{value}</span>
    </div>
    <div className="h-2.5 short:h-2 rounded-full overflow-hidden mt-1 bg-white/70">
      <div className="h-full rounded-full origin-left" style={{ width: `${Math.max(3, pct)}%`, background: color, animation: `fill 0.8s var(--ease-out) ${delay + 150}ms both` }} />
    </div>
  </Rise>
);

/** Two people side by side: the same layout on both sides. */
const Pair: React.FC<{ left: [string, React.ReactNode, string?]; right: [string, React.ReactNode, string?]; delay?: number }> = ({ left, right, delay = 200 }) => (
  <Rise delay={delay} className="grid grid-cols-2 gap-3 w-full mt-6 short:mt-4 mb-4">
    {[left, right].map(([name, value, note], i) => (
      <div key={i} className="bg-white/60 rounded-3xl px-3 py-5 short:py-3 min-w-0">
        <p className="font-medium truncate">{name}</p>
        <p className="font-bold text-[clamp(1.9rem,min(11cqw,6.5svh),3.2rem)] leading-tight tracking-[-0.02em] tnum mt-1">{value}</p>
        {note && <p className="text-sm font-medium opacity-70 mt-0.5">{note}</p>}
      </div>
    ))}
  </Rise>
);

/** A split bar: one person's share of the messages and the other's. */
const Split: React.FC<{ pct: number; accent: string }> = ({ pct, accent }) => (
  <Rise delay={500} className="w-full mt-5 h-3 rounded-full overflow-hidden flex bg-white/70" aria-hidden="true">
    <div className="h-full origin-right" style={{ width: `${pct}%`, background: accent, animation: 'fill 0.8s var(--ease-out) 650ms both' }} />
    <div className="h-full origin-left" style={{ width: `${100 - pct}%`, background: INK, opacity: 0.3, animation: 'fill 0.8s var(--ease-out) 650ms both' }} />
  </Rise>
);

export const buildSlides = (ctx: SlideCtx): Slide[] => {
  const { a, chatName, yearLabel } = ctx;
  const title = `ChatWrapped ${yearLabel}`;
  const inYear = a.year !== null ? ` in ${a.year}` : '';
  const top = a.users.slice(0, a.isGroup ? 5 : 2);
  const [u1, u2] = a.users;
  // A chat with yourself, or a year when only one of the two wrote.
  const solo = !a.isGroup && !u2;
  const slides: Slide[] = [];
  const add = (tone: Tone, s: Omit<Slide, 'duration' | 'bg' | 'ink' | 'accent'> & { duration?: number }) =>
    slides.push({ duration: 7000, bg: P[tone].bg, ink: INK, accent: P[tone].accent, ...s });
  const card = (tone: Tone, c: Omit<CardSpec, 'bg' | 'ink' | 'accent' | 'title'>): CardSpec => ({ bg: P[tone].bg, ink: INK, accent: P[tone].accent, title, ...c });

  // ---- Intro
  add('cream', {
    id: 'intro', duration: 5000,
    render: () => (
      <Body>
        <Kicker>{ctx.isSample ? 'Sample chat · ' : ''}{chatName}</Kicker>
        <Big delay={160} size="text-[clamp(2.6rem,min(15cqw,9svh),5rem)]">ChatWrapped<br /><span style={{ color: P.peach.accent }}>{yearLabel}</span></Big>
        <Sub>A summary of this chat, made on this device.</Sub>
        <Rise delay={450} className="mt-6 short:mt-4">{ctx.badge}</Rise>
        <Rise as="p" delay={600} className="mt-6 short:mt-4 text-sm font-medium opacity-65 max-w-[20rem]">Tap the right side for next and the left side to go back. Hold to pause.</Rise>
      </Body>
    ),
  });

  // ---- First message
  if (a.firstMessage && a.year !== null) {
    const f = a.firstMessage;
    add('lilac', {
      id: 'first',
      render: () => (
        <Body>
          <Kicker>First message of {yearLabel}</Kicker>
          <Rise delay={250} className="mt-5 w-full bg-white rounded-3xl px-5 py-4 text-xl font-medium break-words line-clamp-6">
            {f.content.length > 160 ? f.content.slice(0, 157) + '…' : f.content}
          </Rise>
          <Sub delay={450}>{f.sender} · {fmtDateY(f.date)}, {time(f.date)}</Sub>
        </Body>
      ),
    });
  }

  // ---- Total
  const spanDays = Math.max(1, Math.round((a.dateRange.end.getTime() - a.dateRange.start.getTime()) / 86_400_000) + 1);
  const daily = a.total / spanDays;
  const change = a.vsLastYear !== null ? `${a.vsLastYear >= 0 ? 'Up' : 'Down'} ${Math.abs(Math.round(a.vsLastYear))}% on ${a.vsSameDays ? 'the same days of ' : ''}${(a.year ?? 0) - 1}` : null;
  add('peach', {
    id: 'total', haptic: 600,
    render: () => (
      <Body>
        <Kicker>Messages{inYear}</Kicker>
        <Big><Odometer value={a.total} /></Big>
        <Sub>About {fmt(Math.max(1, daily))} a day.</Sub>
        {change && <Rise delay={450} className="mt-4 bg-white/70 rounded-full px-4 py-1.5 font-semibold">{change}</Rise>}
      </Body>
    ),
    card: () => card('peach', { kicker: `Messages${inYear}`, big: fmt(a.total), sub: [`About ${fmt(Math.max(1, daily))} a day`, ...(change ? [change] : [])] }),
  });

  // ---- Messages per person
  if (!a.isGroup && u1 && u2) {
    const p1 = Math.round((u1.messages / a.total) * 100);
    const p2 = 100 - p1;
    add('butter', {
      id: 'volume',
      render: () => (
        <Body>
          <Kicker>Messages each</Kicker>
          <Pair left={[u1.name, `${p1}%`, `${fmt(u1.messages)} messages`]} right={[u2.name, `${p2}%`, `${fmt(u2.messages)} messages`]} />
          <Split pct={p1} accent={P.butter.accent} />
        </Body>
      ),
      card: nm => card('butter', { kicker: 'Messages each', big: nb(`${p1}% · ${p2}%`), rows: [[nm(u1.name), fmt(u1.messages)], [nm(u2.name), fmt(u2.messages)]] }),
    });
  }
  if (a.isGroup) {
    const max = Math.max(1, top[0]?.messages ?? 1);
    const others = a.users.slice(5).reduce((s, u) => s + u.messages, 0);
    add('butter', {
      id: 'leaders', duration: 9000,
      render: () => (
        <Body>
          <Kicker>Most messages</Kicker>
          <div className="w-full mt-6 short:mt-4">
            {top.map((u, i) => <Bar key={u.name} name={`${i + 1}. ${u.name}`} value={fmt(u.messages)} pct={(u.messages / max) * 100} color={i === 0 ? P.butter.accent : 'rgba(47,42,51,0.45)'} delay={200 + i * 100} />)}
            {others > 0 && <Rise delay={750} className="mt-2 font-medium opacity-75">{a.users.length - 5} others: {fmt(others)} messages</Rise>}
          </div>
        </Body>
      ),
      card: nm => card('butter', { kicker: 'Most messages', big: nm(top[0].name), sub: [`${fmt(top[0].messages)} messages`], rows: top.slice(1, 5).map((u, i) => [`${i + 2}. ${nm(u.name)}`, fmt(u.messages)]) }),
    });
  }

  // ---- Busiest day
  if (a.biggestDay && a.biggestDay.n >= 20) {
    const b = a.biggestDay;
    const times = b.times >= 1.5 ? `About ${Math.round(b.times)} times a usual day.` : '';
    add('blush', {
      id: 'biggest', haptic: 600,
      render: () => (
        <Body>
          <Kicker>Busiest day</Kicker>
          <Big>{fmtDate(b.date)}</Big>
          <Sub>{fmt(b.n)} messages. {times}</Sub>
        </Body>
      ),
      card: () => card('blush', { kicker: 'Busiest day', big: fmtDate(b.date), sub: [`${fmt(b.n)} messages`, times.replace(/\.$/, '')].filter(Boolean) }),
    });
  }

  // ---- Streak
  if (a.streak.days >= 3) {
    const s = a.streak;
    const range = s.start && s.end ? `${fmtDate(s.start)} to ${fmtDate(s.end)}` : '';
    add('mint', {
      id: 'streak',
      render: () => (
        <Body>
          <Kicker>Most days in a row with messages</Kicker>
          <Big><Odometer value={s.days} /></Big>
          <Sub>{range}</Sub>
        </Body>
      ),
      card: () => card('mint', { kicker: 'Most days in a row with messages', big: `${s.days} days`, sub: range ? [range] : [] }),
    });
  }

  // ---- Calendar
  const talked = a.calendar.counts.filter(n => n > 0).length;
  if (a.activeDays >= 20) {
    const counts = a.calendar.counts;
    const peakI = counts.indexOf(Math.max(...counts));
    const peakDay = new Date(a.calendar.start.getFullYear(), a.calendar.start.getMonth(), a.calendar.start.getDate() + peakI);
    add('cream', {
      id: 'calendar', duration: 8000,
      render: () => (
        <Body>
          <Kicker>{a.year !== null ? `Days with messages in ${a.year}` : 'Days with messages, last 12 months'}</Kicker>
          <Big size="text-[clamp(2.6rem,min(14cqw,8svh),4.5rem)]">{talked} <span className="font-medium opacity-60 text-[0.5em]">of {counts.length}</span></Big>
          <Rise delay={200} className="w-full mt-2"><Calendar start={a.calendar.start} counts={counts} color={P.peach.accent} empty="rgba(47,42,51,0.08)" ring={INK} /></Rise>
          <Rise delay={800} className="flex flex-wrap justify-center items-center gap-x-5 gap-y-1 mt-3 text-sm font-medium">
            <span>Busiest: {fmtDate(peakDay)}, {fmt(counts[peakI])}</span>
            <span className="inline-flex items-center gap-1.5 opacity-80">Fewer {[0.3, 0.5, 0.75, 1].map(o => <span key={o} className="w-3 h-3 rounded-sm" style={{ background: P.peach.accent, opacity: o }} aria-hidden="true" />)} More</span>
          </Rise>
        </Body>
      ),
      card: () => card('cream', { kicker: a.year !== null ? `Days with messages in ${a.year}` : 'Days with messages', big: `${talked} days`, sub: [`out of ${counts.length}`] }),
    });
  }

  // ---- Busiest hour
  const h = a.peakHour;
  add('sky', {
    id: 'clock', haptic: 1200,
    render: () => (
      <Body>
        <Kicker>Busiest hour</Kicker>
        <Big>{fmtHour(h)}</Big>
        <Rise delay={150} className="w-full mt-2 mb-4"><Clock hourly={a.hourly} peak={h} ink={INK} accent={P.sky.accent} /></Rise>
        <Sub delay={1000}>{fmt(a.hourly[h])} messages were sent between {fmtHour(h)} and {fmtHour((h + 1) % 24)}.</Sub>
      </Body>
    ),
    card: () => card('sky', { kicker: 'Busiest hour', big: fmtHour(h), sub: [`${fmt(a.hourly[h])} messages in that hour`] }),
  });

  // ---- Weekday
  const maxDay = Math.max(1, ...a.weekday);
  const bd = a.weekday.indexOf(maxDay);
  add('mint', {
    id: 'weekday',
    render: () => (
      <Body>
        <Kicker>Busiest day of the week</Kicker>
        <Big size="text-[clamp(2.4rem,min(14cqw,8svh),5rem)]">{DAYS[bd]}</Big>
        <div className="flex items-end gap-2 w-full h-[clamp(6rem,19svh,10rem)] mt-4 short:mt-2 mb-4" aria-hidden="true">
          {a.weekday.map((n, i) => (
            <div key={i} className="flex-1 flex flex-col items-center justify-end h-full">
              <div className="grow-y w-full rounded-t-xl" style={{ height: `${Math.max(4, (n / maxDay) * 100)}%`, background: i === bd ? P.mint.accent : 'rgba(47,42,51,0.18)', animationDelay: `${250 + i * 60}ms` }} />
              <span className="mt-1 text-sm font-semibold">{'SMTWTFS'[i]}</span>
            </div>
          ))}
        </div>
        <Sub delay={700}>{fmt(maxDay)} messages on {DAYS[bd]}.</Sub>
      </Body>
    ),
    card: () => card('mint', { kicker: 'Busiest day of the week', big: DAYS[bd], sub: [`${fmt(maxDay)} messages`] }),
  });

  // ---- Longest gap
  if (a.silence) {
    const s = a.silence;
    const starters = [...a.users].sort((x, y) => y.starts - x.starts).slice(0, a.isGroup ? 3 : 2);
    const range = s.start && s.end ? `${fmtDate(s.start)} to ${fmtDate(s.end)}.` : '';
    add('lilac', {
      id: 'silence',
      render: () => (
        <Body>
          <Kicker>Longest gap between messages</Kicker>
          <Big>{nb(formatDuration(s.hours * 3600))}</Big>
          <Sub>{range} The next message was from {s.breaker}.</Sub>
          <Panel>
            <p className="text-sm font-semibold opacity-70 pb-1">First message after 6 hours or more</p>
            {starters.map(u => <Line key={u.name} k={u.name} v={plural(u.starts, 'time')} />)}
          </Panel>
        </Body>
      ),
      card: nm => card('lilac', { kicker: 'Longest gap between messages', big: nb(formatDuration(s.hours * 3600)), sub: [range.replace(/\.$/, ''), `Next message from ${nm(s.breaker)}`].filter(Boolean) }),
    });
  }

  // ---- Replies after a day or more (two people: both shown the same way)
  if (!a.isGroup && u1 && u2 && u1.leftOnRead + u2.leftOnRead >= 3) {
    add('cream', {
      id: 'waits',
      render: () => (
        <Body>
          <Kicker>Replies sent a day or more later</Kicker>
          <Pair left={[u1.name, fmt(u1.leftOnRead), 'replies']} right={[u2.name, fmt(u2.leftOnRead), 'replies']} />
          <Sub delay={500}>The longest wait for a reply was {nb(formatDuration(a.longestWaitHours * 3600))}.</Sub>
        </Body>
      ),
    });
  }

  // ---- Reply time
  if (!a.isGroup && u1 && u2 && u1.replyMedianSec !== null && u2.replyMedianSec !== null) {
    const r1 = nb(formatDuration(u1.replyMedianSec)), r2 = nb(formatDuration(u2.replyMedianSec));
    add('peach', {
      id: 'speed',
      render: () => (
        <Body>
          <Kicker>Usual time to reply</Kicker>
          <Pair left={[u1.name, r1]} right={[u2.name, r2]} />
          <Sub delay={500}>The middle value of replies sent within 6 hours.</Sub>
        </Body>
      ),
      card: nm => card('peach', { kicker: 'Usual time to reply', big: `${r1} · ${r2}`, rows: [[nm(u1.name), r1], [nm(u2.name), r2]] }),
    });
  }

  // ---- Good morning / good night
  if (a.gmTotal + a.gnTotal >= 10) {
    const people = a.users.slice(0, a.isGroup ? 4 : 2);
    add('butter', {
      id: 'greet',
      render: () => (
        <Body>
          <Kicker>Good morning and good night messages</Kicker>
          <Big size="text-[clamp(3rem,min(17cqw,10svh),6rem)]"><Odometer value={a.gmTotal + a.gnTotal} /></Big>
          <Sub>{fmt(a.gmTotal)} good morning, {fmt(a.gnTotal)} good night.</Sub>
          <Panel>
            <p className="grid grid-cols-[1fr_4.5rem_3.5rem] gap-x-2 text-sm font-semibold opacity-70 pb-1"><span /><span className="text-right">Morning</span><span className="text-right">Night</span></p>
            {people.map(u => (
              <p key={u.name} className="grid grid-cols-[1fr_4.5rem_3.5rem] gap-x-2 py-1.5 short:py-1 font-medium border-t tiny:[&:nth-child(n+4)]:hidden" style={{ borderColor: LINE_COLOR }}><span className="truncate">{u.name}</span><span className="tnum text-right">{fmt(u.gm)}</span><span className="tnum text-right">{fmt(u.gn)}</span></p>
            ))}
          </Panel>
        </Body>
      ),
      card: nm => card('butter', { kicker: 'Good morning and good night', big: fmt(a.gmTotal + a.gnTotal), sub: [`${fmt(a.gmTotal)} good morning · ${fmt(a.gnTotal)} good night`], rows: people.map(u => [nm(u.name), `${fmt(u.gm)} · ${fmt(u.gn)}`]) }),
    });
  }

  // ---- Emojis
  if (a.emojiTotal >= 10 && a.topEmojis.length) {
    const t3 = a.topEmojis.slice(0, 3);
    const maxE = t3[0].n;
    add('blush', {
      id: 'emojis', haptic: 900,
      render: () => (
        <Body>
          <Kicker>Most used emojis</Kicker>
          <div className="grid grid-cols-3 gap-3 w-full mt-5 short:mt-3 items-end h-[clamp(9rem,25svh,15rem)]">
            {t3.map((e, i) => (
              <div key={e.key} className="flex flex-col items-center justify-end h-full">
                <div className="text-5xl short:text-4xl mb-2 rise" style={{ animationDelay: `${450 + i * 120}ms` }}>{e.key}</div>
                <div className="grow-y w-full rounded-t-2xl bg-white/70 flex justify-center pt-2 font-bold text-lg tnum" style={{ height: `${Math.max(24, (e.n / maxE) * 100)}%`, animationDelay: `${200 + i * 120}ms` }}>{fmt(e.n)}</div>
              </div>
            ))}
          </div>
          <Panel delay={700}>
            {a.users.slice(0, a.isGroup ? 4 : 2).filter(u => u.emojis[0]).map(u => (
              <Line key={u.name} className="tiny:[&:nth-child(n+3)]:hidden" k={`Most used by ${u.name}`} v={<span className="text-2xl">{u.emojis[0].key}</span>} />
            ))}
          </Panel>
        </Body>
      ),
      card: () => card('blush', { kicker: 'Most used emojis', big: nb(`${t3[0].key} ${fmt(t3[0].n)}`), sub: t3.slice(1).map(e => `${e.key} ${fmt(e.n)}`) }),
    });
  }

  // ---- Laughs
  if (a.laughs.total >= 20) {
    const lu = [...a.users].sort((x, y) => y.laughs - x.laughs)[0];
    add('mint', {
      id: 'laughs',
      render: () => (
        <Body>
          <Kicker>Messages with a laugh</Kicker>
          <Big><Odometer value={a.laughs.total} /></Big>
          <Sub>Counting haha, lol, 😂 and 🤣. Most were from {lu.name} ({fmt(lu.laughs)}).</Sub>
          {a.laughs.longest.length >= 8 && (
            <Panel delay={500} className="text-center">
              <p className="text-sm font-semibold opacity-70">Longest one, from {a.laughs.longestBy}</p>
              <p className="font-bold text-2xl short:text-xl break-all leading-tight mt-1">“{a.laughs.longest.slice(0, 40)}”</p>
            </Panel>
          )}
        </Body>
      ),
      card: nm => card('mint', { kicker: 'Messages with a laugh', big: fmt(a.laughs.total), sub: [`Most from ${nm(lu.name)}`] }),
    });
  }

  // ---- Words each person uses more
  const sigUsers = a.users.slice(0, a.isGroup ? 4 : 2).filter(u => u.signature.length >= 2);
  if (sigUsers.length >= 2) {
    add('sky', {
      id: 'words', duration: 8000,
      render: () => (
        <Body>
          <Kicker>Words each person uses more than the others</Kicker>
          <div className="w-full mt-5 short:mt-3 space-y-3 short:space-y-2">
            {sigUsers.map((u, i) => (
              <Rise key={u.name} delay={250 + i * 130} className="bg-white/60 rounded-3xl px-4 py-3 short:py-2 short:[&:nth-child(n+4)]:hidden">
                <p className="font-semibold truncate">{u.name}</p>
                <div className="flex flex-wrap justify-center gap-2 mt-1.5">
                  {u.signature.map(w => <span key={w} className="max-w-full break-all bg-white rounded-full px-3 py-0.5 font-medium">{w}</span>)}
                </div>
              </Rise>
            ))}
          </div>
        </Body>
      ),
      card: nm => card('sky', { kicker: 'Words each person uses more', big: sigUsers[0].signature[0], sub: [`(${nm(sigUsers[0].name)})`], rows: sigUsers.map(u => [nm(u.name), u.signature.slice(0, 3).join(', ')]) }),
    });
  }

  // ---- Most repeated phrase
  if (a.topPhrase) {
    const p = a.topPhrase;
    add('lilac', {
      id: 'phrase',
      render: () => (
        <Body>
          <Kicker>Most repeated phrase</Kicker>
          <Big size="text-[clamp(2.4rem,min(13cqw,8svh),5rem)]">“{p.phrase}”</Big>
          <Sub>{fmt(p.n)} times, most often from {p.by}.</Sub>
        </Body>
      ),
      card: nm => card('lilac', { kicker: 'Most repeated phrase', big: `“${p.phrase}”`, sub: [`${fmt(p.n)} times, most often from ${nm(p.by)}`] }),
    });
  }

  // ---- Photos, videos and files
  if (a.mediaTotal >= 10) {
    const kinds = (Object.entries(a.mediaTotals) as [MediaKind, number][]).sort((x, y) => y[1] - x[1]);
    const typed = kinds.some(([k]) => k !== 'media');
    const mu = [...a.users].sort((x, y) => y.mediaTotal - x.mediaTotal)[0];
    add('sky', {
      id: 'media',
      render: () => (
        <Body>
          <Kicker>Photos, videos and files shared</Kicker>
          <Big><Odometer value={a.mediaTotal} /></Big>
          {typed && (
            <Rise delay={400} className="flex flex-wrap justify-center gap-2 mt-2">
              {kinds.slice(0, 5).map(([k, n]) => <span key={k} className="bg-white/70 rounded-full px-3 py-1 font-medium">{plural(n, MEDIA_LABEL[k])}</span>)}
            </Rise>
          )}
          <Sub delay={550}>Most were shared by {mu.name} ({fmt(mu.mediaTotal)}).</Sub>
        </Body>
      ),
      card: nm => card('sky', { kicker: 'Photos, videos and files shared', big: fmt(a.mediaTotal), sub: [`Most shared by ${nm(mu.name)}`] }),
    });
  }

  // ---- Most in one minute
  if (a.rapid.n >= 10 && a.rapid.date) {
    const r = a.rapid;
    add('peach', {
      id: 'rapid',
      render: () => (
        <Body>
          <Kicker>Most messages in one minute</Kicker>
          <Big><Odometer value={r.n} /></Big>
          <Sub>On {fmtDateY(r.date!)} at {time(r.date!)}.</Sub>
        </Body>
      ),
      card: () => card('peach', { kicker: 'Most messages in one minute', big: fmt(r.n), sub: [`On ${fmtDateY(r.date!)}`] }),
    });
  }

  // ---- Longest message
  if (a.longestMessage && a.longestMessage.words >= 40) {
    const l = a.longestMessage;
    add('cream', {
      id: 'essay', duration: 9000,
      render: () => (
        <Body>
          <Kicker>Longest message</Kicker>
          <Rise delay={200} className="mt-4 w-full bg-white rounded-3xl px-5 py-4 short:py-3 text-base font-medium text-left break-words line-clamp-[9] short:line-clamp-6 tiny:line-clamp-4">
            {l.content.slice(0, 420)}{l.content.length > 420 ? '…' : ''}
          </Rise>
          <Sub delay={400}>{fmt(l.words)} words, from {l.sender}.</Sub>
        </Body>
      ),
    });
  }

  // ---- Group: who did each thing most
  if (a.isGroup && a.awards.length >= 2) {
    const hideAt = (i: number) => (i >= 5 ? 'hidden' : i >= 4 ? 'short:hidden' : '');
    add('butter', {
      id: 'awards', duration: 10000,
      render: () => (
        <Body>
          <Kicker>Who did what most</Kicker>
          <ul className="w-full mt-5 short:mt-3 space-y-2 short:space-y-1.5">
            {a.awards.map((w, i) => (
              <li key={w.title} className={`rise bg-white/60 rounded-2xl px-4 py-2 short:py-1.5 ${hideAt(i)}`} style={{ animationDelay: `${200 + i * 100}ms` }}>
                <span className="block text-sm font-medium opacity-70">{w.title}</span>
                <span className="block font-bold text-lg short:text-base leading-tight truncate">{w.name}</span>
                <span className="block text-sm font-medium opacity-80">{w.detail}</span>
              </li>
            ))}
          </ul>
        </Body>
      ),
      card: nm => card('butter', { kicker: 'Who did what most', big: a.awards[0].name.split(' & ').map(nm).join(' & '), sub: [a.awards[0].title], rows: a.awards.slice(1, 6).map(w => [w.title, w.name.split(' & ').map(nm).join(' & ')]) }),
    });
  }

  // ---- Summary
  const summaryRows = (nm: (n: string) => string): [string, string][] => [
    ['Messages', fmt(a.total)],
    ['Days with messages', fmt(a.activeDays)],
    ...(a.streak.days >= 2 ? [['Most days in a row', `${a.streak.days}`] as [string, string]] : []),
    ['Busiest hour', fmtHour(a.peakHour)],
    ['Busiest day', DAYS[bd].replace(/s$/, '')],
    ...(a.topEmojis[0] ? [['Most used emoji', a.topEmojis[0].key] as [string, string]] : []),
    ['Most messages', nm(u1?.name ?? '-')],
  ];
  add('cream', {
    id: 'summary', interactive: true, haptic: true,
    render: () => (
      <Body className="!justify-start short:!pt-[4.75rem]">
        <Rise delay={100} className="w-full bg-white rounded-[28px] p-6 short:p-4 mt-2 short:mt-0">
          <p className="text-sm font-semibold opacity-70">{title}</p>
          <p className="font-bold text-2xl short:text-xl leading-tight mt-1 mb-4 short:mb-2 break-words line-clamp-2">{chatName}</p>
          {summaryRows(n => n).map(([k, v], i) => (
            <div key={k} className="flex justify-between items-baseline gap-3 border-t py-2 short:py-1 rise text-left" style={{ animationDelay: `${300 + i * 60}ms`, borderColor: LINE_COLOR }}>
              <span className="font-medium shrink-0">{k}</span><span className="font-bold text-lg short:text-base text-right leading-tight max-w-[58%] break-words">{v}</span>
            </div>
          ))}
          <p className="text-xs font-medium opacity-60 mt-3 short:mt-2">Made on this device. Nothing was uploaded.</p>
        </Rise>
        <Rise delay={800} className="mt-4 short:mt-3 tiny:hidden">{ctx.badge}</Rise>
      </Body>
    ),
    card: (nm, hidden) => card('cream', { kicker: !hidden ? chatName : a.isGroup ? 'Our group chat' : solo ? nm(u1?.name ?? '') : `${nm(u1?.name ?? '')} & ${nm(u2?.name ?? '')}`, big: fmt(a.total), sub: ['messages'], rows: summaryRows(nm).slice(1) }),
  });

  // ---- What next
  add('cream', { id: 'end', interactive: true, render: () => ctx.end });

  return slides;
};
