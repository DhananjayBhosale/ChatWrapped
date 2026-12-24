import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import type { Analysis } from '../../types';
import { fmt } from './parts';
import { useDialog } from '../useDialog';

const YearPicker: React.FC<{ a: Analysis; onPick: (y: number | null) => void; onClose: () => void }> = ({ a, onPick, onClose }) => {
  const first = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  useDialog(box, onClose);
  useEffect(() => { first.current?.focus(); }, []);
  const all = Object.values(a.yearTotals).reduce((s, n) => s + n, 0);
  const opts: [number | null, string, number][] = [...a.yearOptions.map(y => [y, String(y), a.yearTotals[y]] as [number, string, number]), [null, 'All time', all]];
  // Focus starts on the year that is showing now (the first row if none matches).
  const current = Math.max(0, opts.findIndex(([y]) => y === a.year));
  return (
    <div ref={box} className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 fade-in" role="dialog" aria-modal="true" aria-label="Choose a year" data-no-nav
      onPointerDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet-up bg-surface text-ink border border-line w-full sm:max-w-md rounded-t-[20px] sm:rounded-card px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))] max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-section max-sm:text-2xl">Which year</h2>
          <button type="button" onClick={onClose} className="icon-press w-11 h-11 -mr-2.5 grid place-items-center rounded-control text-muted hover:text-ink" aria-label="Close"><X size={22} strokeWidth={1.75} /></button>
        </div>
        <div className="mt-2 border-b border-line">
          {opts.map(([y, label, n], i) => (
            <button key={label} ref={i === current ? first : undefined} type="button" onClick={() => onPick(y)}
              className="yp-row group w-full flex items-center w260:flex-wrap w260:py-1.5 gap-3 min-h-[52px] border-t border-line text-left"
              style={{ '--i': i } as React.CSSProperties}
              aria-current={y === a.year}>
              <span className={`w-2 h-2 rounded-full shrink-0 ${y === a.year ? 'bg-ink yp-mark' : 'bg-transparent'}`} aria-hidden="true" />
              <span className={`flex-1 text-lg tnum ${y === a.year ? 'font-semibold' : 'font-medium group-hover:underline underline-offset-4 decoration-1'}`}>{label}</span>
              <span className="text-label text-muted tnum w260:basis-full w260:pl-5">{fmt(n)} messages</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default YearPicker;
