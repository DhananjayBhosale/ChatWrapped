// Reads the chat and does all the counting in the background, so the page never freezes,
// even for years-old group chats. The chat stays in this worker until the page closes it.
// Runs on the device; it has no network access of its own beyond loading itself.

// Not `await import('jszip')`: as its own file, jszip imports this worker file back, and Safari then runs a second,
// empty copy of the worker that answers instead of this one. Every .zip failed on iPhone.
import JSZip from 'jszip';
import { parseChatText } from './parser';
import { ChatEngine, type ChatMeta } from './engine';
import type { Analysis, DateOrder } from '../types';
import type { SearchResult } from './search';
import type { QuizRound } from './quiz';

export type WorkerError = 'zip-empty' | 'zip-bad' | 'read' | 'empty' | 'time-format';
export type WorkerIn =
  | { type: 'load'; file?: File; text?: string; dateOrder?: DateOrder }
  | { type: 'analyze'; id: number; year: number | null }
  | { type: 'search'; id: number; term: string; year: number | null }
  | { type: 'quiz'; id: number; year: number | null; n: number };
export type WorkerOut =
  | { type: 'progress'; p: number; stage: 'unzip' | 'read' | 'parse' }
  | ({ type: 'loaded'; dateOrder: DateOrder; ambiguous: boolean; innerName: string | null; count: number } & ChatMeta)
  | { type: 'error'; error: WorkerError }
  | { type: 'analysis'; id: number; a: Analysis }
  | { type: 'search'; id: number; result: SearchResult | null }
  | { type: 'quiz'; id: number; rounds: QuizRound[] }
  | { type: 'failed'; id: number };

const post = (m: WorkerOut) => (self as unknown as Worker).postMessage(m);

let engine: ChatEngine | null = null;

const readText = async (file: File): Promise<{ text: string; innerName: string | null } | { error: WorkerError }> => {
  const isZip = /\.zip$/i.test(file.name) || file.type.includes('zip');
  if (!isZip) {
    post({ type: 'progress', p: 0, stage: 'read' });
    return { text: await file.text(), innerName: null };
  }
  post({ type: 'progress', p: 0, stage: 'unzip' });
  let zip;
  try { zip = await JSZip.loadAsync(file); } catch { return { error: 'zip-bad' }; }
  const txts = Object.values(zip.files).filter(f => !f.dir && /\.txt$/i.test(f.name) && !f.name.includes('__MACOSX'));
  // WhatsApp names it _chat.txt or "WhatsApp Chat with ….txt"; Arattai names it chat_messages.txt.
  const pick = txts.find(f => /(^|\/)(_chat|chat_messages)\.txt$/i.test(f.name)) || txts.find(f => /chat/i.test(f.name)) || txts[0];
  if (!pick) return { error: 'zip-empty' };
  const text = await pick.async('string', meta => post({ type: 'progress', p: meta.percent / 100, stage: 'unzip' }));
  return { text, innerName: pick.name.split('/').pop() || null };
};

const load = async (d: Extract<WorkerIn, { type: 'load' }>) => {
  engine = null;
  let text = d.text ?? '';
  let innerName: string | null = null;
  if (d.file) {
    const r = await readText(d.file);
    if ('error' in r) { post({ type: 'error', error: r.error }); return; }
    ({ text, innerName } = r);
  }
  const r = parseChatText(text, { dateOrder: d.dateOrder, onProgress: p => post({ type: 'progress', p, stage: 'parse' }) });
  text = '';
  if (r.unknownTimeMarker) { post({ type: 'error', error: 'time-format' }); return; }
  if (!r.messages.length) { post({ type: 'error', error: 'empty' }); return; }
  engine = new ChatEngine(r.messages);
  post({ type: 'loaded', dateOrder: r.dateOrder, ambiguous: r.ambiguous, innerName, count: r.messages.length, ...engine.meta() });
};

self.onmessage = async (ev: MessageEvent<WorkerIn>) => {
  const d = ev.data;
  if (d.type === 'load') {
    // Everything inside the try: if anything fails (even running out of memory), the page hears about it.
    try { await load(d); } catch { engine = null; post({ type: 'error', error: 'read' }); }
    return;
  }
  try {
    if (!engine) throw new Error('no chat');
    if (d.type === 'analyze') post({ type: 'analysis', id: d.id, a: engine.analysis(d.year) });
    else if (d.type === 'quiz') post({ type: 'quiz', id: d.id, rounds: engine.quiz(d.year, d.n) });
    else post({ type: 'search', id: d.id, result: engine.search(d.term, d.year) });
  } catch {
    post({ type: 'failed', id: d.id });
  }
};
