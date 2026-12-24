import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { reducedMotion } from './story/parts';

// Motion that needs a script: a menu tile that opens into its screen, rows that glide to a new place, sheets that
// leave. Rules: docs/design.md. With reduced motion nothing here runs and every change shows at once.

/** Milliseconds; quick and move are the --t-* tokens in index.css (tests/motion.test.tsx compares them). */
export const T = { quick: 200, move: 300, open: 420 };
export const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
/** A tile that opens: a softer start than EASE_OUT, so the eye sees where it comes from. */
const EASE_OPEN = 'cubic-bezier(0.35, 0.25, 0, 1)';

/* ---------- Pictures: what React has taken off the page, back for a moment while it leaves ---------- */

// React removes a closed screen or sheet at once, so focus, Back and taps go to what is under it without waiting.

/** An element that leaves the page forgets how far it was scrolled. */
const scrolled = new WeakMap<Element, number>();

/** Puts an element that is not on the page into `parent` as a picture: it can not be touched, focused or read out, and stands still. */
const picture = (el: HTMLElement, parent: HTMLElement) => {
  el.inert = true;
  el.removeAttribute('role');
  el.setAttribute('aria-hidden', 'true');
  el.classList.add('is-picture');
  parent.append(el);
  for (const box of [el, ...el.querySelectorAll('.overflow-y-auto')]) { const top = scrolled.get(box); if (top) box.scrollTop = top; }
};

/** What still moves in a screen stops where it is, so its picture does not jump (the story's progress bar, its background). */
const hold = (screen: HTMLElement) => {
  const moving = screen.getAnimations({ subtree: true }).filter(a => a.playState !== 'finished');
  for (const a of moving) try { a.commitStyles(); } catch { /* it is not drawn */ }
  for (const a of moving) ((a.effect as KeyframeEffect).target as HTMLElement).style.animation = 'none';
};

/* ---------- A menu tile opens into its screen, and Menu closes the screen back into the tile ---------- */

// The real screen changes at once and is never clipped or moved. All that moves is a layer of pictures over it, which
// taps go through: the old menu with a growing hole in it, or the old screen in a shrinking shape.

/** Which tile (data-tile) the screen on show was opened from. */
let from: string | null = null;
let closing = false;
/** Takes the layer of the last opening or closing away. */
let tidy: (() => void) | null = null;

/** True while a screen is closing into the menu: the menu is then simply there, without its entrance. */
export const isClosing = () => closing;

/** A tile can be drawn twice (phone and laptop) or be scrolled away: only one that can be seen counts. */
const tileOnScreen = (key: string | null) => {
  for (const el of document.querySelectorAll<HTMLElement>(`[data-tile="${key}"]`)) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.bottom > 0 && r.top < window.innerHeight) return el;
  }
  return null;
};

/** A block that fills the layer. */
const fill = (parent: HTMLElement, color = '') => {
  const el = document.createElement('div');
  Object.assign(el.style, { position: 'absolute', inset: '0', background: color });
  parent.append(el);
  return el;
};
/** A page inside the layer stands where it stood in the window. */
const standAt = (page: HTMLElement, y: number) => Object.assign(page.style, { position: 'absolute', left: '0', right: '0', top: `${-y}px` });

/** The layer, gone after `ms`, or sooner with the browser's Back, a turned phone or a hidden tab. */
const layer = (ms: number) => {
  tidy?.();
  const stage = document.createElement('div'), over = new AbortController(), wide = window.innerWidth;
  stage.className = 'opener';
  picture(stage, document.body);
  tidy = () => { over.abort(); window.clearTimeout(timer); stage.remove(); tidy = null; };
  const timer = window.setTimeout(tidy, ms);
  window.addEventListener('popstate', tidy, { signal: over.signal });
  document.addEventListener('visibilitychange', tidy, { signal: over.signal });
  // Only another width: a phone's address bar that slides in changes the height.
  window.addEventListener('resize', () => { if (window.innerWidth !== wide) tidy?.(); }, { signal: over.signal });
  return stage;
};

