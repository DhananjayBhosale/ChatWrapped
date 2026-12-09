import React from 'react';
import type { DateOrder, Message } from '../types';

/** Asked only when every date in the file reads both ways (e.g. a chat that only ever happened on the 1st–12th). */
const AskDate: React.FC<{ sample: Message; onPick: (o: DateOrder) => void }> = ({ sample, onPick }) => {
  const d = sample.date; // read as day/month
  const asDMY = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  const asMDY = new Date(d.getFullYear(), d.getDate() - 1, d.getMonth() + 1).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  const shown = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getFullYear()).slice(2)}`;
  return (
    <div className="fixed inset-0 bg-sun text-ink grid place-items-center px-6" role="dialog" aria-modal="true" aria-labelledby="ask-title">
      <div className="w-full max-w-md">
        <h1 id="ask-title" className="font-display font-extrabold text-4xl leading-tight">One quick question</h1>
        <p className="text-lg font-medium mt-3">Your chat writes a date as <b className="font-display text-2xl">{shown}</b>. Which day is that?</p>
        <div className="mt-6 space-y-3">
          <button type="button" autoFocus onClick={() => onPick('DMY')} className="w-full h-16 rounded-2xl bg-ink text-cream font-bold text-xl">{asDMY}</button>
          <button type="button" onClick={() => onPick('MDY')} className="w-full h-16 rounded-2xl bg-white border-2 border-ink font-bold text-xl">{asMDY}</button>
        </div>
        <p className="mt-4 font-medium">Phones in India write day first; phones set to US English write month first.</p>
      </div>
    </div>
  );
};

export default AskDate;
