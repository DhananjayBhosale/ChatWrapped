// Draws share images (1080×1920, Instagram Story / WhatsApp Status size) on the device.
// Plain canvas drawing: no screenshots, no libraries, nothing uploaded.

import { drawFigure, drawScene, figureHeight, type Figure } from './cardArt';
import type { SceneName } from './scenes';

export interface CardSpec {
  bg: string;
  ink: string;
  accent: string;
  /** Small line above the big text. */
  kicker: string;
  big: string;
  sub?: string[];
  /** Label/value rows (summary and leaderboards). */
  rows?: [string, string][];
  /** No longer drawn. */
  emoji?: string;
  /** The slide's two other pastels, for its scene. */
  shapes?: [string, string];
  /** The scene around the text (utils/scenes.ts), as on the slide. Drawn when there are shapes; a card without its own gets the star. */
  scene?: SceneName;
  /** The slide's own drawing. The calendar goes under the text; the dial takes its place, because the hour is in the dial. */
  figure?: Figure;
  title: string; // e.g. "ChatWrapped 2025"
}

/** Turns a name into initials ("Priya Sharma" -> "P.S."), and hides phone numbers. */
export const maskName = (name: string, hide: boolean): string => {
  const phone = /^\+?[\d\s().-]{7,}$/.test(name.trim());
  if (phone) {
    const digits = name.replace(/\D/g, '');
    return hide ? 'Someone' : `•••• ${digits.slice(-4)}`;
  }
  if (!hide) return name;
  const parts = name.replace(/[^\p{L}\p{M}\s]/gu, ' ').trim().split(/\s+/).filter(Boolean).slice(0, 2);
  return parts.length ? parts.map(p => [...p][0].toUpperCase() + '.').join('') : 'Someone';
};

export const W = 1080, H = 1920, PAD = 88;
const FONT = 'Onest, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", system-ui, sans-serif';

/** The footer (a thin rule, then where the image came from) starts here. */
const FOOT = H - 196;
/** The lowest point text may reach: the scene's ground, with the footer on it, is below. */
export const LIMIT = FOOT - 62;
/** Baseline of the first line of the kicker when the card is full. Shorter cards start lower. */
const START = 340;
/** Nothing in the card is drawn smaller than this, apart from the footer. */
export const MIN_SIZE = 40;
/** The one column everything sits in. */
const FULL = W - PAD * 2;
const BAR = 6;

export type Measure = (font: string, text: string) => number;
export interface TextOp {
  font: string; size: number; text: string; x: number; y: number; align: 'left' | 'right';
  /** Drawn in the accent colour instead of the text colour. */
  accent?: boolean;
  /** Opacity, 1 if left out. */
  alpha?: number;
  /** Letter spacing in em (the big text only). */
  track?: number;
  /** Digits are set on a fixed grid, so numbers line up down a column. */
  tabular?: boolean;
}
/** A thin bar under a row: how full it is (0 to 1) and whether it is the first series. */
export interface BarOp { y: number; part: number; first: boolean }
/** top, bottom: where the text and the figure start and end. figure: how far down the drawing goes. */
export interface CardPlan { texts: TextOp[]; rules: number[]; bars: BarOp[]; figure?: number; top: number; bottom: number }

const graphemes = (s: string): string[] => {
  try {
    return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map(g => g.segment);
  } catch {
    return Array.from(s);
  }
};

/** Every number holds on to the word after it: "43 times" never ends one line and starts the next. */
export const glue = (s: string) => s.replace(/(\d) (?=\p{L})/gu, '$1\u00a0');

/** Splits on ordinary spaces only, so a no-break space keeps "12 days" together.
 *  A word wider than the line is broken, first at its no-break spaces, then between
 *  letters; with breakWords false it is left whole (and too wide). */
export const wrap = (width: (t: string) => number, text: string, max: (line: number) => number, breakWords = true): string[] => {
  const lines: string[] = [];
  let line = '';
  const add = (word: string, sep: string, depth: number) => {
    const joined = line ? line + sep + word : word;
    if (width(joined) <= max(lines.length)) { line = joined; return; }
    if (line) { lines.push(line); line = ''; }
    // Levels: 0 a word, 1 a piece between no-break spaces, 2 a piece after a hyphen, 3 a letter.
    if (!breakWords || depth >= 3 || width(word) <= max(lines.length)) { line = word; return; }
    const nb = depth === 0 && word.includes(' ');
    const hy = !nb && depth <= 1 && /[^-]-[^-]/.test(word);
    const parts = nb ? word.split(' ') : hy ? word.match(/[^-]+-*|-+/g)! : graphemes(word);
    for (const p of parts) add(p, nb ? ' ' : '', nb ? 1 : hy ? 2 : 3);
  };
  for (const word of text.split(/[ \t\r\n]+/).filter(Boolean)) add(word, ' ', 0);
  if (line) lines.push(line);
  return lines;
};

