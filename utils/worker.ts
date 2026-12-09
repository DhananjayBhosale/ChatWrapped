// Reads the chat in the background so the page never freezes, even for years-old group chats.
// Runs on the device; it has no network access of its own beyond loading itself.

import { parseChatText } from './parser';
import type { DateOrder } from '../types';

export type WorkerIn = { file?: File; text?: string; dateOrder?: DateOrder };
export type WorkerOut =
  | { type: 'progress'; p: number; stage: 'unzip' | 'read' | 'parse' }
  | { type: 'done'; t: number[]; s: number[]; senders: string[]; c: string[]; k: number[]; m: (string | null)[]; e: number[]; dateOrder: DateOrder; ambiguous: boolean; lineCount: number; innerName: string | null }
  | { type: 'error'; error: 'zip-empty' | 'zip-bad' | 'read' | 'empty' };

const post = (m: WorkerOut) => (self as unknown as Worker).postMessage(m);

const KIND = { text: 0, media: 1, deleted: 2 } as const;

self.onmessage = async (ev: MessageEvent<WorkerIn>) => {
  const { file, dateOrder } = ev.data;
  let text = ev.data.text ?? '';
  let innerName: string | null = null;
  try {
    if (file) {
      const isZip = /\.zip$/i.test(file.name) || file.type.includes('zip');
      if (isZip) {
        post({ type: 'progress', p: 0, stage: 'unzip' });
        const { default: JSZip } = await import('jszip');
        let zip;
        try { zip = await JSZip.loadAsync(file); } catch { post({ type: 'error', error: 'zip-bad' }); return; }
        const txts = Object.values(zip.files).filter(f => !f.dir && /\.txt$/i.test(f.name) && !f.name.includes('__MACOSX'));
        const pick = txts.find(f => /_chat\.txt$/i.test(f.name)) || txts.find(f => /chat/i.test(f.name)) || txts[0];
        if (!pick) { post({ type: 'error', error: 'zip-empty' }); return; }
        innerName = pick.name.split('/').pop() || null;
        text = await pick.async('string', meta => post({ type: 'progress', p: meta.percent / 100, stage: 'unzip' }));
      } else {
        post({ type: 'progress', p: 0, stage: 'read' });
        text = await file.text();
      }
    }
  } catch {
    post({ type: 'error', error: 'read' });
    return;
  }

  const r = parseChatText(text, { dateOrder, onProgress: p => post({ type: 'progress', p, stage: 'parse' }) });
  if (!r.messages.length) { post({ type: 'error', error: 'empty' }); return; }

  // Send back compact arrays (much faster to hand over than thousands of objects).
  const senders: string[] = [];
  const idx = new Map<string, number>();
  const out = { t: [] as number[], s: [] as number[], c: [] as string[], k: [] as number[], m: [] as (string | null)[], e: [] as number[] };
  for (const msg of r.messages) {
    let i = idx.get(msg.sender);
    if (i === undefined) { i = senders.length; senders.push(msg.sender); idx.set(msg.sender, i); }
    out.t.push(msg.date.getTime()); out.s.push(i); out.c.push(msg.content); out.k.push(KIND[msg.kind]);
    out.m.push(msg.media ?? null); out.e.push(msg.edited ? 1 : 0);
  }
  post({ type: 'done', ...out, senders, dateOrder: r.dateOrder, ambiguous: r.ambiguous, lineCount: r.lineCount, innerName });
};
