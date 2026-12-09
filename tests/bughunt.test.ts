// Bugs found in the 2.0.0 bug hunt. Synthetic chats only.
import { describe, expect, it } from 'vitest';
import { parseChatText } from '../utils/parser';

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
