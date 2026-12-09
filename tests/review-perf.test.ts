// Reviewer's speed check: a 100,000-message chat through the reader and the counting, in Node.
// (The same chat is timed in a real browser by the Playwright harness; see REVIEW.md.)
import { describe, expect, it } from 'vitest';
import { parseChatText } from '../utils/parser';
import { analyze } from '../utils/analyze';
import { bigChat } from './review-bigchat';

describe('a 100,000-message group chat', () => {
  it('is read and counted in a few seconds, and every message is kept', () => {
    const text = bigChat(100_000);
    const t0 = performance.now();
    const r = parseChatText(text);
    const t1 = performance.now();
    const a = analyze(r.messages, null);
    const t2 = performance.now();
    const y = analyze(r.messages, a.yearOptions[0]);
    const t3 = performance.now();
    console.log(`100k: ${(text.length / 1e6).toFixed(1)} MB text, parse ${Math.round(t1 - t0)} ms, analyze(all) ${Math.round(t2 - t1)} ms, analyze(year) ${Math.round(t3 - t2)} ms, heap ${Math.round(((globalThis as any).process?.memoryUsage().heapUsed ?? 0) / 1e6)} MB`);
    expect(r.messages).toHaveLength(100_000);
    expect(r.dateOrder).toBe('DMY');
    expect(a.total).toBe(100_000);
    expect(a.users.reduce((s, u) => s + u.messages, 0)).toBe(100_000);
    expect(y.total).toBeLessThanOrEqual(100_000);
    expect(t2 - t0).toBeLessThan(15_000);
  });
});
