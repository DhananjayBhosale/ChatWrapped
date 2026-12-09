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
  return (
    <div ref={box} className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 fade-in" role="dialog" aria-modal="true" aria-label="Choose a year" data-no-nav
      onPointerDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet-up bg-cream text-ink w-full sm:max-w-md rounded-t-[28px] sm:rounded-[28px] p-5 pb-[max(20px,env(safe-area-inset-bottom))] max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display font-extrabold text-2xl">Which year?</h2>
          <button type="button" onClick={onClose} className="w-11 h-11 grid place-items-center rounded-full hover:bg-black/5" aria-label="Close"><X size={24} /></button>
        </div>
        <div className="space-y-2">
          {opts.map(([y, label, n], i) => (
            <button key={label} ref={i === 0 ? first : undefined} type="button" onClick={() => onPick(y)}
              className={`w-full flex justify-between items-center h-14 px-5 rounded-2xl border-2 border-ink font-bold text-lg ${y === a.year ? 'bg-ink text-cream' : 'bg-white hover:bg-sun'}`}
              aria-current={y === a.year}>
              <span>{label}</span><span className="text-base font-semibold opacity-80 tnum">{fmt(n)} messages</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default YearPicker;
