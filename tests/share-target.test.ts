// Android share target (sw/sw.js): only a chat that was saved may open as "shared".
import { describe, expect, it } from 'vitest';
import worker from '../sw/sw.js?raw';

type Handler = (event: unknown) => void;

/** Runs the service worker with a fake cache and returns where a POST to /share-target redirects. */
const shareTo = async (opts: { file: boolean; saveFails: boolean }) => {
  const src = worker.replace('__VERSION__', 'test').replace('__FILES__', '[]');
  const listeners: Record<string, Handler> = {};
  const saved: string[] = [];
  class FakeResponse {
    constructor(public body: unknown, public init?: unknown) {}
    static redirect(location: string, status: number) { return { location, status }; }
  }
  const caches = {
    open: async () => ({
      put: async (key: string) => { if (opts.saveFails) throw new Error('QuotaExceededError'); saved.push(key); },
    }),
  };
  const self = { addEventListener: (type: string, fn: Handler) => { listeners[type] = fn; }, location: { origin: 'https://cw.test' } };
  new Function('self', 'caches', 'Response', src)(self, caches, FakeResponse);
  const chat = { name: 'WhatsApp Chat.txt' };
  let answer: Promise<{ location: string; status: number }> | undefined;
  listeners.fetch({
    request: { method: 'POST', url: 'https://cw.test/share-target', formData: async () => ({ getAll: () => (opts.file ? [chat] : []) }) },
    respondWith: (p: Promise<{ location: string; status: number }>) => { answer = p; },
  });
  return { ...(await answer!), saved };
};

describe('chat shared from another app', () => {
  it('opens as shared when it was saved', async () => {
    const r = await shareTo({ file: true, saveFails: false });
    expect(r).toMatchObject({ location: '/?shared=1', status: 303, saved: ['/shared-chat'] });
  });
  it('opens the normal start page when it could not be saved, so an older chat left behind is not opened', async () => {
    const r = await shareTo({ file: true, saveFails: true });
    expect(r).toMatchObject({ location: '/', status: 303, saved: [] });
  });
  it('opens the normal start page when no chat file came with the share', async () => {
    const r = await shareTo({ file: false, saveFails: false });
    expect(r).toMatchObject({ location: '/', status: 303 });
  });
});
