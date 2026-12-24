// Sharing outside the story (a Word Hunter count, a quiz score, one person's numbers) and what the biggest day was about.
// Made-up chats only.
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { LIMIT, MIN_SIZE, PAD, W, maskName, planCard, type CardPlan, type Measure } from '../utils/card';
import { analyze } from '../utils/analyze';
import { countTerm } from '../utils/search';
import { captionFor } from '../utils/voice';
import { MAX_TERM, huntCard, maskTerm, personCard, quizCard, shareableTerm } from '../components/shareCards';
import { closeTopSheet, pushSheet } from '../utils/topSheet';
import { buildSlides } from '../components/story/slides';
import type { Message } from '../types';

const msg = (sender: string, content: string, date: Date, kind: Message['kind'] = 'text'): Message => ({ sender, content, date, kind });

// Each letter is 0.6 of the font size wide, each emoji 1.1 (as in card.test.ts).
const graphemes = (s: string) => [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map(g => g.segment);
const measure: Measure = (font, text) => {
  const size = Number(/(\d+)px/.exec(font)![1]);
  return graphemes(text).reduce((w, g) => w + size * (/\p{Extended_Pictographic}/u.test(g) ? 1.1 : 0.6), 0);
};
/** Text smaller than 40 px, past the side margins, over other text or into the footer. */
const problems = (p: CardPlan): string[] => {
  const out: string[] = [];
  const b = p.texts.map(t => { const w = measure(t.font, t.text); const x0 = t.align === 'right' ? t.x - w : t.x; return { ...t, x0, x1: x0 + w, y0: t.y - t.size * 0.75, y1: t.y + t.size * 0.2 }; });
  for (const t of b) {
    if (t.size < MIN_SIZE) out.push(`"${t.text}" is ${t.size} px`);
    if (t.x0 < PAD - t.size * 0.04 || t.x1 > W - PAD + 0.5) out.push(`"${t.text}" runs past the side margin`);
  }
  for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
    const s = b[i], t = b[j];
    if (s.x0 < t.x1 && t.x0 < s.x1 && s.y0 < t.y1 && t.y0 < s.y1) out.push(`"${s.text}" overlaps "${t.text}"`);
  }
  if (p.bottom > LIMIT) out.push(`text reaches ${Math.round(p.bottom)}, into the footer`);
  return out;
};

// A made-up group of four, 60 days. Day 40 is a trip: five times the messages, and its own words.
const NAMES = ['Kabir Mehta', 'Tanvi Rao', 'Ishaan Kulkarni', 'Zoya Sheikh'];
const ORDINARY = ['chai peete hai', 'reel dekh yaar', 'assignment ho gaya', 'match dekh raha hai', 'kal milte hai pakka', 'haha sahi', 'ok'];
// On the trip day every second message is one of these, each line 10 times, from two people.
// So "beach" is in 30 messages, "goa" and "flight" in 20, "sunset", "delay", "pahunch" and "mil" in 10.
const TRIP = ['goa pahunch gaye', 'beach pe hu', 'flight delay ho gayi', 'goa beach sunset', 'flight mil gayi', 'beach chalo sab'];
const TRIP_DAY = new Date(2026, 1, 10);
const group = (tripDay = true): Message[] => {
  const out: Message[] = [];
  for (let day = 0; day < 60; day++) {
    const trip = tripDay && day === 40;
    const n = trip ? 120 : 20 + (day % 5);
    for (let i = 0; i < n; i++) {
      const at = new Date(2026, 0, 1 + day, 9 + (i % 12), i % 60);
      if (trip && i % 2 === 0) out.push(msg(NAMES[(i / 2) % 4], TRIP[(i / 2) % 6], at));
      else out.push(msg(NAMES[(day + i) % 4], ORDINARY[(day * 7 + i) % ORDINARY.length], at));
    }
  }
  return out;
};
const at = (h: number, m = 0) => new Date(2026, 1, 10, h, m);

