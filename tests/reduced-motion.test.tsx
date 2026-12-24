// PR #1 (rahulKarnati181) found a crash in 1.x: with reduced motion on, background effects returned before their
// hooks ran, so React saw a different number of hooks between renders. 2.0 rebuilt those components; this keeps
// every slide rendering with reduced motion on and with tiny or empty chats.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { parseChatText } from '../utils/parser';
import { analyze } from '../utils/analyze';
import { buildSlides } from '../components/story/slides';
import { Burst, Odometer } from '../components/story/parts';

const chats: Record<string, string> = {
  'one message': '09/12/26, 20:44 - Priya: hi',
  'one person, no emojis': '01/02/26, 10:00 - Asha: note one\n02/02/26, 10:00 - Asha: note two',
  'no messages': '',
};

describe.each([true, false])('slides with reduced motion %s', reduce => {
  const g = globalThis as { window?: unknown };
  const had = 'window' in g, before = g.window;
  beforeAll(() => { g.window = { matchMedia: (q: string) => ({ matches: reduce && q.includes('reduce') }) }; });
  afterAll(() => { if (had) g.window = before; else delete g.window; });

  it.each(Object.keys(chats))('renders every slide of a chat with %s', name => {
    const a = analyze(parseChatText(chats[name]).messages, null);
    const slides = buildSlides({ a, chatName: 'Test', yearLabel: '2026', isSample: false, badge: null, end: null });
    expect(slides.length).toBeGreaterThan(0);
    for (const s of slides) {
      expect(() => renderToStaticMarkup(<>{s.render()}</>)).not.toThrow();
      if (s.card) expect(() => s.card!(n => n, true)).not.toThrow();
    }
  });

  it('counts a number up only when motion is allowed: with reduced motion its digits are in place at once', () => {
    expect(renderToStaticMarkup(<Odometer value={7} />).includes('translateY(-7em)')).toBe(reduce);
  });

  it('draws the summary burst only when motion is allowed', () => {
    expect(renderToStaticMarkup(<Burst emoji="😂" accent="#ff5a36" />) === '').toBe(reduce);
  });

  it('draws the same scene with and without motion: it stands still, and only CSS moves it', () => {
    const a = analyze(parseChatText(chats['one message']).messages, null);
    const slides = buildSlides({ a, chatName: 'Test', yearLabel: '2026', isSample: false, badge: null, end: null });
    const first = renderToStaticMarkup(<>{slides.find(s => s.id === 'total')!.render()}</>);
    expect(first.match(/class="scene scene-(sky|land) /g)).toHaveLength(2);
    expect(first).toContain('scene-ground');
  });
});
