// Reviewer's tests for PR #2. Everything in this file PASSES on 6ffc80d and pins down
// behaviour the implementer must not break. Known bugs live in review-bugs.test.ts.
//
// Run in several time zones (dates are built with local getters, so the file is zone-proof).
// CW_TZ is used instead of TZ because Git Bash on Windows drops TZ values that contain a slash:
//   npx vitest run
//   CW_TZ=America/New_York npx vitest run
//   CW_TZ=America/Santiago npx vitest run     (clocks change at midnight there)

import { describe, expect, it } from 'vitest';
import { detectDateOrder, mediaKind, parseChatText } from '../utils/parser';
import { analyze, dayKey, defaultYear } from '../utils/analyze';
import { emojiKey, emojisIn, isContentWord, tokenize } from '../utils/text';
import { maskName } from '../utils/card';

// No @types/node in this project, so reach Node's process through globalThis (keeps `tsc` clean).
const ENV: Record<string, string | undefined> = (globalThis as any).process?.env ?? {};
if (ENV.CW_TZ) ENV.TZ = ENV.CW_TZ;

const NNBSP = ' ';
const LRM = '‎';
const at = (y: number, mo: number, d: number, h = 0, mi = 0, s = 0) => new Date(y, mo - 1, d, h, mi, s);
const one = (line: string) => parseChatText(line).messages[0];

describe('export formats', () => {
  it('runs in the requested time zone', () => {
    // 2:30 AM on 9 Mar 2025 does not exist in New York, so the clock reads 3:30 there. Proves the switch took.
    if (ENV.CW_TZ === 'America/New_York') expect(new Date(2025, 2, 9, 2, 30).getHours()).toBe(3);
    if (ENV.CW_TZ === 'UTC') expect(new Date(2025, 0, 1).getTimezoneOffset()).toBe(0);
  });

  const cases: [string, string, Date][] = [
    ['Android, day first, 12h lower case', '25/12/25, 9:05 pm - Asha: hi', at(2025, 12, 25, 21, 5)],
    ['Android, day first, 12h with narrow space', `25/12/25, 9:05${NNBSP}pm - Asha: hi`, at(2025, 12, 25, 21, 5)],
    ['Android, day first, 24h, 4 digit year', '25/12/2025, 21:05 - Asha: hi', at(2025, 12, 25, 21, 5)],
    ['Android, US month first', `12/25/25, 9:05${NNBSP}PM - Asha: hi`, at(2025, 12, 25, 21, 5)],
    ['Android, German dots', '25.12.25, 21:05 - Asha: hi', at(2025, 12, 25, 21, 5)],
    ['Android, dashes', '25-12-2025, 21:05 - Asha: hi', at(2025, 12, 25, 21, 5)],
    ['Android, year first', '2025-12-25, 21:05 - Asha: hi', at(2025, 12, 25, 21, 5)],
    ['Android, Spanish a. m./p. m.', '25/12/25, 9:05 p. m. - Asha: hola', at(2025, 12, 25, 21, 5)],
    ['iPhone, 12h with seconds', `[25/12/25, 9:05:07${NNBSP}PM] Asha: hi`, at(2025, 12, 25, 21, 5, 7)],
    ['iPhone, 24h with seconds', '[25/12/2025, 21:05:07] Asha: hi', at(2025, 12, 25, 21, 5, 7)],
    ['iPhone, line starts with an invisible mark', `${LRM}[25/12/25, 9:05:07 PM] Asha: hi`, at(2025, 12, 25, 21, 5, 7)],
    ['iPhone, US month first', '[12/25/25, 9:05:07 PM] Asha: hi', at(2025, 12, 25, 21, 5, 7)],
  ];
  for (const [name, line, want] of cases) {
    it(name, () => {
      const m = one(line);
      expect(m).toBeTruthy();
      expect(m.sender).toBe('Asha');
      expect(m.content).toBe(line.endsWith('hola') ? 'hola' : 'hi');
      expect(m.date).toEqual(want);
    });
  }

  it('reads Windows line endings and a byte-order mark', () => {
    const r = parseChatText('﻿25/12/25, 9:05 pm - Asha: hi\r\n25/12/25, 9:06 pm - Ravi: yo\r\n');
    expect(r.messages.map(m => m.content)).toEqual(['hi', 'yo']);
  });

  it('keeps a phone number as the sender and strips the "~" WhatsApp adds to unsaved names', () => {
    const r = parseChatText('25/12/25, 9:05 pm - +91 98765 43210: hi\n25/12/25, 9:06 pm - ~ Ravi K: yo');
    expect(r.messages.map(m => m.sender)).toEqual(['+91 98765 43210', 'Ravi K']);
  });
});