describe('what the biggest day was about', () => {
  it('gives the three words said far more on that day than on other days, the most said first', () => {
    const a = analyze(group(), 2026);
    expect(a.biggestDay?.date).toEqual(TRIP_DAY);
    expect(a.biggestDay?.words).toEqual(['beach', 'goa', 'flight']);
  });
  it('never gives a word that is as common on other days, a filler word, a number, a link, an email address or a stretched word', () => {
    const noisy = group();
    for (let i = 0; i < 16; i++) noisy.push(msg(NAMES[i % 2], `chai 2026 https://example.com/zzlink zomato.com hai yaar yaaaar someone@mailbox.com trip2026 ${i}`, at(13, i)));
    expect(analyze(noisy, 2026).biggestDay!.words).toEqual(['beach', 'goa', 'flight']);
    // Without the trip and without the ordinary word, such messages leave nothing to show.
    const plain = group(false);
    // ... and a word too long for the slide.
    for (let i = 0; i < 80; i++) plain.push(msg(NAMES[i % 2], `2026 https://example.com/zzlink zomato.com hai yaar yaaaar someone@mailbox.com trip2026 supercalifragilistic ${i}`, at(13, i % 60)));
    const a = analyze(plain, 2026);
    expect(a.biggestDay?.date).toEqual(TRIP_DAY);
    expect(a.biggestDay!.words).toEqual([]);
  });
  it('counts a word once per message, and wants it in four messages from two people', () => {
    const base = group(false);
    for (let i = 0; i < 60; i++) base.push(msg(NAMES[i % 4], 'ok', at(10, i)));
    for (let i = 0; i < 3; i++) base.push(msg(NAMES[i], 'pizza pizza pizza pizza pizza pizza', at(11, 20 + i)));   // 18 times, but three messages
    for (let i = 0; i < 3; i++) base.push(msg(NAMES[i], 'momos', at(11, 1 + i)));                                  // three messages
    for (let i = 0; i < 6; i++) base.push(msg('Kabir Mehta', 'biryani', at(11, 10 + i)));                          // one person
    expect(analyze(base, 2026).biggestDay!.words).toEqual([]);
    for (let i = 0; i < 4; i++) base.push(msg(NAMES[i % 2], 'trek', at(12, i)));                                   // four messages, two people
    expect(analyze(base, 2026).biggestDay!.words).toEqual(['trek']);
  });
  it('compares messages with messages: one message that repeats a word changes nothing', () => {
    // "coffee committee" is in 4 of the day's 20 messages and in 10 of the 50 on other days: the same share, so nothing to show.
    const even: Message[] = [];
    for (let day = 0; day < 5; day++) for (let i = 0; i < 10; i++) even.push(msg(NAMES[i % 2], i < 2 ? 'coffee committee' : 'ok', new Date(2026, 0, 1 + day, 10, i)));
    for (let i = 0; i < 19; i++) even.push(msg(NAMES[i % 2], i < 4 ? 'coffee committee' : 'ok', at(10, i)));
    expect(analyze(even, 2026).biggestDay).toMatchObject({ date: TRIP_DAY, n: 19, words: [] });
    // One more message on that day with another word 80 times must not make "coffee" look special.
    even.push(msg('Kabir Mehta', Array(80).fill('garden').join(' '), at(11)));
    expect(analyze(even, 2026).biggestDay).toMatchObject({ n: 20, words: [] });
    // More messages with the words: 11 of 27, then 19 of 35, is not yet 3 times the 10 of 50 on other days; 59 of 75 is.
    for (let i = 0; i < 7; i++) even.push(msg(NAMES[i % 2], 'coffee committee', at(12, i)));
    expect(analyze(even, 2026).biggestDay!.words).toEqual([]);
    for (let i = 0; i < 8; i++) even.push(msg(NAMES[i % 2], 'coffee committee', at(13, i)));
    expect(analyze(even, 2026).biggestDay!.words).toEqual([]);
    for (let i = 0; i < 40; i++) even.push(msg(NAMES[i % 2], 'coffee committee', at(14, i)));
    expect(analyze(even, 2026).biggestDay!.words).toEqual(['coffee', 'committee']);
  });
  it('counts a word that is exactly 3 times as common', () => {
    const exact = (elsewhere: number): Message[] => {
      const out: Message[] = [];
      for (let day = 0; day < 5; day++) for (let i = 0; i < 10; i++) out.push(msg(NAMES[i % 2], day * 10 + i < elsewhere ? 'sunset' : 'ok', new Date(2026, 0, 1 + day, 10, i)));
      for (let i = 0; i < 20; i++) out.push(msg(NAMES[i % 2], i < 6 ? 'sunset' : 'ok', at(10, i)));
      return out;
    };
    // 6 of 20 on the day against 5 of 50 on other days (4 said, one added) is exactly 3 times. Division would give 2.9999999999999996.
    expect(analyze(exact(4), 2026).biggestDay!.words).toEqual(['sunset']);
    expect(analyze(exact(5), 2026).biggestDay!.words).toEqual([]);
  });
  it('needs 20 written messages on the day and 50 on other days', () => {
    const small = (onDay: number, perOtherDay: number): Message[] => {
      const out: Message[] = [];
      for (let day = 0; day < 4; day++) for (let i = 0; i < perOtherDay; i++) out.push(msg(NAMES[i % 2], ORDINARY[i % ORDINARY.length], new Date(2026, 0, 1 + day, 10, i)));
      for (let i = 0; i < onDay; i++) out.push(msg(NAMES[i % 2], 'goa beach', at(10, i)));
      return out;
    };
    expect(analyze(small(20, 13), 2026).biggestDay!.words).toEqual(['goa', 'beach']);
    expect(analyze(small(19, 13), 2026).biggestDay!.words).toEqual([]);
    expect(analyze(small(20, 12), 2026).biggestDay!.words).toEqual([]);
  });
  it('never gives the name of someone in the chat', () => {
    const named = group();
    for (let i = 0; i < 20; i++) named.push(msg(NAMES[2 + (i % 2)], '@Kabir Mehta kabir kahan hai tanvi', at(14, i)));
    const words = analyze(named, 2026).biggestDay!.words;
    for (const w of ['kabir', 'mehta', 'tanvi']) expect(words).not.toContain(w);
  });
  it('never gives the name of someone who wrote only in another year', () => {
    const base = group(false);
    for (let i = 0; i < 80; i++) base.push(msg(NAMES[i % 2], 'meera pahunchi', at(13, i % 60)));
    expect(analyze(base, 2026).biggestDay!.words).toEqual(['meera', 'pahunchi']);
    const withHer = [msg('Meera Nair', 'happy new year', new Date(2025, 0, 1, 0, 5)), ...base];
    expect(analyze(withHer, 2026).biggestDay!.words).toEqual(['pahunchi']);
  });
  it('gives none when the biggest day reads like any other day', () => {
    expect(analyze(group(false), 2026).biggestDay?.words).toEqual([]);
  });

  const slide = (messages: Message[]) => buildSlides({ a: analyze(messages, 2026), chatName: 'Trip', yearLabel: '2026', isSample: false, badge: null, end: null }).find(s => s.id === 'biggest')!;
  it('shows the words on the slide in place of the one-liner, and on the share image', () => {
    const html = renderToStaticMarkup(<>{slide(group()).render()}</>);
    expect(html).toContain('Said far more that day');
    for (const w of ['beach', 'goa', 'flight']) expect(html).toContain(`>${w}<`);
    expect(html).not.toContain('s-bubble');
    const spec = slide(group()).card!(n => n, false);
    expect(spec.sub).toContain('Said far more that day: beach, goa, flight');
    expect(problems(planCard(spec, measure))).toEqual([]);
  });
  it('keeps the words off the share image when names are hidden', () => {
    const spec = slide(group()).card!(n => maskName(n, true), true);
    expect(JSON.stringify(spec)).not.toMatch(/beach|goa|flight|Said far more/);
    expect(spec.sub?.[0]).toBe('120 messages');
  });
  it('keeps the one-liner when there are fewer than two such words', () => {
    const html = renderToStaticMarkup(<>{slide(group(false)).render()}</>);
    expect(html).not.toContain('Said far more that day');
    expect(html).toContain('s-bubble');
  });
});

