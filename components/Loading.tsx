import React from 'react';
import type { LoadStage } from '../utils/load';

const LINES = ['Reading your chat…', 'Working out who is who…', 'Counting your 😂…', 'Finding who texts at 3 AM…', 'Measuring the longest silence…', 'Wrapping it up 🎁'];

/** Full-screen progress while the chat is read on the device. */
const Loading: React.FC<{ p: number; stage: LoadStage }> = ({ p, stage }) => {
  const pct = Math.round(Math.min(1, Math.max(0, p)) * 100);
  const line = stage === 'unzip' ? 'Opening the zip on your phone…' : LINES[Math.min(LINES.length - 1, Math.floor((pct / 100) * LINES.length))];
  return (
    <div className="fixed inset-0 bg-tomato text-ink grid place-items-center px-8" role="status" aria-live="polite">
      <div className="w-full max-w-sm">
        <p className="font-display font-extrabold text-4xl leading-tight min-h-[2.5em]">{line}</p>
        <div className="h-4 rounded-full bg-ink/15 overflow-hidden mt-6 border-2 border-ink" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Reading your chat">
          <div className="h-full bg-ink transition-[width] duration-200" style={{ width: `${Math.max(4, pct)}%` }} />
        </div>
        <p className="mt-3 font-semibold">{pct}% · on this device, nothing uploaded</p>
      </div>
    </div>
  );
};

export default Loading;
