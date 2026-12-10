// Who said it?: real messages from the chat, and a guess at who sent each one. Pure and local.

import type { Message } from '../types';

export interface QuizRound {
  text: string;
  sender: string;
  /** When it was sent (ms since 1970). */
  at: number;
  /** The sender and up to three other people, in a shuffled order. */
  options: string[];
}

const LINK = /https?:\/\/|www\./i;
const SYSTEM = /^(this message was deleted|you deleted this message|<media omitted>|null)$/i;

/** A message worth guessing: a few words of plain text, no link. */
export const quizable = (m: Message) => {
  if (m.kind !== 'text') return false;
  const t = m.content.trim();
  if (!t || LINK.test(t) || SYSTEM.test(t)) return false;
  const words = t.split(/\s+/).length;
  return words >= 3 && words <= 30 && t.length <= 220;
};

const shuffle = <T,>(xs: T[], rnd: () => number) => {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

/**
 * Up to `n` rounds. Each sender is picked about equally often (not in proportion to how much they write),
 * so the answer is not simply whoever writes most. Needs at least two people with messages to guess.
 */
export const quizRounds = (messages: Message[], n = 10, rnd: () => number = Math.random): QuizRound[] => {
  const bySender = new Map<string, Message[]>();
  for (const m of messages) if (quizable(m)) {
    const list = bySender.get(m.sender);
    if (list) list.push(m); else bySender.set(m.sender, [m]);
  }
  const people = [...bySender.keys()];
  if (people.length < 2) return [];
  // Everyone who wrote anything can be a wrong answer; people who wrote more come first.
  const writers = [...bySender.entries()].sort((x, y) => y[1].length - x[1].length).map(([k]) => k);
  const used = new Set<Message>();
  const out: QuizRound[] = [];
  for (let tries = 0; out.length < n && tries < n * 20; tries++) {
    const who = people[Math.floor(rnd() * people.length)];
    const pool = bySender.get(who)!;
    const m = pool[Math.floor(rnd() * pool.length)];
    if (used.has(m)) continue;
    used.add(m);
    const others = shuffle(writers.filter(w => w !== who).slice(0, 6), rnd).slice(0, 3);
    out.push({ text: m.content.trim(), sender: who, at: m.date.getTime(), options: shuffle([who, ...others], rnd) });
  }
  return out;
};
