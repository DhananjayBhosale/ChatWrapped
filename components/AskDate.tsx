import React from 'react';
import type { DateOrder } from '../types';

/** Asked only when every date in the file reads both ways (e.g. a chat that only ever happened on the 1st–12th). */
const AskDate: React.FC<{ sample: Date; onPick: (o: DateOrder) => void; onCancel: () => void }> = ({ sample, onPick, onCancel }) => {
  const d = sample; // read as day/month
  const asDMY = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  const asMDY = new Date(d.getFullYear(), d.getDate() - 1, d.getMonth() + 1).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  const shown = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getFullYear()).slice(2)}`;
  return (
    <div className="fixed inset-0 overflow-y-auto py-6 bg-paper text-ink grid px-5 fade-in" role="dialog" aria-modal="true" aria-labelledby="ask-title">
      <div className="w-full max-w-sm m-auto">
        <h1 id="ask-title" className="text-section max-md:text-[1.5rem] rise">One quick question</h1>
        <p className="mt-3 text-muted rise-d" style={{ '--d': '70ms' } as React.CSSProperties}>Your chat writes a date as <b className="tnum font-semibold text-ink">{shown}</b>. Which day is that?</p>
        {/* The entrance sits on the wrappers, so the buttons stay free to press in. */}
        <div className="mt-6 space-y-3">
          <div className="rise-d" style={{ '--d': '140ms' } as React.CSSProperties}><button type="button" autoFocus onClick={() => onPick('DMY')} className="btn-primary w-full">{asDMY}</button></div>
          <div className="rise-d" style={{ '--d': '210ms' } as React.CSSProperties}><button type="button" onClick={() => onPick('MDY')} className="btn-secondary w-full">{asMDY}</button></div>
        </div>
        <p className="label mt-4 fade-d" style={{ '--d': '320ms' } as React.CSSProperties}>Phones in India write day first; phones set to US English write month first.</p>
        <button type="button" onClick={onCancel} className="link text-label mt-2 inline-flex items-center min-h-[44px] rise-d" style={{ '--d': '380ms' } as React.CSSProperties}>Choose another file</button>
      </div>
    </div>
  );
};

export default AskDate;