describe('12 hour clock and midnight', () => {
  it('reads 12 am as midnight and 12 pm as noon', () => {
    expect(one('25/12/25, 12:05 am - A: x').date.getHours()).toBe(0);
    expect(one('25/12/25, 12:05 pm - A: x').date.getHours()).toBe(12);
    expect(one('25/12/25, 11:59 pm - A: x').date.getHours()).toBe(23);
    expect(one('25/12/25, 1:00 am - A: x').date.getHours()).toBe(1);
  });

  it('puts 11:59 pm and 12:01 am on different days, and counts both in the streak', () => {
    const r = parseChatText(['30/12/25, 11:59 pm - A: night', '31/12/25, 12:01 am - B: still up', '01/01/26, 12:10 am - A: happy new year'].join('\n'));
    expect(r.messages.map(m => dayKey(m.date))).toEqual(['2025-12-30', '2025-12-31', '2026-01-01']);
    const a = analyze(r.messages, null);
    expect(a.streak.days).toBe(3);
    expect(a.activeDays).toBe(3);
    expect(a.hourly[0]).toBe(2);
    expect(a.hourly[23]).toBe(1);
  });

  it('keeps a 12:10 am message on 1 Jan in the new year, not the old one', () => {
    const r = parseChatText(['31/12/25, 11:50 pm - A: almost', '01/01/26, 12:10 am - B: happy new year'].join('\n'));
    expect(analyze(r.messages, 2025).total).toBe(1);
    expect(analyze(r.messages, 2026).total).toBe(1);
  });

  it('does not lose a message whose clock time does not exist (clocks go forward)', () => {
    // 2:30 AM on 9 Mar 2025 does not exist in New York; 12:30 AM on 7 Sep 2025 does not exist in Santiago.
    // In India every time exists. In any zone both messages must survive, on the date written.
    const r = parseChatText(['09/03/25, 2:30 am - A: x', '07/09/25, 12:30 am - B: y'].join('\n'));
    expect(r.messages).toHaveLength(2);
    expect(dayKey(r.messages[0].date)).toBe('2025-03-09');
    expect(dayKey(r.messages[1].date)).toBe('2025-09-07');
  });
});

describe('day/month or month/day', () => {
  it('picks day first when any day is above 12', () => {
    const r = parseChatText('05/01/25, 10:00 - A: x\n13/01/25, 10:00 - B: y');
    expect([r.dateOrder, r.ambiguous]).toEqual(['DMY', false]);
    expect(r.messages[1].date).toEqual(at(2025, 1, 13, 10));
  });

  it('picks month first when any second number is above 12', () => {
    const r = parseChatText('1/5/25, 10:00 AM - A: x\n1/13/25, 10:00 AM - B: y');
    expect([r.dateOrder, r.ambiguous]).toEqual(['MDY', false]);
    expect(r.messages[0].date).toEqual(at(2025, 1, 5, 10));
  });

  it('uses message order when every number is 12 or under (US phone, 10 Jan to 2 Feb read wrongly goes backwards)', () => {
    const r = parseChatText(['1/10/25, 10:00 AM - A: x', '1/11/25, 10:00 AM - B: y', '1/12/25, 10:00 AM - A: z', '2/1/25, 10:00 AM - B: w', '2/2/25, 10:00 AM - A: v'].join('\n'));
    expect([r.dateOrder, r.ambiguous]).toEqual(['MDY', false]);
  });

  it('asks when both readings keep the messages in order', () => {
    // 5, 6, 7 January (day first) is also 1 May, 1 June, 1 July (month first).
    const r = parseChatText(['05/01/25, 10:00 - A: x', '06/01/25, 10:00 - B: y', '07/01/25, 10:00 - A: z'].join('\n'));
    expect(r.ambiguous).toBe(true);
    expect(r.dateOrder).toBe('DMY'); // shown first; the app then asks
  });

  it('does not ask when the two readings are the same day (03/03)', () => {
    const r = parseChatText('03/03/25, 10:00 - A: x\n03/03/25, 10:05 - B: y');
    expect(r.ambiguous).toBe(false);
  });

  it('honours the answer to the question', () => {
    const text = '05/01/25, 10:00 - A: x\n06/01/25, 10:00 - B: y';
    expect(parseChatText(text, { dateOrder: 'MDY' }).messages[0].date).toEqual(at(2025, 5, 1, 10));
    expect(parseChatText(text, { dateOrder: 'DMY' }).messages[0].date).toEqual(at(2025, 1, 5, 10));
    expect(parseChatText(text, { dateOrder: 'MDY' }).ambiguous).toBe(false);
  });

  it('detectDateOrder on an empty chat does not throw', () => {
    expect(detectDateOrder([])).toEqual({ order: 'DMY', ambiguous: false });
  });
});

