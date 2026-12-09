import React, { useEffect, useState } from 'react';
import { ArrowLeft, Share2 } from 'lucide-react';
import type { Analysis } from '../types';
import type { Chat } from '../utils/load';
import { formatDuration } from '../utils/analyze';
import { fmt, fmtHour } from './story/parts';
import { INK, P } from './story/slides';
import ShareSheet from './story/ShareSheet';
import type { Slide } from './story/slides';

interface Props { chat: Chat; base: Analysis; baseYear: number; years: number[]; onClose: () => void }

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
      <div className="fixed inset-0 bg-sky text-ink grid place-items-center px-8 text-center" role="status" aria-live="polite">
        <div>
          <p className="font-bold text-3xl">{failed ? `Couldn’t count ${other}` : `Counting ${other}…`}</p>
          {failed && <p className="mt-3 font-medium opacity-80">Your phone may be low on memory. Close other tabs and try again.</p>}
          <button type="button" onClick={onClose} className="mt-6 inline-flex items-center gap-2 h-11 px-5 rounded-full bg-white/70 font-semibold"><ArrowLeft size={20} /> Back to the story</button>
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
  const rows: [string, string, string][] = [
    ['Messages', fmt(B.total), fmt(A.total)],
    ['Longest streak', `${B.streak.days} d`, `${A.streak.days} d`],
    ['Busiest hour', fmtHour(B.peakHour), fmtHour(A.peakHour)],
    ['Top emoji', B.topEmojis[0]?.key ?? '–', A.topEmojis[0]?.key ?? '–'],
    ['Shortest usual reply time', reply(B), reply(A)],
    ['Most messages', B.users[0]?.name ?? '–', A.users[0]?.name ?? '–'],
  ];
  const slide: Slide = {
    id: 'compare', bg: P.sky.bg, ink: INK, accent: P.sky.accent, duration: 0, render: () => null,
    card: nm => ({
      bg: P.sky.bg, ink: INK, accent: P.sky.accent, title: `ChatWrapped ${other} vs ${baseYear}`,
      kicker: `${baseYear} vs ${other}`, big: `${change >= 0 ? '+' : ''}${change}%`, sub: [change >= 0 ? 'more messages' : 'fewer messages', ...(going !== null ? [`(${going} so far)`] : [])],
      rows: rows.filter(r => r[0] !== 'Messages').map(([k, b, a]) => [k, `${k === 'Most messages' ? nm(b) : b} → ${k === 'Most messages' ? nm(a) : a}`]),
    }),
  };

  return (
    <div className="fixed inset-0 overflow-y-auto bg-sky text-ink">
      <div className="max-w-md mx-auto px-6 pt-[max(16px,env(safe-area-inset-top))] pb-12 text-center">
        <div className="text-left"><button type="button" onClick={onClose} className="inline-flex items-center gap-2 h-11 font-semibold -ml-1"><ArrowLeft size={22} /> Back to the story</button></div>
        <h1 className="font-bold text-4xl leading-tight mt-4">Compare {baseYear} with</h1>
        <div className="flex flex-wrap justify-center gap-2 mt-4" role="radiogroup" aria-label="Compare with">
          {others.map(y => (
            <button key={y} type="button" role="radio" aria-checked={y === other} onClick={() => setOther(y)}
              className={`h-11 px-5 rounded-full font-semibold ${y === other ? 'bg-ink text-cream' : 'bg-white/70'}`}>{y}</button>
          ))}
        </div>
        <div className="mt-6 bg-white/70 rounded-[28px] p-6 rise">
          <p className="font-semibold opacity-75">Messages in {baseYear}</p>
          <p className="font-bold text-6xl leading-tight tracking-[-0.02em] tnum">{change >= 0 ? '+' : ''}{change}%</p>
          <p className="font-medium mt-1">{change >= 0 ? 'more than' : 'fewer than'} {other} ({fmt(B.total)} → {fmt(A.total)})</p>
          {goingNote && <p className="text-sm font-medium mt-2 opacity-70">{goingNote}</p>}
        </div>
        <div className="mt-4 bg-white rounded-[28px] p-5 rise text-left" style={{ animationDelay: '120ms' }}>
          {/* Each label above its two values, so long values (names, chat types) are never cut. */}
          <div className="grid grid-cols-2 gap-x-4 pb-1">
            <span className="text-sm font-semibold opacity-60">{other}</span><span className="text-sm font-semibold">{baseYear}</span>
          </div>
          {rows.map(([k, b, a]) => (
            <div key={k} className="py-2 border-t" style={{ borderColor: 'rgba(47,42,51,0.1)' }}>
              <p className="text-sm font-medium opacity-70">{k}</p>
              <div className="grid grid-cols-2 gap-x-4 items-baseline">
                <span className="opacity-60 font-medium break-words min-w-0">{b}</span>
                <span className="font-bold break-words min-w-0">{a}</span>
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setShare(true)} className="mt-6 w-full h-14 rounded-2xl bg-ink text-cream font-semibold text-lg inline-flex items-center justify-center gap-2">
          <Share2 size={20} /> Share this comparison
        </button>
      </div>
      {share && <ShareSheet slide={slide} isGroup={A.isGroup} onClose={() => setShare(false)} />}
    </div>
  );
};

export default ComparisonView;
