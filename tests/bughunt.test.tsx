// Bugs found in the 2.0.0 bug hunt. Synthetic chats only.
import { describe, expect, it } from 'vitest';
import { parseChatText } from '../utils/parser';
import { backButton } from '../utils/back';
import { analyze } from '../utils/analyze';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildSlides } from '../components/story/slides';

const RLM = '‏';

describe('Arabic-phone exports', () => {
  const hm = (text: string) => parseChatText(text).messages.map(m => [m.sender, m.date.getDate(), m.date.getMonth() + 1, m.date.getHours(), m.date.getMinutes(), m.content]);
  it('reads Android lines with Arabic digits, the Arabic comma and direction marks in the date', () => {
    expect(hm([
      `١٢${RLM}/٣${RLM}/٢٠٢٦، ١٠:٣٠ م - أحمد: مرحبا`,
      `١٣${RLM}/٣${RLM}/٢٠٢٦، ٩:٠٥ ص - سارة: أهلا ١٢٣`,
    ].join('\n'))).toEqual([['أحمد', 12, 3, 22, 30, 'مرحبا'], ['سارة', 13, 3, 9, 5, 'أهلا ١٢٣']]);
  });
  it('reads iPhone lines in brackets, and a mark after the AM/PM word', () => {
    expect(hm(`[١٢${RLM}/٣${RLM}/٢٠٢٦، ١٠:٣٠:١٥ م${RLM}] أحمد: مرحبا`)).toEqual([['أحمد', 12, 3, 22, 30, 'مرحبا']]);
  });
  it('reads the Arabic comma with ordinary digits', () => {
    expect(hm('25/12/2025، 10:30 م - أحمد: hi')).toEqual([['أحمد', 25, 12, 22, 30, 'hi']]);
  });
});

describe('Thai-phone exports', () => {
  it('turns a Buddhist-calendar year (2569) into the usual one (2026)', () => {
    const r = parseChatText('12/3/2569 22:30 - Somchai: hi\n13/3/2569 08:05 - Nok: yo');
    expect(r.messages.map(m => [m.date.getFullYear(), m.date.getMonth() + 1, m.date.getDate()])).toEqual([[2026, 3, 12], [2026, 3, 13]]);
  });
});

describe('the phone Back button on the story', () => {
  const fake = () => {
    const entries = ['/']; let at = 0;
    const h = {
      pushState: () => { entries.splice(at + 1); entries.push('story'); at++; },
      back: () => { if (at > 0) { at--; b.popped(); } },
    };
    let backs = 0;
    const b = backButton(h, () => { backs++; });
    return { b, h, depth: () => at, backs: () => backs, pressBack: () => h.back() };
  };
  it('closes the story instead of leaving the site', () => {
    const t = fake();
    t.b.open(); t.b.open();
    expect(t.depth()).toBe(1);
    t.pressBack();
    expect(t.backs()).toBe(1);
    expect(t.depth()).toBe(0);
  });
  it('takes its entry away when the app closes the story, so Back is never pressed for nothing', () => {
    const t = fake();
    t.b.open();
    t.b.close();
    expect(t.depth()).toBe(0);
    expect(t.backs()).toBe(0);
    t.b.close();
    expect(t.depth()).toBe(0);
  });
});

describe('group chats', () => {
  const L = (d: string, s: string, m: string) => `${d}, 10:00 - ${s}: ${m}`;
  it('stays a group in a year when only two members wrote', () => {
    const r = parseChatText([L('05/03/25', 'Aarav', 'hi'), L('05/03/25', 'Meera', 'yo'), L('05/03/25', 'Kabir', 'hey'), L('15/03/26', 'Aarav', 'hi'), L('15/03/26', 'Meera', 'yo')].join('\n'));
    expect(analyze(r.messages, 2026).isGroup).toBe(true);
    expect(analyze(r.messages, 2025).isGroup).toBe(true);
  });
  it('is still a two-person chat when it has only ever had two people', () => {
    const r = parseChatText([L('05/03/25', 'Aarav', 'hi'), L('15/03/26', 'Meera', 'yo')].join('\n'));
    expect(analyze(r.messages, 2026).isGroup).toBe(false);
  });
  it('counts a member whose phone number changed as one person, under the new number', () => {
    const r = parseChatText([
      L('05/03/26', '+91 98765 43210', 'old number here'),
      L('05/03/26', 'Meera', 'ok'),
      '06/03/26, 10:00 - ‎+91 98765 43210 changed to +91 91234 56789',
      L('07/03/26', '+91 91234 56789', 'new number here'),
    ].join('\n'));
    expect([...new Set(r.messages.map(m => m.sender))].sort()).toEqual(['+91 91234 56789', 'Meera']);
    expect(analyze(r.messages, 2026).users.find(u => u.name === '+91 91234 56789')?.messages).toBe(2);
  });
  it('leaves a message that only looks like a number change alone', () => {
    const r = parseChatText([L('05/03/26', 'Ravi', 'my plan changed to plan B'), L('05/03/26', 'Meera', 'ok')].join('\n'));
    expect(r.messages.map(m => m.sender)).toEqual(['Ravi', 'Meera']);
  });
});

describe('a chat with only one person writing', () => {
  const r = parseChatText(['01/02/26, 10:00 - Asha: note one', '02/02/26, 10:00 - Asha: note two'].join('\n'));
  const slides = buildSlides({ a: analyze(r.messages, 2026), chatName: 'Asha', yearLabel: '2026', isSample: false, badge: null, end: null });
  const text = (id: string) => renderToStaticMarkup(<>{slides.find(s => s.id === id)!.render()}</>).replace(/<[^>]+>/g, ' ');
  it('does not say "you two"', () => {
    expect(text('total')).toContain('This chat sent');
    expect(text('type')).toContain('What stands out');
    expect(slides.map(s => text(s.id)).join(' ')).not.toMatch(/you two/i);
  });
  it('does not leave a dangling "&" in the summary image when names are hidden', () => {
    expect(slides.find(s => s.id === 'summary')!.card!(() => 'A.', true).kicker).toBe('A.');
  });
});
