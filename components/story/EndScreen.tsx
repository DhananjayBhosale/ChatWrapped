import React from 'react';
import { CalendarDays, GitCompare, Search, Share2 } from 'lucide-react';
import type { Analysis } from '../../types';

interface Props {
  a: Analysis;
  yearLabel: string;
  onShare: () => void;
  onHunt: () => void;
  onCompare?: () => void;
  onYears?: () => void;
  onReplay: () => void;
  onRestart: () => void;
}

const Btn: React.FC<{ onClick: () => void; icon: React.ReactNode; children: React.ReactNode; primary?: boolean }> = ({ onClick, icon, children, primary }) => (
  <button type="button" onClick={onClick} className={`${primary ? 'btn-primary-inv' : 'btn-secondary-inv'} w-full justify-start gap-3`}>
    <span className="shrink-0" aria-hidden="true">{icon}</span>
    {children}
  </button>
);

const EndScreen: React.FC<Props> = ({ a, yearLabel, onShare, onHunt, onCompare, onYears, onReplay, onRestart }) => (
  // Doesn't move on by itself and may be taller than a small phone: it scrolls like a normal page, with no footer over it.
  <div className="relative flex-1 flex flex-col justify-center px-6 pt-[var(--band-top)] pb-10">
    <div className="w-full max-w-md">
      <h2 className="text-section rise">That’s your {yearLabel}. What next?</h2>
      <p className="mt-2 text-label text-paper/65 rise">
        {onYears ? `This chat covers ${a.yearOptions.length} years. ` : ''}Share it, count a word, or watch it again.
      </p>
      <div className="mt-6 short:mt-5 tiny:mt-4 space-y-2.5 tiny:space-y-2 rise" style={{ animationDelay: '60ms' }}>
        <Btn primary onClick={onShare} icon={<Share2 size={18} />}>Share your summary</Btn>
        <Btn onClick={onHunt} icon={<Search size={18} />}>Word Hunter</Btn>
        {onCompare && <Btn onClick={onCompare} icon={<GitCompare size={18} />}>Compare years</Btn>}
        {onYears && <Btn onClick={onYears} icon={<CalendarDays size={18} />}>Another year or all time</Btn>}
      </div>
      <div className="mt-3 tiny:mt-2 flex flex-wrap gap-x-6 text-label rise" style={{ animationDelay: '120ms' }}>
        <button type="button" onClick={onReplay} className="link min-h-[44px]">Watch again</button>
        <button type="button" onClick={onRestart} className="link min-h-[44px]" title="Clears this chat from the page">Start over</button>
      </div>
      <div className="mt-6 short:mt-4 tiny:mt-2 pt-4 tiny:pt-2 border-t border-white/[0.14] flex flex-wrap gap-x-5 text-label text-paper/65 rise" style={{ animationDelay: '120ms' }}>
        <a className="link py-2" href="https://www.instagram.com/dhananjay_tech/" target="_blank" rel="noopener noreferrer">ChatWrapped by @Dhananjay_Tech</a>
        <a className="link py-2" href="https://dhananjaytech.app" target="_blank" rel="noopener noreferrer">More apps by Dhananjay</a>
        <a className="link py-2" href="https://dhananjaytech.com" target="_blank" rel="noopener noreferrer">Deals and gadgets</a>
        <a className="link py-2" href="https://github.com/DhananjayBhosale/ChatWrapped" target="_blank" rel="noopener noreferrer">Open source</a>
      </div>
    </div>
  </div>
);

export default EndScreen;
