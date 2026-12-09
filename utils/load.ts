import type { DateOrder, MediaKind, Message } from '../types';
import type { WorkerOut } from './worker';

export type LoadError = 'zip-empty' | 'zip-bad' | 'read' | 'empty' | 'wrong-type' | 'too-big';
export type LoadStage = 'unzip' | 'read' | 'parse' | 'count';

export interface Loaded {
  messages: Message[];
  dateOrder: DateOrder;
  ambiguous: boolean;
  innerName: string | null;
}

const KINDS = ['text', 'media', 'deleted'] as const;

export const MAX_BYTES = 400 * 1024 * 1024;

/** Reads a chat file (or text) in a background worker. */
export const loadChat = (
  input: { file?: File; text?: string },
  dateOrder: DateOrder | undefined,
  onProgress: (p: number, stage: LoadStage) => void,
): Promise<Loaded | { error: LoadError }> =>
  new Promise(resolve => {
    if (input.file) {
      const n = input.file.name.toLowerCase();
      if (!/\.(txt|zip)$/.test(n) && !/text\/plain|zip/.test(input.file.type)) { resolve({ error: 'wrong-type' }); return; }
      if (input.file.size > MAX_BYTES) { resolve({ error: 'too-big' }); return; }
    }
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (ev: MessageEvent<WorkerOut>) => {
      const d = ev.data;
      if (d.type === 'progress') { onProgress(d.p, d.stage); return; }
      worker.terminate();
      if (d.type === 'error') { resolve({ error: d.error }); return; }
      const messages: Message[] = new Array(d.t.length);
      for (let i = 0; i < d.t.length; i++) {
        const m: Message = { date: new Date(d.t[i]), sender: d.senders[d.s[i]], content: d.c[i], kind: KINDS[d.k[i]] };
        if (d.m[i]) m.media = d.m[i] as MediaKind;
        if (d.e[i]) m.edited = true;
        messages[i] = m;
      }
      resolve({ messages, dateOrder: d.dateOrder, ambiguous: d.ambiguous, innerName: d.innerName });
    };
    worker.onerror = () => { worker.terminate(); resolve({ error: 'read' }); };
    worker.postMessage({ ...input, dateOrder });
  });

/** A chat shared from WhatsApp's share menu (Android, installed app) waits in the device's cache. */
export const takeSharedChat = async (): Promise<File | null> => {
  if (!('caches' in window)) return null;
  try {
    const inbox = await caches.open('chatwrapped-inbox');
    const res = await inbox.match('/shared-chat');
    if (!res) return null;
    const blob = await res.blob();
    const name = decodeURIComponent(res.headers.get('x-file-name') || 'chat.txt');
    await inbox.delete('/shared-chat');
    return new File([blob], name, { type: blob.type || 'text/plain' });
  } catch {
    return null;
  }
};

export const ERROR_TEXT: Record<LoadError, { title: string; body: string }> = {
  'wrong-type': { title: 'That isn’t a WhatsApp export', body: 'Choose the .txt or .zip file WhatsApp makes when you export a chat. The steps are just below.' },
  'too-big': { title: 'That file is very big', body: 'Export the chat again and pick “Without media”: the chat text is all ChatWrapped needs.' },
  'zip-bad': { title: 'Couldn’t open that zip', body: 'It may be damaged or locked. Export the chat again with “Without media” and try once more.' },
  'zip-empty': { title: 'No chat inside that zip', body: 'The zip has no chat text in it. Export the chat again with “Without media”.' },
  read: { title: 'Couldn’t read that file', body: 'Try exporting the chat again. If it keeps happening, try another browser.' },
  empty: { title: 'No messages found', body: 'This doesn’t look like a WhatsApp chat export. Telegram and Instagram exports don’t work yet. Follow the steps below to export from WhatsApp.' },
};
