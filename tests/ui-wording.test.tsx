// Wording and small structure changes from the phone-size review. Synthetic data only.
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import AskDate from '../components/AskDate';
import { METRICS } from '../components/menu/metrics';
import { ERROR_TEXT } from '../utils/load';

describe('wording', () => {
  it('the share-of-messages metric is not called "Share" (that is the main button elsewhere)', () => {
    expect(METRICS.find(m => m.key === 'share')?.label).toBe('% of messages');
  });

  it('a file that is not a chat gets a short error', () => {
    expect(ERROR_TEXT.empty.title).toBe('Couldn’t read this chat');
    expect(ERROR_TEXT.empty.body.split('. ').length).toBeLessThanOrEqual(2);
  });

  it('the date question offers a way back to choosing another file', () => {
    const html = renderToStaticMarkup(<AskDate sample={new Date(2025, 3, 2)} onPick={() => {}} onCancel={() => {}} />);
    expect(html).toContain('Choose another file');
    expect(html).toContain('overflow-y-auto');
  });
});
