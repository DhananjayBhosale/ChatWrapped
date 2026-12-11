import React, { useEffect, useState } from 'react';
import { ArrowLeft, Share2 } from 'lucide-react';
import type { Analysis } from '../types';
import type { Chat } from '../utils/load';
import { formatDuration } from '../utils/analyze';
import { fmt, fmtHour, Odometer } from './story/parts';
import ShareSheet from './story/ShareSheet';

/** The comparison's share image: a sky block with ink text, like the slides. */
const COMPARE = { bg: '#c4dcf5', ink: '#2b2a33', accent: '#2b2a33', shapes: ['#bfe3d0', '#f6c9b4'] as [string, string] };
import type { Slide } from './story/slides';

interface Props { chat: Chat; base: Analysis; baseYear: number; years: number[]; onClose: () => void }

const PAGE = 'max-w-5xl mx-auto px-5 md:px-8 pt-[max(16px,env(safe-area-inset-top))] pb-16';
const BACK = 'back inline-flex items-center gap-2 h-11 -ml-2 px-2 rounded-control focus-visible:rounded-control text-label text-muted hover:text-ink transition-colors';
/** "+12" or "−12": a real minus sign, so the two line up in a column. */
const d = (ms: number) => ({ '--d': `${ms}ms` } as React.CSSProperties);
const signed = (n: number, unit = '') => `${n > 0 ? '+' : n < 0 ? '−' : ''}${fmt(Math.abs(n))}${unit}`;