describe('multi-line messages', () => {
  it('joins continuation lines, including blank-looking and emoji-only ones', () => {
    const r = parseChatText(['25/12/25, 9:05 pm - Asha: line one', 'line two', '😂😂', '- a dash line', '25/12/25, 9:06 pm - Ravi: ok'].join('\n'));
    expect(r.messages).toHaveLength(2);
    expect(r.messages[0].content).toBe('line one\nline two\n😂😂\n- a dash line');
    expect(analyze(r.messages, null).users.find(u => u.name === 'Asha')!.words).toBe(7);
  });

  it('does not glue lines that follow a notice onto the previous message', () => {
    const r = parseChatText(['25/12/25, 9:05 pm - Asha: hi', '25/12/25, 9:06 pm - Asha changed the group description', 'New description text', '25/12/25, 9:07 pm - Ravi: ok'].join('\n'));
    expect(r.messages.map(m => m.content)).toEqual(['hi', 'ok']);
  });
});

describe('notices are not messages', () => {
  const notices = [
    'Messages and calls are end-to-end encrypted. No one outside of this chat, not even WhatsApp, can read or listen to them. Tap to learn more.',
    'Asha created group "Goa Trip"',
    'Asha added Ravi',
    'Ravi left',
    'Asha removed Ravi',
    'Ravi joined using this group\'s invite link',
    'Asha changed the subject from "Goa" to "Goa: final plan"',
    'Asha changed this group\'s icon',
    'Asha changed the group description',
    'Your security code with Ravi changed. Tap to learn more.',
    'Ravi changed their phone number to a new number. Tap to message or add the new number.',
    'Asha pinned a message',
    'Asha turned on disappearing messages. New messages will disappear from this chat 7 days after they\'re sent.',
    'You\'re now an admin',
  ];
  for (const n of notices) {
    it(`Android: ${n.slice(0, 50)}`, () => {
      const r = parseChatText(`25/12/25, 9:05 pm - ${n}\n25/12/25, 9:06 pm - Ravi: ok`);
      expect(r.messages.map(m => m.sender)).toEqual(['Ravi']);
    });
  }
  it('iPhone notices written under the group name or a person', () => {
    const r = parseChatText([
      `[25/12/25, 9:05:00 PM] Goa Trip: ${LRM}Messages and calls are end-to-end encrypted. No one outside of this chat can read them.`,
      `[25/12/25, 9:05:01 PM] Goa Trip: ${LRM}Asha created this group`,
      `[25/12/25, 9:05:02 PM] Asha: ${LRM}Asha changed the group name to “Goa: final plan”`,
      `[25/12/25, 9:05:03 PM] ${LRM}Ravi: ${LRM}Missed voice call`,
      `[25/12/25, 9:06:00 PM] Ravi: ok`,
    ].join('\n'));
    expect(r.messages.map(m => [m.sender, m.content])).toEqual([['Ravi', 'ok']]);
  });
});

