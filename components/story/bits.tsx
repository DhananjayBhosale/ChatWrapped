import React from 'react';
import { Rise } from './parts';
import { SceneSlot } from './Scene';

// The small pieces every slide is built from: the two surfaces, the type sizes, kicker, headline, line, one-liner.

/** On screen every slide is a pastel block with ink text, and the one mark that matters is ink too. See docs/design.md. */
export const SLIDE_INK = '#2b2a33';
export const ACCENT = SLIDE_INK;
/** The five pastels, in the order slides take them. */
export const PASTELS = ['#f6c9b4', '#c4dcf5', '#f7e3a1', '#bfe3d0', '#d9cdf3'];
/** A pastel for slide i, and two others for the shapes behind it. */
export const pastelFor = (i: number) => {
  const n = PASTELS.length;
  return { bg: PASTELS[i % n], shapes: [PASTELS[(i + 2) % n], PASTELS[(i + 4) % n]] as [string, string] };
};
/** Older names for a slide's colours. add() in slides.tsx replaces them with the slide's pastel, on screen and on the share image. */
export const PAPER = { bg: '#fbf7f0', ink: SLIDE_INK, accent: SLIDE_INK };
export const INK = PAPER;

export const HERO = 'text-[clamp(3.2rem,min(22cqw,13svh),8.5rem)]';
export const HERO_MD = 'text-[clamp(2.8rem,min(17cqw,10svh),6rem)]';
export const HERO_SM = 'text-[clamp(2.4rem,min(13cqw,8svh),4.75rem)]';
/** A long number gets a smaller size, so it stays on one line. */
export const heroFor = (text: string) => (text.length <= 5 ? HERO : text.length <= 7 ? HERO_MD : HERO_SM);

export const Kicker: React.FC<{ children: React.ReactNode; delay?: number }> = ({ children, delay = 0 }) => (
  // The dimming is on an inner element: the rise animation ends at full opacity and holds it.
  <Rise as="p" delay={delay} className="text-center [text-wrap:balance] text-[clamp(0.9375rem,min(4.2cqw,2.6svh),1.0625rem)] font-medium leading-snug"><span className="opacity-[0.75]">{children}</span></Rise>
);
/** The headline. pop: a word or phrase that pops in instead of rising. */
export const Big: React.FC<{ children: React.ReactNode; delay?: number; size?: string; accent?: boolean; className?: string; pop?: boolean }> = ({ children, delay = 80, size = HERO, accent, className = '', pop }) => pop ? (
  <div className={`pop origin-center text-center font-semibold ${size} leading-[0.95] tracking-[-0.045em] mt-3 mb-4 short:mt-2 short:mb-3 break-words ${className}`} style={{ animationDelay: `${delay}ms`, ...(accent ? { color: ACCENT } : null) }}>{children}</div>
) : (
  <Rise delay={delay} className={`text-center font-semibold ${size} leading-[0.95] tracking-[-0.045em] mt-3 mb-4 short:mt-2 short:mb-3 break-words ${className}`} style={accent ? { color: ACCENT } : undefined}>{children}</Rise>
);
export const Sub: React.FC<{ children: React.ReactNode; delay?: number }> = ({ children, delay = 160 }) => (
  <Rise as="p" delay={delay} className="text-center mx-auto text-[clamp(1rem,min(4.4cqw,2.8svh),1.125rem)] leading-snug max-w-[34ch]">{children}</Rise>
);
/** When a one-liner's bubble has landed, for a typing beat that starts at `delay`: used for the haptic. */
export const landed = (delay = 450) => delay + 700;
/**
 * A one-liner about the number above it, as a chat message: three typing dots for half a second, then a small
 * flat bubble lands in their place. The bubble is the slide's text colour, its text the slide's background.
 */
export const Note: React.FC<{ children: React.ReactNode; delay?: number; typing?: boolean }> = ({ children, delay = 450, typing = false }) => (
  <div className="grid justify-items-center mt-6 short:mt-4" style={{ ['--d' as string]: `${delay}ms`, ['--t' as string]: typing ? '500ms' : '0ms' }}>
    {typing && <span className="s-bubble s-typing [grid-area:1/1] self-end" aria-hidden="true"><span><i /><i /><i /></span></span>}
    <div className="s-bubble s-land [grid-area:1/1]"><p className="text-[0.9375rem] font-medium leading-snug break-words">{children}</p></div>
  </div>
);
/** Rows of a list arrive one at a time. */
export const step = (i: number, from = 320, by = 70): React.CSSProperties => ({ animationDelay: `${from + Math.min(i, 6) * by}ms` });
/**
 * A slide's text column. It stays between the free bands at the top and bottom (see --band-top in index.css), in the middle
 * of the height; the slide's scene takes what is left above and below it. top: the text starts at the top, with no sky.
 */
export const Body: React.FC<{ children: React.ReactNode; className?: string; top?: boolean }> = ({ children, className = '', top }) => (
  <div className={`relative flex-1 flex flex-col w-full max-w-[560px] mx-auto px-5 pt-[var(--band-top)] pb-[var(--band-bottom)] ${className}`}>
    {!top && <SceneSlot part="sky" />}
    <div className="flex flex-col">{children}</div>
    <SceneSlot part="land" />
  </div>
);
/** A label and a value on one line, with a 1px line above. */
export const ROW = 's-rule-t flex justify-between items-baseline gap-4 py-2 short:py-1.5';
