// Colour themes and the stamp for share images. A theme only changes the three colours
// of a card; the layout in card.ts stays the same.

import { PAD, W, type CardSpec } from './card';

export interface CardTheme {
  id: string;
  /** Shown under the swatch. */
  name: string;
  bg: string;
  ink: string;
  accent: string;
  /** The two shapes behind the text. */
  shapes: [string, string];
}

const SLIDE_INK = '#2b2a33';
const PASTEL: [string, string, string][] = [
  ['peach', 'Peach', '#f6c9b4'], ['sky', 'Sky', '#c4dcf5'], ['butter', 'Butter', '#f7e3a1'], ['mint', 'Mint', '#bfe3d0'], ['lilac', 'Lilac', '#d9cdf3'],
];

/** The same pastel blocks as the slides (ink text, two pastel shapes), and one dark one. The first is used when a card's colour matches none. */
export const CARD_THEMES: CardTheme[] = [
  ...PASTEL.map(([id, name, bg], i): CardTheme => ({
    id, name, bg, ink: SLIDE_INK, accent: SLIDE_INK,
    shapes: [PASTEL[(i + 2) % PASTEL.length][2], PASTEL[(i + 4) % PASTEL.length][2]],
  })),
  { id: 'ink', name: 'Ink', bg: SLIDE_INK, ink: '#fbf7f0', accent: '#f7e3a1', shapes: ['#3a3944', '#45434f'] },
];

/** The theme a card opens with: the one in the slide's own colour. */
export const themeFor = (bg: string): CardTheme => CARD_THEMES.find(t => t.bg.toLowerCase() === bg.toLowerCase()) ?? CARD_THEMES[0];

export const themed = (spec: CardSpec, theme: CardTheme): CardSpec =>
  ({ ...spec, bg: theme.bg, ink: theme.ink, accent: theme.accent, shapes: theme.shapes });

/** The words on the stamp, by slide. Slides not listed get the plain one. */
const STAMPS: Record<string, string> = {
  total: 'Fully counted',
  balance: 'Receipts attached',
  biggest: 'Kya din tha',
  streak: 'No days off',
  calendar: 'Roz ka scene',
  clock: 'Peak hour',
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
