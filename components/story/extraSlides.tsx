import type { Slide, SlideCtx } from './slides';
import { ACCENT, Big, Body, HERO, HERO_MD, HERO_SM, INK, Kicker, Note, PAPER, ROW, Sub, landed, step } from './bits';
import { Odometer, fmt, fmtHour, nb, plural1 } from './parts';

// Three more slides, worked out from numbers the analysis already has.
// Each one is left out when the chat has nothing worth saying about it.

type Extra = Omit<Slide, 'duration'>;

/** Messages sent between midnight and 5 AM, as a share of the chat. */
const afterMidnight = ({ a }: SlideCtx): Extra | null => {
  const n = a.hourly.slice(0, 5).reduce((s, x) => s + x, 0);
  const pct = Math.round((n / Math.max(1, a.total)) * 100);
  if (a.total < 200 || pct < 10) return null;
  const most = Math.max(1, ...a.hourly);
  const title = `ChatWrapped ${a.year ?? 'all time'}`;
  return {
    id: 'midnight', ...INK, haptic: landed(900), wipe: true,
    render: () => (
      <Body>
        <Kicker>After midnight</Kicker>
        <Big accent size={HERO}><Odometer value={pct} suffix="%" /></Big>
        <Sub>of this chat happens between {nb('12 and 5 AM')}. That’s <b className="font-semibold tnum">{fmt(n)}</b>{'\u00a0'}messages.</Sub>
        {/* The day, hour by hour: 24 bars grow from zero, left to right; the five after midnight are in the accent. */}
        <div className="mt-5 short:mt-3 flex items-end gap-[3px] h-16 short:h-12" aria-hidden="true">
          {a.hourly.map((v, h) => (
            <span key={h} className="grow-y flex-1 rounded-[2px]"
              style={{ height: `${Math.max(4, (v / most) * 100)}%`, background: h < 5 ? ACCENT : 'currentColor', opacity: h < 5 ? 1 : 0.3, animationDelay: `${240 + h * 22}ms` }} />
          ))}
        </div>
        <p className="rise flex justify-between mt-1.5 text-xs font-medium" style={{ animationDelay: '300ms' }} aria-hidden="true">{[0, 12, 23].map(h => <span key={h} className="opacity-[0.65]">{fmtHour(h)}</span>)}</p>
        <Note delay={900} typing>{pct < 20 ? 'Thoda late, par theek hai.' : pct < 35 ? 'Neend kisko chahiye.' : 'Yeh chat suraj se allergic hai.'}</Note>
      </Body>
    ),
    card: () => ({ ...INK, title, kicker: 'After midnight', big: `${pct}%`, sub: ['of our chat is between 12 and 5\u00a0AM', plural1(n, 'message')] }),
  };
};

/** Who writes again after a full day with no reply, most often. */
const followUp = ({ a }: SlideCtx): Extra | null => {
  if (a.users.length < 2) return null;
  const ranked = [...a.users].sort((x, y) => y.doubleTexts - x.doubleTexts);
  const [top, next] = ranked;
  if (top.doubleTexts < 3 || top.doubleTexts === next.doubleTexts) return null;
  const title = `ChatWrapped ${a.year ?? 'all time'}`;
  const rows = ranked.slice(0, 3).filter(u => u.doubleTexts > 0 || u === next);
  return {
    id: 'followup', ...PAPER, haptic: landed(750),
    render: () => (
      <Body>
        <Kicker>No reply? No problem</Kicker>
        <Big accent pop delay={160} size={top.name.length <= 8 ? HERO_MD : HERO_SM}>{top.name}</Big>
        <Sub delay={300}>wrote again after a full day with no reply, <b className="font-semibold tnum">{plural1(top.doubleTexts, 'time')}</b>.</Sub>
        <div className="mt-6 short:mt-4">
          <p className="rise text-sm font-medium mb-2" style={step(0, 380)}><span className="opacity-[0.65]">Wrote again, with no reply yet</span></p>
          {rows.map((u, i) => <p key={u.name} style={step(i, 450)} className={`rise ${ROW} tiny:[&:nth-of-type(n+4)]:hidden`}><span className="truncate">{u.name}</span><span className="font-semibold tnum shrink-0">{plural1(u.doubleTexts, 'time')}</span></p>)}
        </div>
        <Note delay={750} typing>Reply nahi aaya. Phir bhi likh diya.</Note>
      </Body>
    ),
    card: nm => ({ ...PAPER, title, kicker: 'No reply? No problem', big: nm(top.name), sub: [`wrote again ${plural1(top.doubleTexts, 'time')}`, 'after a full day with no reply'] }),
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
  // The whole part rolls; the tenth and the × ride along as its suffix.
  const [whole, tenth] = times.toFixed(1).replace(/\.0$/, '').split('.');
  const title = `ChatWrapped ${a.year ?? 'all time'}`;
  const rows: [string, number][] = [['Sat and Sun', off], ['Mon to Fri', work]];
  return {
    id: 'weekend', ...PAPER, haptic: landed(800), scene: more ? 'beach' : 'office',
    render: () => (
      <Body>
        <Kicker>{more ? 'This is a weekend chat' : 'This is a weekday chat'}</Kicker>
        <Big accent size={HERO}><Odometer value={Number(whole)} suffix={`${tenth ? `.${tenth}` : ''}×`} /></Big>
        <Sub>{more ? 'more messages on a Saturday or Sunday than on a working day.' : 'more messages on a working day than on a Saturday or Sunday.'}</Sub>
        <div className="mt-6 short:mt-4">
          {rows.map(([label, v], i) => (
            <div key={label} className="rise mb-3 short:mb-2" style={step(i, 320, 110)}>
              <div className="flex justify-between items-baseline gap-4 mb-1.5"><span className="font-medium">{label}</span><span className="font-semibold tnum shrink-0">{fmt(v)} a day</span></div>
              <span className="block h-2 w-full" aria-hidden="true">
                <span className="s-bar block h-full rounded-[2px]" style={{ width: `${Math.max(2, (v / Math.max(off, work)) * 100)}%`, background: (i === 0) === more ? ACCENT : 'currentColor', opacity: (i === 0) === more ? 1 : 0.3, animationDelay: `${420 + i * 110}ms` }} />
              </span>
            </div>
          ))}
        </div>
        <Note delay={800} typing>{more ? 'Mon to Fri: busy. Sat, Sun: full power.' : 'Class aur office ke beech ka timepass.'}</Note>
      </Body>
    ),
    card: () => ({ ...PAPER, title, kicker: more ? 'A weekend chat' : 'A weekday chat', big: x, sub: [more ? 'more on Sat and Sun' : 'more on working days'], rows: rows.map(([k, v]) => [k, fmt(v)]) }),
  };
};

export const extraSlides = (ctx: SlideCtx): Extra[] =>
  [afterMidnight, followUp, weekend].map(build => build(ctx)).filter((s): s is Extra => s !== null);
