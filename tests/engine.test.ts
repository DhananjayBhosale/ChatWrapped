// M3 and S10: the counting and Word Hunter run inside the worker through ChatEngine.
import { describe, expect, it } from 'vitest';
import { parseChatText } from '../utils/parser';
import { analyze } from '../utils/analyze';
import { ChatEngine } from '../utils/engine';
import { countTerm, termPattern } from '../utils/search';

const chat = parseChatText([
  '31/12/24, 11:00 pm - Asha: hi this is it',
  '01/01/25, 9:00 am - Ravi: hi hi 😂😂',
  '01/01/25, 9:01 am - Asha: thank you, THANK YOU',
  '02/01/25, 9:00 am - Ravi: <Media omitted>',
  '02/01/25, 9:05 am - Asha: hi-hi! this',
].join('\n')).messages;

describe('ChatEngine', () => {
  it('gives the same numbers as analyze(), without the messages attached', () => {
    const e = new ChatEngine(chat);
    for (const y of [null, 2024, 2025]) {
      const a = e.analysis(y);
      expect(a).toEqual(analyze(chat, y));
      expect('messages' in a).toBe(false);
    }
  });
  it('keeps each year once counted', () => {
    const e = new ChatEngine(chat);
    expect(e.analysis(2025)).toBe(e.analysis(2025));
  });
  it('tells the page who is in the chat, which year to open and a date for the day/month question', () => {
    const m = new ChatEngine(chat).meta();
    expect(m.senders).toEqual(['Asha', 'Ravi']);
    expect(m.defaultYear).toBe(2024); // 2025 has only two days so far, so the story opens on 2024
    expect(new Date(m.askSample!).getDate()).toBe(31);
  });
  it('searches only the chosen year', () => {
    const e = new ChatEngine(chat);
    expect(e.search('hi', 2025)?.rows).toEqual([['Ravi', 2], ['Asha', 2]]);
    expect(e.search('hi', null)?.total).toBe(5);
  });
});

describe('Word Hunter matching', () => {
  it('matches whole words only, any case, and counts every use', () => {
    expect(countTerm(chat, 'hi')?.total).toBe(5); // not "this"
    expect(countTerm(chat, 'thank you')?.rows).toEqual([['Asha', 2]]);
    expect(countTerm(chat, '😂')?.rows).toEqual([['Ravi', 2]]);
  });
  it('does not use look-behind (Safari before 16.4 throws on it)', () => {
    expect(termPattern('hi')!.source).not.toMatch(/\(\?<[!=]/);
  });
  it('ignores an empty search and searches symbols literally', () => {
    expect(countTerm(chat, '   ')).toBeNull();
    expect(countTerm(chat, 'hi-hi!')?.total).toBe(1);
  });
});
