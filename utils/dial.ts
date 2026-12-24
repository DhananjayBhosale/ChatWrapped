// The 24-hour dial of the busiest-hour slide: shared by the slide and its share image.

/** Radii, with the outer edge of the dial at 160: the ink middle, where a bar starts, and where the longest one ends. */
export const DIAL = { hub: 92, from: 98, to: 160 };

const at = (r: number, deg: number) => { const a = ((deg - 90) * Math.PI) / 180; return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; };

/** One hour's slot as a path around 0,0: a slice of a ring from `r0` to `r1`, midnight at the top, with a gap to its neighbours. */
export const slot = (hour: number, r0: number, r1: number, gap = 2.6) => {
  // The same gap in px at both ends, so the slots have straight, even lines between them.
  const mid = hour * 15, half = (r: number) => 7.5 - ((gap / 2 / r) * 180) / Math.PI;
  const i = half(r0), o = half(r1);
  return `M${at(r0, mid - i)}L${at(r1, mid - o)}A${r1.toFixed(1)} ${r1.toFixed(1)} 0 0 1 ${at(r1, mid + o)}L${at(r0, mid + i)}A${r0} ${r0} 0 0 0 ${at(r0, mid - i)}z`;
};

/** How far out an hour's bar goes: its messages as a share of the busiest hour. An hour with any messages has a visible foot. */
export const reach = (n: number, max: number) => (n <= 0 ? DIAL.from : DIAL.from + Math.max(4, (n / Math.max(1, max)) * (DIAL.to - DIAL.from)));

/** 6 PM to 6 AM is drawn with a moon, the rest of the day with a sun. */
export const isNight = (h: number) => h >= 18 || h < 6;
export const MOON = 'M2 -10A10 10 0 1 0 10 4A8.4 8.4 0 1 1 2 -10z';
export const SUN_RAYS = Array.from({ length: 8 }, (_, i) => `M${at(8.6, i * 45)}L${at(11.4, i * 45)}`).join('');
