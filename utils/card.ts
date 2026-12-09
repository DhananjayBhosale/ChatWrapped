// Draws share images (1080×1920, Instagram Story / WhatsApp Status size) on the device.
// Plain canvas drawing: no screenshots, no libraries, nothing uploaded.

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

export const W = 1080, H = 1920, PAD = 96;
const FONT = 'Onest, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", system-ui, sans-serif';

/** Text sits between these two lines, centred in the space: the title is above, the watermark below. */
export const TOP = 300;
export const LIMIT = H - 230;
/** Nothing in the card is drawn smaller than this, apart from the title and the watermark. */
export const MIN_SIZE = 40;

export type Measure = (font: string, text: string) => number;
export interface TextOp { font: string; size: number; text: string; x: number; y: number; align: 'left' | 'right' | 'center' }
export interface CardPlan { texts: TextOp[]; rules: number[]; top: number; bottom: number }

const graphemes = (s: string): string[] => {
  try {
    return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map(g => g.segment);
  } catch {
    return Array.from(s);
  }
};

/** The width a line of text may take: the card minus its side margins. */
const FULL = W - PAD * 2;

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

const layout = (spec: CardSpec, rows: [string, string][] | null, measure: Measure, bigMax: number, rowGap: number): CardPlan => {
  const texts: TextOp[] = [];
  const rules: number[] = [];
  let top = Infinity, bottom = 0;
  const put = (font: string, size: number, text: string, x: number, y: number, align: TextOp['align'] = 'center') => {
    texts.push({ font, size, text, x, y, align });
    top = Math.min(top, y - size * 0.8);
    bottom = Math.max(bottom, y + size * 0.25);
  };
  const C = W / 2;

  // Laid out from y = 0, then moved so the whole block sits in the middle of the card.
  let y = 64;
  const kf = `600 60px ${FONT}`;
  for (const l of wrap(t => measure(kf, t), spec.kicker, () => FULL)) { put(kf, 60, l, C, y); y += 76; }

  let size = bigMax;
  const bigFont = () => `700 ${size}px ${FONT}`;
  const bigWidth = (t: string) => measure(bigFont(), t);
  // Shrink before breaking a word: words are broken only at the smallest size.
  const fitsWhole = () => {
    const l = wrap(bigWidth, spec.big, () => FULL, false);
    return l.length <= 2 && l.every(s => bigWidth(s) <= FULL);
  };
  while (size > 90 && !fitsWhole()) size -= 10;
  y += size * 0.85 - 10;
  const bl = wrap(bigWidth, spec.big, () => FULL);
  bl.forEach((l, i) => { put(bigFont(), size, l, C, y); if (i < bl.length - 1) y += size * 0.98; });
  y += size * 0.25 + 64; // room for letters that hang below the line ("days")

  const sf = `500 52px ${FONT}`;
  for (const s2 of spec.sub || []) {
    for (const l of wrap(t => measure(sf, t), s2, () => FULL)) { put(sf, 52, l, C, y); y += 68; }
  }

  if (rows) {
    y += 24;
    const lf = `500 46px ${FONT}`;
    const vf = (s: number) => `700 ${s}px ${FONT}`;
    for (const [k, v] of rows) {
      rules.push(y - 4);
      y += rowGap * 0.7;
      const kw = measure(lf, k);
      // Side by side if both fit, the value no smaller than MIN_SIZE.
      let vs = 56;
      while (vs > MIN_SIZE && kw + 40 + measure(vf(vs), v) > FULL) vs -= 2;
      if (kw + 40 + measure(vf(vs), v) <= FULL) {
        put(lf, 46, k, PAD, y, 'left');
        put(vf(vs), vs, v, W - PAD, y, 'right');
      } else {
        // Otherwise the value goes on its own line under the label, shortened if it must be.
        put(lf, 46, fit(t => measure(lf, t), k, FULL), PAD, y, 'left');
        y += 62;
        vs = 56;
        while (vs > MIN_SIZE && measure(vf(vs), v) > FULL) vs -= 2;
        put(vf(vs), vs, fit(t => measure(vf(vs), t), v, FULL), PAD, y, 'left');
      }
      y += rowGap * 0.3;
    }
  }
  // Centre the block between TOP and LIMIT (never above TOP).
  const shift = Math.max(TOP - top, (TOP + LIMIT) / 2 - (top + bottom) / 2);
  for (const t of texts) t.y += shift;
  return { texts, rules: rules.map(r => r + shift), top: top + shift, bottom: bottom + shift };
};

/** Works out where everything goes: shrinks the big text, then the row spacing,
 *  then leaves out the last rows, until it all fits above the watermark. */
export const planCard = (spec: CardSpec, measure: Measure): CardPlan => {
  let rows = spec.rows?.length ? spec.rows : null;
  let bigMax = rows ? 220 : 300, rowGap = 108;
  const go = () => layout(spec, rows, measure, bigMax, rowGap);
  while (go().bottom > LIMIT && bigMax > 110) bigMax -= 20;
  while (go().bottom > LIMIT && rowGap > 76) rowGap -= 6;
  while (rows && rows.length > 1 && go().bottom > LIMIT) rows = rows.slice(0, -1);
  return go();
};

export const drawCard = async (spec: CardSpec): Promise<Blob> => {
  try {
    await Promise.all([document.fonts.load('700 100px Onest'), document.fonts.load('500 40px Onest')]);
  } catch { /* system fonts are fine too */ }
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;
  const plan = planCard(spec, (font, t) => { ctx.font = font; return ctx.measureText(t).width; });

  ctx.fillStyle = spec.bg; ctx.fillRect(0, 0, W, H);
  // A soft panel behind the text, and a short accent line under the title: the same on every card.
  const box = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); // older browsers: square corners
    ctx.fill();
  };
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  box(PAD / 2, 240, W - PAD, H - 240 - 200, 56);
  ctx.fillStyle = spec.accent;
  box(W / 2 - 60, 196, 120, 8, 4);

  ctx.fillStyle = spec.ink;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'center';
  ctx.font = `600 44px ${FONT}`;
  ctx.fillText(spec.title, W / 2, 160);
  ctx.globalAlpha = 0.18;
  for (const y of plan.rules) ctx.fillRect(PAD, y, W - PAD * 2, 2);
  ctx.globalAlpha = 1;
  for (const t of plan.texts) {
    ctx.font = t.font;
    ctx.textAlign = t.align;
    ctx.fillText(t.text, t.x, t.y);
  }

  // Watermark: where it came from.
  ctx.textAlign = 'center';
  ctx.globalAlpha = 0.75;
  ctx.font = `600 38px ${FONT}`;
  ctx.fillText('chatwrapped.dhananjaytech.app', W / 2, H - 112);
  ctx.font = `500 32px ${FONT}`;
  ctx.fillText('Made on my phone. Nothing was uploaded.', W / 2, H - 64);
  ctx.globalAlpha = 1;

  return new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('no image'))), 'image/png'));
};
