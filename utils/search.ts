// Word Hunter: how often each person said a word, phrase or emoji. Pure and local.

import type { Message } from '../types';

export interface SearchResult {
  rows: [string, number][];
  total: number;
  /** Who said it first, and when (ms since 1970). */
  first?: { name: string; at: number };
  /** Count per month, oldest first, as ["2025-10", n]. Months with none in between are kept as 0. */
  months?: [string, number][];
}

const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Whole words for words ("hi" doesn't match "this"); plain search for emojis and anything with symbols.
 * An apostrophe matches both kinds, since iPhones type ’ and Android phones type '.
 * Written without look-behind, which Safari before 16.4 does not support.
 */
export const termPattern = (term: string): RegExp | null => {
  const t = term.trim().toLowerCase().replace(/[‘’]/g, "'");
  if (!t) return null;
  const wordy = /^[\p{L}\p{M}\p{N}' ]+$/u.test(t);
  const body = escapeRe(t).replace(/'/g, "['‘’]");
  return wordy
    ? new RegExp(`(?:^|[^\\p{L}\\p{M}\\p{N}])${body}(?=[^\\p{L}\\p{M}\\p{N}]|$)`, 'giu')
    : new RegExp(body, 'giu');
};

export const countTerm = (messages: Message[], term: string): SearchResult | null => {
  const re = termPattern(term);
  if (!re) return null;
  const counts = new Map<string, number>();
  const perMonth = new Map<string, number>();
  let first: SearchResult['first'];
  for (const m of messages) {
    if (m.kind !== 'text') continue;
    const hits = m.content.match(re);
    if (!hits) continue;
    counts.set(m.sender, (counts.get(m.sender) || 0) + hits.length);
    const k = monthKey(m.date);
    perMonth.set(k, (perMonth.get(k) || 0) + hits.length);
    if (!first || m.date.getTime() < first.at) first = { name: m.sender, at: m.date.getTime() };
  }
  const rows = [...counts.entries()].sort((x, y) => y[1] - x[1]);
  const total = rows.reduce((s, [, n]) => s + n, 0);
  if (!total) return { rows, total };
  // Every month from the first message of the period to the last, so quiet months show as gaps.
  const dated = messages.filter(m => !isNaN(m.date.getTime()));
  const months: [string, number][] = [];
  if (dated.length) {
    const a = dated[0].date, b = dated[dated.length - 1].date;
    for (let y = a.getFullYear(), mo = a.getMonth(); y < b.getFullYear() || (y === b.getFullYear() && mo <= b.getMonth()); mo === 11 ? (y++, mo = 0) : mo++) {
      const k = `${y}-${String(mo + 1).padStart(2, '0')}`;
      months.push([k, perMonth.get(k) || 0]);
    }
  }
  return { rows, total, first, months };
};