describe('sharing a Word Hunter count', () => {
  const messages = group();
  const a = analyze(messages, 2026);
  const some = { rows: [['Kabir Mehta', 2]] as [string, number][], total: 2 };
  it('has nothing to share when nobody said the word, or before a word is typed', () => {
    expect(huntCard('zebra', countTerm(messages, 'zebra')!, a)).toBeNull();
    expect(huntCard('  ', { rows: [], total: 0 }, a)).toBeNull();
  });
  it('has nothing to share for a phone number, an email address, a link or a search too long to show whole', () => {
    for (const t of ['+91 98765 43210', '9876543210', 'call 9876543210', 'pin 400 001 22', '98765–43210', '९८७६५४३२१०', '482913', 'otp 48 29 13', 'example.भारत', 'someone@mailbox.com', 'https://example.com/a', 'www.example.com', 'zomato.com', 'example.xyz', 'x'.repeat(MAX_TERM + 1)]) {
      expect(shareableTerm(t), t).toBe(false);
      expect(huntCard(t, some, a), t).toBeNull();
    }
    for (const t of ['chai', 'kal milte hai', '😂', 'ok.', '2026', 'top 10', '12345', 'x'.repeat(MAX_TERM)]) expect(shareableTerm(t), t).toBe(true);
  });
  it('puts the word, the count, who said it first and the top five people on the image', () => {
    const r = countTerm(messages, 'chai')!;
    const spec = huntCard(' chai ', r, a)!.card!(n => n, false);
    expect(spec.kicker).toBe('“chai” came up');
    expect(spec.big).toBe(`${r.total.toLocaleString('en-IN')}\u00a0times`);
    expect(spec.sub?.[0]).toMatch(/^First said by (Kabir Mehta|Tanvi Rao|Ishaan Kulkarni|Zoya Sheikh) on \d+\u00a0\w+\u00a02026$/);
    expect(spec.rows).toEqual(r.rows.slice(0, 5).map(([n, c]) => [n, c.toLocaleString('en-IN')]));
    expect(spec.title).toBe('ChatWrapped 2026');
    expect(problems(planCard(spec, measure))).toEqual([]);
  });
  it('hides every name when asked, in the rows and in "First said by"', () => {
    const spec = huntCard('chai', countTerm(messages, 'chai')!, a)!.card!(n => maskName(n, true), true);
    const text = JSON.stringify(spec);
    for (const n of NAMES) for (const part of n.split(' ')) expect(text).not.toContain(part);
    expect(spec.rows?.every(([k]) => /^(\p{L}\.){1,2}$/u.test(k))).toBe(true);
  });
  it('does not show a search for a person\'s name when names are hidden', () => {
    const named = [...messages, msg('Zoya Sheikh', 'kabir kahan hai', at(15)), msg('Tanvi Rao', 'Kabir aa raha hai', at(15, 1))];
    const card = huntCard('Kabir', countTerm(named, 'Kabir')!, analyze(named, 2026))!;
    expect(card.card!(n => n, false).kicker).toBe('“Kabir” came up');
    const hidden = card.card!(n => maskName(n, true), true);
    expect(hidden.kicker).toBe('“K.” came up');
    expect(JSON.stringify(hidden).toLowerCase()).not.toContain('kabir');
    expect(captionFor('hunt', hidden).toLowerCase()).not.toContain('kabir');
  });
  it('turns every name inside a search into initials: in a phrase, with \'s, a short name, an emoji name, someone from another year', () => {
    const everyone = [...NAMES, 'Li', '🦊', 'Meera Nair', 'Sean O’Neil', '❤️', 'İpek Demir', 'मीरा नायर'];
    expect(maskTerm('kabir kahan hai', everyone)).toBe('K. kahan hai');
    expect(maskTerm("Kabir's plan", everyone)).toBe("K.'s plan");
    expect(maskTerm('tanvi rao aur zoya', everyone)).toBe('T. R. aur Z.');
    expect(maskTerm('KABIR, kabir aur Kabir', everyone)).toBe('K., K. aur K.');
    expect(maskTerm('li aayi', everyone)).toBe('L. aayi');
    expect(maskTerm('like', everyone)).toBe('like');
    expect(maskTerm('🦊 kahan', everyone)).toBe('Someone kahan');
    expect(maskTerm('🦊 🦊 aur 🦊🦊', everyone)).toBe('Someone Someone aur SomeoneSomeone');
    // The heart with and without its colour mark is the same name; a different emoji that starts with a heart is not.
    expect(maskTerm('❤ kitna ❤️', everyone)).toBe('Someone kitna Someone');
    expect(maskTerm('❤️‍🔥', everyone)).toBe('❤️‍🔥');
    expect(maskTerm('O’Neil ka plan', everyone)).toBe('O. ka plan');
    expect(maskTerm("o'neil aur neil", everyone)).toBe('O. aur N.');
    expect(maskTerm('İpek 🦊 aayi', everyone)).toBe('İ. Someone aayi');
    expect(maskTerm('मीरा कहाँ है', everyone)).toBe('म. कहाँ है');
    expect(maskTerm('chai', everyone)).toBe('chai');
    // The card uses the list it is given, so a person who did not write this year is hidden too.
    const r = { rows: [['Kabir Mehta', 3]] as [string, number][], total: 3 };
    expect(huntCard('meera', r, a, everyone)!.card!(n => maskName(n, true), true).kicker).toBe('“M.” came up');
    expect(huntCard('meera', r, a, everyone)!.card!(n => n, false).kicker).toBe('“meera” came up');
  });
  it('lists five people at most', () => {
    const six = ['A One', 'B Two', 'C Three', 'D Four', 'E Five', 'F Six'];
    const many: Message[] = [];
    six.forEach((n, k) => { for (let i = 0; i <= k; i++) many.push(msg(n, 'chai', new Date(2026, 0, 2 + k, 10, i))); });
    const r = countTerm(many, 'chai')!;
    expect(r.rows).toHaveLength(6);
    const spec = huntCard('chai', r, analyze(many, 2026))!.card!(n => n, false);
    expect(spec.rows).toEqual([['F Six', '6'], ['E Five', '5'], ['D Four', '4'], ['C Three', '3'], ['B Two', '2']]);
    expect(problems(planCard(spec, measure))).toEqual([]);
  });
  it('says "1 time", leaves out the list for one person, and fits the longest search', () => {
    const one = [msg('Asha', 'ekdum zabardast', new Date(2026, 0, 2)), msg('Asha', 'theek', new Date(2026, 0, 3))];
    const spec = huntCard('zabardast', countTerm(one, 'zabardast')!, analyze(one, 2026))!.card!(n => n, false);
    expect(spec.big).toBe('1\u00a0time');
    expect(spec.rows).toBeUndefined();
    const long = 'kal milte hai pakka, sab aa jao jaldi se';
    expect(graphemes(long).length).toBe(MAX_TERM);
    const whole = huntCard(long, { rows: NAMES.map((n, i): [string, number] => [n, 9 - i]), total: 30 }, a)!.card!(n => n, false);
    expect(whole.kicker).toBe(`“${long}” came up`);
    expect(problems(planCard(whole, measure))).toEqual([]);
  });
  it('gets a caption made only from what is on the image', () => {
    const hidden = huntCard('chai', countTerm(messages, 'chai')!, a)!.card!(n => maskName(n, true), true);
    const caption = captionFor('hunt', hidden);
    expect(caption).toContain('“chai” came up');
    for (const n of NAMES) expect(caption).not.toContain(n.split(' ')[0]);
  });
});

