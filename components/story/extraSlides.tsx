import React from 'react';
import type { Slide, SlideCtx } from './slides';
import { Rise, fmt, plural } from './parts';

// Three more slides, worked out from numbers the analysis already has.
// Each one is left out when the chat has nothing worth saying about it.

type Extra = Omit<Slide, 'duration'>;

const ACCENT = '#ff5a36';
const PAPER = { bg: '#f6f5f1', ink: '#121212', accent: ACCENT };
const INK = { bg: '#121212', ink: '#f6f5f1', accent: ACCENT };

const Frame: React.FC<{ kicker: string; big: React.ReactNode; sub: React.ReactNode; note: string; children?: React.ReactNode }> = ({ kicker, big, sub, note, children }) => (
  <div className="relative flex-1 flex flex-col justify-center px-5 pt-[var(--band-top)] pb-[var(--band-bottom)]">
    <Rise as="p" className="text-[clamp(0.9375rem,min(4.2cqw,2.6svh),1.0625rem)] font-medium leading-snug"><span className="opacity-[0.65]">{kicker}</span></Rise>
    <Rise delay={60} className="font-semibold text-[clamp(2.8rem,min(17cqw,10svh),6rem)] leading-[0.95] tracking-[-0.045em] mt-3 mb-4 short:mt-2 short:mb-3 break-words" style={{ color: ACCENT }}>{big}</Rise>
    <Rise as="p" delay={120} className="text-[clamp(1rem,min(4.4cqw,2.8svh),1.125rem)] leading-snug max-w-[34ch]">{sub}</Rise>
    {children}
    <Rise delay={240} className="s-rule-t mt-6 short:mt-4 pt-3 short:pt-2.5">
      <p className="text-[0.9375rem] leading-snug opacity-[0.7] break-words">{note}</p>
    </Rise>
  </div>
);

/** Messages sent between midnight and 5 AM, as a share of the chat. */
const afterMidnight = ({ a }: SlideCtx): Extra | null => {
  const n = a.hourly.slice(0, 5).reduce((s, x) => s + x, 0);
  const pct = Math.round((n / Math.max(1, a.total)) * 100);
  if (a.total < 200 || pct < 10) return null;
  const most = Math.max(1, ...a.hourly);
  const title = `ChatWrapped ${a.year ?? 'all time'}`;
  return {
    id: 'midnight', ...INK, haptic: true,
    render: () => (
      <Frame kicker="After midnight" big={`${pct}%`}
        sub={<>of this chat happens between 12 and 5 AM. That’s <b className="font-semibold tnum">{fmt(n)}</b> messages.</>}
        note={pct < 20 ? 'Thoda late, par theek hai.' : pct < 35 ? 'Neend kisko chahiye.' : 'Yeh chat suraj se allergic hai.'}>
        <Rise delay={180} className="mt-5 flex items-end gap-[3px] h-16" >
          {a.hourly.map((v, h) => (
            <span key={h} aria-hidden="true" className="grow-y flex-1 rounded-[2px]"
              style={{ height: `${Math.max(4, (v / most) * 100)}%`, background: h < 5 ? ACCENT : 'currentColor', opacity: h < 5 ? 1 : 0.3, animationDelay: `${200 + h * 18}ms` }} />
          ))}
        </Rise>
      </Frame>
    ),
    card: () => ({ ...INK, title, kicker: 'After midnight', big: `${pct}%`, sub: ['of our chat is between 12 and 5 AM', `${fmt(n)} messages`] }),
  };
};

/** Who writes again after a full day with no reply, most often. */
const followUp = ({ a }: SlideCtx): Extra | null => {
  if (a.users.length < 2) return null;
  const [top, next] = [...a.users].sort((x, y) => y.doubleTexts - x.doubleTexts);
  if (top.doubleTexts < 3 || top.doubleTexts === next.doubleTexts) return null;
  const title = `ChatWrapped ${a.year ?? 'all time'}`;
  return {
    id: 'followup', ...PAPER,
    render: () => (
      <Frame kicker="No reply? No problem" big={top.name}
        sub={<>wrote again after a full day with no reply, <b className="font-semibold tnum">{plural(top.doubleTexts, 'time')}</b>.</>}
        note="Reply nahi aaya. Phir bhi likh diya." />
    ),
    card: nm => ({ ...PAPER, title, kicker: 'No reply? No problem', big: nm(top.name), sub: [`wrote again ${plural(top.doubleTexts, 'time')}`, 'after a full day with no reply'] }),
  };
};

/** Saturdays and Sundays against working days, per day. */
const weekend = ({ a }: SlideCtx): Extra | null => {
  const w = a.weekday;
  const off = (w[0] + w[6]) / 2;
  const work = (w[1] + w[2] + w[3] + w[4] + w[5]) / 5;
  if (a.total < 200 || off < 1 || work < 1) return null;
  const more = off >= work;
  const times = more ? off / work : work / off;
  if (times < 1.25) return null;
  const x = `${times.toFixed(1).replace(/\.0$/, '')}×`;
  const title = `ChatWrapped ${a.year ?? 'all time'}`;
  const rows: [string, number][] = [['Sat and Sun', off], ['Mon to Fri', work]];
  return {
    id: 'weekend', ...PAPER,
    render: () => (
      <Frame kicker={more ? 'This is a weekend chat' : 'This is a weekday chat'} big={x}
        sub={more ? 'more messages on a Saturday or Sunday than on a working day.' : 'more messages on a working day than on a Saturday or Sunday.'}
        note={more ? 'Mon to Fri: busy. Sat, Sun: full power.' : 'Class aur office ke beech ka timepass.'}>
        <Rise delay={180} className="mt-5 space-y-2.5">
          {rows.map(([label, v], i) => (
            <div key={label}>
              <div className="flex justify-between text-sm"><span className="opacity-[0.65]">{label}</span><span className="font-semibold tnum">{fmt(v)} a day</span></div>
              <span className="block h-2 mt-1" aria-hidden="true">
                <span className="s-bar block h-full rounded-[2px]" style={{ width: `${Math.max(2, (v / Math.max(off, work)) * 100)}%`, background: (i === 0) === more ? ACCENT : 'currentColor', opacity: (i === 0) === more ? 1 : 0.3, animationDelay: `${220 + i * 80}ms` }} />
              </span>
            </div>
          ))}
        </Rise>
      </Frame>
    ),
    card: () => ({ ...PAPER, title, kicker: more ? 'A weekend chat' : 'A weekday chat', big: x, sub: [more ? 'more on Sat and Sun' : 'more on working days'], rows: rows.map(([k, v]) => [k, fmt(v)]) }),
  };
};

export const extraSlides = (ctx: SlideCtx): Extra[] =>
  [afterMidnight, followUp, weekend].map(build => build(ctx)).filter((s): s is Extra => s !== null);
