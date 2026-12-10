import type { Analysis, DateOrder } from '../types';
import type { WorkerError, WorkerIn, WorkerOut } from './worker';
import type { SearchResult } from './search';
import type { QuizRound } from './quiz';

export type LoadError = WorkerError | 'wrong-type' | 'too-big';
export type LoadStage = 'unzip' | 'read' | 'parse' | 'count';

/** A chat that has been read. It lives in a background worker; ask it for numbers. */
export interface Chat {
  dateOrder: DateOrder;
  ambiguous: boolean;
  innerName: string | null;
  senders: string[];
  defaultYear: number | null;
  askSample: Date | null;
  count: number;
  /** The numbers for a year (null = all time). Counted in the background, and kept. */
  analyze: (year: number | null) => Promise<Analysis>;
  /** True when this year is already counted (switching to it is instant). */
  hasAnalysis: (year: number | null) => boolean;
  search: (term: string, year: number | null) => Promise<SearchResult | null>;
  /** Who said it?: up to n real messages to guess the sender of. */
  quiz: (year: number | null, n: number) => Promise<QuizRound[]>;
  /** Forget the chat: stops the worker, which frees its memory. */
  close: () => void;
}

export const MAX_BYTES = 400 * 1024 * 1024;

/** Reads a chat file (or text) in a background worker that then answers questions about it. */
export const loadChat = (
  input: { file?: File; text?: string },
  dateOrder: DateOrder | undefined,
  onProgress: (p: number, stage: LoadStage) => void,
): Promise<{ chat: Chat } | { error: LoadError }> =>
  new Promise(resolve => {
    if (input.file) {
      const n = input.file.name.toLowerCase();
      if (!/\.(txt|zip)$/.test(n) && !/text\/plain|zip/.test(input.file.type)) { resolve({ error: 'wrong-type' }); return; }
      if (input.file.size > MAX_BYTES) { resolve({ error: 'too-big' }); return; }
    }
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    let loaded = false;
    let closed = false;
    let nextId = 1;
    const waiting = new Map<number, { ok: (v: never) => void; fail: (e: Error) => void }>();
    const cache = new Map<string, Promise<Analysis>>();
    const done = new Set<string>();
    const ask = <T,>(msg: WorkerIn & { id: number }): Promise<T> => new Promise<T>((ok, fail) => {
      if (closed) { fail(new Error('closed')); return; }
      waiting.set(msg.id, { ok: ok as (v: never) => void, fail });
      worker.postMessage(msg);
    });
    const failAll = () => { for (const w of waiting.values()) w.fail(new Error('worker stopped')); waiting.clear(); };
    const close = () => { closed = true; worker.terminate(); failAll(); cache.clear(); };

    worker.onmessage = (ev: MessageEvent<WorkerOut>) => {
      const d = ev.data;
      if (d.type === 'progress') { onProgress(d.p, d.stage); return; }
      if (d.type === 'error') { close(); resolve({ error: d.error }); return; }
      if (d.type === 'loaded') {
        loaded = true;
        const chat: Chat = {
          dateOrder: d.dateOrder, ambiguous: d.ambiguous, innerName: d.innerName, senders: d.senders,
          defaultYear: d.defaultYear, askSample: d.askSample === null ? null : new Date(d.askSample), count: d.count,
          analyze: year => {
            const key = String(year);
            let p = cache.get(key);
            if (!p) {
              p = ask<Analysis>({ type: 'analyze', id: nextId++, year }).then(a => { done.add(key); return a; });
              p.catch(() => cache.delete(key));
              cache.set(key, p);
            }
            return p;
          },
          hasAnalysis: year => done.has(String(year)),
          search: (term, year) => ask<SearchResult | null>({ type: 'search', id: nextId++, term, year }),
          quiz: (year, n) => ask<QuizRound[]>({ type: 'quiz', id: nextId++, year, n }),
          close,
        };
        resolve({ chat });
        return;
      }
      const w = waiting.get(d.id);
      if (!w) return;
      waiting.delete(d.id);
      if (d.type === 'analysis') w.ok(d.a as never);
      else if (d.type === 'search') w.ok(d.result as never);
      else if (d.type === 'quiz') w.ok(d.rounds as never);
      else w.fail(new Error('failed'));
    };
    worker.onerror = () => {
      if (!loaded) { close(); resolve({ error: 'read' }); return; }
      failAll();
    };
    worker.postMessage({ type: 'load', ...input, dateOrder } satisfies WorkerIn);
  });

const INBOX = 'chatwrapped-inbox';

/** A chat shared from WhatsApp's or Arattai's share menu (Android, installed app) waits in the device's cache. */
export const takeSharedChat = async (): Promise<File | null> => {
  if (!('caches' in window)) return null;
  try {
    const inbox = await caches.open(INBOX);
    const res = await inbox.match('/shared-chat');
    if (!res) return null;
    const blob = await res.blob();
    const name = decodeURIComponent(res.headers.get('x-file-name') || 'chat.txt');
    return new File([blob], name, { type: blob.type || 'text/plain' });
  } catch {
    return null;
  } finally {
    // Whatever happens, the shared chat does not stay on the device.
    await clearSharedInbox();
  }
};

/** Removes any shared chat left behind (for example when the tab was closed before it was picked up). */
export const clearSharedInbox = async (): Promise<void> => {
  try { if ('caches' in window) await caches.delete(INBOX); } catch { /* nothing to clear */ }
};

export const ERROR_TEXT: Record<LoadError, { title: string; body: string }> = {
  'wrong-type': { title: 'That isn’t a chat export', body: 'Choose the .txt or .zip file that WhatsApp or Arattai makes when you export a chat. The steps are below.' },
  'too-big': { title: 'That file is very big', body: 'Export the chat again and pick “Without media”: the chat text is all ChatWrapped needs.' },
  'zip-bad': { title: 'Couldn’t open that zip', body: 'It may be damaged or locked. Export the chat again with “Without media” and try once more.' },
  'zip-empty': { title: 'No chat inside that zip', body: 'The zip has no chat text in it. Export the chat again with “Without media”.' },
  read: { title: 'Couldn’t read that file', body: 'Try exporting the chat again. If it keeps happening, try another browser.' },
  empty: { title: 'No messages found', body: 'This doesn’t look like a WhatsApp or Arattai chat export. Telegram and Instagram exports don’t work yet. The export steps are below. If it is an Arattai export, please report it on GitHub so we can add its format.' },
  'time-format': { title: 'We can’t read the times in this chat yet', body: 'Your phone writes AM and PM in a language ChatWrapped doesn’t know yet, and guessing would get your numbers wrong. Set the app to English, export the chat again, and try once more.' },
};
