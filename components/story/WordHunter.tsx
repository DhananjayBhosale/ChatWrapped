import React, { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { Analysis } from '../../types';
import type { SearchResult } from '../../utils/search';
import { useDialog } from '../useDialog';
import { fmt } from './parts';

const QUICK = ['sorry', 'love', 'bhai', 'thank you', '😂', '❤️', 'pizza', 'miss you'];

/** Count how often anyone said a word or phrase. The counting runs in the background worker. */
const WordHunter: React.FC<{ a: Analysis; search: (term: string) => Promise<SearchResult | null>; onClose: () => void }> = ({ a, search, onClose }) => {
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [result, setResult] = useState<SearchResult | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  useDialog(box, onClose);
  useEffect(() => { input.current?.focus(); }, []);

  useEffect(() => {
    let live = true;
    if (!term.trim()) { setResult(null); setBusy(false); return; }
    setBusy(true);
    setResult(null); // never show the last word's count under a new word
    search(term).then(r => { if (live) setResult(r); }, () => { if (live) setResult(null); }).finally(() => { if (live) setBusy(false); });
    return () => { live = false; };
  }, [term, search]);

  const run = (t: string) => { setQ(t); setTerm(t); };

  return (
    <div ref={box} className="fixed inset-0 z-50 bg-ink text-cream overflow-y-auto fade-in" role="dialog" aria-modal="true" aria-label="Word Hunter" data-no-nav>
      <div className="max-w-md mx-auto px-6 pt-[max(20px,env(safe-area-inset-top))] pb-10">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-extrabold text-3xl">Word Hunter</h2>
          <button type="button" onClick={onClose} className="w-11 h-11 grid place-items-center rounded-full hover:bg-white/10" aria-label="Close"><X size={26} /></button>
        </div>
        <p className="opacity-80 mt-1">Who said it, and how often?</p>
        <form className="relative mt-5" onSubmit={e => { e.preventDefault(); setTerm(q); }} role="search">
          <input ref={input} value={q} onChange={e => setQ(e.target.value)} placeholder="Any word, phrase or emoji" aria-label="Word or phrase to count"
            className="w-full h-14 rounded-2xl bg-white text-ink pl-5 pr-16 text-lg font-semibold outline-none focus-visible:ring-4 ring-sun" />
          <button type="submit" className="absolute right-1.5 top-1.5 w-11 h-11 rounded-xl bg-tomato text-ink grid place-items-center" aria-label="Count"><Search size={22} /></button>
        </form>
        <div className="flex flex-wrap gap-2 mt-4">
          {QUICK.map(w => <button key={w} type="button" onClick={() => run(w)} className="rounded-full border-2 border-cream/40 px-3.5 h-10 font-semibold hover:bg-white/10">{w}</button>)}
        </div>
        <div className="mt-8" aria-live="polite" aria-busy={busy}>
          {busy && !result && <p className="text-xl font-semibold opacity-80">Counting…</p>}
          {result && (result.total === 0 ? (
            <p className="text-xl font-semibold">Nobody said “{term}”. Awkward 🫣</p>
          ) : (
            <>
              <p className="font-display font-extrabold text-6xl tnum">{fmt(result.total)}</p>
              <p className="font-semibold opacity-80 mb-5">times “{term}” {a.year === null ? 'in this chat' : `in ${a.year}`}</p>
              {result.rows.slice(0, 12).map(([name, n]) => {
                const u = a.users.find(x => x.name === name);
                return (
                  <div key={name} className="mb-3">
                    <div className="flex justify-between gap-3 font-semibold"><span className="truncate">{name}</span><span className="tnum shrink-0">{fmt(n)}</span></div>
                    <div className="h-3 rounded-full bg-white/15 overflow-hidden"><div className="h-full rounded-full" style={{ width: `${(n / result.rows[0][1]) * 100}%`, background: u?.color || '#ffd84d' }} /></div>
                  </div>
                );
              })}
            </>
          ))}
        </div>
      </div>
    </div>
  );
};

export default WordHunter;
