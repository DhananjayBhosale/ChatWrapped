import React, { useMemo, useRef, useState } from 'react';
import { Share2, X } from 'lucide-react';
import type { Analysis, MediaKind, UserStat } from '../../types';
import { useDialog } from '../useDialog';
import { personCard } from '../shareCards';
import ShareSheet from '../story/ShareSheet';
import { fmt, plural } from '../story/parts';
import { FindIcon, PairIcon } from './icons';
import Page from './Page';
import { METRICS, MEDIA_NAMES, ROW_BG, metric, rangeLabel, showValue, sortUsers, type Metric } from './metrics';

interface Props { a: Analysis; onBack: () => void; onHunt: () => void; onPair?: () => void }

const d = (ms: number) => ({ '--d': `${ms}ms` } as React.CSSProperties);
const SortMark: React.FC<{ dir: 'asc' | 'desc' }> = ({ dir }) => (
  <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d={dir === 'desc' ? 'M1 3 L5 8 L9 3 Z' : 'M1 7 L5 2 L9 7 Z'} fill="currentColor" /></svg>
);

/** Everything about one person, in a sheet. Only counts, the same for everyone. */
const Person: React.FC<{ a: Analysis; u: UserStat; onClose: () => void }> = ({ a, u, onClose }) => {
  const box = useRef<HTMLDivElement>(null);
  const [sharing, setSharing] = useState(false);
  // While the share sheet is open on top, it alone handles Escape and Tab.
  useDialog(box, onClose, !sharing);
  const card = useMemo(() => personCard(u, a), [u, a]);
  // Under the share sheet this sheet can't be reached by Tab or by a screen reader.
  const openShare = () => { box.current?.setAttribute('inert', ''); setSharing(true); };
  const closeShare = () => { box.current?.removeAttribute('inert'); setSharing(false); };
  const rank = [...a.users].sort((x, y) => y.messages - x.messages).findIndex(x => x.name === u.name) + 1;
  const media = (Object.entries(u.media) as [MediaKind, number][]).filter(([, n]) => n > 0).sort((x, y) => y[1] - x[1]);
  return (
    <>
    <div ref={box} className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/45 backdrop-in" role="dialog" aria-modal="true" aria-label={u.name}
      onPointerDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet-up sheet-max w-full md:max-w-3xl overflow-y-auto bg-paper text-ink rounded-t-[28px] md:rounded-tile px-5 md:px-8 pt-4 pb-[max(24px,env(safe-area-inset-bottom))]">
        {/* The name, with Share and Close beside it. On a very narrow screen the two buttons get their own row, so the name keeps the full width. */}
        <div className="flex items-start justify-between gap-x-4 w300:flex-wrap">
          <h2 className="min-w-0 pt-2 w300:pt-0 w300:basis-full text-[1.75rem] md:text-[2rem] font-semibold tracking-[-0.02em] leading-tight break-words">{u.name}</h2>
          <div className="shrink-0 flex items-center w300:order-first w300:ml-auto">
            <button type="button" onClick={openShare} className="icon-press shrink-0 w-11 h-11 grid place-items-center rounded-control" aria-label={`Share ${u.name}’s numbers`}><Share2 size={20} strokeWidth={1.75} aria-hidden="true" /></button>
            <button type="button" onClick={onClose} className="icon-press shrink-0 w-11 h-11 -mr-2 grid place-items-center rounded-control" aria-label="Close"><X size={22} strokeWidth={1.75} /></button>
          </div>
        </div>
        <p className="mt-1 text-[0.9375rem]">{plural(u.messages, 'message')} · #{rank} of {a.users.length} by messages</p>
        <div className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-2">
          {METRICS.filter(m => m.key !== 'messages').map((m, i) => (
            <div key={m.key} className={`${ROW_BG[i % ROW_BG.length]} rounded-card px-3.5 py-3 tile-in`} style={d(40 + i * 25)}>
              <p className="text-[0.8125rem] leading-tight">{m.label}</p>
              <p className="mt-1 text-xl font-semibold tnum leading-tight">{showValue(m, u, a)}</p>
            </div>
          ))}
        </div>
        {(u.emojis.length > 0 || u.signature.length > 0 || media.length > 0) && (
          <div className="mt-5 grid md:grid-cols-3 gap-x-6 gap-y-4 text-[0.9375rem]">
            {u.emojis.length > 0 && (
              <div><p className="text-label text-muted mb-1.5">Top emojis</p>
                <p className="flex flex-wrap gap-x-3 gap-y-1">{u.emojis.slice(0, 5).map(e => <span key={e.key} className="tnum"><span className="text-xl">{e.key}</span> {fmt(e.n)}</span>)}</p></div>
            )}
            {u.signature.length > 0 && (
              <div><p className="text-label text-muted mb-1.5">Words used more than others</p><p>{u.signature.slice(0, 5).join(', ')}</p></div>
            )}
            {media.length > 0 && (
              <div><p className="text-label text-muted mb-1.5">Shared</p>
                <p>{media.map(([k, n]) => `${MEDIA_NAMES[k]} ${fmt(n)}`).join(' · ')}</p></div>
            )}
          </div>
        )}
      </div>
    </div>
    {/* Names start hidden in a group, as on every other share image. */}
    {sharing && <ShareSheet slide={card} isGroup={a.isGroup} onClose={closeShare} />}
    </>
  );
};

