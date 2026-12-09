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
  /** One emoji drawn large in a corner. */
  emoji?: string;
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
const FONT = '"Bricolage Grotesque", "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", system-ui, sans-serif';
const BODY = 'Onest, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", system-ui, sans-serif';

/** The accent circle in the top-right corner. Text keeps this far away from its edge. */
export const CIRCLE = { x: W - 40, y: 250, r: 300, gap: 24 };
/** The tilted square in the bottom-left corner (340 px, so it reaches about 240 px from its centre). */
const SQUARE = { x: 120, y: H - 330, half: 170, tilt: -0.35 };
/** Text must end above this for the square to be drawn. */
export const SQUARE_TOP = SQUARE.y - 270;
/** The lowest point text may reach: the watermark sits below. */
export const LIMIT = H - 210;
/** Nothing in the card is drawn smaller than this, apart from the watermark. */
export const MIN_SIZE = 40;

export type Measure = (font: string, text: string) => number;
export interface TextOp { font: string; size: number; text: string; x: number; y: number; align: 'left' | 'right' }
export interface CardPlan { texts: TextOp[]; rules: number[]; bottom: number; square: boolean }

const graphemes = (s: string): string[] => {
  try {
    return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map(g => g.segment);
  } catch {
    return Array.from(s);
  }
};

/** Room for a line whose ink runs from top to bottom: the circle takes the right side near the top. */
const room = (top: number, bottom: number): number => {
  const r = CIRCLE.r + CIRCLE.gap;
  const dy = top > CIRCLE.y ? top - CIRCLE.y : bottom < CIRCLE.y ? CIRCLE.y - bottom : 0;
  if (dy >= r) return W - PAD * 2;
  return Math.min(W - PAD, CIRCLE.x - Math.sqrt(r * r - dy * dy)) - PAD;
};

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
  let bottom = 0;
  const put = (font: string, size: number, text: string, x: number, y: number, align: 'left' | 'right' = 'left') => {
    texts.push({ font, size, text, x, y, align });
    bottom = Math.max(bottom, y + size * 0.25);
  };
  // Ink of a line drawn at baseline y in a given size.
  const span = (y: number, size: number) => room(y - size * 0.8, y + size * 0.25);

  let y = rows ? 470 : 760;
  const kf = `700 64px ${FONT}`;
  const k0 = y;
  for (const l of wrap(t => measure(kf, t), spec.kicker, i => span(k0 + i * 78, 64))) { put(kf, 64, l, PAD, y); y += 78; }

  let size = bigMax;
  const bigFont = () => `800 ${size}px ${FONT}`;
  const bigWidth = (t: string) => measure(bigFont(), t);
  const bigMaxAt = (i: number) => span(y + size * 0.85 + i * size * 0.95, size);
  const bigLines = () => wrap(bigWidth, spec.big, bigMaxAt);
  // Shrink before breaking a word: words are broken only at the smallest size.
  const fitsWhole = () => {
    const l = wrap(bigWidth, spec.big, bigMaxAt, false);
    return l.length <= 2 && l.every((s, i) => bigWidth(s) <= bigMaxAt(i));
  };
  while (size > 90 && !fitsWhole()) size -= 10;
  y += size * 0.85;
  const bl = bigLines();
  bl.forEach((l, i) => { put(bigFont(), size, l, PAD - size * 0.03, y); if (i < bl.length - 1) y += size * 0.95; });
  y += size * 0.25 + 60; // room for letters that hang below the line ("days")

  const sf = `600 54px ${BODY}`;
  for (const s2 of spec.sub || []) {
    const s0 = y;
    for (const l of wrap(t => measure(sf, t), s2, i => span(s0 + i * 70, 54))) { put(sf, 54, l, PAD, y); y += 70; }
  }

  if (rows) {
    y += 20;
    const lf = `600 46px ${BODY}`;
    const vf = (s: number) => `800 ${s}px ${FONT}`;
    for (const [k, v] of rows) {
      rules.push(y - 4);
      y += rowGap * 0.7;
      const full = span(y, 58);
      const kw = measure(lf, k);
      // Side by side if both fit, the value no smaller than MIN_SIZE.
      let vs = 58;
      while (vs > MIN_SIZE && kw + 40 + measure(vf(vs), v) > full) vs -= 2;
      if (kw + 40 + measure(vf(vs), v) <= full) {
        put(lf, 46, k, PAD, y);
        put(vf(vs), vs, v, W - PAD, y, 'right');
      } else {
        // Otherwise the value goes on its own line under the label, shortened if it must be.
        put(lf, 46, fit(t => measure(lf, t), k, full), PAD, y);
        y += 62;
        const full2 = span(y, 58);
        vs = 58;
        while (vs > MIN_SIZE && measure(vf(vs), v) > full2) vs -= 2;
        put(vf(vs), vs, fit(t => measure(vf(vs), t), v, full2), PAD, y);
      }
      y += rowGap * 0.3;
    }
  }
  return { texts, rules, bottom, square: !rows && bottom < SQUARE_TOP };
};

