// M2: the share images must never draw text over text, past the margins or into
// the footer, or smaller than 40 px. The layout is checked with a stand-in for measureText.
import { describe, expect, it } from 'vitest';
import { LIMIT, MIN_SIZE, PAD, W, fit, planCard, wrap, type CardPlan, type CardSpec, type Measure } from '../utils/card';
import { parseChatText } from '../utils/parser';
import { analyze } from '../utils/analyze';
import { buildSlides } from '../components/story/slides';

// Each letter is 0.6 of the font size wide, each emoji 1.1: a little wider than the real fonts.
const graphemes = (s: string) => [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map(g => g.segment);
const measure: Measure = (font, text) => {
  const size = Number(/(\d+)px/.exec(font)![1]);
  return graphemes(text).reduce((w, g) => w + size * (/\p{Extended_Pictographic}/u.test(g) ? 1.1 : 0.6), 0);
};

const boxes = (p: CardPlan) => p.texts.map(t => {
  const w = measure(t.font, t.text);
  const x0 = t.align === 'right' ? t.x - w : t.x;
  return { ...t, x0, x1: x0 + w, y0: t.y - t.size * 0.75, y1: t.y + t.size * 0.2 };
});

const problems = (p: CardPlan): string[] => {
  const out: string[] = [];
  const b = boxes(p);
  for (const t of b) {
    if (t.size < MIN_SIZE) out.push(`"${t.text}" is ${t.size} px`);
    if (t.x0 < PAD - t.size * 0.04 || t.x1 > W - PAD + 0.5) out.push(`"${t.text}" runs past the side margin`);
  }
  for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
    const s = b[i], t = b[j];
    if (s.x0 < t.x1 && t.x0 < s.x1 && s.y0 < t.y1 && t.y0 < s.y1) out.push(`"${s.text}" overlaps "${t.text}"`);
  }
  if (p.bottom > LIMIT) out.push(`text reaches ${Math.round(p.bottom)}, into the footer`);
  for (const bar of p.bars) for (const t of b) {
    if (bar.y < t.y1 && t.y0 < bar.y + 6) out.push(`a bar runs through "${t.text}"`);
  }
  return out;
};

// A group with ordinary long names, like the one in the review.
const NAMES = ['Aishwarya Kulkarni', 'Siddharth Deshpande', 'Priyanka Chaturvedi Office', 'Rohan (College)', 'Mummy ❤️', 'Bartholomew Maximilian Featherstonehaugh', '+91 98765 43210'];
const WORDS = ['chalo', 'pakka', 'scene', 'kal', 'milte', 'bhai', 'arre', 'yaar', 'superlongwordwithoutanyspacesatall', 'acha', 'done', 'ghar', 'party', 'Goa'];
const groupChat = () => {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const lines = ['01/01/25, 10:00 - Messages and calls are end-to-end encrypted.'];
  const t = new Date(2025, 0, 1, 9, 0);
  for (let i = 0; i < 4000; i++) {
    t.setMinutes(t.getMinutes() + Math.floor(rnd() * 120));
    const d = `${String(t.getDate()).padStart(2, '0')}/${String(t.getMonth() + 1).padStart(2, '0')}/25, ${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}`;
    const r = rnd();
    const text = r < 0.05 ? 'Good morning' : r < 0.08 ? 'gn' : r < 0.14 ? 'hahaha 😂😂' : r < 0.17 ? '<Media omitted>' : r < 0.2 ? 'arre chalo kal milte' : Array.from({ length: 2 + Math.floor(rnd() * 6) }, () => pick(WORDS)).join(' ') + (rnd() < 0.3 ? ' 🔥' : '');
    lines.push(`${d} - ${pick(NAMES)}: ${text}`);
  }
  return lines.join('\n');
};

describe('M2: share images for a group with long names', () => {
  const a = analyze(parseChatText(groupChat()).messages, 2025);
  const slides = buildSlides({ a, chatName: 'Kulkarni Family and Friends (Official Group)', yearLabel: '2025', isSample: false, badge: null, end: null });
  const cards = slides.filter(s => s.card);
  it('has the cards the review looked at', () => {
    expect(cards.map(s => s.id)).toEqual(expect.arrayContaining(['awards', 'summary']));
    expect(cards.length).toBeGreaterThan(10);
  });
  for (const hidden of [false, true]) {
    it(`lays out every card with no overlaps, nothing under 40 px, inside the margins (names ${hidden ? 'hidden' : 'shown'})`, () => {
      const nm = (n: string) => (hidden ? n.split(' ').map(p => p[0] + '.').join('') : n);
      const found = cards.flatMap(s => problems(planCard(s.card!(nm, hidden), measure)).map(p => `${s.id}: ${p}`));
      expect(found).toEqual([]);
    });
  }
});

const base: CardSpec = { bg: '#000', ink: '#fff', accent: '#f00', title: 'ChatWrapped 2025', kicker: 'On repeat', big: 'x' };