describe('deleted, edited and media', () => {
  it('marks deleted messages and keeps them out of the words', () => {
    const r = parseChatText([
      '25/12/25, 9:05 pm - Asha: This message was deleted',
      '25/12/25, 9:06 pm - Ravi: You deleted this message',
      `[25/12/25, 9:07:00 PM] Asha: ${LRM}This message was deleted.`,
      `[25/12/25, 9:08:00 PM] Ravi: ${LRM}You deleted this message.`,
      '25/12/25, 9:09 pm - Asha: Waiting for this message',
    ].join('\n'));
    expect(r.messages.map(m => m.kind)).toEqual(['deleted', 'deleted', 'deleted', 'deleted', 'deleted']);
    const a = analyze(r.messages, null);
    expect(a.total).toBe(5);
    expect(a.users.reduce((s, u) => s + u.words, 0)).toBe(0);
  });

  it('strips the edited tag on both phones and remembers it', () => {
    const a = one('25/12/25, 9:05 pm - Asha: see you at 8 <This message was edited>');
    const i = one(`[25/12/25, 9:05:00 PM] Asha: see you at 8 ${LRM}<This message was edited>`);
    for (const m of [a, i]) expect(m).toMatchObject({ kind: 'text', content: 'see you at 8', edited: true });
    expect(one('25/12/25, 9:05 pm - Asha: plain').edited).toBeUndefined();
  });

  const media: [string, string][] = [
    ['<Media omitted>', 'media'],
    ['image omitted', 'photo'], ['video omitted', 'video'], ['audio omitted', 'voice'], ['sticker omitted', 'sticker'],
    ['GIF omitted', 'gif'], ['document omitted', 'document'], ['Contact card omitted', 'contact'],
    ['Report.pdf • 3 pages document omitted', 'document'],
    ['<attached: 00000012-PHOTO-2025-12-25-21-05-07.jpg>', 'photo'],
    ['<attached: 00000013-AUDIO-2025-12-25-21-05-07.opus>', 'voice'],
    ['IMG-20251225-WA0001.jpg (file attached)', 'photo'],
    ['VID-20251225-WA0002.mp4 (file attached)', 'video'],
    ['PTT-20251225-WA0003.opus (file attached)', 'voice'],
    ['STK-20251225-WA0004.webp (file attached)', 'sticker'],
    ['location: https://maps.google.com/?q=18.52,73.85', 'location'],
    ['live location shared', 'location'],
  ];
  for (const [text, kind] of media) it(`media: ${text}`, () => expect(mediaKind(text)).toBe(kind));

  it('reads iPhone media lines (invisible mark first) as media, not words', () => {
    const r = parseChatText([`[25/12/25, 9:05:00 PM] Asha: ${LRM}image omitted`, `[25/12/25, 9:05:10 PM] Asha: ${LRM}<attached: 00000012-PHOTO-2025-12-25-21-05-07.jpg>`, `[25/12/25, 9:05:20 PM] Ravi: ${LRM}sticker omitted`].join('\n'));
    expect(r.messages.map(m => [m.kind, m.media])).toEqual([['media', 'photo'], ['media', 'photo'], ['media', 'sticker']]);
    expect(analyze(r.messages, null).mediaTotal).toBe(3);
  });

  it('ordinary sentences are not media', () => {
    for (const t of ['null pointer again', 'send the image', 'omitted', 'the file is attached below']) expect(mediaKind(t)).toBeNull();
  });
});

describe('emoji', () => {
  it('keeps joined (ZWJ) emojis whole', () => {
    for (const e of ['👨‍👩‍👧‍👦', '🏳️‍🌈', '👩🏽‍💻', '❤️‍🔥', '🧑‍🤝‍🧑', '😮‍💨']) expect(emojisIn(`a ${e} b`)).toEqual([e]);
  });
  it('counts ❤ and ❤️ as one emoji and shows the coloured form', () => {
    const r = parseChatText(['25/12/25, 9:05 pm - A: ❤️', '25/12/25, 9:06 pm - B: ❤', '25/12/25, 9:07 pm - A: ❤️❤️'].join('\n'));
    const a = analyze(r.messages, null);
    expect(a.topEmojis).toEqual([{ key: '❤️', n: 4 }]);
    expect(emojiKey('❤️')).toBe(emojiKey('❤'));
  });
  it('counts each emoji in a run and keeps skin tones apart', () => {
    expect(emojisIn('😂😂😂')).toHaveLength(3);
    expect(emojisIn('👍🏽👍')).toEqual(['👍🏽', '👍']);
  });
  it('does not count digits, # or * as emoji', () => {
    expect(emojisIn('call me at 9 #plan *bold*')).toEqual([]);
  });
});

