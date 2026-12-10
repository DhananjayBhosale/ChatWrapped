import React, { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { Analysis } from '../../types';
import type { SearchResult } from '../../utils/search';
import { useDialog } from '../useDialog';
import { fmt, Odometer } from './parts';

/** Words most chats have, to start from. A tap counts it. */
const QUICK = ['yaar', 'haha', 'sorry', 'love you', 'good morning'];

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
  const when = a.year === null ? 'in this chat' : `in ${a.year}`;

  return (
    <div ref={box} className="fixed inset-0 z-50 bg-ink text-paper overflow-y-auto fade-in" role="dialog" aria-modal="true" aria-label="Word Hunter" data-no-nav>
      <div className="max-w-xl mx-auto px-5 md:px-8 pt-[max(16px,env(safe-area-inset-top))] pb-12">
        <div className="rise">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-[1.5rem] md:text-section font-semibold tracking-[-0.02em] leading-[1.15]">Word Hunter</h2>
            <button type="button" onClick={onClose} className="w-11 h-11 -mr-2.5 grid place-items-center rounded-control focus-visible:rounded-control text-paper/65 hover:text-paper transition-colors" aria-label="Close"><X size={22} /></button>
          </div>
          <p className="text-paper/65 mt-1">Who said “yaar” more? Tap one, or type your own.</p>

          <form className="relative mt-6" onSubmit={e => { e.preventDefault(); setTerm(q); }} role="search">
            <input ref={input} value={q} onChange={e => setQ(e.target.value)} placeholder="Any word, phrase or emoji" aria-label="Word or phrase to count"
              className="w-full h-12 rounded-control focus-visible:rounded-control bg-transparent border border-white/25 text-paper placeholder:text-paper/45 pl-4 pr-12 text-body hover:border-white/40 focus:border-paper transition-colors" />
            <button type="submit" className="absolute right-0.5 top-0.5 w-11 h-11 grid place-items-center rounded-control focus-visible:rounded-control text-paper/65 hover:text-paper transition-colors" aria-label="Count"><Search size={20} className={busy ? 'busy' : undefined} /></button>
          </form>

          <div className="flex flex-wrap gap-2 mt-3" role="group" aria-label="Words to try">
            {QUICK.map((w, i) => (
              <button key={w} type="button" onClick={() => run(w)} aria-pressed={term === w} style={{ '--d': `${160 + i * 60}ms` } as React.CSSProperties}
                className={`rise-d h-11 px-4 rounded-control focus-visible:rounded-control border text-label transition-colors ${term === w ? 'border-paper text-paper' : 'border-white/25 text-paper/80 hover:border-white/50 hover:text-paper'}`}>{w}</button>
            ))}
          </div>

          <div className="mt-10" aria-live="polite" aria-busy={busy}>
            {busy && !result && <p className="text-paper/65 busy">Counting…</p>}
            {result && (result.total === 0 ? (
              <p key={term} className="text-body rise">Nobody said “{term}” {when}.</p>
            ) : (
              // Keyed by the word: every new count plays its own entrance.
              <div key={term}>
                <p className="text-hero text-accent rise"><Odometer value={result.total} delay={120} /></p>
                <p className="mt-3 text-body break-words rise-d" style={{ '--d': '90ms' } as React.CSSProperties}>{result.total === 1 ? 'time' : 'times'} “{term}” came up {when}.</p>
                <div className="mt-8 border-t border-white/[0.14] fade-d" style={{ '--d': '160ms' } as React.CSSProperties}>
                  {result.rows.slice(0, 12).map(([name, n], i) => (
                    <div key={name} className="py-3 border-b border-white/[0.14] rise-d" style={{ '--d': `${180 + i * 60}ms` } as React.CSSProperties}>
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="truncate">{name}</span>
                        <span className="tnum shrink-0 font-semibold">{fmt(n)}</span>
                      </div>
                      {/* Two series only: the person who said it most, and everyone else. */}
                      <div className="mt-2 h-[3px] bg-white/10" aria-hidden="true">
                        <div className={`h-full bar-grow ${i === 0 ? 'bg-accent' : 'bg-paper/30'}`} style={{ width: `${(n / result.rows[0][1]) * 100}%`, '--d': `${280 + i * 60}ms` } as React.CSSProperties} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default WordHunter;
