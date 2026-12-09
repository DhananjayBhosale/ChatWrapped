import { describe, expect, it } from 'vitest';
import { chatNameFromFile, parseChatText } from '../utils/parser';
import { analyze, dayKey, defaultYear, formatDuration } from '../utils/analyze';
import { emojisIn, tokenize, isContentWord } from '../utils/text';
import { sampleChat } from '../utils/sample';

const NNBSP = ' ';
const LRM = '‎';

describe('reading exports', () => {
  it('reads an Android export with a 12 hour clock', () => {
    const r = parseChatText([
      `05/03/26, 10:30${NNBSP}pm - Messages and calls are end-to-end encrypted. Only people in this chat can read them.`,
      `05/03/26, 10:31${NNBSP}pm - Rohan: kal milte hai`,
      `05/03/26, 10:32${NNBSP}pm - Priya 💫: pakka?`,
      `and a second line`,
      `13/03/26, 9:05${NNBSP}am - Rohan: <Media omitted>`,
    ].join('\n'));
    expect(r.messages).toHaveLength(3);
    expect(r.dateOrder).toBe('DMY');
    expect(r.messages[0].date).toEqual(new Date(2026, 2, 5, 22, 31));
    expect(r.messages[1].content).toBe('pakka?\nand a second line');
    expect(r.messages[2]).toMatchObject({ kind: 'media', media: 'media' });
  });

  it('reads an iPhone export, skips group notices, names media', () => {
    const r = parseChatText([
      `[12/03/2026, 10:30:15 PM] College Gang: ${LRM}Messages and calls are end-to-end encrypted.`,
      `[12/03/2026, 10:30:20 PM] College Gang: ${LRM}Rohan added Priya`,
      `[12/03/2026, 10:31:00 PM] Rohan: ${LRM}image omitted`,
      `[12/03/2026, 10:31:05 PM] Priya: ${LRM}audio omitted`,
      `[12/03/2026, 10:31:09 PM] Priya: ${LRM}This message was deleted.`,
      `[12/04/2026, 9:00:00 AM] Rohan: good morning${LRM} <This message was edited>`,
      `[12/15/2026, 9:00:00 AM] Rohan: hi`,
    ].join('\n'));
    expect(r.dateOrder).toBe('MDY'); // 12/15 can only be month/day
    expect(r.messages.map(m => m.sender)).not.toContain('College Gang');
    expect(r.messages[0]).toMatchObject({ kind: 'media', media: 'photo' });
    expect(r.messages[1]).toMatchObject({ kind: 'media', media: 'voice' });
    expect(r.messages[2].kind).toBe('deleted');
    expect(r.messages[3]).toMatchObject({ kind: 'text', content: 'good morning', edited: true });
    expect(r.messages[3].date).toEqual(new Date(2026, 11, 4, 9, 0));
  });

  it('works out day/month from message order when every day is 12 or under', () => {
    // 01/02 then 03/02 then 05/02: day/month keeps time moving forward; month/day jumps back and forth.
    const lines = ['01/02/26, 10:00 - A: x', '03/02/26, 10:00 - B: y', '05/02/26, 10:00 - A: z', '02/03/26, 10:00 - B: w'];
    const r = parseChatText(lines.join('\n'));
    expect(r.dateOrder).toBe('DMY');
    expect(r.ambiguous).toBe(false);
  });

  it('says when it truly cannot tell', () => {
    const r = parseChatText('01/02/26, 10:00 - A: x\n01/02/26, 10:05 - B: y');
    expect(r.ambiguous).toBe(true);
    const forced = parseChatText('01/02/26, 10:00 - A: x', { dateOrder: 'MDY' });
    expect(forced.messages[0].date.getMonth()).toBe(0);
  });

  it('never rolls an impossible date into a later month', () => {
    const r = parseChatText('31/02/26, 10:00 - A: nope\n28/02/26, 10:00 - A: ok', { dateOrder: 'DMY' });
    expect(r.messages).toHaveLength(1);
  });

  it('reads 24 hour, dotted and year-first dates', () => {
    expect(parseChatText('24.12.25, 22:15 - Max: frohe').messages[0].date).toEqual(new Date(2025, 11, 24, 22, 15));
    expect(parseChatText('2026-01-07, 08:09 - Li: hi').messages[0].date).toEqual(new Date(2026, 0, 7, 8, 9));
  });

  it('skips Android notices that contain a colon', () => {
    const r = parseChatText('05/03/26, 10:30 - Rohan changed the subject from "a: b" to "c"\n05/03/26, 10:31 - Rohan: hi');
    expect(r.messages).toHaveLength(1);
  });

  it('only counts "null" as media when that is the whole message', () => {
    const r = parseChatText('05/03/26, 10:30 - A: the deal was annulled\n05/03/26, 10:31 - A: null');
    expect(r.messages[0].kind).toBe('text');
    expect(r.messages[1].kind).toBe('media');
  });

  it('takes the chat name from the file name', () => {
    expect(chatNameFromFile('WhatsApp Chat with College Gang.txt')).toBe('College Gang');
    expect(chatNameFromFile('WhatsApp Chat - Priya.zip')).toBe('Priya');
    expect(chatNameFromFile('_chat.txt')).toBeNull();
  });
});