/** Everyone in the chat, side by side: a table on a laptop, a list with sort chips on a phone. */
const Everyone: React.FC<Props> = ({ a, onBack, onHunt, onPair }) => {
  const [key, setKey] = useState('messages');
  const [dir, setDir] = useState<'asc' | 'desc'>('desc');
  const [open, setOpen] = useState<UserStat | null>(null);
  const m = metric(key);
  const rows = useMemo(() => sortUsers(a, m, dir), [a, m, dir]);
  const top = Math.max(1, ...a.users.map(u => u.messages));
  const sortBy = (next: Metric) => {
    if (next.key === key) setDir(x => (x === 'asc' ? 'desc' : 'asc'));
    else { setKey(next.key); setDir(next.asc ? 'asc' : 'desc'); }
  };
  const cols = METRICS.filter(x => x.table);
  const people = a.users.length;

  return (
    <Page title="Everyone" onBack={onBack}
      sub={`${people} ${people === 1 ? 'person' : 'people'} · ${plural(a.total, 'message')} · ${rangeLabel(a)}`}
      actions={<>
        {onPair && <button type="button" onClick={onPair} className="press inline-flex items-center gap-2 h-11 px-4 rounded-full bg-sky text-sm font-medium"><PairIcon size={18} />Head to head</button>}
        <button type="button" onClick={onHunt} className="press inline-flex items-center gap-2 h-11 px-4 rounded-full bg-butter text-sm font-medium"><FindIcon size={18} />Word Hunter</button>
      </>}>

      {/* Laptop: the whole table. */}
      <div className="hidden md:block mt-7 overflow-x-auto">
        <table className="w-full border-separate border-spacing-y-2 text-[0.9375rem] text-right tnum">
          <thead>
            <tr className="text-[0.8125rem]">
              <th scope="col" className="text-left font-medium px-[18px]">Name</th>
              {cols.map(c => (
                <th key={c.key} scope="col" className="px-2 font-medium whitespace-nowrap" aria-sort={c.key === key ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                  <button type="button" onClick={() => sortBy(c)} className={`press inline-flex items-center gap-1.5 h-8 px-3 rounded-full ${c.key === key ? 'bg-ink text-paper' : 'bg-chip hover:bg-line'}`}>
                    {c.label}{c.key === key && <SortMark dir={dir} />}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((u, i) => {
              const bg = ROW_BG[i % ROW_BG.length];
              return (
                <tr key={u.name} className="h-14 tile-in" style={d(80 + Math.min(i, 10) * 40)}>
                  <th scope="row" className={`${bg} text-left font-semibold px-[18px] rounded-l-card max-w-[180px]`}>
                    <button type="button" onClick={() => setOpen(u)} className="block max-w-full truncate text-left hover:underline underline-offset-4">{u.name}</button>
                  </th>
                  {cols.map((c, j) => (
                    <td key={c.key} className={`${bg} px-3 whitespace-nowrap ${j === cols.length - 1 ? 'rounded-r-card pr-[18px]' : ''} ${c.key === key ? 'font-semibold' : ''}`}>
                      {c.key === 'messages' ? (
                        <span className="inline-flex items-center gap-2.5 justify-end">
                          <span aria-hidden="true" className="relative inline-block w-[90px] h-2 rounded bg-ink/[0.12]"><span className="absolute inset-y-0 left-0 rounded bg-ink bar-grow" style={{ width: `${Math.max(3, (u.messages / top) * 100)}%`, ...d(200 + i * 40) }} /></span>
                          <span className="min-w-[3.5rem] font-semibold">{fmt(u.messages)}</span>
                        </span>
                      ) : showValue(c, u, a)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-6 text-center text-sm">Click a name for everything about that person · click a column to sort</p>
      </div>

      {/* Phone: pick what to sort by, then one block per person. */}
      <div className="md:hidden mt-5">
        <div className="-mx-5 px-5 py-1 -my-1 flex gap-1.5 overflow-x-auto no-scrollbar" role="group" aria-label="Sort by">
          {METRICS.map(c => (
            <button key={c.key} type="button" onClick={() => sortBy(c)} aria-pressed={c.key === key}
              className={`press relative before:absolute before:inset-x-0 before:-inset-y-1 shrink-0 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[0.8125rem] font-medium whitespace-nowrap ${c.key === key ? 'bg-ink text-paper' : 'bg-chip'}`}>
              {c.label}{c.key === key && <SortMark dir={dir} />}
            </button>
          ))}
        </div>
        <ol className="mt-4 flex flex-col gap-2">
          {rows.map((u, i) => (
            <li key={u.name} className="tile-in" style={d(60 + Math.min(i, 10) * 35)}>
              <button type="button" onClick={() => setOpen(u)} className={`press w-full text-left ${ROW_BG[i % ROW_BG.length]} rounded-card px-3.5 py-2.5`}>
                <span className="flex justify-between gap-x-3 font-semibold w300:flex-wrap"><span className="truncate w300:min-w-0 w300:overflow-visible w300:whitespace-normal w300:break-words">{u.name}</span><span className="tnum shrink-0 w300:whitespace-nowrap">{key !== 'messages' && <span className="font-normal text-[0.8125rem] mr-1.5">{m.label}</span>}{showValue(m, u, a)}</span></span>
                <span className="mt-0.5 flex justify-between gap-2 w300:flex-wrap w300:gap-x-3 text-[0.8125rem] tnum">
                  {key !== 'messages' && <span>{fmt(u.messages)} msgs</span>}
                  <span>{showValue(metric('words'), u, a)} words</span>
                  <span>{fmt(u.mediaTotal)} media</span>
                  <span>{showValue(metric('reply'), u, a)} reply</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-center text-[0.8125rem]">Tap a name for everything about them</p>
      </div>

      {open && <Person a={a} u={open} onClose={() => setOpen(null)} />}
    </Page>
  );
};

export default Everyone;
