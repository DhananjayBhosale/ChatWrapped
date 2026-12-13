// The start menu's tools: Who said it?, Word Hunter's extra lines, the Everyone table and the pastel slides.
import { describe, expect, it } from 'vitest';
import { quizRounds, quizable } from '../utils/quiz';
import { countTerm } from '../utils/search';
import { analyze } from '../utils/analyze';
import { METRICS, metric, sortUsers, showValue } from '../components/menu/metrics';
import { PASTELS, SLIDE_INK } from '../components/story/bits';
import { buildSlides } from '../components/story/slides';
import type { Message } from '../types';

const at = (d: string) => new Date(d);
const msg = (sender: string, content: string, date: string, kind: Message['kind'] = 'text'): Message => ({ sender, content, date: at(date), kind });

// A made-up work group: four people, some short replies, a link and a media message.
const group: Message[] = [];
const names = ['Asha', 'Rohan', 'Zoya', 'Dev'];
for (let i = 0; i < 80; i++) {
  const who = names[i % 4];
  const day = String(1 + (i % 28)).padStart(2, '0');
  const month = i < 40 ? '10' : '11';
  group.push(msg(who, `update number ${i} from ${who} ok`, `2025-${month}-${day}T${String(9 + (i % 10)).padStart(2, '0')}:00:00`));
}
group.push(msg('Asha', 'ok', '2025-11-29T10:00:00'));
group.push(msg('Rohan', 'see https://example.com for the doc', '2025-11-29T10:01:00'));
group.push(msg('Zoya', '', '2025-11-29T10:02:00', 'media'));

// A seeded random source, so the tests are the same every run.
const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

describe('Quick replies', () => {
  const conversation = (allQuick: boolean) => {
    let time = new Date(2025, 0, 1, 12).getTime();
    return Array.from({ length: 61 }, (_, i) => {
      const sender = ['A', 'B', 'C'][i % 3];
      time += allQuick || sender === 'B' ? 90_000 : 180_000;
      return msg(sender, 'ok', new Date(time).toISOString());
    });
  };

  it('does not let one fast sender stand for all three', () => {
    const a = analyze(conversation(false), null);
    expect(a.users.find(u => u.name === 'B')?.replyMedianSec).toBe(90);
    expect(a.personality.title).not.toBe('Quick replies');
  });

  it('counts replies across the chat, including the 90-second boundary', () => {
    const p = analyze(conversation(true), null).personality;
    expect(p.title).toBe('Quick replies');
    expect(p.line).toBe('60 of 60 replies came within 90 seconds.');
  });
});

describe('Who said it?', () => {
  it('only asks about a few words of plain text: no media, no links, no one-word replies', () => {
    expect(quizable(msg('A', 'ok', '2025-01-01'))).toBe(false);
    expect(quizable(msg('A', 'see https://example.com now', '2025-01-01'))).toBe(false);
    expect(quizable(msg('A', '', '2025-01-01', 'media'))).toBe(false);
    expect(quizable(msg('A', 'This message was deleted', '2025-01-01'))).toBe(false);
    expect(quizable(msg('A', 'can we meet at five', '2025-01-01'))).toBe(true);
  });
  it('gives up to ten rounds, each with the real sender among at most four names, and never repeats a message', () => {
    const rounds = quizRounds(group, 10, seeded(3));
    expect(rounds).toHaveLength(10);
    expect(new Set(rounds.map(r => r.text + r.at)).size).toBe(10);
    for (const r of rounds) {
      expect(r.options).toContain(r.sender);
      expect(r.options.length).toBeGreaterThanOrEqual(2);
      expect(r.options.length).toBeLessThanOrEqual(4);
      expect(new Set(r.options).size).toBe(r.options.length);
      expect(quizable(msg(r.sender, r.text, '2025-01-01'))).toBe(true);
    }
  });
  it('has nothing to ask when only one person wrote', () => {
    expect(quizRounds(group.filter(m => m.sender === 'Asha'), 10, seeded(1))).toEqual([]);
  });
});

