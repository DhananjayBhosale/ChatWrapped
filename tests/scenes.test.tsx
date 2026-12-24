// The menu's header, times that stay in one piece, the green calendar, the dial and the scenes around the text.
// All chats here are made up.
import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import Start from '../components/menu/Start';
import { buildSlides } from '../components/story/slides';
import { fmtDateY, fmtTime } from '../components/story/parts';
import { personCard, quizCard } from '../components/shareCards';
import { analyze } from '../utils/analyze';
import { CAL_COLORS, calLevels, calMonths } from '../utils/calendar';
import { LIMIT, PAD, W, H, planCard, type Measure } from '../utils/card';
import { CARD_GROUND, figureHeight, placeScene } from '../utils/cardArt';
import { CARD_THEMES } from '../utils/cardThemes';
import { DIAL, reach, slot } from '../utils/dial';
import { parseChatText } from '../utils/parser';
import { GROUNDS, PIECES, SCENES, paint, type Put, type SceneName } from '../utils/scenes';

const LONG = 'Bartholomew Maximilian Featherstonehaugh Kulkarni';
const day = (d: Date) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getFullYear() % 100).padStart(2, '0')}`;
/** A made-up year between `names`, with a rapid minute, laughs, greetings, media and one very busy day. */
const chat = (names: string[], first = 'arre suno sab log, aaj raat ka plan pakka hai na?') => {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lines = [`03/01/26, 7:51\u202fpm - ${names[names.length - 1]}: ${first}`];
  for (let i = 1; i < 330; i++) {
    if (i % 17 === 0) continue;
    const d = new Date(2026, 0, 3 + i);
    const n = i === 120 ? 160 : 2 + Math.floor(rnd() * 12);
    for (let k = 0; k < n; k++) {
      const who = names[Math.floor(rnd() * names.length)], r = rnd();
      const text = r < 0.08 ? 'good morning' : r < 0.14 ? 'gn' : r < 0.3 ? 'hahaha 😂😂' : r < 0.36 ? '<Media omitted>' : ['chalo kal milte', 'pakka scene hai', 'arre yaar', 'ghar pe hoon'][Math.floor(rnd() * 4)];
      const min = i === 120 ? Math.floor(k / 20) : Math.floor(rnd() * 60);
      lines.push(`${day(d)}, ${i === 120 ? 9 : 1 + Math.floor(rnd() * 11)}:${String(min).padStart(2, '0')}\u202f${rnd() < 0.5 && i !== 120 ? 'am' : 'pm'} - ${who}: ${text}`);
    }
  }
  return parseChatText(lines.join('\n')).messages;
};
const slidesOf = (names: string[], first?: string) => {
  const a = analyze(chat(names, first), 2026);
  return { a, slides: buildSlides({ a, chatName: 'Test', yearLabel: '2026', isSample: false, badge: null, end: <p>end</p> }) };
};
const TWO = slidesOf(['Asha Rane', 'Kabir Sen']), GROUP = slidesOf(['Asha Rane', 'Kabir Sen', 'Tanvi Rao', LONG]), SHORT = slidesOf(['Asha Rane', LONG], 'ok');
const decode = (html: string) => html.replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"');
const html = (s: { render: () => React.ReactNode }) => decode(renderToStaticMarkup(<>{s.render()}</>));
const text = (markup: string) => markup.replace(/<svg.*?<\/svg>/gs, '').replace(/<[^>]*>/g, '|');

describe('the menu header', () => {
  const none = () => undefined;
  const header = (names: string[], chatName: string, isSample = false) => {
    const a = analyze(chat(names), 2026);
    const page = decode(renderToStaticMarkup(<Start a={a} chatName={chatName} yearLabel="2026" isSample={isSample} onStory={none} onEveryone={none} onHunt={none} onQuiz={none} onPair={none} onRestart={none} />));
    return { a, page: page.slice(0, page.indexOf('<nav')) };
  };
  const order = (page: string, parts: string[]) => parts.map(p => page.indexOf(p));

  it('says the number, "messages", the chat, how many people and from when to when, in that order', () => {
    const { a, page } = header(['Asha Rane', 'Kabir Sen', 'Tanvi Rao', LONG], 'Goa Trip 🏖️');
    const at = order(page, [a.total.toLocaleString('en-IN'), '>messages<', '>Goa Trip 🏖️<', '>4\u00a0people<', 'Jan\u00a02026']);
    expect(at.every(i => i >= 0)).toBe(true);
    expect(at).toEqual([...at].sort((x, y) => x - y));
    // One fact per element: nothing is joined into one small line any more.
    expect(text(page)).not.toContain('·');
  });
  it('puts the name in the heading, on a highlight, and shows a name of 100 characters whole', () => {
    const name = 'Kulkarni Family and Friends Official Group for Weddings Birthdays Cricket and Everything Else 2026!!'.slice(0, 100);
    const h1 = /<h1.*?<\/h1>/s.exec(header(['Asha Rane', 'Kabir Sen'], name).page)![0];
    expect(h1).toContain(`>${name}<`);
    expect(h1).toContain('bg-butter');
    expect(h1).not.toContain('truncate');
  });
  it('says "Sample chat" for the sample and "1 person" for a chat with one person', () => {
    expect(header(['Asha Rane', 'Kabir Sen'], 'Asha Rane', true).page).toContain('>Sample chat<');
    expect(header(['Asha Rane'], 'Notes').page).toContain('>1\u00a0person<');
  });
});

describe('a time, a date or a number stays with its unit', () => {
  const MONTH = '(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)';
  // Any space a line may break at: an ordinary one, or the narrow one some browsers put before "pm" (U+202F, checked too).
  const SPLIT = [/\d[ \u202f\u2009](am|pm)\b/i, new RegExp(`\\d[ \\u202f]${MONTH}\\b`), new RegExp(`${MONTH}[ \\u202f]\\d{4}`), /\d (times?|messages?|days?|words?)\b/];
  it.each([['two people', TWO], ['a group with a long name', GROUP], ['a short first message', SHORT]])('on every slide and every share image: %s', (_name, { slides }) => {
    for (const s of slides) {
      const parts = [text(html(s)), ...(s.card ? planCard(s.card(n => n, false), measure).texts.map(t => t.text) : [])];
      for (const p of parts) for (const bad of SPLIT) {
        expect([s.id, bad.exec(p)?.[0] ?? null]).toEqual([s.id, null]);
      }
    }
  });
  it('gives the date and the time of the first message a line of their own, under the name', () => {
    for (const { slides, a } of [GROUP, SHORT]) {
      const page = html(slides.find(s => s.id === 'first')!);
      const when = `${fmtDateY(a.firstMessage!.date)},\u00a0${fmtTime(a.firstMessage!.date)}`;
      expect(when).toMatch(/^3\u00a0Jan\u00a02026,\u00a07:51\u00a0pm$/i);
      expect(page).toContain(`${LONG}</b><span class="whitespace-nowrap">${when}</span>`);
    }
  });
});

const light = (hex: string) => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

describe('the calendar in greens', () => {
  it('gives a silent day no green, and more messages never a lighter one', () => {
    const counts = [0, 1, 2, 3, 5, 8, 13, 21, 34, 0];
    const levels = calLevels(counts);
    expect(levels[0]).toBe(0);
    expect(levels[9]).toBe(0);
    expect(levels.slice(1, 9).every(l => l >= 1 && l <= 4)).toBe(true);
    expect(levels.slice(1, 9)).toEqual([...levels.slice(1, 9)].sort());
    expect(new Set(levels.slice(1, 9))).toEqual(new Set([1, 2, 3, 4]));
  });
  it('uses all four greens also when one day is far busier than the rest, and that day is the darkest', () => {
    const counts = [...Array.from({ length: 40 }, (_, i) => 1 + (i % 20)), 5000];
    const levels = calLevels(counts);
    expect(new Set(levels)).toEqual(new Set([1, 2, 3, 4]));
    expect(levels[40]).toBe(4);
  });
  it('handles one busy day, equal days and no days', () => {
    expect(calLevels([0, 7, 0])).toEqual([0, 4, 0]);
    expect(calLevels([3, 3, 3])).toEqual([4, 4, 4]);
    expect(calLevels([0, 0])).toEqual([0, 0]);
    expect(calLevels([])).toEqual([]);
  });
  it('has a neutral and four greens, each clearly darker than the one before', () => {
    expect(CAL_COLORS).toHaveLength(5);
    for (let i = 1; i < 5; i++) expect((light(CAL_COLORS[i - 1]) + 0.05) / (light(CAL_COLORS[i]) + 0.05)).toBeGreaterThan(1.25);
    for (const c of CAL_COLORS.slice(1)) { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); expect(g).toBeGreaterThan(Math.max(r, b)); }
  });
  it('puts every day in its month, under its weekday', () => {
    const m = calMonths(new Date(2028, 0, 1), 366);
    expect(m.map(x => x.days.length)).toEqual([31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]);
    expect(m.flatMap(x => x.days)).toEqual(Array.from({ length: 366 }, (_, i) => i));
    m.forEach((x, k) => expect(x.lead).toBe(new Date(2028, k, 1).getDay()));
  });
  it('draws each day in its own colour on the slide, with the same colours in the key and one ring', () => {
    const page = html(TWO.slides.find(s => s.id === 'calendar')!), counts = TWO.a.calendar.counts, levels = calLevels(counts);
    const cells = [...page.matchAll(/aspect-square rounded-\[2px\][^"]*" style="background:(#[0-9a-f]{6})"/g)].map(m => m[1]);
    expect(cells).toEqual(levels.map(l => CAL_COLORS[l]));
    expect([...page.matchAll(/w-2\.5 h-2\.5 rounded-\[2px\]" style="background:(#[0-9a-f]{6})"/g)].map(m => m[1])).toEqual(CAL_COLORS);
    expect(page.match(/s-ring/g)).toHaveLength(1);
  });
});

describe('the busiest-hour dial', () => {
  it('has a slot for each of the 24 hours and says the busiest one in the middle, once', () => {
    const page = html(TWO.slides.find(s => s.id === 'clock')!);
    expect(page.match(/opacity="0\.08"/g)).toHaveLength(24);
    expect(page.match(/class="s-peak"/g)).toHaveLength(1);
    const label = /font-size="57"[^>]*>([^<]*)</.exec(page)![1];
    expect(label).toMatch(/^\d{1,2}\u00a0(AM|PM)$/);
    expect(page).toContain(`busiest at ${label}`);
  });
  it('makes a longer bar for a busier hour, a visible one for one message and none for an empty hour', () => {
    expect(reach(0, 50)).toBe(DIAL.from);
    expect(reach(1, 5000)).toBeGreaterThanOrEqual(DIAL.from + 4);
    expect(reach(25, 50)).toBeLessThan(reach(50, 50));
    expect(reach(50, 50)).toBe(DIAL.to);
  });
  it('puts midnight at the top and 6 AM on the right', () => {
    const middle = (h: number) => { const p = [...slot(h, 100, 100.01, 0).matchAll(/(-?[\d.]+) (-?[\d.]+)(?=[LAz])/g)].map(m => [Number(m[1]), Number(m[2])]); return [p[0][0] + p[1][0], p[0][1] + p[1][1]]; };
    expect(middle(0)[1]).toBeLessThan(-150);
    expect(middle(6)[0]).toBeGreaterThan(150);
  });
});

const measure: Measure = (font, t) => Number(/(\d+)px/.exec(font)![1]) * 0.6 * [...t].length;
const nm = (n: string) => n;

describe('the scenes', () => {
  const all = [TWO, GROUP, SHORT];
  it('gives every slide its own scene: never the same one twice in a row', () => {
    for (const { slides } of all) {
      for (const s of slides) expect([s.id, s.scene && s.scene in SCENES]).toEqual([s.id, true]);
      slides.slice(1).forEach((s, i) => expect(s.scene).not.toBe(slides[i].scene));
      expect(new Set(slides.map(s => s.scene)).size).toBeGreaterThanOrEqual(slides.length - 2);
    }
  });
  it('puts the same scene on the slide and on its share image', () => {
    for (const s of GROUP.slides) if (s.card) expect(s.card(nm, false).scene).toBe(s.scene);
  });
  it('keeps the drawing out of the text, out of reach of a tap and away from a screen reader', () => {
    const page = html(GROUP.slides.find(s => s.id === 'total')!);
    const scenes = [...page.matchAll(/<div class="scene scene-[^>]*>/g)].map(m => m[0]);
    expect(scenes).toHaveLength(2);
    for (const s of scenes) expect(s).toContain('aria-hidden="true"');
    // Two halves, around the text and never around it: each is closed before the text starts, or starts after it.
    expect(page.indexOf('scene-sky')).toBeLessThan(page.indexOf('messages'));
    expect(page.lastIndexOf('messages')).toBeLessThan(page.indexOf('scene-land'));
  });
  it('uses only pieces and grounds that exist, drawn from paths, with nothing to load', () => {
    for (const s of Object.values(SCENES) as { sky: Put[]; land: Put[]; ground: keyof typeof GROUNDS }[]) {
      expect(GROUNDS[s.ground]).toBeDefined();
      for (const o of [...s.sky, ...s.land]) expect(PIECES[o.p].marks.length).toBeGreaterThan(0);
    }
    expect(JSON.stringify([PIECES, GROUNDS])).not.toMatch(/url\(|https?:/);
  });
  it('has a colour for every part in every theme, and a sun, a heart and a cactus that are not the background', () => {
    for (const t of CARD_THEMES) {
      const c = paint(t.bg, t.shapes);
      for (const v of Object.values(c)) expect(v).toMatch(/^#[0-9a-f]{6}$/i);
      for (const k of ['sun', 'rose', 'leaf', 'far', 'a', 'b'] as const) expect(c[k].toLowerCase()).not.toBe(t.bg.toLowerCase());
    }
  });
});

describe('the scene and the drawings on a share image', () => {
  const others = [personCard(GROUP.a.users[0], GROUP.a), quizCard(7, 10, '2026')].map(s => ({ id: s.id, spec: s.card!(nm, false) }));
  const cards = [...[TWO, GROUP].flatMap(({ slides }) => slides.filter(s => s.card).map(s => ({ id: s.id, spec: s.card!(nm, false) }))), ...others];
  it('stands only where there is no text, inside the picture', () => {
    for (const { id, spec } of cards) {
      const p = planCard(spec, measure), { pieces } = placeScene(spec.scene!, p.top, p.bottom, W, H);
      expect([id, p.bottom <= LIMIT]).toEqual([id, true]);
      for (const o of pieces) {
        expect([id, o.p, o.y + o.h <= p.top || o.y >= p.bottom]).toEqual([id, o.p, true]);
        expect([id, o.p, o.x >= 0 && o.x + o.w <= W && o.y >= 290 && o.y + o.h <= H]).toEqual([id, o.p, true]);
      }
    }
  });
  it('is left out, not squeezed in, when the text needs the whole height', () => {
    for (const name of Object.keys(SCENES) as SceneName[]) expect(placeScene(name, 320, LIMIT, W, H)).toEqual({ pieces: [], far: false });
    expect(H - CARD_GROUND * 0.86).toBeGreaterThan(LIMIT - 20);
  });
  it('puts the calendar under the number of days, and the dial in place of the hour', () => {
    const cal = planCard(TWO.slides.find(s => s.id === 'calendar')!.card!(nm, false), measure);
    expect(cal.texts.some(t => /days/.test(t.text))).toBe(true);
    for (const t of cal.texts) expect(t.y).toBeLessThan(cal.figure!);
    const spec = TWO.slides.find(s => s.id === 'clock')!.card!(nm, false), clock = planCard(spec, measure);
    expect(clock.texts.map(t => t.text)).toEqual([spec.kicker]);
    expect(clock.bottom - clock.figure!).toBeCloseTo(figureHeight(spec.figure!, W - PAD * 2));
  });
});
