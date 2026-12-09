import React from 'react';
import { CalendarDays, GitCompare, RotateCcw, Search, Share2, Trash2 } from 'lucide-react';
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

const Btn: React.FC<{ onClick: () => void; icon: React.ReactNode; title: string; hint: string; primary?: boolean }> = ({ onClick, icon, title, hint, primary }) => (
  <button type="button" onClick={onClick}
    className={`w-full flex items-center gap-4 text-left rounded-2xl px-5 min-h-[58px] short:min-h-[52px] tiny:min-h-[46px] py-3 short:py-2 tiny:py-1.5 border-2 transition-transform active:scale-[0.98] ${primary ? 'bg-tomato text-ink border-tomato' : 'bg-white/5 border-cream/25 hover:bg-white/10'}`}>
    <span className="shrink-0" aria-hidden="true">{icon}</span>
    <span><span className="block font-bold text-lg leading-tight">{title}</span><span className="block text-sm opacity-80 tiny:hidden">{hint}</span></span>
  </button>
);

const EndScreen: React.FC<Props> = ({ a, yearLabel, onShare, onHunt, onCompare, onYears, onReplay, onRestart }) => (
  // Doesn't move on by itself and may be taller than a small phone: it scrolls like a normal page, with no footer over it.
  <div className="relative flex-1 flex flex-col justify-center px-6 pt-[var(--band-top)] pb-10">
    <h2 className="font-display font-extrabold text-[2.1rem] short:text-3xl tiny:text-[1.7rem] leading-tight mb-6 short:mb-4 tiny:mb-3 rise">That’s your {yearLabel}! What next?</h2>
    <div className="space-y-3 short:space-y-2 tiny:space-y-1.5 rise" style={{ animationDelay: '120ms' }}>
      <Btn primary onClick={onShare} icon={<Share2 size={24} />} title="Share your summary" hint="As an image for your story or status" />
      <Btn onClick={onHunt} icon={<Search size={24} />} title="Word Hunter" hint="Who said “sorry” more? Count any word" />
      {onCompare && <Btn onClick={onCompare} icon={<GitCompare size={24} />} title="Compare years" hint={`See how ${a.year ?? 'this year'} stacks up against another year`} />}
      {onYears && <Btn onClick={onYears} icon={<CalendarDays size={24} />} title="Another year or all time" hint={`This chat covers ${a.yearOptions.length} years`} />}
      <Btn onClick={onReplay} icon={<RotateCcw size={24} />} title="Watch again" hint="From the first slide" />
      <Btn onClick={onRestart} icon={<Trash2 size={24} />} title="Start over" hint="Clears this chat from the page" />
    </div>
    <div className="mt-8 short:mt-5 tiny:mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold rise" style={{ animationDelay: '240ms' }}>
      <a className="underline underline-offset-4 py-1" href="https://www.instagram.com/dhananjay_tech/" target="_blank" rel="noopener noreferrer">ChatWrapped by @Dhananjay_Tech</a>
      <a className="underline underline-offset-4 py-1" href="https://dhananjaytech.app" target="_blank" rel="noopener noreferrer">More apps by Dhananjay</a>
      <a className="underline underline-offset-4 py-1" href="https://dhananjaytech.com" target="_blank" rel="noopener noreferrer">Deals & gadgets</a>
      <a className="underline underline-offset-4 py-1" href="https://github.com/DhananjayBhosale/ChatWrapped" target="_blank" rel="noopener noreferrer">Open source</a>
    </div>
  </div>
);

export default EndScreen;
