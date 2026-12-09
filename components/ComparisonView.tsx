import React, { useEffect, useState } from 'react';
import { ArrowLeft, Share2 } from 'lucide-react';
import type { Analysis } from '../types';
import type { Chat } from '../utils/load';
import { formatDuration } from '../utils/analyze';
import { fmt, fmtHour } from './story/parts';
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
      <div className="fixed inset-0 bg-cobalt text-white grid place-items-center px-8 text-center" role="status" aria-live="polite">
        <div>
          <p className="font-display font-extrabold text-4xl">{failed ? `Couldn’t count ${other}` : `Counting ${other}…`}</p>
          {failed && <p className="mt-3 font-semibold opacity-90">Your phone may be low on memory. Close other tabs and try again.</p>}
          <button type="button" onClick={onClose} className="mt-6 inline-flex items-center gap-2 h-11 px-4 rounded-full border-2 border-white font-bold"><ArrowLeft size={20} /> Back to the story</button>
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
    ['Fastest reply', reply(B), reply(A)],
    ['Top chatter', B.users[0]?.name ?? '–', A.users[0]?.name ?? '–'],
    ['Chat type', `${B.personality.emoji} ${B.personality.title.replace(/^The /, '')}`, `${A.personality.emoji} ${A.personality.title.replace(/^The /, '')}`],
  ];
  const slide: Slide = {
    id: 'compare', bg: '#2f5bff', ink: '#ffffff', accent: '#ffd84d', duration: 0, render: () => null,
    card: nm => ({
      bg: '#2f5bff', ink: '#ffffff', accent: '#ffd84d', title: `ChatWrapped ${other} vs ${baseYear}`,
      kicker: `${baseYear} vs ${other}`, big: `${change >= 0 ? '+' : ''}${change}%`, sub: [change >= 0 ? 'more messages' : 'fewer messages', ...(going !== null ? [`(${going} so far)`] : [])],
      rows: rows.filter(r => r[0] !== 'Messages').map(([k, b, a]) => [k, `${k === 'Top chatter' ? nm(b) : b} → ${k === 'Top chatter' ? nm(a) : a}`]),
    }),
  };

  return (
    <div className="fixed inset-0 overflow-y-auto bg-cobalt text-white">
      <div className="max-w-md mx-auto px-6 pt-[max(16px,env(safe-area-inset-top))] pb-12">
        <button type="button" onClick={onClose} className="inline-flex items-center gap-2 h-11 font-bold -ml-1"><ArrowLeft size={22} /> Back to the story</button>
        <h1 className="font-display font-extrabold text-5xl leading-none mt-4">{baseYear} vs …</h1>
        <div className="flex flex-wrap gap-2 mt-4" role="radiogroup" aria-label="Compare with">
          {others.map(y => (
            <button key={y} type="button" role="radio" aria-checked={y === other} onClick={() => setOther(y)}
              className={`h-11 px-5 rounded-full font-bold border-2 border-white ${y === other ? 'bg-white text-ink' : ''}`}>{y}</button>
          ))}
        </div>
        <div className="mt-6 bg-sun text-ink rounded-[28px] p-6 border-[3px] border-ink shadow-[6px_6px_0_#141414] rise">
          <p className="font-display font-bold">Messages in {baseYear}</p>
          <p className="font-display font-extrabold text-7xl leading-none tracking-tight">{change >= 0 ? '+' : ''}{change}%</p>
          <p className="font-semibold mt-1">{change >= 0 ? 'more than' : 'fewer than'} {other} ({fmt(B.total)} → {fmt(A.total)})</p>
          {goingNote && <p className="text-sm font-semibold mt-2 opacity-80">{goingNote}</p>}
        </div>
        <div className="mt-6 bg-white text-ink rounded-[28px] p-5 border-[3px] border-ink rise" style={{ animationDelay: '120ms' }}>
          {/* Each label above its two values, so long values (names, chat types) are never cut. */}
          <div className="grid grid-cols-2 gap-x-4 pb-1">
            <span className="text-sm font-bold opacity-70">{other}</span><span className="text-sm font-bold">{baseYear}</span>
          </div>
          {rows.map(([k, b, a]) => (
            <div key={k} className="py-2 border-t-2 border-dashed border-ink/20">
              <p className="text-sm font-semibold opacity-80">{k}</p>
              <div className="grid grid-cols-2 gap-x-4 items-baseline">
                <span className="opacity-70 font-semibold break-words min-w-0">{b}</span>
                <span className="font-display font-extrabold break-words min-w-0">{a}</span>
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setShare(true)} className="mt-6 w-full h-14 rounded-2xl bg-ink text-cream font-bold text-lg inline-flex items-center justify-center gap-2">
          <Share2 size={20} /> Share this comparison
        </button>
      </div>
      {share && <ShareSheet slide={slide} isGroup={A.isGroup} onClose={() => setShare(false)} />}
    </div>
  );
};

export default ComparisonView;
