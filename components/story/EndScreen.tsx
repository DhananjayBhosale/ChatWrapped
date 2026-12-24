import React, { useState, type RefObject } from 'react';
import { CalendarDays, GitCompare, LayoutGrid, Search, Share2 } from 'lucide-react';
import type { Analysis } from '../../types';
import { HERO_MD, HERO_SM } from './bits';
import { Odometer, fmt } from './parts';
import { SceneSlot } from './Scene';

interface Props {
  a: Analysis;
  yearLabel: string;
  /** True when this screen was on show a moment ago: then it is simply there. */
  seen: RefObject<boolean>;
  onShare: () => void;
  onHunt: () => void;
  onCompare?: () => void;
  onYears?: () => void;
  onReplay: () => void;
  onMenu: () => void;
  onRestart: () => void;
}

/** The entrance sits on a wrapper, so the button itself stays free to press in. `at` is its start time in ms. */
const Btn: React.FC<{ onClick: () => void; icon: React.ReactNode; children: React.ReactNode; primary?: boolean; at: number }> = ({ onClick, icon, children, primary, at }) => (
  <div className={primary ? 'rise-nudge' : 'rise-d'} style={{ '--d': `${at}ms` } as React.CSSProperties}>
    <button type="button" onClick={onClick} className={`${primary ? 'btn-primary' : 'btn-secondary !border-transparent'} w-full justify-start gap-3 text-left`}>
      <span className={`shrink-0 btn-icon ${primary ? 'btn-icon-share' : ''}`} aria-hidden="true">{icon}</span>
      {children}
    </button>
  </div>
);

// Heading first, then one action every 70ms, then the links.
const FIRST = 260, STEP = 70;
const at = (i: number): React.CSSProperties => ({ '--d': `${i}ms` } as React.CSSProperties);

const EndScreen: React.FC<Props> = ({ a, yearLabel, seen, onShare, onHunt, onCompare, onYears, onReplay, onMenu, onRestart }) => {
  const [settled] = useState(() => !!seen.current);
  const big = fmt(a.total).length <= 6 ? HERO_MD : HERO_SM;
  const actions = 3 + (onCompare ? 1 : 0) + (onYears ? 1 : 0);
  const after = FIRST + actions * STEP;
  let n = 0;
  const next = () => FIRST + STEP * n++;
  return (
  // Doesn't move on by itself and may be taller than a small phone: it scrolls like a normal page, with no footer over it.
  <div className={`relative flex-1 flex flex-col items-center px-6 pt-[var(--band-top)] pb-10 [--band-bottom:2.5rem] ${settled ? 'is-settled' : ''}`}>
    <SceneSlot part="sky" />
    <div className="w-full max-w-md text-center">
      {/* End on the number again: the total rolls in, then the line under it. */}
      <h2 className="rise">
        <span className={`block font-semibold ${big} leading-[0.95] tracking-[-0.045em]`}><Odometer value={a.total} delay={200} settled={settled} /></span>
        <span className="block text-section mt-3 short:mt-2 text-balance">{a.total === 1 ? 'message' : 'messages'}. That’s your {yearLabel}.</span>
      </h2>
      <p className="mt-2 text-label opacity-75 text-balance rise-d" style={at(70)}>
        {onYears ? `This chat covers ${a.yearOptions.length} years. ` : ''}Share it, count a word, or see everyone side by side.
      </p>
      <div className="mt-6 short:mt-5 tiny:mt-4 space-y-2.5 tiny:space-y-2">
        <Btn primary at={next()} onClick={onShare} icon={<Share2 size={18} />}>Share your summary</Btn>
        <Btn at={next()} onClick={onMenu} icon={<LayoutGrid size={18} />}>Back to the menu</Btn>
        <Btn at={next()} onClick={onHunt} icon={<Search size={18} />}>Word Hunter</Btn>
        {onCompare && <Btn at={next()} onClick={onCompare} icon={<GitCompare size={18} />}>Compare years</Btn>}
        {onYears && <Btn at={next()} onClick={onYears} icon={<CalendarDays size={18} />}>Another year or all time</Btn>}
      </div>
      <div className="mt-3 tiny:mt-2 flex flex-wrap justify-center gap-x-6 text-label fade-d" style={at(after + 60)}>
        <button type="button" onClick={onReplay} className="link min-h-[44px]">Watch again</button>
        <button type="button" onClick={onRestart} className="link min-h-[44px]" title="Clears this chat from the page">Open another chat</button>
      </div>
      <div className="mt-6 short:mt-4 tiny:mt-2 pt-4 tiny:pt-2 border-t border-ink/15 flex flex-wrap justify-center gap-x-5 text-label opacity-75 fade-d" style={at(after + 160)}>
        <a className="link py-2" href="https://www.instagram.com/dhananjay_tech/" target="_blank" rel="noopener noreferrer">ChatWrapped by @Dhananjay_Tech</a>
        <a className="link py-2" href="https://dhananjaytech.app" target="_blank" rel="noopener noreferrer">More apps by Dhananjay</a>
        <a className="link py-2" href="https://dhananjaytech.com" target="_blank" rel="noopener noreferrer">Deals and gadgets</a>
        <a className="link py-2" href="https://github.com/DhananjayBhosale/ChatWrapped" target="_blank" rel="noopener noreferrer">Open source</a>
      </div>
    </div>
    <SceneSlot part="land" />
  </div>
  );
};

export default EndScreen;