describe('M2: rows', () => {
  it('puts a value that does not fit beside its label on its own line', () => {
    const p = planCard({ ...base, rows: [['🤝 Best duo', 'Priyanka Chaturvedi Office & Bartholomew Maximilian Featherstonehaugh']] }, measure);
    const [label, value] = p.texts.slice(-2);
    expect(label.text).toBe('🤝 Best duo');
    expect(value.y).toBeGreaterThan(label.y);
    expect(value.align).toBe('left');
    expect(value.size).toBeGreaterThanOrEqual(MIN_SIZE);
    expect(value.text.endsWith('…')).toBe(true);
    expect(problems(p)).toEqual([]);
  });
  it('keeps label and value on one row when they fit, at full size', () => {
    const p = planCard({ ...base, rows: [['Papa', '1,204']] }, measure);
    const [label, value] = p.texts.slice(-2);
    expect(value.y).toBe(label.y);
    expect(value.size).toBe(58);
  });
  it('leaves out rows at the end rather than running into the footer', () => {
    const rows = Array.from({ length: 14 }, (_, i): [string, string] => [`${i + 1}. Priyanka Chaturvedi Office`, 'superlongword, another, third']);
    const p = planCard({ ...base, rows }, measure);
    expect(problems(p)).toEqual([]);
    expect(p.texts.some(t => t.text.startsWith('1.'))).toBe(true);
    expect(p.texts.some(t => t.text.startsWith('14.'))).toBe(false);
  });
});

describe('M2: bars and the accent', () => {
  const hero = (p: CardPlan) => p.texts.find(t => t.track)!;
  it('draws a bar under each row when every value is a number, the first one marked', () => {
    const p = planCard({ ...base, rows: [['Papa', '1,204'], ['Mummy', '602']] }, measure);
    expect(p.rules).toEqual([]);
    expect(p.bars.map(b => [b.part, b.first])).toEqual([[1, true], [0.5, false]]);
    expect(hero(p).accent).toBe(false);
    expect(problems(p)).toEqual([]);
  });
  it('draws thin rules, and the big text in the accent, when the values are words', () => {
    const p = planCard({ ...base, rows: [['Papa', 'chalo, pakka'], ['Mummy', 'beta, khana']] }, measure);
    expect(p.bars).toEqual([]);
    expect(p.rules.length).toBe(2);
    expect(hero(p).accent).toBe(true);
  });
  it('keeps a long card clear of the footer ("On repeat" with a long phrase)', () => {
    const p = planCard({ ...base, big: '“good morning everyone have a nice day ahead”', sub: ['48 times, mostly Priyanka Chaturvedi Office', 'and nobody else said it even once this year'] }, measure);
    expect(problems(p)).toEqual([]);
  });
});

describe('M2: wrapping', () => {
  const w = (t: string) => measure('10px x', t);
  it('splits only on ordinary spaces, so a no-break space holds', () => {
    expect(wrap(w, '1 d 17 h later', () => 60)).toEqual(['1 d 17 h', 'later']);
  });
  it('breaks a word that is wider than the line', () => {
    const lines = wrap(w, 'superlongwordwithoutanyspaces ok', () => 60);
    expect(lines.length).toBeGreaterThan(2);
    for (const l of lines) expect(w(l)).toBeLessThanOrEqual(60);
    expect(lines.join('')).toBe('superlongwordwithoutanyspacesok');
  });
  it('never splits an emoji made of several code points', () => {
    const lines = wrap(w, '👨‍👩‍👧‍👦👨‍👩‍👧‍👦👨‍👩‍👧‍👦', () => 20);
    expect(lines).toEqual(['👨‍👩‍👧‍👦', '👨‍👩‍👧‍👦', '👨‍👩‍👧‍👦']);
  });
  it('breaks a too-long phrase at its no-break spaces before breaking letters', () => {
    expect(wrap(w, '2 d 7 h', () => 25)).toEqual(['2 d', '7 h']);
  });
  it('breaks after a hyphen before breaking letters, and still breaks a long piece', () => {
    expect(wrap(w, 'Featherstone-Smythe', () => 80)).toEqual(['Featherstone-', 'Smythe']);
    const lines = wrap(w, 'Featherstonehaugh-Smythe', () => 60);
    expect(lines.join('')).toBe('Featherstonehaugh-Smythe');
    for (const l of lines) expect(w(l)).toBeLessThanOrEqual(60);
  });
  it('leaves words whole when asked to', () => {
    expect(wrap(w, 'superlongword ok', () => 60, false)).toEqual(['superlongword', 'ok']);
  });
  it('shrinks the big text rather than breaking a word in it', () => {
    for (const big of ['Aishwarya Kulkarni', 'Thursdays', 'assignment', '2 d 7 h']) {
      const p = planCard({ ...base, kicker: 'Top talkers', big }, measure);
      const lines = p.texts.filter(t => t.font.startsWith('600')).map(t => t.text);
      expect(lines.join(' ').replace(/ /g, ' ')).toBe(big.replace(/ /g, ' '));
      expect(problems(p)).toEqual([]);
    }
  });
  it('shortens with an ellipsis', () => {
    expect(fit(w, 'Priyanka Chaturvedi', 60)).toBe('Priyanka…');
    expect(fit(w, 'Papa', 60)).toBe('Papa');
  });
});

describe('S11: hiding names also hides the group name on the summary card', () => {
  const chat = ['01/01/25, 10:00 - Asha Rao: hi', '01/01/25, 10:01 - Ravi Iyer: hello', '01/01/25, 10:02 - Meera Das: yo'].join('\n');
  const a = analyze(parseChatText(chat).messages, 2025);
  const summary = () => buildSlides({ a, chatName: 'Rao Family', yearLabel: '2025', isSample: false, badge: null, end: null }).find(s => s.id === 'summary')!;
  it('shows the chat name when names are shown', () => {
    expect(summary().card!(n => n, false).kicker).toBe('Rao Family');
  });
  it('uses a plain label when names are hidden', () => {
    const spec = summary().card!(() => 'X.', true);
    expect(spec.kicker).toBe('Our group chat');
    expect(JSON.stringify(spec)).not.toContain('Rao');
  });
});