describe('sharing the score of Who said it?', () => {
  it('carries the score and nothing from the chat', () => {
    const card = quizCard(7, 10, '2026');
    expect(card.noNames).toBe(true);
    const spec = card.card!(n => n, false);
    expect(spec).toMatchObject({ title: 'ChatWrapped 2026', kicker: 'Who said it?', big: '7\u00a0/\u00a010', sub: ['guessed right'] });
    expect(spec.rows).toBeUndefined();
    expect(problems(planCard(spec, measure))).toEqual([]);
    expect(captionFor('quiz', spec)).toContain('7\u00a0/\u00a010');
  });
  it('says "All time" for the whole chat', () => {
    expect(quizCard(0, 3, 'All time').card!(n => n, false).title).toBe('ChatWrapped All time');
  });
});

describe('sharing one person\'s numbers', () => {
  const a = analyze(group(), 2026);
  const u = a.users.find(x => x.name === 'Tanvi Rao')!;
  it('carries that person\'s name and counts, no rank and no one else\'s name', () => {
    const spec = personCard(u, a).card!(n => n, false);
    expect(spec.kicker).toBe('Tanvi Rao');
    expect(spec.big).toBe(u.messages.toLocaleString('en-IN'));
    expect(spec.sub).toEqual(['messages']);
    expect(spec.rows?.map(r => r[0])).toEqual(['% of messages', 'Words / msg']);
    expect(spec.rows?.[0][1]).toBe(`${((u.messages / a.total) * 100).toFixed(1)}%`);
    const text = JSON.stringify(spec);
    expect(`${spec.kicker} ${spec.big} ${spec.sub}`).not.toMatch(/#| of 4/);
    for (const n of NAMES.filter(x => x !== u.name)) expect(text).not.toContain(n.split(' ')[0]);
    expect(problems(planCard(spec, measure))).toEqual([]);
  });
  it('turns the name into initials when names are hidden', () => {
    const spec = personCard(u, a).card!(n => maskName(n, true), true);
    expect(spec.kicker).toBe('T.R.');
    expect(JSON.stringify(spec)).not.toContain('Tanvi');
    expect(captionFor('person', spec)).not.toContain('Tanvi');
  });
  it('adds the top emoji when there is one, and leaves out the share of messages for a chat with one person', () => {
    const solo = [msg('Asha', 'note to self 😂', new Date(2026, 0, 2)), msg('Asha', 'buy milk 😂', new Date(2026, 0, 3))];
    const sa = analyze(solo, 2026);
    const spec = personCard(sa.users[0], sa).card!(n => n, false);
    expect(spec.big).toBe('2');
    expect(spec.rows?.map(r => r[0])).toEqual(['Words / msg', 'Top emoji']);
    expect(spec.rows?.[1][1]).toBe('😂');
  });
  it('fits the image for a very long name', () => {
    const long = group().map(m => (m.sender === 'Zoya Sheikh' ? { ...m, sender: 'Bartholomew Maximilian Featherstonehaugh (College)' } : m));
    const la = analyze(long, 2026);
    const spec = personCard(la.users.find(x => x.name.startsWith('Bartholomew'))!, la).card!(n => n, false);
    expect(problems(planCard(spec, measure))).toEqual([]);
  });
});

describe('the sheet on top', () => {
  it('is the one the Back button closes, the newest first', () => {
    const closed: string[] = [];
    expect(closeTopSheet()).toBe(false);
    const offA = pushSheet(() => { closed.push('a'); offA(); });
    const offB = pushSheet(() => { closed.push('b'); offB(); });
    expect(closeTopSheet()).toBe(true);
    expect(closeTopSheet()).toBe(true);
    expect(closed).toEqual(['b', 'a']);
    expect(closeTopSheet()).toBe(false);
  });
});
