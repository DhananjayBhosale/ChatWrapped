// @ts-expect-error The project has no types for Node; tests run in it.
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { closeInto, EASE_OUT, isClosing, openFrom, T } from '../components/motion';
import { Odometer } from '../components/story/parts';

const css: string = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
const token = (name: string) => css.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1].trim();

describe('motion', () => {
  it('has the same lengths and easing in the script and in the stylesheet', () => {
    expect(token('t-quick')).toBe(`${T.quick}ms`);
    expect(token('t-move')).toBe(`${T.move}ms`);
    expect(token('ease-out')).toBe(EASE_OUT);
  });

  it('draws a settled number with every digit in place, and a first number at zero', () => {
    const at = (html: string) => [...html.matchAll(/translateY\(-(\d)em\)/g)].map(m => m[1]).join('');
    expect(at(renderToStaticMarkup(<Odometer value={123456} settled />))).toBe('123456');
    expect(at(renderToStaticMarkup(<Odometer value={123456} />))).toBe('000000');
    // One value to read out, with Indian grouping.
    expect(renderToStaticMarkup(<Odometer value={123456} settled />)).toContain('<span class="sr-only">1,23,456</span>');
  });

  it('changes the screen at once with reduced motion', () => {
    const g = globalThis as Record<string, unknown>;
    const had = g.window;
    g.window = { matchMedia: () => ({ matches: true }) };
    try {
      let went = 0;
      openFrom({ dataset: { tile: 'story' } } as unknown as HTMLElement, () => { went++; });
      closeInto(() => { went++; });
      expect(went).toBe(2);
      expect(isClosing()).toBe(false);
    } finally {
      g.window = had;
    }
  });
});
