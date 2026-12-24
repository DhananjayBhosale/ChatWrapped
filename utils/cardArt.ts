// The drawings on a share image: the slide's scene, the green calendar and the 24-hour dial.
// The same shapes and colours as on the slide (utils/scenes.ts, calendar.ts, dial.ts), drawn on a canvas.

import { CAL_COLORS, calLevels, calMonths } from './calendar';
import { DIAL, MOON, SUN_RAYS, isNight, reach, slot } from './dial';
import { GAP, GROUNDS, INK, MIN_LAND, MIN_SKY, PAPER, PIECES, SCENES, STAND_PART, paint, sizeOf, type Mark, type PieceName, type Put, type Role, type SceneName } from './scenes';

export type Figure = { kind: 'calendar'; start: Date; counts: number[] } | { kind: 'clock'; hourly: number[]; peak: number };

const FONT = 'Onest, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", system-ui, sans-serif';
const hour = (h: number) => `${h % 12 || 12}\u00a0${h >= 12 ? 'PM' : 'AM'}`;

// ---- The scene

/** Everything is as big as on a 390px wide phone, times this. */
const K = 1080 / 390;
/** The ground's height. Its front layer is the band the footer stands on. */
export const CARD_GROUND = 320;
/** The sky starts under the title and the stamp. */
const SKY_TOP = 300;

export interface Placed { p: PieceName; x: number; y: number; w: number; h: number }
/** Where the scene's pieces go when the text runs from `top` to `bottom`: only in the space it leaves free, or nowhere. */
export const placeScene = (name: SceneName, top: number, bottom: number, W: number, H: number): { pieces: Placed[]; far: boolean } => {
  const s: { sky: Put[]; land: Put[] } = SCENES[name], gap = GAP * K * 1.4;
  const put = (o: Put, free: number, y: (h: number) => number): Placed => {
    const { width: w, height: h } = sizeOf({ ...o, w: o.w * K }, free);
    return { p: o.p, x: Math.min(W - w - 8, Math.max(8, o.x * W - w / 2)), y: y(h), w, h };
  };
  const sky = top - gap - SKY_TOP, base = H - CARD_GROUND * STAND_PART, land = base - bottom - gap;
  return {
    pieces: [
      ...(sky >= MIN_SKY * K ? s.sky.map(o => put(o, sky, h => SKY_TOP + (sky - h) * (o.y ?? 0.5))) : []),
      ...(land >= MIN_LAND * K ? s.land.map(o => put(o, land, h => base - h)) : []),
    ],
    far: bottom + 24 < H - CARD_GROUND,
  };
};

type Ctx = CanvasRenderingContext2D;
const drawMarks = (ctx: Ctx, marks: Mark[], ink: Record<Role, string>) => {
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const [role, d, line] of marks) {
    const path = new Path2D(d);
    if (line) { ctx.strokeStyle = ink[role]; ctx.lineWidth = line; ctx.stroke(path); } else { ctx.fillStyle = ink[role]; ctx.fill(path); }
  }
};
/** Draws `run` with 0,0 at x,y and one unit k (kx by ky) px big. */
const at = (ctx: Ctx, x: number, y: number, kx: number, ky: number, run: () => void) => { ctx.save(); ctx.translate(x, y); ctx.scale(kx, ky); run(); ctx.restore(); };

export const drawScene = (ctx: Ctx, name: SceneName, bg: string, shapes: [string, string], top: number, bottom: number, W: number, H: number) => {
  const ink = paint(bg, shapes), g = GROUNDS[SCENES[name].ground], { pieces, far } = placeScene(name, top, bottom, W, H);
  const layer = (d: string, role: Role) => at(ctx, 0, H - CARD_GROUND, W / 100, CARD_GROUND / 100, () => { ctx.fillStyle = ink[role]; ctx.fill(new Path2D(d)); });
  if (far) layer(g.back, 'far');
  for (const o of pieces) at(ctx, o.x, o.y, o.w / PIECES[o.p].w, o.w / PIECES[o.p].w, () => drawMarks(ctx, PIECES[o.p].marks as Mark[], ink));
  layer(g.front, 'a');
};

// ---- The calendar: twelve months in greens on a paper card, 4 in a row

const CAL = { pad: 40, cols: 4, gapX: 36, gapY: 26, label: 42, key: 76 };
/** The size of the small words in a figure. */
const SMALL = 32;
const pitch = (width: number) => (width - CAL.pad * 2 - CAL.gapX * (CAL.cols - 1)) / CAL.cols / 7;
/** Rows of months, each as tall as its tallest month. */
const calRows = (start: Date, days: number) => {
  const m = calMonths(start, days);
  return Array.from({ length: Math.ceil(m.length / CAL.cols) }, (_, r) => m.slice(r * CAL.cols, (r + 1) * CAL.cols))
    .map(months => ({ months, weeks: Math.max(...months.map(x => Math.ceil((x.lead + x.days.length) / 7))) }));
};