/** Works out where everything goes: shrinks the big text, then the row spacing,
 *  then leaves out the last rows, until it all fits above the watermark. */
export const planCard = (spec: CardSpec, measure: Measure): CardPlan => {
  let rows = spec.rows?.length ? spec.rows : null;
  let bigMax = rows ? 230 : 330, rowGap = 108;
  const go = () => layout(spec, rows, measure, bigMax, rowGap);
  while (go().bottom > LIMIT && bigMax > 110) bigMax -= 20;
  while (go().bottom > LIMIT && rowGap > 76) rowGap -= 6;
  while (rows && rows.length > 1 && go().bottom > LIMIT) rows = rows.slice(0, -1);
  return go();
};

export const drawCard = async (spec: CardSpec): Promise<Blob> => {
  try {
    await Promise.all([document.fonts.load('800 100px "Bricolage Grotesque"'), document.fonts.load('600 40px Onest')]);
  } catch { /* system fonts are fine too */ }
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;
  const plan = planCard(spec, (font, t) => { ctx.font = font; return ctx.measureText(t).width; });

  ctx.fillStyle = spec.bg; ctx.fillRect(0, 0, W, H);
  // Shapes: the bottom one only when the text ends above it.
  ctx.fillStyle = spec.accent;
  ctx.beginPath(); ctx.arc(CIRCLE.x, CIRCLE.y, CIRCLE.r, 0, Math.PI * 2); ctx.fill();
  if (plan.square) {
    ctx.save(); ctx.translate(SQUARE.x, SQUARE.y); ctx.rotate(SQUARE.tilt);
    ctx.fillRect(-SQUARE.half, -SQUARE.half, SQUARE.half * 2, SQUARE.half * 2); ctx.restore();
  }

  ctx.fillStyle = spec.ink;
  ctx.textBaseline = 'alphabetic';
  ctx.font = `700 46px ${FONT}`;
  ctx.fillText(spec.title, PAD, 170);
  if (spec.emoji) {
    ctx.font = `200px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(spec.emoji, W - 230, 340);
  }
  ctx.globalAlpha = 0.25;
  for (const y of plan.rules) ctx.fillRect(PAD, y, W - PAD * 2, 3);
  ctx.globalAlpha = 1;
  for (const t of plan.texts) {
    ctx.font = t.font;
    ctx.textAlign = t.align;
    ctx.fillText(t.text, t.x, t.y);
  }

  // Watermark: where it came from.
  ctx.font = `700 40px ${BODY}`;
  ctx.textAlign = 'center';
  ctx.globalAlpha = 0.85;
  ctx.fillText('chatwrapped.dhananjaytech.app', W / 2, H - 120);
  ctx.font = `600 34px ${BODY}`;
  ctx.fillText('by @dhananjay_tech · made on my phone, nothing uploaded', W / 2, H - 68);
  ctx.globalAlpha = 1;

  return new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('no image'))), 'image/png'));
};
