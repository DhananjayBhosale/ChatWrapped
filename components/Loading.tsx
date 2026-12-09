import React from 'react';
import type { LoadStage } from '../utils/load';

const LINES = ['Reading your chat…', 'Finding each message…', 'Counting messages…', 'Counting days and hours…', 'Counting emojis and words…', 'Almost done…'];

/** Full-screen progress while the chat is read on the device. p < 0 means "working, no percentage". */
const Loading: React.FC<{ p: number; stage: LoadStage; label?: string }> = ({ p, stage, label }) => {
  const known = p >= 0;
  const pct = Math.round(Math.min(1, Math.max(0, p)) * 100);
  const line = stage === 'unzip' ? 'Opening the zip on your phone…'
    : stage === 'count' ? (label ? `Counting ${label}…` : 'Almost done…')
    : LINES[Math.min(LINES.length - 1, Math.floor((pct / 100) * LINES.length))];
  return (
    <div className="fixed inset-0 z-[60] bg-peach text-ink grid place-items-center px-8 fade-in" role="status" aria-live="polite">
      <div className="w-full max-w-sm text-center">
        <p className="font-bold text-3xl leading-tight min-h-[2.5em] flex items-end justify-center">{line}</p>
        <div className="h-2.5 rounded-full bg-white/70 overflow-hidden mt-6" role="progressbar" aria-valuenow={known ? pct : undefined} aria-valuemin={0} aria-valuemax={100} aria-label="Reading your chat">
          {known
            ? <div className="h-full bg-ink transition-[width] duration-200" style={{ width: `${Math.max(4, pct)}%` }} />
            : <div className="h-full w-1/3 bg-ink rounded-full indeterminate" />}
        </div>
        <p className="mt-3 font-medium opacity-75">{known ? `${pct}% · ` : ''}on this device, nothing uploaded</p>
      </div>
    </div>
  );
};

export default Loading;
