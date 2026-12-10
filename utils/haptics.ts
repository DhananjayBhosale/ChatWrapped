// Small buzzes on Android. iPhones have no vibrate in the browser: nothing happens there.

export type Buzz = 'tap' | 'tick' | 'reveal' | 'win';

/** Milliseconds: one number is a single buzz, a list is buzz, gap, buzz… */
export const BUZZ: Record<Buzz, number | number[]> = {
  tap: 8,
  tick: 14,
  reveal: [12, 60, 22],
  win: [10, 40, 10, 40, 28],
};

/** Buzzes once. Does nothing (and says so) with reduced motion on, or where the phone can't. */
export const buzz = (kind: Buzz = 'tap'): boolean => {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return false;
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  try { return navigator.vibrate(BUZZ[kind]); } catch { return false; }
};