describe('Hindi and Marathi in Devanagari', () => {
  it('keeps words whole, with their vowel signs', () => {
    expect(tokenize('नहीं यार, क्या कर रही है?')).toEqual(['नहीं', 'यार', 'क्या', 'कर', 'रही', 'है']);
    expect(tokenize('मी उद्या पुण्याला येतोय!')).toEqual(['मी', 'उद्या', 'पुण्याला', 'येतोय']);
  });
  it('counts Devanagari words and reads Devanagari names', () => {
    const r = parseChatText(['25/12/25, 9:05 pm - आशा: उद्या भेटू या 😂', '25/12/25, 9:06 pm - रवी: चालेल'].join('\n'));
    expect(r.messages.map(m => m.sender)).toEqual(['आशा', 'रवी']);
    const a = analyze(r.messages, null);
    expect(a.users.find(u => u.name === 'आशा')!.words).toBe(3);
    expect(a.topEmojis[0].key).toBe('😂');
  });
  it('treats Hindi filler as filler but keeps real words', () => {
    expect(isContentWord('नहीं')).toBe(false);
    expect(isContentWord('पिज़्ज़ा')).toBe(true);
  });
  it('makes initials from Devanagari names and hides phone numbers', () => {
    expect(maskName('प्रिया शर्मा', true)).toBe('प.श.');
    expect(maskName('Priya Sharma', true)).toBe('P.S.');
    expect(maskName('+91 98765 43210', true)).toBe('Someone');
    expect(maskName('+91 98765 43210', false)).toBe('•••• 3210');
    expect(maskName('Priya Sharma', false)).toBe('Priya Sharma');
  });
});

describe('counting', () => {
  const chat = (lines: string[]) => parseChatText(lines.join('\n')).messages;

  it('never loses or invents a message: total = text + media + deleted', () => {
    const msgs = chat(['01/03/25, 9:00 am - A: hi', '01/03/25, 9:01 am - B: <Media omitted>', '01/03/25, 9:02 am - A: This message was deleted', '01/03/25, 9:03 am - B: ok\nmore']);
    const a = analyze(msgs, null);
    expect(a.total).toBe(4);
    expect(a.users.reduce((s, u) => s + u.messages, 0)).toBe(4);
    expect(a.users.reduce((s, u) => s + u.textMessages, 0)).toBe(2);
    expect(a.mediaTotal).toBe(1);
    expect(a.hourly.reduce((s, n) => s + n, 0)).toBe(4);
    expect(a.weekday.reduce((s, n) => s + n, 0)).toBe(4);
  });

  it('a year view only holds that year, and year totals add up', () => {
    const msgs = chat(['31/12/24, 11:00 pm - A: old', '01/01/25, 9:00 am - B: new', '15/06/25, 9:00 am - A: mid', '02/01/26, 9:00 am - B: next']);
    expect(analyze(msgs, 2025).total).toBe(2);
    expect(analyze(msgs, null).yearTotals).toEqual({ 2024: 1, 2025: 2, 2026: 1 });
    expect(analyze(msgs, null).yearOptions).toEqual([2026, 2025, 2024]);
  });

  it('opens on the newest year unless it has only just begun', () => {
    expect(defaultYear(chat(['01/03/25, 9:00 am - A: a', '01/06/25, 9:00 am - B: b']))).toBe(2025);
    expect(defaultYear(chat(['01/03/25, 9:00 am - A: a', '03/01/26, 9:00 am - B: b']))).toBe(2025);
    expect(defaultYear(chat(['01/03/25, 9:00 am - A: a', '03/01/26, 9:00 am - B: b', '20/02/26, 9:00 am - A: c']))).toBe(2026);
  });

  it('a chat with one person, or one message, does not crash', () => {
    const a = analyze(chat(['01/03/25, 9:00 am - A: hi']), null);
    expect(a.total).toBe(1);
    expect(a.isGroup).toBe(false);
    expect(a.ghost).toBeNull();
    expect(a.personality.title).toBeTruthy();
    expect(() => analyze([], null)).not.toThrow();
  });

  it('three or more senders make it a group', () => {
    const a = analyze(chat(['01/03/25, 9:00 am - A: hi', '01/03/25, 9:01 am - B: hi', '01/03/25, 9:02 am - C: hi']), null);
    expect(a.isGroup).toBe(true);
  });
});
