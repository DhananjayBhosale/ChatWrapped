import React, { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';

/** A full page opened from the start menu: a Menu link at the top, then the page. */
const Page: React.FC<{ title: string; sub?: React.ReactNode; onBack: () => void; bg?: string; children: React.ReactNode; actions?: React.ReactNode }> = ({ title, sub, onBack, bg = 'bg-paper', children, actions }) => {
  useEffect(() => { window.scrollTo(0, 0); }, []);
  return (
    <div className={`min-h-[100svh] ${bg} text-ink fade-in`}>
      <div className="max-w-[1168px] mx-auto px-5 md:px-14 pt-[max(12px,env(safe-area-inset-top))] pb-16">
        <button type="button" onClick={onBack} className="back inline-flex items-center gap-2 h-11 -ml-2 px-2 rounded-control text-label hover:opacity-70 transition-opacity">
          <ArrowLeft size={18} aria-hidden="true" /> Menu
        </button>
        <div className="mt-3 md:mt-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div className="min-w-0 w-full text-center md:w-auto md:text-left">
            <h1 className="text-[2rem] md:text-[2.5rem] font-semibold tracking-[-0.02em] leading-none rise">{title}</h1>
            {sub && <p className="mt-2 text-[0.9375rem] rise-d" style={{ '--d': '60ms' } as React.CSSProperties}>{sub}</p>}
          </div>
          {actions && <div className="flex flex-wrap gap-2.5 w-full justify-center md:w-auto md:justify-start">{actions}</div>}
        </div>
        {children}
      </div>
    </div>
  );
};

export default Page;
