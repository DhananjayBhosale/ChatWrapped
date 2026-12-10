// Holds one chat and answers questions about it. Runs inside the background worker (utils/worker.ts),
// so the page never freezes while counting. Pure and local: no network, no storage.

import type { Analysis, Message } from '../types';
import { analyze, defaultYear } from './analyze';
import { countTerm, type SearchResult } from './search';
import { quizRounds, type QuizRound } from './quiz';

export interface ChatMeta {
  senders: string[];
  defaultYear: number | null;
  /** A date to show when asking day/month vs month/day (ms since 1970). */
  askSample: number | null;
}

export class ChatEngine {
  private readonly cache = new Map<string, Analysis>();
  private readonly byYear = new Map<number, Message[]>();

  constructor(private readonly messages: Message[]) {}

  meta(): ChatMeta {
    const senders = [...new Set(this.messages.map(m => m.sender))];
    const sample = this.messages.find(m => m.date.getDate() !== m.date.getMonth() + 1) || this.messages[0];
    return { senders, defaultYear: defaultYear(this.messages), askSample: sample ? sample.date.getTime() : null };
  }

  private inYear(year: number | null): Message[] {
    if (year === null) return this.messages;
    let list = this.byYear.get(year);
    if (!list) { list = this.messages.filter(m => m.date.getFullYear() === year); this.byYear.set(year, list); }
    return list;
  }

  /** The numbers for one year (or all time when year is null). Kept, so switching back is instant. */
  analysis(year: number | null): Analysis {
    const key = String(year);
    let a = this.cache.get(key);
    if (!a) { a = analyze(this.messages, year); this.cache.set(key, a); }
    return a;
  }

  search(term: string, year: number | null): SearchResult | null {
    return countTerm(this.inYear(year), term);
  }

  quiz(year: number | null, n: number): QuizRound[] {
    return quizRounds(this.inYear(year), n);
  }
}