/** Two years of the same chat, side by side. */
const ComparisonView: React.FC<Props> = ({ chat, base, baseYear, years, onClose }) => {
  const others = years.filter(y => y !== baseYear);
  const [other, setOther] = useState<number>(others.includes(baseYear - 1) ? baseYear - 1 : others[0]);
  const [share, setShare] = useState(false);
  const A = base;
  // The other year is counted in the background worker (and kept), so the page never freezes.
  const [B, setB] = useState<Analysis | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    setB(null); setFailed(false);
    chat.analyze(other).then(b => { if (live) setB(b); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [chat, other]);
  if (!B) {
    return (
      <div className="fixed inset-0 overflow-y-auto bg-paper text-ink" role="status" aria-live="polite">
        <div className={PAGE}>
          <button type="button" onClick={onClose} className={BACK}><ArrowLeft size={18} aria-hidden="true" /> Back to the story</button>
          <p key={`${other}${failed}`} className={`mt-8 text-[1.5rem] md:text-section font-semibold tracking-[-0.02em] leading-[1.15] rise ${failed ? '' : 'busy'}`}>{failed ? `Couldn’t count ${other}` : `Counting ${other}…`}</p>
          {failed && <p className="mt-3 text-muted max-w-[60ch]">Your phone may be low on memory. Close other tabs and try again.</p>}
        </div>
      </div>
    );
  }
  // A year still going in the export is compared as it stands; say so.
  const going = [A, B].find(x => x.yearInProgress)?.year ?? null;
  const goingNote = going !== null ? `${going} isn’t over yet in this chat.` : null;
  const change = B.total ? Math.round(((A.total - B.total) / B.total) * 100) : 0;
  const reply = (x: typeof A) => {
    const r = x.users.map(u => u.replyMedianSec).filter((v): v is number => v !== null);
    return r.length ? formatDuration(Math.min(...r)) : '–';
  };
  const kind = (x: typeof A) => x.personality.title;
  // Metric, the other year, this year, and the difference where it is a plain number.
  const rows: [string, string, string, string?][] = [
    ['Messages', fmt(B.total), fmt(A.total), signed(A.total - B.total)],
    ['Longest streak', `${B.streak.days} d`, `${A.streak.days} d`, signed(A.streak.days - B.streak.days, ' d')],
    ['Busiest hour', fmtHour(B.peakHour), fmtHour(A.peakHour)],
    ['Top emoji', B.topEmojis[0]?.key ?? '–', A.topEmojis[0]?.key ?? '–'],
    ['Fastest reply', reply(B), reply(A)],
    ['Top chatter', B.users[0]?.name ?? '–', A.users[0]?.name ?? '–'],
    ['Stands out', kind(B), kind(A)],
  ];
  const pct = `${change >= 0 ? '+' : '−'}${Math.abs(change)}%`;
  const slide: Slide = {
    id: 'compare', ...COMPARE, duration: 0, render: () => null,
    card: nm => ({
      ...COMPARE, title: `ChatWrapped ${other} vs ${baseYear}`,
      kicker: `${baseYear} vs ${other}`, big: `${change >= 0 ? '+' : ''}${change}%`, sub: [change >= 0 ? 'more messages' : 'fewer messages', ...(going !== null ? [`(${going} so far)`] : [])],
      rows: rows.filter(r => r[0] !== 'Messages').map(([k, b, a]) => [k, `${k === 'Top chatter' ? nm(b) : b} → ${k === 'Top chatter' ? nm(a) : a}`]),
    }),
  };

  return (
    <div className="fixed inset-0 overflow-y-auto bg-paper text-ink">
      <div className={PAGE}>
        <button type="button" onClick={onClose} className={BACK}><ArrowLeft size={18} aria-hidden="true" /> Back to the story</button>

        <h1 className="mt-6 text-[2rem] leading-[1.05] tracking-[-0.03em] font-semibold md:text-[3.25rem] md:tracking-[-0.035em] rise">{baseYear} vs {other}</h1>

        {others.length > 1 && <p className="label mt-6" aria-hidden="true">Compare {baseYear} with</p>}
        <div className={others.length > 1 ? 'mt-2 inline-flex flex-wrap gap-1 p-1 bg-surface border border-line rounded-card' : 'hidden'} role="radiogroup" aria-label="Compare with">
          {others.map(y => (
            <button key={y} type="button" role="radio" aria-checked={y === other} onClick={() => setOther(y)}
              className={`relative h-11 min-w-[4.25rem] px-4 rounded-control focus-visible:rounded-control tnum transition-colors duration-150 ${y === other ? 'text-paper font-semibold' : 'text-muted font-medium hover:text-ink'}`}>
              {/* The dark pill fades from one year to the other. */}
              <span className="seg-pill absolute inset-0 rounded-control bg-ink" aria-hidden="true" />
              <span className="relative">{y}</span>
            </button>
          ))}
        </div>

        <section key={other} className="mt-10 p-6 md:p-8 rounded-tile bg-sky rise-d" style={d(80)} aria-label={`Messages in ${baseYear}`}>
          <p className="text-label">Messages in {baseYear}</p>
          <p className="mt-2 text-hero"><span className="sr-only">{pct}</span><span className="inline-flex leading-none" aria-hidden="true">{change >= 0 ? '+' : '−'}<Odometer value={Math.abs(change)} delay={200} suffix="%" /></span></p>
          <p className="mt-3 text-body max-w-[60ch]">{change >= 0 ? 'more than' : 'fewer than'} {other} <span className="opacity-70 tnum whitespace-nowrap">({fmt(B.total)} → {fmt(A.total)})</span></p>
          {goingNote && <p className="text-label mt-2">{goingNote}</p>}
        </section>

        <div key={`t${other}`} className="mt-10" role="table" aria-label={`${other} and ${baseYear} side by side`}>
          <div role="row" className="grid grid-cols-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] gap-x-5 pb-3 border-b border-ink rise-d" style={d(160)}>
            <span role="columnheader" className="label hidden md:block">Metric</span>
            <span role="columnheader" className="label tnum">{other}</span>
            <span role="columnheader" className="text-label text-ink tnum">{baseYear}</span>
          </div>
          {/* On phones each label sits above its two values, so long values (names, chat types) are never cut. */}
          {rows.map(([k, b, a, diff], i) => (
            <div key={k} role="row" className="grid grid-cols-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] gap-x-5 gap-y-1 md:items-baseline py-4 border-b border-line rise-d" style={d(210 + i * 50)}>
              <span role="rowheader" className="label col-span-2 md:col-span-1">{k}</span>
              <span role="cell" className="min-w-0 break-words text-[1.375rem] md:text-[1.75rem] leading-[1.2] tracking-[-0.02em] font-semibold tnum text-muted">{b}</span>
              <span role="cell" className="min-w-0 break-words text-[1.375rem] md:text-[1.75rem] leading-[1.2] tracking-[-0.02em] font-semibold tnum">
                {/* The newer year lands just after its row. */}
                <span className="pop-d max-w-full" style={d(430 + i * 50)}>{a}</span>
                {diff && diff !== '0' && diff !== '0 d' && <span className="ml-2 text-label tracking-normal text-muted whitespace-nowrap fade-d" style={d(600 + i * 50)}>{diff}</span>}
              </span>
            </div>
          ))}
        </div>

        <div key={`s${other}`} className="mt-10 fade-d" style={d(260 + rows.length * 50)}>
          <button type="button" onClick={() => setShare(true)} className="btn-primary w-full sm:w-auto">
            <Share2 size={18} aria-hidden="true" /> Share this comparison
          </button>
        </div>
      </div>
      {share && <ShareSheet slide={slide} isGroup={A.isGroup} onClose={() => setShare(false)} />}
    </div>
  );
};

export default ComparisonView;