/** Shortens text with "…" until it fits. */
export const fit = (width: (t: string) => number, text: string, max: number): string => {
  if (width(text) <= max) return text;
  const g = graphemes(text);
  while (g.length > 1 && width(g.join('').trimEnd() + '…') > max) g.pop();
  return g.join('').trimEnd() + '…';
};

/** A value that is only a number ("1,204", "38%"): these rows get bars. */
const number = (v: string): number | null => (/^\d[\d,]*(\.\d+)?%?$/.test(v.trim()) ? parseFloat(v.replace(/,/g, '')) : null);

const layout = (spec: CardSpec, rows: [string, string][] | null, measure: Measure, bigMax: number, rowGap: number, top: number): CardPlan => {
  const texts: TextOp[] = [];
  const rules: number[] = [];
  const bars: BarOp[] = [];
  let bottom = 0;
  const put = (font: string, size: number, text: string, x: number, y: number, more: Partial<TextOp> = {}) => {
    texts.push({ font, size, text, x, y, align: 'left', ...more });
    bottom = Math.max(bottom, y + size * 0.25);
  };
  // Rows whose values are all numbers are drawn as bars; then the first bar carries the accent, not the big text.
  const values = rows && rows.length > 1 ? rows.map(r => number(r[1])) : [];
  const most = Math.max(0, ...values.map(v => v ?? 0));
  const withBars = most > 0 && values.every(v => v !== null);

  let y = top;
  const kf = `500 48px ${FONT}`;
  // The dial is in the middle, so the line above it is too.
  const dial = spec.figure?.kind === 'clock';
  for (const l of wrap(t => measure(kf, t), glue(spec.kicker), () => FULL)) { put(kf, 48, l, dial ? (W - measure(kf, l)) / 2 : PAD, y, { alpha: 0.75 }); y += 62; }
  if (dial) return { texts, rules, bars, figure: y - 24, top: top - 48, bottom: y - 24 + figureHeight(spec.figure!, FULL) };

  let size = bigMax;
  const bigFont = () => `600 ${size}px ${FONT}`;
  const bigWidth = (t: string) => measure(bigFont(), t);
  const big = glue(spec.big);
  const bigLines = () => wrap(bigWidth, big, () => FULL);
  // Shrink before breaking a word: words are broken only at the smallest size.
  const fitsWhole = () => {
    const l = wrap(bigWidth, big, () => FULL, false);
    return l.length <= 2 && l.every(s => bigWidth(s) <= FULL);
  };
  while (size > 90 && !fitsWhole()) size -= 10;
  y += size * 0.85;
  const bl = bigLines();
  // Big letters carry space on their left side: pulled in a little so they line up with the small text.
  bl.forEach((l, i) => { put(bigFont(), size, l, PAD - size * 0.03, y, { accent: !withBars, track: -0.045 }); if (i < bl.length - 1) y += size * 0.95; });
  y += size * 0.25 + 52; // room for letters that hang below the line ("days")

  const sf = `400 52px ${FONT}`;
  for (const s2 of spec.sub || []) {
    for (const l of wrap(t => measure(sf, t), glue(s2), () => FULL)) { put(sf, 52, l, PAD, y); y += 68; }
  }

  if (rows) {
    y += 28;
    const lf = `400 46px ${FONT}`;
    const vf = (s: number) => `600 ${s}px ${FONT}`;
    rows.forEach(([k, v], i) => {
      if (!withBars) rules.push(y - 4);
      y += rowGap * 0.7;
      const kw = measure(lf, k);
      // Side by side if both fit, the value no smaller than MIN_SIZE.
      let vs = 58;
      while (vs > MIN_SIZE && kw + 40 + measure(vf(vs), v) > FULL) vs -= 2;
      if (kw + 40 + measure(vf(vs), v) <= FULL) {
        put(lf, 46, k, PAD, y);
        put(vf(vs), vs, v, W - PAD, y, { align: 'right', tabular: true });
      } else {
        // Otherwise the value goes on its own line under the label, shortened if it must be.
        put(lf, 46, fit(t => measure(lf, t), k, FULL), PAD, y);
        y += 62;
        vs = 58;
        while (vs > MIN_SIZE && measure(vf(vs), v) > FULL) vs -= 2;
        put(vf(vs), vs, fit(t => measure(vf(vs), t), v, FULL), PAD, y);
      }
      y += rowGap * 0.3;
      if (withBars) {
        bars.push({ y: y - BAR, part: (values[i] ?? 0) / most, first: i === 0 });
        bottom = Math.max(bottom, y);
      }
    });
  }
  if (!spec.figure) return { texts, rules, bars, top: top - 48, bottom };
  return { texts, rules, bars, figure: y - 20, top: top - 48, bottom: y - 20 + figureHeight(spec.figure, FULL) };
};

/** Works out where everything goes: shrinks the big text, then the row spacing,
 *  then leaves out the last rows, until it all fits above the footer. A card with
 *  room to spare is moved down, so it sits a little above the middle. */