/** The tile as a shape in the window: where it is, its colour and corners, and a copy of the tile itself. */
const shapeOf = (tile: HTMLElement) => {
  const at = tile.getBoundingClientRect(), look = getComputedStyle(tile), r = parseFloat(look.borderTopLeftRadius) || 0;
  const copy = tile.cloneNode(true) as HTMLElement;
  copy.removeAttribute('data-tile');
  Object.assign(copy.style, { position: 'absolute', margin: '0', left: `${at.left}px`, top: `${at.top}px`, width: `${at.width}px`, height: `${at.height}px` });
  const w = document.documentElement.clientWidth, h = window.innerHeight, a = (c: number, x: number, y: number) => `A${c} ${c} 0 0 1 ${x} ${y}`;
  // The window with a hole: from (l, t) to (e, b), corners c.
  const hole = (l: number, t: number, e: number, b: number, c: number) =>
    `path(evenodd, "M0 0H${w}V${h}H0ZM${l + c} ${t}H${e - c}${a(c, e, t + c)}V${b - c}${a(c, e - c, b)}H${l + c}${a(c, l, b - c)}V${t + c}${a(c, l + c, t)}Z")`;
  return {
    copy, color: look.backgroundColor,
    clip: `inset(${at.top}px ${w - at.right}px ${h - at.bottom}px ${at.left}px round ${r}px)`, full: 'inset(0px 0px 0px 0px round 0px)',
    hole: hole(at.left, at.top, at.right, at.bottom, r), none: hole(0, 0, w, h, 0),
  };
};

/** Opens a screen from the menu tile that was pressed: the screen grows out of the tile, in the tile's colour first. */
export const openFrom = (tile: HTMLElement, run: () => void) => {
  from = tile.dataset.tile ?? null;
  if (reducedMotion()) { run(); return; }
  // First everything that is read, then the layer, then the new screen: the browser works out the layout only once.
  const shape = shapeOf(tile), old = tile.closest('main')!.cloneNode(true) as HTMLElement;
  standAt(old, window.scrollY);
  const stage = layer(T.open), around = fill(stage), inside = fill(stage, shape.color);
  around.append(old);
  inside.append(shape.copy);
  flushSync(run);
  (document.getElementById('root')!.lastElementChild as HTMLElement).style.animation = 'none'; // growing is its entrance
  const time = { duration: T.open, easing: EASE_OPEN, fill: 'both' } as const;
  around.animate({ clipPath: [shape.hole, shape.none] }, time);
  inside.animate({ clipPath: [shape.clip, shape.full] }, time);
  inside.animate({ opacity: [1, 0] }, { duration: T.quick, delay: 60, easing: 'ease-out', fill: 'both' });
  shape.copy.animate({ opacity: [1, 0] }, { duration: T.quick, easing: 'ease-out', fill: 'both' });
};

/** Goes back to the menu; the screen closes into the tile it came from (or into `key`'s tile). */
export const closeInto = (run: () => void, key: string | null = from) => {
  if (reducedMotion()) { run(); return; }
  const old = document.getElementById('root')!.firstElementChild as HTMLElement;
  const y = window.scrollY, fixed = getComputedStyle(old).position === 'fixed';
  hold(old);
  closing = true;
  flushSync(run);
  closing = false;
  const tile = tileOnScreen(key);
  if (!tile || old.isConnected) return;
  const ms = T.open * 0.75, shape = shapeOf(tile), inside = fill(layer(ms));
  if (!fixed) standAt(old, y);
  picture(old, inside);
  const cover = fill(inside, shape.color);
  inside.append(shape.copy);
  inside.animate({ clipPath: [shape.full, shape.clip] }, { duration: ms, easing: EASE_OPEN, fill: 'both' });
  cover.animate({ opacity: [0, 1] }, { duration: T.quick, easing: 'ease-out', fill: 'both' });
  shape.copy.animate({ opacity: [0, 1] }, { duration: T.quick, delay: ms - T.quick, easing: 'ease-out', fill: 'both' });
};

