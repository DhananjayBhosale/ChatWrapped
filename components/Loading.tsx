import React from 'react';
import type { LoadStage } from '../utils/load';

const LINES = ['Reading your chat…', 'Working out who is who…', 'Counting the laughs…', 'Finding who texts at 3 AM…', 'Measuring the longest silence…', 'Almost there…'];

/** Full-screen progress while the chat is read on the device. p < 0 means "working, no percentage". */
const Loading: React.FC<{ p: number; stage: LoadStage; label?: string }> = ({ p, stage, label }) => {
  const known = p >= 0;
  const pct = Math.round(Math.min(1, Math.max(0, p)) * 100);
  const line = stage === 'unzip' ? 'Opening the zip on your phone…'
    : stage === 'count' ? (label ? `Counting ${label}…` : 'Almost there…')
    : LINES[Math.min(LINES.length - 1, Math.floor((pct / 100) * LINES.length))];
  return (
    <div className="fixed inset-0 z-[60] bg-paper text-ink grid place-items-center px-5 fade-in" role="status" aria-live="polite">
      <div className="w-full max-w-sm">
        <p className="text-section max-md:text-[1.5rem] min-h-[2.3em]">{line}</p>
        <div className="h-1 rounded-full bg-ink/10 overflow-hidden mt-6" role="progressbar" aria-valuenow={known ? pct : undefined} aria-valuemin={0} aria-valuemax={100} aria-label="Reading your chat">
          {known
            ? <div className="h-full bg-ink rounded-full transition-[width] duration-200" style={{ width: `${Math.max(4, pct)}%` }} />
            : <div className="h-full w-1/3 bg-ink rounded-full indeterminate" />}
        </div>
        <p className="label tnum mt-3">{known ? `${pct}% · on this device, nothing uploaded` : 'On this device, nothing uploaded'}</p>
      </div>
    </div>
  );
};

export default Loading;
