import { useEffect, useRef } from 'react';
import { reducedMotion } from '../story/parts';

/**
 * Reveals a block the first time it scrolls into view. The block is visible by default: it is hidden
 * (`data-reveal="pending"`) only once an observer is watching it, and only if it starts below the screen.
 * Children marked `.rv` rise in; children marked `.rv-row` follow one at a time (see styles/landing.css).
 */
export const useReveal = <T extends HTMLElement>() => {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion() || !('IntersectionObserver' in window)) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return; // already in view: just show it
    el.dataset.reveal = 'pending';
    const show = () => { el.dataset.reveal = 'in'; io.disconnect(); };
    const io = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) show(); }, { threshold: 0.15 });
    io.observe(el);
    return () => { io.disconnect(); delete el.dataset.reveal; };
  }, []);
  return ref;
};