/* ---------- Rows that change place glide there ---------- */

// Tests render to a string, where React warns about layout effects.
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** For lists and tables inside `box` whose rows are keyed: after a new order, every row on screen moves from its old place. */
export const useGlide = (box: RefObject<HTMLElement>) => {
  const places = useRef<Map<HTMLElement, number> | null>(null);
  const moving = useRef(new WeakMap<HTMLElement, Animation>());
  const rows = () => [...box.current!.querySelectorAll<HTMLElement>('tbody > tr, ol > li')];
  // The old places are read when something is pressed, just before the list changes: nothing has to be laid out for that.
  useEffect(() => {
    const el = box.current!;
    const read = () => {
      // The list for a phone and the table for a laptop are both on the page: only the one that is shown has places.
      places.current = reducedMotion() ? null : new Map(rows().filter(row => row.offsetParent).map(row => [row, row.offsetTop]));
    };
    el.addEventListener('click', read, true);
    return () => el.removeEventListener('click', read, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useIsoLayoutEffect(() => {
    const before = places.current;
    places.current = null;
    if (!before) return;
    const order = rows().filter(row => before.has(row)), old = [...before.keys()];
    // Only a new order of the same rows; anything else has its own entrance.
    if (order.length !== old.length || order.every((r, i) => r === old[i])) return;
    const now = new Map(order.map(row => [row, row.offsetTop]));
    // A row that is put elsewhere in the list would start its entrance again: from now on these rows only glide.
    box.current?.classList.add('is-sorted');
    const height = window.innerHeight;
    const moves = order.map(row => {
      const running = moving.current.get(row);
      // Where a row that is still gliding is drawn right now, so a second tap carries on from there.
      const shift = running?.playState === 'running' ? new DOMMatrixReadOnly(getComputedStyle(row).transform).m42 : 0;
      const { top, height: tall } = row.getBoundingClientRect(), y = top - shift;
      // A row that comes from far outside the window starts at its edge.
      const start = Math.max(-tall, Math.min(height, y + before.get(row)! - now.get(row)! + shift));
      return { row, running, dy: start - y, seen: [start, y].some(at => at > -tall && at < height) };
    });
    for (const { row, running, dy, seen } of moves) {
      running?.cancel();
      row.classList.toggle('glide-up', seen && dy > 0);
      if (!seen || Math.abs(dy) < 1) continue;
      const a = row.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: T.move, easing: EASE_OUT });
      moving.current.set(row, a);
      a.onfinish = () => row.classList.remove('glide-up');
    }
  });
};

/* ---------- Sheets leave the way they came ---------- */

/** Everything that lies over a screen: the sheets and Word Hunter (not the date question, which is a screen itself). */
const SHEET = '.z-50[role="dialog"][aria-modal="true"]';

/** Once, for the whole app: a sheet that was closed slides away as a picture. */
export const letSheetsLeave = (app: HTMLElement) => {
  if (typeof MutationObserver === 'undefined') return;
  app.addEventListener('scroll', e => { const el = e.target; if (el instanceof Element) scrolled.set(el, el.scrollTop); }, { capture: true, passive: true });
  new MutationObserver(records => {
    if (reducedMotion()) return;
    for (const { removedNodes } of records) for (const el of removedNodes) {
      if (!(el instanceof HTMLElement) || !el.matches(SHEET)) continue;
      tidy?.(); // Word Hunter, closed while its tile still opens
      el.style.animation = ''; // Word Hunter has none after it grew out of its tile
      el.classList.add('is-leaving');
      picture(el, document.body);
      window.setTimeout(() => el.remove(), T.quick);
    }
  }).observe(app, { childList: true, subtree: true });
};
