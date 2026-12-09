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

const W = 1080, H = 1920, PAD = 96;
const FONT = '"Bricolage Grotesque", "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", system-ui, sans-serif';
const BODY = 'Onest, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", system-ui, sans-serif';

const wrap = (ctx: CanvasRenderingContext2D, text: string, max: number): string[] => {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > max && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  return lines;
};

export const drawCard = async (spec: CardSpec): Promise<Blob> => {
  try {
    await Promise.all([document.fonts.load('800 100px "Bricolage Grotesque"'), document.fonts.load('600 40px Onest')]);
  } catch { /* system fonts are fine too */ }
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;
  const rows = spec.rows?.length ? spec.rows : null;
  const LIMIT = H - 230; // keep clear of the watermark

  // Lays the text out; draws only when asked. Returns where the text ends.
  const layout = (bigMax: number, rowGap: number, draw: boolean): number => {
    const text = (t: string, x: number, y: number) => { if (draw) ctx.fillText(t, x, y); };
    let y = rows ? 470 : 760;
    ctx.font = `700 64px ${FONT}`;
    for (const l of wrap(ctx, spec.kicker, W - PAD * 2)) { text(l, PAD, y); y += 78; }
    let size = bigMax;
    ctx.font = `800 ${size}px ${FONT}`;
    const bigLines = () => wrap(ctx, spec.big, W - PAD * 2);
    while (size > 90 && (bigLines().length > 2 || bigLines().some(l => ctx.measureText(l).width > W - PAD * 2))) {
      size -= 10; ctx.font = `800 ${size}px ${FONT}`;
    }
    y += size * 0.85;
    const bl = bigLines();
    bl.forEach((l, i) => { text(l, PAD - size * 0.03, y); if (i < bl.length - 1) y += size * 0.95; });
    y += 90;
    ctx.font = `600 54px ${BODY}`;
    for (const s2 of spec.sub || []) for (const l of wrap(ctx, s2, W - PAD * 2)) { text(l, PAD, y); y += 70; }
    if (rows) {
      y += 20;
      for (const [k, v] of rows) {
        if (draw) { ctx.globalAlpha = 0.25; ctx.fillRect(PAD, y - 4, W - PAD * 2, 3); ctx.globalAlpha = 1; }
        y += rowGap * 0.7;
        ctx.font = `600 46px ${BODY}`;
        const kw = ctx.measureText(k).width;
        text(k, PAD, y);
        let vs = 58;
        ctx.font = `800 ${vs}px ${FONT}`;
        while (vs > 30 && ctx.measureText(v).width > W - PAD * 2 - kw - 40) { vs -= 4; ctx.font = `800 ${vs}px ${FONT}`; }
        if (draw) { ctx.textAlign = 'right'; ctx.fillText(v, W - PAD, y); ctx.textAlign = 'left'; }
        y += rowGap * 0.3;
      }
    }
    return y;
  };

  let bigMax = rows ? 230 : 330, rowGap = 108;
  while (layout(bigMax, rowGap, false) > LIMIT && bigMax > 110) bigMax -= 20;
  while (layout(bigMax, rowGap, false) > LIMIT && rowGap > 76) rowGap -= 6;

  ctx.fillStyle = spec.bg; ctx.fillRect(0, 0, W, H);
  // Shapes (the bottom one only when the lower half is free)
  ctx.fillStyle = spec.accent;
  ctx.beginPath(); ctx.arc(W - 40, 250, 300, 0, Math.PI * 2); ctx.fill();
  if (!rows) { ctx.save(); ctx.translate(120, H - 330); ctx.rotate(-0.35); ctx.fillRect(-170, -170, 340, 340); ctx.restore(); }

  ctx.fillStyle = spec.ink;
  ctx.textBaseline = 'alphabetic';
  ctx.font = `700 46px ${FONT}`;
  ctx.fillText(spec.title, PAD, 170);
  if (spec.emoji) {
    ctx.font = `200px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(spec.emoji, W - 230, 340);
    ctx.textAlign = 'left';
  }
  layout(bigMax, rowGap, true);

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
