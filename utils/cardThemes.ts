// Colour themes and the stamp for share images. A theme only changes the three colours
// of a card; the layout in card.ts stays the same.

import { PAD, W, type CardSpec } from './card';

export interface CardTheme {
  id: string;
  /** Shown under the swatch. */
  name: string;
  /** Left out for "classic": the card keeps the colours of its slide. */
  bg?: string;
  ink?: string;
  accent?: string;
}

export const CARD_THEMES: CardTheme[] = [
  { id: 'classic', name: 'Classic' },
  { id: 'midnight', name: 'Midnight', bg: '#0e1330', ink: '#f4f1e8', accent: '#ffd23f' },
  { id: 'mango', name: 'Mango', bg: '#ffc83d', ink: '#1a1300', accent: '#a80f3a' },
  { id: 'rani', name: 'Rani pink', bg: '#a8104a', ink: '#fff4ea', accent: '#ffe14d' },
  { id: 'paan', name: 'Paan', bg: '#0f5c4a', ink: '#f3f0e4', accent: '#b8f35b' },
  { id: 'chai', name: 'Chai', bg: '#f1e4d1', ink: '#2b1b12', accent: '#a8440f' },
];

export const themed = (spec: CardSpec, theme: CardTheme): CardSpec =>
  theme.bg && theme.ink && theme.accent ? { ...spec, bg: theme.bg, ink: theme.ink, accent: theme.accent } : spec;

/** The words on the stamp, by slide. Slides not listed get the plain one. */
const STAMPS: Record<string, string> = {
  total: 'Certified yappers',
  balance: 'Receipts attached',
  biggest: 'Kya din tha',
  streak: 'No days off',
  calendar: 'Roz ka scene',
  clock: 'Raat ke ullu',
  ghost: 'Reply pending',
  replies: 'Turant reply',
  greetings: 'GM gang',
  emojis: 'Emoji approved',
  laughs: 'Hasna mana nahi',
  phrase: 'On loop',
  awards: 'Jury ka faisla',
  type: 'It’s official',
  midnight: 'Neend optional',
  followup: 'Phir bhi likh diya',
  weekend: 'Full power',
  summary: 'Verified chat',
};
export const stampFor = (slideId: string): string => STAMPS[slideId] ?? 'Chat certified';

/** Where the stamp sits: top right, in the free band beside the title and above the text. */
export const STAMP = { right: W - PAD, cy: 214, h: 104, tilt: -0.11, size: 36, maxW: 440 };

/** Draws a tilted rubber stamp (two outlines and capitals) in the accent colour. Passed to drawCard as its paint step. */
export const paintStamp = (text: string) => (ctx: CanvasRenderingContext2D, spec: CardSpec) => {
  const label = text.toUpperCase();
  const spacing = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  ctx.save();
  ctx.font = `700 ${STAMP.size}px Onest, system-ui, sans-serif`;
  spacing.letterSpacing = '3px';
  const w = Math.min(STAMP.maxW, ctx.measureText(label).width + 72);
  const accent = spec.accent.toLowerCase() === spec.bg.toLowerCase() ? spec.ink : spec.accent;
  ctx.translate(STAMP.right - w / 2 - 8, STAMP.cy);
  ctx.rotate(STAMP.tilt);
  ctx.strokeStyle = accent; ctx.fillStyle = accent;
  ctx.globalAlpha = 0.92;
  const box = (inset: number, line: number, r: number) => {
    ctx.lineWidth = line;
    ctx.beginPath();
    ctx.roundRect(-w / 2 + inset, -STAMP.h / 2 + inset, w - inset * 2, STAMP.h - inset * 2, r);
    ctx.stroke();
  };
  box(0, 5, 18);
  box(11, 2, 10);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, 1.5, 3, w - 48);
  ctx.restore();
  spacing.letterSpacing = '0px';
};