const drawCalendar = (ctx: Ctx, { start, counts }: Extract<Figure, { kind: 'calendar' }>, x: number, y: number, width: number) => {
  const p = pitch(width), cell = p * 0.87, levels = calLevels(counts), max = Math.max(1, ...counts), peak = counts.indexOf(max);
  const box = (bx: number, by: number, s: number, r: number, fill: string) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(bx, by, s, s, r); ctx.fill(); };
  const ring = (bx: number, by: number, s: number) => {
    ctx.strokeStyle = PAPER; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(bx - 3, by - 3, s + 6, s + 6, 6); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(bx - 8, by - 8, s + 16, s + 16, 11); ctx.stroke();
  };
  ctx.fillStyle = PAPER; ctx.beginPath(); ctx.roundRect(x, y, width, figureHeight({ kind: 'calendar', start, counts }, width), 48); ctx.fill();
  ctx.font = `500 ${SMALL}px ${FONT}`; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  let top = y + CAL.pad, mark: [number, number] | null = null;
  for (const { months, weeks } of calRows(start, counts.length)) {
    months.forEach((m, c) => {
      const left = x + CAL.pad + c * (p * 7 + CAL.gapX);
      ctx.fillStyle = INK; ctx.globalAlpha = 0.75; ctx.fillText(m.label, left, top + 26); ctx.globalAlpha = 1;
      m.days.forEach((i, k) => {
        const n = m.lead + k, bx = left + (n % 7) * p, by = top + CAL.label + Math.floor(n / 7) * p;
        box(bx, by, cell, 4, CAL_COLORS[levels[i]]);
        if (i === peak && counts[i] > 0) mark = [bx, by];
      });
    });
    top += CAL.label + weeks * p + CAL.gapY;
  }
  if (mark) ring(mark[0], mark[1], cell);
  // The key: the busiest day on the left, the greens on the right.
  const base = top + CAL.key - CAL.gapY - 4, s = 24;
  ring(x + CAL.pad + 10, base - s, s); box(x + CAL.pad + 10, base - s, s, 4, CAL_COLORS[4]);
  const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + peak);
  ctx.fillStyle = INK; ctx.fillText(`Busiest: ${day.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`, x + CAL.pad + s + 34, base - 1);
  let right = x + width - CAL.pad;
  ctx.textAlign = 'right'; ctx.fillText('Busy', right, base - 1); right -= ctx.measureText('Busy').width + 14;
  for (const c of [...CAL_COLORS].reverse()) { right -= s; box(right, base - s, s, 4, c); right -= 6; }
  ctx.fillStyle = INK; ctx.fillText('Quiet', right - 8, base - 1);
};

// ---- The dial: the busiest hour in the middle, 24 bars around it

const DIAL_BOX = { w: 428, h: 380, x: 214, y: 190 };
const drawClock = (ctx: Ctx, { hourly, peak }: Extract<Figure, { kind: 'clock' }>, x: number, y: number, width: number, ink: string, accent: string, bg: string) => {
  const max = Math.max(1, ...hourly), k = width / DIAL_BOX.w;
  at(ctx, x + DIAL_BOX.x * k, y + DIAL_BOX.y * k, k, k, () => {
    const bar = (d: string, fill: string, alpha: number) => { ctx.globalAlpha = alpha; ctx.fillStyle = fill; ctx.fill(new Path2D(d)); ctx.globalAlpha = 1; };
    hourly.forEach((n, h) => {
      bar(slot(h, DIAL.from, DIAL.to), ink, 0.08);
      if (h !== peak && n > 0) bar(slot(h, DIAL.from, reach(n, max)), ink, 0.32);
    });
    bar(slot(peak, DIAL.hub - 6, DIAL.to), accent, 1);
    ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(0, 0, DIAL.hub, 0, Math.PI * 2); ctx.fill();
    at(ctx, 0, -44, 1.5, 1.5, () => {
      ctx.fillStyle = ctx.strokeStyle = bg;
      if (isNight(peak)) { ctx.fill(new Path2D(MOON)); return; }
      ctx.beginPath(); ctx.arc(0, 0, 5.6, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.stroke(new Path2D(SUN_RAYS));
    });
    const spacing = ctx as Ctx & { letterSpacing?: string };
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = bg;
    ctx.font = `600 57px ${FONT}`; spacing.letterSpacing = '-2.5px'; ctx.fillText(hour(peak), 0, 27); spacing.letterSpacing = '0px';
    ctx.font = `500 17px ${FONT}`; ctx.fillStyle = ink; ctx.globalAlpha = 0.75;
    for (const [h, lx, ly, align] of [[0, 0, -171, 'center'], [6, 170, 6, 'left'], [12, 0, 184, 'center'], [18, -170, 6, 'right']] as const) { ctx.textAlign = align; ctx.fillText(hour(h), lx, ly); }
    ctx.globalAlpha = 1;
  });
};

export const figureHeight = (f: Figure, width: number): number => {
  if (f.kind === 'clock') return (width * DIAL_BOX.h) / DIAL_BOX.w;
  const rows = calRows(f.start, f.counts.length);
  return CAL.pad * 1.6 + rows.reduce((s, r) => s + CAL.label + r.weeks * pitch(width) + CAL.gapY, 0) + CAL.key - CAL.gapY;
};
export const drawFigure = (ctx: Ctx, f: Figure, x: number, y: number, width: number, ink: string, accent: string, bg: string) => {
  ctx.save();
  ctx.globalAlpha = 1;
  if (f.kind === 'clock') drawClock(ctx, f, x, y, width, ink, accent, bg); else drawCalendar(ctx, f, x, y, width);
  ctx.restore();
};