describe('Word Hunter extras', () => {
  it('says who said it first and counts it per month, with empty months kept', () => {
    const r = countTerm(group, 'ok')!;
    expect(r.total).toBe(81);
    expect(r.first?.name).toBe('Asha');
    expect(r.months?.map(([k]) => k)).toEqual(['2025-10', '2025-11']);
    expect(r.months?.reduce((s, [, n]) => s + n, 0)).toBe(81);
    const gap = countTerm([msg('A', 'hello there', '2025-01-05'), msg('B', 'hello again', '2025-03-05')], 'hello')!;
    expect(gap.months).toEqual([['2025-01', 1], ['2025-02', 0], ['2025-03', 1]]);
  });
  it('gives no months when nobody said it', () => {
    expect(countTerm(group, 'zebra')).toEqual({ rows: [], total: 0 });
  });
});

describe('Everyone table', () => {
  const a = analyze(group, null);
  it('sorts by any column; a missing value goes last whichever way it is sorted', () => {
    const byMsgs = sortUsers(a, metric('messages'), 'desc').map(u => u.messages);
    expect(byMsgs).toEqual([...byMsgs].sort((x, y) => y - x));
    const reply = metric('reply');
    for (const dir of ['asc', 'desc'] as const) {
      const vals = sortUsers(a, reply, dir).map(u => reply.value(u, a));
      const firstNull = vals.indexOf(null);
      if (firstNull >= 0) expect(vals.slice(firstNull).every(v => v === null)).toBe(true);
    }
  });
  it('shares add up to 100%', () => {
    const share = metric('share');
    const sum = a.users.reduce((s, u) => s + (share.value(u, a) ?? 0), 0);
    expect(Math.round(sum)).toBe(100);
    expect(showValue(share, a.users[0], a)).toMatch(/^\d+\.\d%$/);
  });
  it('labels say what was counted, never what kind of person someone is', () => {
    const banned = /meme|ghost|lazy|owl|bird|silent|gossip|love|queen|king|spam/i;
    for (const m of METRICS) expect(m.label).not.toMatch(banned);
  });
});

describe('pastel slides', () => {
  it('every slide on screen is a pastel with ink text, and no two in a row share a colour', () => {
    const a = analyze(group, 2025);
    const slides = buildSlides({ a, chatName: 'Project Team', yearLabel: '2025', isSample: false, badge: null, end: null });
    for (const s of slides) {
      expect(PASTELS).toContain(s.bg);
      expect(s.ink).toBe(SLIDE_INK);
    }
    for (let i = 1; i < slides.length; i++) expect(slides[i].bg).not.toBe(slides[i - 1].bg);
  });
  it('every share image is the same pastel block as its slide, with the same shapes', () => {
    const a = analyze(group, 2025);
    const slides = buildSlides({ a, chatName: 'Project Team', yearLabel: '2025', isSample: false, badge: null, end: null });
    const shared = slides.filter(s => s.card);
    expect(shared.length).toBeGreaterThan(5);
    for (const s of shared) {
      const c = s.card!(n => n, false);
      expect(c.bg).toBe(s.bg);
      expect(c.ink).toBe(SLIDE_INK);
      expect(c.shapes).toEqual(s.shapes);
    }
  });
  it('awards, what stands out and every share image say what was counted, never what kind of person or chat it is', () => {
    const banned = /meme|ghost|owl|ullu|bird|gang|club|philosoph|essayist|duo\b|fingers|we are|you two are/i;
    for (const msgs of [group]) {
      const a = analyze(msgs, 2025);
      for (const w of a.awards) expect(w.title).not.toMatch(banned);
      expect(a.personality.title).not.toMatch(banned);
      const slides = buildSlides({ a, chatName: 'Project Team', yearLabel: '2025', isSample: false, badge: null, end: null });
      for (const s of slides.filter(x => x.card)) {
        const c = s.card!(n => n, false);
        expect([c.kicker, c.big, ...(c.sub ?? []), ...(c.rows ?? []).map(r => r[0])].join(' | ')).not.toMatch(banned);
      }
    }
  });
});
