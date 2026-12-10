import React from 'react';
import { Rise } from './parts';

// The small pieces every slide is built from: the two surfaces, the type sizes, kicker, headline, line, one-liner.

/** The two surfaces and the one accent. See docs/design.md. */
export const ACCENT = '#ff5a36';
export const PAPER = { bg: '#f6f5f1', ink: '#121212', accent: ACCENT };
export const INK = { bg: '#121212', ink: '#f6f5f1', accent: ACCENT };

export const HERO = 'text-[clamp(3.2rem,min(22cqw,13svh),8.5rem)]';
export const HERO_MD = 'text-[clamp(2.8rem,min(17cqw,10svh),6rem)]';
export const HERO_SM = 'text-[clamp(2.4rem,min(13cqw,8svh),4.75rem)]';
/** A long number gets a smaller size, so it stays on one line. */
export const heroFor = (text: string) => (text.length <= 5 ? HERO : text.length <= 7 ? HERO_MD : HERO_SM);

export const Kicker: React.FC<{ children: React.ReactNode; delay?: number }> = ({ children, delay = 0 }) => (
  // The dimming is on an inner element: the rise animation ends at full opacity and holds it.
  <Rise as="p" delay={delay} className="text-[clamp(0.9375rem,min(4.2cqw,2.6svh),1.0625rem)] font-medium leading-snug"><span className="opacity-[0.65]">{children}</span></Rise>
);
/** The headline. pop: a word or phrase that pops in instead of rising. */
export const Big: React.FC<{ children: React.ReactNode; delay?: number; size?: string; accent?: boolean; className?: string; pop?: boolean }> = ({ children, delay = 80, size = HERO, accent, className = '', pop }) => pop ? (
  <div className={`pop origin-left font-semibold ${size} leading-[0.95] tracking-[-0.045em] mt-3 mb-4 short:mt-2 short:mb-3 break-words ${className}`} style={{ animationDelay: `${delay}ms`, ...(accent ? { color: ACCENT } : null) }}>{children}</div>
) : (
  <Rise delay={delay} className={`font-semibold ${size} leading-[0.95] tracking-[-0.045em] mt-3 mb-4 short:mt-2 short:mb-3 break-words ${className}`} style={accent ? { color: ACCENT } : undefined}>{children}</Rise>
);
export const Sub: React.FC<{ children: React.ReactNode; delay?: number }> = ({ children, delay = 160 }) => (
  <Rise as="p" delay={delay} className="text-[clamp(1rem,min(4.4cqw,2.8svh),1.125rem)] leading-snug max-w-[34ch]">{children}</Rise>
);
/** When a one-liner's bubble has landed, for a typing beat that starts at `delay`: used for the haptic. */
export const landed = (delay = 450) => delay + 700;
/**
 * A one-liner about the number above it, as a chat message: three typing dots for half a second, then a small
 * flat bubble lands in their place. The bubble is the slide's text colour, its text the slide's background.
 */
export const Note: React.FC<{ children: React.ReactNode; delay?: number; typing?: boolean }> = ({ children, delay = 450, typing = false }) => (
  <div className="grid justify-items-start mt-6 short:mt-4" style={{ ['--d' as string]: `${delay}ms`, ['--t' as string]: typing ? '500ms' : '0ms' }}>
    {typing && <span className="s-bubble s-typing [grid-area:1/1] self-end" aria-hidden="true"><span><i /><i /><i /></span></span>}
    <div className="s-bubble s-land [grid-area:1/1]"><p className="text-[0.9375rem] font-medium leading-snug break-words">{children}</p></div>
  </div>
);
/** Rows of a list arrive one at a time. */
export const step = (i: number, from = 320, by = 70): React.CSSProperties => ({ animationDelay: `${from + Math.min(i, 6) * by}ms` });
/** A slide's text column. It stays between the free bands at the top and bottom (see --band-top in index.css). */
export const Body: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`relative flex-1 flex flex-col justify-center px-5 pt-[var(--band-top)] pb-[var(--band-bottom)] ${className}`}>{children}</div>
);
/** A label and a value on one line, with a 1px line above. */
export const ROW = 's-rule-t flex justify-between items-baseline gap-4 py-2 short:py-1.5';