export const planCard = (spec: CardSpec, measure: Measure): CardPlan => {
  let rows = spec.rows?.length ? spec.rows : null;
  let bigMax = rows ? 230 : 330, rowGap = 108;
  const go = (top = START) => layout(spec, rows, measure, bigMax, rowGap, top);
  while (go().bottom > LIMIT && bigMax > 110) bigMax -= 20;
  while (go().bottom > LIMIT && rowGap > 76) rowGap -= 6;
  while (rows && rows.length > 1 && go().bottom > LIMIT) rows = rows.slice(0, -1);
  const spare = LIMIT - go().bottom;
  return go(START + Math.max(0, Math.round(spare * 0.42)));
};

/** Draws right-aligned text with every digit in a slot of the same width. */
const drawTabular = (ctx: CanvasRenderingContext2D, text: string, right: number, y: number) => {
  const slot = Math.max(...'0123456789'.split('').map(d => ctx.measureText(d).width));
  let x = right;
  ctx.textAlign = 'center';
  for (const ch of graphemes(text).reverse()) {
    const w = /^\d$/.test(ch) ? slot : ctx.measureText(ch).width;
    ctx.fillText(ch, x - w / 2, y);
    x -= w;
  }
};

/** paint, when given, draws extra marks (a stamp) over the background and under the text. */
export const drawCard = async (spec: CardSpec, paint?: (ctx: CanvasRenderingContext2D, spec: CardSpec) => void): Promise<Blob> => {
  try {
    await Promise.all(['400 52px Onest', '500 48px Onest', '600 100px Onest'].map(f => document.fonts.load(f)));
  } catch { /* system fonts are fine too */ }
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;
  const spacing = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  const plan = planCard(spec, (font, t) => { ctx.font = font; return ctx.measureText(t).width; });

  // A pastel block like the slide: flat background, the scene in the free space around the text, one column of text, a footer on the ground.
  // If the accent would vanish into the background, the text colour stands in for it.
  const accent = spec.accent.toLowerCase() === spec.bg.toLowerCase() ? spec.ink : spec.accent;
  ctx.fillStyle = spec.bg; ctx.fillRect(0, 0, W, H);
  if (spec.shapes) drawScene(ctx, spec.scene ?? 'shine', spec.bg, spec.shapes, plan.top, plan.bottom, W, H);
  ctx.fillStyle = spec.ink;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  ctx.globalAlpha = 0.75;
  ctx.font = `500 40px ${FONT}`;
  ctx.fillText(spec.title, PAD, 150);

  if (paint) { paint(ctx, spec); ctx.fillStyle = spec.ink; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; }

  if (spec.figure && plan.figure !== undefined) drawFigure(ctx, spec.figure, PAD, plan.figure, FULL, spec.ink, accent, spec.bg);

  ctx.globalAlpha = 0.16;
  for (const y of plan.rules) ctx.fillRect(PAD, y, FULL, 2);
  for (const b of plan.bars) {
    ctx.fillStyle = spec.ink; ctx.globalAlpha = 0.12;
    ctx.fillRect(PAD, b.y, FULL, BAR);
    ctx.fillStyle = b.first ? accent : spec.ink; ctx.globalAlpha = b.first ? 1 : 0.3;
    ctx.fillRect(PAD, b.y, Math.max(BAR, FULL * b.part), BAR);
  }

  for (const t of plan.texts) {
    ctx.font = t.font;
    ctx.fillStyle = t.accent ? accent : spec.ink;
    ctx.globalAlpha = t.alpha ?? 1;
    // Tighter letters for the big text, where the browser can do it. Measured without, so it only gets narrower.
    spacing.letterSpacing = t.track ? `${(t.track * t.size).toFixed(1)}px` : '0px';
    if (t.tabular && t.align === 'right' && /\d/.test(t.text)) drawTabular(ctx, t.text, t.x, t.y);
    else { ctx.textAlign = t.align; ctx.fillText(t.text, t.x, t.y); }
  }
  spacing.letterSpacing = '0px';

  // Footer: where it came from, on the ground. Without a scene, a thin rule sets it apart.
  ctx.fillStyle = spec.ink;
  ctx.textAlign = 'left';
  if (!spec.shapes) { ctx.globalAlpha = 0.16; ctx.fillRect(PAD, FOOT, FULL, 2); }
  ctx.globalAlpha = 0.9;
  ctx.font = `500 36px ${FONT}`;
  ctx.fillText('chatwrapped.dhananjaytech.app', PAD, FOOT + 70);
  ctx.globalAlpha = 0.75;
  const by = 'by @dhananjay_tech · made on my phone, nothing uploaded';
  let bs = 30;
  ctx.font = `400 ${bs}px ${FONT}`;
  while (bs > 22 && ctx.measureText(by).width > FULL) { bs -= 1; ctx.font = `400 ${bs}px ${FONT}`; }
  ctx.fillText(by, PAD, FOOT + 120);
  ctx.globalAlpha = 1;

  return new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('no image'))), 'image/png'));
};
