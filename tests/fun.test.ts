// The fun layer: share-card colours and stamps, captions, buzzes and the extra slides.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CARD_THEMES, STAMP, stampFor, themeFor, themed } from '../utils/cardThemes';
import { LIMIT, PAD, W, planCard, type CardSpec, type Measure } from '../utils/card';
import { captionFor, pickLine, SITE } from '../utils/voice';
import { BUZZ, buzz } from '../utils/haptics';
import { analyze } from '../utils/analyze';
import { buildSlides } from '../components/story/slides';
import type { Message } from '../types';

const base: CardSpec = { bg: '#121212', ink: '#f6f5f1', accent: '#ff5a36', kicker: 'We sent', big: '8,289', sub: ['messages in 2025'], title: 'ChatWrapped 2025' };

// WCAG contrast ratio of two #rrggbb colours.
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

describe('share-card themes', () => {
  it('a card opens in its slide\'s pastel, and a colour that matches none gets the first', () => {
    expect(themeFor('#C4DCF5').id).toBe('sky');
    expect(themeFor('#123456')).toBe(CARD_THEMES[0]);
  });
  it('every theme is readable: text 6.5:1 and the big accent text 4.5:1, on its background and on both shapes', () => {
    for (const t of CARD_THEMES) {
      const s = themed(base, t);
      for (const under of [s.bg, ...s.shapes!]) {
        expect(contrast(s.ink, under), `${t.id} text`).toBeGreaterThanOrEqual(6.5);
        expect(contrast(s.accent, under), `${t.id} accent`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
  it('the pastel themes are the five slide pastels, each with two other pastels behind it', () => {
    const pastels = CARD_THEMES.filter(t => t.id !== 'ink');
    expect(pastels.map(t => t.bg)).toEqual(['#f6c9b4', '#c4dcf5', '#f7e3a1', '#bfe3d0', '#d9cdf3']);
    for (const t of pastels) expect(new Set([t.bg, ...t.shapes]).size).toBe(3);
  });
  it('theme ids are unique', () => {
    expect(new Set(CARD_THEMES.map(t => t.id)).size).toBe(CARD_THEMES.length);
  });
  it('the stamp stays inside the card and above the text', () => {
    const measure: Measure = (font, text) => text.length * parseFloat(/(\d+)px/.exec(font)![1]) * 0.6;
    // The title sits on the left; the stamp keeps to the right half.
    expect(STAMP.right - STAMP.maxW).toBeGreaterThanOrEqual(W / 2);
    expect(STAMP.right).toBeLessThanOrEqual(W - PAD);
    // Its lowest corner (the left one, because it tilts) ends above the first text of even a full card.
    const lowest = STAMP.cy + STAMP.h / 2 + Math.sin(Math.abs(STAMP.tilt)) * (STAMP.maxW / 2);
    const full = planCard({ ...base, rows: Array.from({ length: 8 }, (_, i) => [`Row ${i}`, `${i}`] as [string, string]) }, measure);
    const top = Math.min(...full.texts.map(t => t.y - t.size * 0.8));
    expect(lowest).toBeLessThanOrEqual(top);
    expect(full.bottom).toBeLessThanOrEqual(LIMIT);
  });
  it('a stamp is short enough to fit, for every slide and the fallback', () => {
    for (const id of ['total', 'balance', 'biggest', 'streak', 'calendar', 'clock', 'ghost', 'replies', 'greetings', 'emojis', 'laughs', 'phrase', 'awards', 'type', 'summary', 'something-new']) {
      expect(stampFor(id).length).toBeGreaterThan(3);
      expect(stampFor(id).length).toBeLessThanOrEqual(18);
    }
  });
});

describe('captions', () => {
  it('uses only what is on the card, and ends with the site', () => {
    const c = captionFor('ghost', { ...base, kicker: 'Replies after a day', big: 'M.', sub: ['took a day or more to reply to A.', '43 times'] });
    expect(c).toContain('M.');
    expect(c).toContain('took a day or more to reply to A.');
    expect(c).not.toMatch(/Meera|Aarav/);
    expect(c.endsWith(SITE)).toBe(true);
  });
  it('is the same every time for the same card', () => {
    expect(captionFor('total', base)).toBe(captionFor('total', base));
    expect(pickLine(['a', 'b', 'c'], 'seed')).toBe(pickLine(['a', 'b', 'c'], 'seed'));
  });
  it('falls back to the card text for a slide with no line of its own', () => {
    expect(captionFor('unknown-slide', base)).toContain('We sent: 8,289.');
  });
});

describe('buzz', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('does nothing where the phone cannot vibrate', () => {
    vi.stubGlobal('navigator', {});
    expect(buzz()).toBe(false);
  });
  it('vibrates with the pattern for its kind', () => {
    const vibrate = vi.fn(() => true);
    vi.stubGlobal('navigator', { vibrate });
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
    expect(buzz('win')).toBe(true);
    expect(vibrate).toHaveBeenCalledWith(BUZZ.win);
  });
  it('stays still with reduced motion on', () => {
    const vibrate = vi.fn(() => true);
    vi.stubGlobal('navigator', { vibrate });
    vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) });
    expect(buzz('tap')).toBe(false);
    expect(vibrate).not.toHaveBeenCalled();
  });
});

describe('extra slides', () => {
  // Mostly 1 AM on Saturdays and Sundays, with a few weekday afternoons.
  const chat = (): Message[] => {
    const out: Message[] = [];
    for (let i = 0; i < 300; i++) {
      const day = new Date(2025, 0, 4 + Math.floor(i / 6) * 7 + (i % 2), 1, i % 50); // Saturdays and Sundays, 1 AM
      out.push({ date: day, sender: 'Meera', content: `message ${i}`, kind: 'text' });
      out.push({ date: new Date(day.getTime() + 20_000), sender: i % 3 === 0 ? 'Aarav' : 'Meera', content: `reply ${i}`, kind: 'text' });
    }
    for (let i = 0; i < 40; i++) out.push({ date: new Date(2025, 0, 6 + (i % 5) + Math.floor(i / 5) * 7, 14, i), sender: i % 2 ? 'Aarav' : 'Meera', content: `lunch ${i}`, kind: 'text' });
    return out.sort((x, y) => x.date.getTime() - y.date.getTime());
  };
  const build = (messages: Message[]) => buildSlides({ a: analyze(messages, 2025), chatName: 'Meera', yearLabel: '2025', isSample: false, badge: null, end: null });

  it('adds the after-midnight and weekend slides when the chat earns them, before the chat type', () => {
    const ids = build(chat()).map(s => s.id);
    expect(ids).toContain('midnight');
    expect(ids).toContain('weekend');
    expect(ids.indexOf('midnight')).toBeLessThan(ids.indexOf('type'));
  });
  it('leaves them out of a small, ordinary chat', () => {
    const few: Message[] = Array.from({ length: 30 }, (_, i) => ({ date: new Date(2025, 2, 1 + i, 14, 0), sender: i % 2 ? 'A' : 'B', content: 'hi', kind: 'text' as const }));
    const ids = build(few).map(s => s.id);
    expect(ids).not.toContain('midnight');
    expect(ids).not.toContain('weekend');
    expect(ids).not.toContain('followup');
  });
  it('their share images hide names when asked', () => {
    for (const s of build(chat()).filter(x => ['midnight', 'weekend', 'followup'].includes(x.id))) {
      const card = s.card!(() => 'X.', true);
      expect(JSON.stringify(card)).not.toMatch(/Meera|Aarav/);
    }
  });
});