describe('words and emojis', () => {
  it('counts ❤️ and keeps skin tones and families whole', () => {
    expect(emojisIn('miss you ❤️')).toEqual(['❤️']);
    expect(emojisIn('arre wah 👍🏽')).toEqual(['👍🏽']);
    expect(emojisIn('👨‍👩‍👧')).toHaveLength(1);
  });
  it('keeps Hindi words whole', () => {
    expect(tokenize('नहीं यार, सच में!')).toEqual(['नहीं', 'यार', 'सच', 'में']);
  });
  it('treats Hinglish filler as filler', () => {
    for (const w of ['hai', 'kya', 'nahi', 'toh', 'yaar']) expect(isContentWord(w)).toBe(false);
    expect(isContentWord('pizza')).toBe(true);
  });
});

describe('counting', () => {
  const chat = (lines: string[]) => parseChatText(lines.join('\n')).messages;

  it('files a 1:30 AM message under its own date', () => {
    const d = new Date(2026, 11, 5, 1, 30);
    expect(dayKey(d)).toBe('2026-12-05');
    const a = analyze(chat(['04/12/26, 23:50 - A: hi', '05/12/26, 01:30 - B: hello', '05/12/26, 01:31 - B: there']), 2026);
    expect(a.biggestDay?.date).toEqual(new Date(2026, 11, 5));
    expect(a.streak.days).toBe(2);
  });

  it('never shows a negative reply time and uses the middle value', () => {
    // An alternating chat: B always answers 2 minutes later.
    const alt: string[] = [];
    for (let i = 0; i < 25; i++) {
      const h = 9 + Math.floor(i / 6), m = (i % 6) * 10;
      alt.push(`10/01/26, ${h}:${String(m).padStart(2, '0')} - A: q`);
      alt.push(`10/01/26, ${h}:${String(m + 2).padStart(2, '0')} - B: a`);
    }
    const a = analyze(chat(alt), 2026);
    const b = a.users.find(u => u.name === 'B')!;
    expect(b.replyMedianSec).toBe(120);
    for (const u of a.users) if (u.replyMedianSec !== null) expect(u.replyMedianSec).toBeGreaterThan(0);
  });

  it('opens the year before when the newest year has only a few days', () => {
    const msgs = chat(['10/06/25, 10:00 - A: x', '20/11/25, 10:00 - B: y', '03/01/26, 10:00 - A: z']);
    expect(defaultYear(msgs)).toBe(2025);
    const later = chat(['10/06/25, 10:00 - A: x', '03/01/26, 10:00 - A: z', '20/03/26, 10:00 - B: y']);
    expect(defaultYear(later)).toBe(2026);
  });

  it('finds signature words that belong to one person', () => {
    const lines: string[] = [];
    for (let i = 0; i < 12; i++) {
      lines.push(`10/01/26, 10:${String(i).padStart(2, '0')} - A: haan bhai pizza khaate hai`);
      lines.push(`10/01/26, 11:${String(i).padStart(2, '0')} - B: kya scene hai cricket dekhna hai`);
    }
    const a = analyze(chat(lines), 2026);
    const A = a.users.find(u => u.name === 'A')!;
    const B = a.users.find(u => u.name === 'B')!;
    expect(A.signature).toContain('pizza');
    expect(A.signature).not.toContain('hai');
    expect(B.signature).toContain('cricket');
  });

  it('finds who left the other on read', () => {
    const a = analyze(chat([
      '01/01/26, 10:00 - A: hi', '03/01/26, 10:00 - B: sorry',
      '04/01/26, 10:00 - A: hi', '06/01/26, 10:00 - B: sorry',
      '07/01/26, 10:00 - A: hi', '09/01/26, 12:00 - B: sorry',
    ]), 2026);
    expect(a.ghost).toMatchObject({ name: 'B', other: 'A', count: 3 });
    expect(Math.round(a.ghost!.longestWaitHours)).toBe(50);
  });

  it('formats durations for people', () => {
    expect(formatDuration(40)).toBe('40 sec');
    expect(formatDuration(240)).toBe('4 min');
    expect(formatDuration(4800)).toBe('1 h 20 min');
  });

  it('handles the full sample chat without odd numbers', () => {
    const msgs = parseChatText(sampleChat()).messages;
    expect(msgs.length).toBeGreaterThan(3000);
    const a = analyze(msgs, defaultYear(msgs));
    expect(a.users).toHaveLength(2);
    expect(a.topEmojis.map(e => e.key)).toContain('❤️');
    expect(a.users.every(u => u.replyMedianSec === null || u.replyMedianSec > 0)).toBe(true);
    expect(a.silence === null || a.silence.hours < 24 * 20).toBe(true);
    for (const u of a.users) for (const w of u.signature) expect(isContentWord(w)).toBe(true);
  });
});

describe('signature words', () => {
  it('never counts a laugh as a word', () => {
    for (const w of ['hahahaha', 'hehehe', 'lol', 'lmaooo', 'hmmm']) expect(isContentWord(w)).toBe(false);
  });
});

describe('names', () => {
  it('does not treat people’s names as signature words or phrases', () => {
    const lines: string[] = [];
    for (let i = 0; i < 15; i++) {
      lines.push(`10/01/26, 10:${String(i).padStart(2, '0')} - Kabir: @Rohan reply kar yaar cricket`);
      lines.push(`10/01/26, 11:${String(i).padStart(2, '0')} - Rohan: haan pizza`);
    }
    const a = analyze(parseChatText(lines.join('\n')).messages, 2026);
    const k = a.users.find(u => u.name === 'Kabir')!;
    expect(k.signature).not.toContain('rohan');
    expect(a.topPhrase?.phrase ?? '').not.toContain('rohan');
  });
});
