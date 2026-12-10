import React, { useEffect, useRef, useState } from 'react';
import type { LoadStage } from '../utils/load';
import { reducedMotion } from './story/parts';

const LINES = ['Reading your chat…', 'Working out who is who…', 'Counting the laughs…', 'Finding who texts at 3 AM…', 'Measuring the longest silence…', 'Almost there…'];

/** The number on screen walks to the real percentage instead of jumping. With reduced motion it is the real number at once. */
const useCount = (target: number) => {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = from.current;
    if (start === target) return;
    if (typeof requestAnimationFrame !== 'function' || reducedMotion()) { from.current = target; setShown(target); return; }
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / 300);
      const v = Math.round(start + (target - start) * k);
      from.current = v;
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return shown;
};

/** Full-screen progress while the chat is read on the device. p < 0 means "working, no percentage". */
const Loading: React.FC<{ p: number; stage: LoadStage; label?: string }> = ({ p, stage, label }) => {
  const known = p >= 0;
  const pct = Math.round(Math.min(1, Math.max(0, p)) * 100);
  const shown = useCount(pct);
  const line = stage === 'unzip' ? 'Opening the zip on your phone…'
    : stage === 'count' ? (label ? `Counting ${label}…` : 'Almost there…')
    : LINES[Math.min(LINES.length - 1, Math.floor((pct / 100) * LINES.length))];
  return (
    <div className="fixed inset-0 z-[60] bg-paper text-ink grid place-items-center px-5 fade-in" role="status" aria-live="polite">
      {/* A chat that opens at once never shows this text: it waits a moment before appearing. */}
      <div className="w-full max-w-sm fade-in" style={{ animationDelay: '350ms' }}>
        {/* A chat bubble that is "typing" while the work goes on. */}
        <div className="mb-5 inline-flex items-center h-9 px-3.5 rounded-[18px] rounded-bl-[6px] bg-ink/[0.06] rise" aria-hidden="true">
          <span className="dots inline-flex gap-1">
            <i className="block w-1.5 h-1.5 rounded-full bg-ink" /><i className="block w-1.5 h-1.5 rounded-full bg-ink" /><i className="block w-1.5 h-1.5 rounded-full bg-ink" />
          </span>
        </div>
        <div className="min-h-[2.3em] text-section max-md:text-[1.5rem]">
          {/* Keyed by its text: each new line rises in. */}
          <p key={line} className="rise">{line}</p>
        </div>
        <div className="h-1 rounded-full bg-ink/10 overflow-hidden mt-6" role="progressbar" aria-valuenow={known ? pct : undefined} aria-valuemin={0} aria-valuemax={100} aria-label="Reading your chat">
          {known
            ? <div className="h-full w-full bg-ink bar-fill" style={{ transform: `scaleX(${Math.max(4, pct) / 100})` }} />
            : <div className="h-full w-1/3 bg-ink rounded-full indeterminate" />}
        </div>
        {/* The counting number is for the eye; a screen reader is told the real percentage, once per change. */}
        <p className="label tnum mt-3">
          <span aria-hidden="true">{known ? `${shown}% · on this device, nothing uploaded` : 'On this device, nothing uploaded'}</span>
          <span className="sr-only">{known ? `${pct}% · on this device, nothing uploaded` : 'On this device, nothing uploaded'}</span>
        </p>
      </div>
    </div>
  );
};

export default Loading;
