// Share images for results outside the story: a Word Hunter count, one person's numbers and a quiz score.
// They are drawn by the same card code as the slides (utils/card.ts) and open in the same share sheet.

import type { Analysis, UserStat } from '../types';
import type { SearchResult } from '../utils/search';
import { tokenize } from '../utils/text';
import type { Shareable } from './story/ShareSheet';
import { fmt, fmtDateY, plural1 } from './story/parts';
import { metric, showValue } from './menu/metrics';

const INK = '#2b2a33';
const BUTTER = '#f7e3a1';
const MINT = '#bfe3d0';
const LILAC = '#d9cdf3';
const titleFor = (a: Analysis) => `ChatWrapped ${a.year ?? 'All time'}`;
const graphemes = (s: string): string[] => {
  try { return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map(g => g.segment); } catch { return Array.from(s); }
};

/** The longest search that fits the line above the number whole. A longer one is not offered for sharing. */
export const MAX_TERM = 40;
// Six or more digits in any script, however they are spaced or joined (a phone number, a one-time code),
// an address with @, a link, or anything that looks like a site ("example.xyz").
const DIGITS = 6;
const EMAIL = /\S@\S/;
const LINK = /https?:\/\/|www\.|[\p{L}\p{M}\p{N}-]+\.[\p{L}\p{M}]{2,}/iu;

/**
 * A search that may go on a picture: a word, a phrase or an emoji. Not a phone number, a code, an email address
 * or a link, and not pasted text too long to show whole (a cut phrase would look like the exact search).
 */
export const shareableTerm = (term: string): boolean => {
  const t = term.trim();
  return !!t && graphemes(t).length <= MAX_TERM && (t.match(/\p{Nd}/gu) ?? []).length < DIGITS && !EMAIL.test(t) && !LINK.test(t);
};

// What tokenize() keeps as one word, so a word of the search and a word of a name are cut the same way.
const WORD = /[\p{L}\p{M}\p{N}'‘’\u200c\u200d]+/gu;
const word = (w: string): string => tokenize(w)[0] ?? '';
const initial = (w: string): string => ([...w.replace(/^['‘’\u200c\u200d]+/, '')][0] ?? '').toUpperCase() + '.';
const bare = (g: string): string => g.replace(/\uFE0F/g, '');

/**
 * The search with every name in it turned into initials, for a picture with names hidden: "kabir kahan hai" becomes
 * "K. kahan hai". `names` is everyone in the file. A name with no letters (an emoji) becomes "Someone" each time it
 * stands in the search. Then every word that is a word of a name becomes its initial, also before 's and inside
 * "O'Neil". An ordinary word that is also part of a name ("rose") is hidden too; a one-letter part of a name is not.
 */
export const maskTerm = (term: string, names: string[]): string => {
  const symbols = names.map(n => graphemes(n.trim()).map(bare)).filter(g => g.length && !tokenize(g.join('')).length).sort((x, y) => y.length - x.length);
  let out = term;
  if (symbols.length) {
    const t = graphemes(term);
    out = '';
    for (let i = 0; i < t.length;) {
      const hit = symbols.find(m => m.every((g, k) => bare(t[i + k] ?? '') === g));
      if (hit) { out += 'Someone'; i += hit.length; } else out += t[i++];
    }
  }
  const parts = new Set(names.flatMap(n => tokenize(n)).flatMap(w => [w, ...w.split("'")]).filter(w => [...w].length >= 2));
  return out.replace(WORD, w => (parts.has(word(w)) ? initial(w) : w.replace(/[^'‘’]+/g, piece => (parts.has(word(piece)) ? initial(piece) : piece))));
};

/**
 * How often a word came up, who said it first and who said it most. Nothing to share for a count of 0 or a
 * search that should not go on a picture. With names hidden, names inside the search become initials too.
 * `names`: everyone in the file (also people who did not write in this period); the people of this period if left out.
 */
export const huntCard = (term: string, r: SearchResult, a: Analysis, names: string[] = a.users.map(u => u.name)): Shareable | null => {
  if (!r.total || !shareableTerm(term)) return null;
  const { first, rows } = r;
  const shown = term.trim();
  const masked = maskTerm(shown, names);
  return {
    id: 'hunt', bg: BUTTER,
    card: (nm, hidden) => ({
      bg: BUTTER, ink: INK, accent: INK, title: titleFor(a),
      scene: 'search',
      kicker: `“${hidden ? masked : shown}” came up`,
      big: plural1(r.total, 'time'),
      sub: first ? [`First said by ${nm(first.name)} on ${fmtDateY(new Date(first.at))}`] : [],
      // One person only: the number already says it all.
      rows: rows.length > 1 ? rows.slice(0, 5).map(([name, n]): [string, string] => [nm(name), fmt(n)]) : undefined,
    }),
  };
};

/**
 * One person's numbers, from their sheet in Everyone: the message count, then at most three counts.
 * No rank and no words: the same plain rows for the person who writes most and the one who writes least.
 */
export const personCard = (u: UserStat, a: Analysis): Shareable => {
  const row = (key: string): [string, string] => [metric(key).label, showValue(metric(key), u, a)];
  const rows: [string, string][] = [];
  if (a.users.length > 1) rows.push(row('share'));
  if (u.textMessages > 0) rows.push(row('words'));
  if (u.emojis[0]) rows.push(['Top emoji', u.emojis[0].key]);
  return {
    id: 'person', bg: MINT,
    card: nm => ({
      bg: MINT, ink: INK, accent: INK, title: titleFor(a),
      scene: 'meadow',
      kicker: nm(u.name),
      big: fmt(u.messages),
      sub: [u.messages === 1 ? 'message' : 'messages'],
      rows: rows.length ? rows : undefined,
    }),
  };
};

/** The score of one game of Who said it?. No names, no messages and no chat name: only the score. */
export const quizCard = (score: number, rounds: number, yearLabel: string): Shareable => ({
  id: 'quiz', bg: LILAC, noNames: true,
  card: () => ({
    bg: LILAC, ink: INK, accent: INK, title: `ChatWrapped ${yearLabel}`,
    scene: 'quiz',
    kicker: 'Who said it?',
    big: `${score}\u00a0/\u00a0${rounds}`,
    sub: ['guessed right'],
  }),
});
