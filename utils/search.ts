// Word Hunter: how often each person said a word, phrase or emoji. Pure and local.

import type { Message } from '../types';

export interface SearchResult { rows: [string, number][]; total: number }

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Whole words for words ("hi" doesn't match "this"); plain search for emojis and anything with symbols.
 * Written without look-behind, which Safari before 16.4 does not support.
 */
export const termPattern = (term: string): RegExp | null => {
  const t = term.trim().toLowerCase();
  if (!t) return null;
  const wordy = /^[\p{L}\p{M}\p{N}' ]+$/u.test(t);
  return wordy
    ? new RegExp(`(?:^|[^\\p{L}\\p{M}\\p{N}])${escapeRe(t)}(?=[^\\p{L}\\p{M}\\p{N}]|$)`, 'giu')
    : new RegExp(escapeRe(t), 'giu');
};

export const countTerm = (messages: Message[], term: string): SearchResult | null => {
  const re = termPattern(term);
  if (!re) return null;
  const counts = new Map<string, number>();
  for (const m of messages) {
    if (m.kind !== 'text') continue;
    const hits = m.content.match(re);
    if (hits) counts.set(m.sender, (counts.get(m.sender) || 0) + hits.length);
  }
  const rows = [...counts.entries()].sort((x, y) => y[1] - x[1]);
  return { rows, total: rows.reduce((s, [, n]) => s + n, 0) };
};
