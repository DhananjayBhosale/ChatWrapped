import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Share2, X } from 'lucide-react';
import type { Analysis } from '../../types';
import type { SearchResult } from '../../utils/search';
import { useDialog } from '../useDialog';
import { huntCard } from '../shareCards';
import ShareSheet from './ShareSheet';
import { fmt, fmtDateY, Odometer } from './parts';
import { pastelFor } from './bits';
import { SceneContext, SceneSlot } from './Scene';

/** Words most chats have, whatever the chat is about, to start from. A tap counts it. */
const QUICK = ['ok', 'haha', 'thanks', 'sorry', 'good morning'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthLabel = (k: string) => { const [y, m] = k.split('-'); return `${MONTHS[Number(m) - 1]} ${y}`; };

/** Butter, the colour of its tile, with a magnifying glass in the space under the text. */
const SCENE = { name: 'search' as const, ...pastelFor(2) };

/** Each month as a thin column, so you can see when a word took off. */
const Months: React.FC<{ months: [string, number][] }> = ({ months }) => {
  const max = Math.max(1, ...months.map(([, n]) => n));
  const peak = months.find(([, n]) => n === max)!;
  return (
    <div className="mt-8 fade-d" style={{ '--d': '220ms' } as React.CSSProperties}>
      <p className="text-label mb-2">By month · most in {monthLabel(peak[0])} ({fmt(peak[1])})</p>
      <div className="flex items-end gap-[3px] h-24" role="img" aria-label={`Most in ${monthLabel(peak[0])}`}>
        {months.map(([k, n]) => (
          <span key={k} className="flex-1 min-w-0 h-full flex items-end" title={`${monthLabel(k)}: ${fmt(n)}`}>
            <span className="block w-full rounded-t-[3px] grow-y" style={{ height: `${Math.max(n ? 4 : 1, (n / max) * 100)}%`, background: 'currentColor', opacity: n === max ? 1 : 0.28 }} />
          </span>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[0.8125rem]"><span>{monthLabel(months[0][0])}</span><span>{monthLabel(months[months.length - 1][0])}</span></div>
    </div>
  );
};

/** Count how often anyone said a word or phrase. The counting runs in the background worker. */
const WordHunter: React.FC<{ a: Analysis; search: (term: string) => Promise<SearchResult | null>; onClose: () => void; initial?: string; /** Everyone in the file, for hiding names on the share image. */ names: string[] }> = ({ a, search, onClose, initial = '', names }) => {
  const [q, setQ] = useState(initial);
  const [term, setTerm] = useState(initial);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [busy, setBusy] = useState(false);
  // A count that could not run is shown differently from a count of zero.
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  // Only the quick words this chat really has, so a first tap never lands on "Nobody said it". Unknown until each has been counted once.
  const [quick, setQuick] = useState<string[] | null>(null);
  const [sharing, setSharing] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  // While the share sheet is open on top, it alone handles Escape and Tab.
  useDialog(box, onClose, !sharing);
  // The share image for the count on screen. None while counting, when nobody said it, or while the box holds a different word.
  const card = useMemo(() => (result && q.trim() === term.trim() ? huntCard(term, result, a, names) : null), [q, term, result, a, names]);
  // Under the share sheet this page can't be reached by Tab or by a screen reader.
  const openShare = () => { box.current?.setAttribute('inert', ''); setSharing(true); };
  const closeShare = () => { box.current?.removeAttribute('inert'); setSharing(false); };
  useEffect(() => { input.current?.focus(); }, []);
  useEffect(() => {
    let live = true;
    Promise.all(QUICK.map(w => search(w).then(r => !r || r.total > 0, () => true))).then(ok => { if (live) setQuick(QUICK.filter((_, i) => ok[i])); });
    return () => { live = false; };
  }, [search]);

  useEffect(() => {
    let live = true;
    setFailed(false);
    if (!term.trim()) { setResult(null); setBusy(false); return; }
    setBusy(true);
    setResult(null); // never show the last word's count under a new word
    search(term).then(r => { if (live) setResult(r); }, () => { if (live) { setResult(null); setFailed(true); } }).finally(() => { if (live) setBusy(false); });
    return () => { live = false; };
  }, [term, search, tries]);

  const run = (t: string) => { setQ(t); setTerm(t); };
  const when = a.year === null ? 'in this chat' : `in ${a.year}`;

  return (
    <>
    <div ref={box} className="fixed inset-0 z-50 bg-butter text-ink overflow-y-auto overflow-x-hidden fade-in" role="dialog" aria-modal="true" aria-label="Word Hunter" data-no-nav>
      <div className="min-h-full flex flex-col [container-type:inline-size] [--band-bottom:0px]">
      <div className="w-full max-w-xl mx-auto px-5 md:px-8 pt-[max(16px,env(safe-area-inset-top))] pb-4">
        <div className="rise">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-[1.5rem] md:text-section font-semibold tracking-[-0.02em] leading-[1.15]">Word Hunter</h2>
            <button type="button" onClick={onClose} className="w-11 h-11 -mr-2.5 grid place-items-center rounded-control focus-visible:rounded-control hover:opacity-70 transition-opacity" aria-label="Close"><X size={22} /></button>
          </div>
          <p className="mt-1">Who said a word, and how many times. Tap one, or type your own.</p>

          <form className="relative mt-6" onSubmit={e => { e.preventDefault(); setTerm(q); }} role="search">
            <input ref={input} value={q} onChange={e => setQ(e.target.value)} placeholder="Any word, phrase or emoji" aria-label="Word or phrase to count"
              className="w-full h-12 rounded-control focus-visible:rounded-control bg-paper border border-transparent text-ink placeholder:text-muted pl-4 pr-12 text-body focus:border-ink transition-colors" />
            <button type="submit" className="absolute right-0.5 top-0.5 w-11 h-11 grid place-items-center rounded-control focus-visible:rounded-control hover:opacity-70 transition-opacity" aria-label="Count"><Search size={20} className={busy ? 'busy' : undefined} /></button>
          </form>

          <div className="flex flex-wrap gap-2 mt-3 min-h-11" role="group" aria-label="Words to try">
            {(quick ?? []).map((w, i) => (
              <button key={w} type="button" onClick={() => run(w)} aria-pressed={term === w} style={{ '--d': `${160 + i * 60}ms` } as React.CSSProperties}
                className={`rise-d h-11 px-4 rounded-control focus-visible:rounded-control border text-label transition-colors ${term === w ? 'bg-ink text-paper border-ink' : 'bg-paper/60 border-transparent hover:bg-paper'}`}>{w}</button>
            ))}
          </div>

          <div className="mt-10" aria-live="polite" aria-busy={busy}>
            {busy && !result && <p className="busy">Counting…</p>}
            {failed && !busy && (
              <div className="rise">
                <p className="text-body">Couldn’t count this word.</p>
                <button type="button" onClick={() => setTries(n => n + 1)} className="btn-primary mt-4">Try again</button>
              </div>
            )}
            {result && (result.total === 0 ? (
              <p key={term} className="text-body rise">Nobody said “{term}” {when}.</p>
            ) : (
              // Keyed by the word: every new count plays its own entrance.
              <div key={term}>
                {/* The count, and Share beside it (under it when the number is too wide). No Share for a search that should not go on a picture. */}
                <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
                  <p className="text-hero rise"><Odometer value={result.total} delay={120} /></p>
                  {card && (
                    <div className="rise-d mb-1" style={{ '--d': '150ms' } as React.CSSProperties}>
                      <button type="button" onClick={openShare} className="btn-secondary !bg-paper !border-transparent" aria-label={`Share the count for “${term}”`}>
                        <Share2 size={18} strokeWidth={1.75} aria-hidden="true" /> Share
                      </button>
                    </div>
                  )}
                </div>
                <p className="mt-3 text-body break-words rise-d" style={{ '--d': '90ms' } as React.CSSProperties}>{result.total === 1 ? 'time' : 'times'} “{term}” came up {when}.</p>
                {result.first && <p className="mt-1 text-[0.9375rem] rise-d" style={{ '--d': '130ms' } as React.CSSProperties}>First said by {result.first.name} on {fmtDateY(new Date(result.first.at))}.</p>}
                <div className="mt-8 border-t border-ink/15 fade-d" style={{ '--d': '160ms' } as React.CSSProperties}>
                  {result.rows.slice(0, 12).map(([name, n], i) => (
                    <div key={name} className="py-3 border-b border-ink/15 rise-d" style={{ '--d': `${180 + i * 60}ms` } as React.CSSProperties}>
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="truncate">{name}</span>
                        <span className="tnum shrink-0 font-semibold">{fmt(n)}</span>
                      </div>
                      {/* Two series only: the person who said it most, and everyone else. */}
                      <div className="mt-2 h-[4px] rounded bg-ink/10" aria-hidden="true">
                        <div className={`h-full rounded bar-grow ${i === 0 ? 'bg-ink' : 'bg-ink/35'}`} style={{ width: `${(n / result.rows[0][1]) * 100}%`, '--d': `${280 + i * 60}ms` } as React.CSSProperties} />
                      </div>
                    </div>
                  ))}
                </div>
                {result.months && result.months.length > 1 && <Months months={result.months} />}
              </div>
            ))}
          </div>
        </div>
      </div>
      <SceneContext.Provider value={SCENE}><SceneSlot part="land" className="min-h-[7rem]" /></SceneContext.Provider>
      </div>
    </div>
    {sharing && card && <ShareSheet slide={card} isGroup={a.isGroup} onClose={closeShare} />}
    </>
  );
};

export default WordHunter;
