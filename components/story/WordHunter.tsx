import React, { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { Analysis } from '../../types';
import type { SearchResult } from '../../utils/search';
import { useDialog } from '../useDialog';
import { fmt } from './parts';

const QUICK = ['sorry', 'thank you', 'ok', 'love', 'bhai', '😂', '❤️', '🙏'];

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
    <div ref={box} className="fixed inset-0 z-50 bg-lilac text-ink overflow-y-auto fade-in" role="dialog" aria-modal="true" aria-label="Count a word" data-no-nav>
      <div className="max-w-md mx-auto px-6 pt-[max(20px,env(safe-area-inset-top))] pb-10">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-3xl">Count a word</h2>
          <button type="button" onClick={onClose} className="w-11 h-11 grid place-items-center rounded-full hover:bg-white/50" aria-label="Close"><X size={26} /></button>
        </div>
        <p className="opacity-75 mt-1">How often each person wrote a word, phrase or emoji.</p>
        <form className="relative mt-5" onSubmit={e => { e.preventDefault(); setTerm(q); }} role="search">
          <input ref={input} value={q} onChange={e => setQ(e.target.value)} placeholder="Any word, phrase or emoji" aria-label="Word or phrase to count"
            className="w-full h-14 rounded-2xl bg-white text-ink pl-5 pr-16 text-lg font-medium outline-none focus-visible:ring-4 ring-sky" />
          <button type="submit" className="absolute right-1.5 top-1.5 w-11 h-11 rounded-xl bg-ink text-cream grid place-items-center" aria-label="Count"><Search size={22} /></button>
        </form>
        <div className="flex flex-wrap gap-2 mt-4">
          {QUICK.map(w => <button key={w} type="button" onClick={() => run(w)} className="rounded-full bg-white/70 px-4 h-10 font-medium hover:bg-white">{w}</button>)}
        </div>
        <div className="mt-8" aria-live="polite" aria-busy={busy}>
          {busy && !result && <p className="text-xl font-medium opacity-75">Counting…</p>}
          {result && (result.total === 0 ? (
            <p className="text-xl font-medium">Nobody wrote “{term}”{a.year === null ? '' : ` in ${a.year}`}.</p>
          ) : (
            <>
              <p className="font-bold text-6xl tnum">{fmt(result.total)}</p>
              <p className="font-medium opacity-75 mb-5">times “{term}” {a.year === null ? 'in this chat' : `in ${a.year}`}</p>
              {result.rows.slice(0, 12).map(([name, n]) => {
                return (
                  <div key={name} className="mb-3">
                    <div className="flex justify-between gap-3 font-medium"><span className="truncate">{name}</span><span className="tnum font-semibold shrink-0">{fmt(n)}</span></div>
                    <div className="h-2.5 rounded-full bg-white/70 overflow-hidden mt-1"><div className="h-full rounded-full" style={{ width: `${(n / result.rows[0][1]) * 100}%`, background: '#9f88cf' }} /></div>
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
