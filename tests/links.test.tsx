// Links: how many, and which well-known site most of them go to. Made-up chats only.
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { analyze } from '../utils/analyze';
import { LINKS, countLinks, hostOf, siteOf, topSite } from '../utils/links';
import { buildSlides } from '../components/story/slides';
import type { Message } from '../types';

const msg = (sender: string, content: string, date: Date, kind: Message['kind'] = 'text', media: Message['media'] = 'photo'): Message => ({ sender, content, date, kind, ...(kind === 'media' ? { media } : {}) });
const tally = (...texts: string[]) => { const from = new Map<string, number>(); const n = texts.reduce((s, t) => s + countLinks(t, from), 0); return { n, from: Object.fromEntries(from) }; };

describe('reading the host of a link', () => {
  it('gives the plain host name: lower case, no www., no port, no trailing punctuation', () => {
    expect(hostOf('WWW.Instagram.com')).toBe('instagram.com');
    expect(hostOf('instagram.com:443')).toBe('instagram.com');
    expect(hostOf('youtu.be.')).toBe('youtu.be');
    expect(hostOf('zomato.com),')).toBe('zomato.com');
    expect(hostOf('instagram.com।')).toBe('instagram.com');
    expect(hostOf('youtu.be…*')).toBe('youtu.be');
    expect(hostOf('m.youtube.com')).toBe('m.youtube.com');
  });
  it('gives nothing for an address with a user name, a number address, one word or another script', () => {
    for (const h of ['user:pw@instagram.com', '192.168.1.1', '192.168.1.1:8080', 'localhost', 'उदाहरण.भारत', 'haha', '...', '', `${'a.'.repeat(200)}com`]) expect(hostOf(h), h).toBeNull();
  });
  it('reads a host with a very long run of dots after it without slowing down', () => {
    const t0 = performance.now();
    expect(hostOf(`example.com${'.'.repeat(200_000)}ok`)).toBeNull();
    expect(hostOf(`example.com${'.'.repeat(200_000)}`)).toBe('example.com');
    expect(performance.now() - t0).toBeLessThan(200);
  });
  it('names a well-known site by its domain only, never by a look-alike', () => {
    expect(siteOf('instagram.com')).toBe('Instagram');
    expect(siteOf('m.youtube.com')).toBe('YouTube');
    expect(siteOf('youtu.be')).toBe('YouTube');
    expect(siteOf('maps.app.goo.gl')).toBe('Google Maps');
    // One host serves documents, sheets and forms, so it is only "Google".
    expect(siteOf('docs.google.com')).toBe('Google');
    expect(siteOf('chat.whatsapp.com')).toBe('WhatsApp');
    expect(siteOf('google.com')).toBe('Google');
    expect(siteOf('x.com')).toBe('X');
    for (const h of ['notinstagram.com', 'instagram.com.example.org', 'max.com', 'goo.gl', 'example.com']) expect(siteOf(h), h).toBeNull();
  });
});

describe('counting the links of a message', () => {
  it('counts every link, with http or with www.', () => {
    expect(tally('dekh https://www.instagram.com/reel/abc?x=1 aur HTTPS://youtu.be/xyz')).toEqual({ n: 2, from: { Instagram: 1, YouTube: 1 } });
    expect(tally('menu: www.zomato.com/pune/abc')).toEqual({ n: 1, from: { Zomato: 1 } });
    expect(tally('(https://youtu.be/abc).')).toEqual({ n: 1, from: { YouTube: 1 } });
    expect(tally('https://example.com/a', 'http://example.com/b')).toEqual({ n: 2, from: { '?example.com': 2 } });
  });
  it('counts a link once when its address holds another address', () => {
    expect(tally('https://example.com/go?u=https://www.instagram.com/reel/1')).toEqual({ n: 1, from: { '?example.com': 1 } });
  });
  it('counts a link with no readable host under "?", never under a site', () => {
    expect(tally('http://192.168.1.1/admin https://user:pw@instagram.com/x https://उदाहरण.भारत/a')).toEqual({ n: 3, from: { '?': 3 } });
  });
  it('does not count words that only look like a link', () => {
    expect(tally('awww.cute', 'www.haha', 'www', 'http nahi chal raha', 'instagram.com pe dekh', 'someone@mailbox.com', 'https://...', 'http://')).toEqual({ n: 0, from: {} });
    // www. inside another word or address is not the start of a link, in any script.
    expect(tally('person@www.instagram.com', 'prefix.www.youtube.com/x', 'lookwww.instagram.com', 'देखोwww.instagram.com', 'a_www.instagram.com')).toEqual({ n: 0, from: {} });
  });
  it('counts links that touch brackets, each other or Indian punctuation', () => {
    expect(tally('<https://www.instagram.com/a><https://youtu.be/b>')).toEqual({ n: 2, from: { Instagram: 1, YouTube: 1 } });
    expect(tally('dekho https://instagram.com। aur www.instagram.com।')).toEqual({ n: 2, from: { Instagram: 2 } });
    expect(tally('देखो https://youtu.be/a,www.zomato.com')).toEqual({ n: 1, from: { YouTube: 1 } });
    expect(tally('(www.zomato.com) "www.swiggy.com"')).toEqual({ n: 2, from: { Zomato: 1, Swiggy: 1 } });
  });
  it('puts the two YouTube addresses and a WhatsApp invitation under their sites', () => {
    expect(tally('https://youtu.be/a https://www.youtube.com/watch?v=b https://m.youtube.com/c https://chat.whatsapp.com/Inv1te')).toEqual({ n: 4, from: { YouTube: 3, WhatsApp: 1 } });
  });
});

describe('the site with the most links', () => {
  const from = (o: Record<string, number>) => new Map(Object.entries(o));
  it('is named from 5 links, when it has more than any other host', () => {
    expect(LINKS.site).toBe(5);
    expect(topSite(from({ Instagram: 5, YouTube: 4 }))).toBe('Instagram');
    expect(topSite(from({ Instagram: 4, YouTube: 1 }))).toBeNull();
    expect(topSite(from({}))).toBeNull();
  });
  it('is not named on a tie, or when a site that is not well known leads', () => {
    expect(topSite(from({ Instagram: 6, YouTube: 6 }))).toBeNull();
    expect(topSite(from({ YouTube: 6, Instagram: 6, Zomato: 2 }))).toBeNull();
    expect(topSite(from({ Instagram: 6, '?intranet.example.com': 7 }))).toBeNull();
    expect(topSite(from({ Instagram: 6, '?intranet.example.com': 5 }))).toBe('Instagram');
    expect(topSite(from({ Instagram: 6, '?intranet.example.com': 6 }))).toBeNull();
  });
  it('is not named when links with an unreadable host could be more', () => {
    const tallied = (...texts: string[]) => { const m = new Map<string, number>(); for (const t of texts) countLinks(t, m); return topSite(m); };
    const insta5 = Array.from({ length: 5 }, (_, i) => `https://instagram.com/r/${i}`);
    expect(tallied(...insta5, ...Array.from({ length: 6 }, (_, i) => `https://उदाहरण.भारत/${i}`))).toBeNull();
    expect(tallied(...insta5, ...Array.from({ length: 5 }, (_, i) => `http://192.168.1.${i}/`))).toBeNull();
    expect(tallied(...insta5, ...Array.from({ length: 4 }, (_, i) => `http://192.168.1.${i}/`))).toBe('Instagram');
    // YouTube's two addresses add up.
    expect(tallied(...insta5, 'https://youtu.be/a', 'https://youtu.be/b', 'https://youtu.be/c', 'https://youtube.com/d', 'https://m.youtube.com/e', 'https://www.youtube.com/f')).toBe('YouTube');
  });
});

// A made-up pair, 30 days of 2026: photos and plain messages, plus the links given.
const chat = (links: string[], earlier: string[] = []): Message[] => {
  const out: Message[] = earlier.map((l, i) => msg('Asha', l, new Date(2025, 5, 1, 10, i)));
  for (let day = 0; day < 30; day++) {
    out.push(msg('Asha', 'kal milte hai', new Date(2026, 0, 1 + day, 9, 0)));
    out.push(msg('Ravi', '', new Date(2026, 0, 1 + day, 9, 5), 'media'));
  }
  links.forEach((l, i) => out.push(msg(i % 2 ? 'Asha' : 'Ravi', l, new Date(2026, 1, 1, 10, i))));
  return out;
};
const insta = (n: number) => Array.from({ length: n }, (_, i) => `ye dekh https://www.instagram.com/reel/${i}`);
const slide = (messages: Message[]) => buildSlides({ a: analyze(messages, 2026), chatName: 'Asha', yearLabel: '2026', isSample: false, badge: null, end: null }).find(s => s.id === 'media')!;
const OLD = 'Sab kuch yahin share hota hai.';

describe('links in the analysis and on the Shared slide', () => {
  it('counts the links of the chosen year only, and not the media', () => {
    const a = analyze(chat([...insta(8), 'https://youtu.be/a', 'www.zomato.com/x', 'https://example.com/y'], insta(40)), 2026);
    expect(a.links).toEqual({ n: 11, site: 'Instagram' });
    expect(a.mediaTotal).toBe(30);
    expect(analyze(chat([...insta(8)], insta(40)), null).links).toEqual({ n: 48, site: 'Instagram' });
    expect(analyze(chat([]), 2026).links).toEqual({ n: 0, site: null });
  });
  it('does not read a media or deleted message, even when it has text', () => {
    const extra = chat(insta(3));
    for (let i = 0; i < 20; i++) {
      extra.push(msg('Asha', 'https://www.instagram.com/reel/in-media', new Date(2026, 1, 2, 10, i), 'media'));
      extra.push(msg('Ravi', 'https://www.instagram.com/reel/deleted', new Date(2026, 1, 2, 11, i), 'deleted'));
    }
    expect(analyze(extra, 2026).links).toEqual({ n: 3, site: null });
  });
  it('counts the links in a chat of voice notes too, and keeps that chat\'s remark below 10 links', () => {
    const voices = (links: string[]) => { const out = chat(links); for (let i = 0; i < 60; i++) out.push(msg('Asha', '', new Date(2026, 1, 3, 10, i % 60, i), 'media', 'voice')); return out; };
    expect(renderToStaticMarkup(<>{slide(voices(insta(9))).render()}</>)).toContain('Type karna mana hai?');
    const html = renderToStaticMarkup(<>{slide(voices(insta(10))).render()}</>);
    expect(html).toContain('Aur 10 links, sabse zyada Instagram se.');
    expect(html).not.toContain('Type karna mana hai?');
  });
  it('shows the count and the site in place of the remark', () => {
    const html = renderToStaticMarkup(<>{slide(chat([...insta(8), 'https://youtu.be/a', 'https://youtu.be/b'])).render()}</>);
    expect(html).toContain('Aur 10 links, sabse zyada Instagram se.');
    expect(html).not.toContain(OLD);
    // Left out on a very narrow and low screen, where it would run under the Share button.
    expect(html).toContain('w300:tiny:hidden');
  });
  it('shows only the count when no well-known site leads', () => {
    const html = renderToStaticMarkup(<>{slide(chat(Array.from({ length: 12 }, (_, i) => `https://intranet.example.com/page/${i}`))).render()}</>);
    expect(html).toContain('Aur 12 links bhi.');
    expect(html).not.toContain('example');
  });
  it('keeps the remark with fewer than 10 links', () => {
    expect(LINKS.show).toBe(10);
    const html = renderToStaticMarkup(<>{slide(chat(insta(9))).render()}</>);
    expect(html).toContain(OLD);
    expect(html).not.toContain('links');
    expect(html).not.toContain('w300:tiny:hidden');
  });
  it('leaves the share image of the slide as it was: no link count and no site', () => {
    const s = slide(chat(insta(20)));
    const text = JSON.stringify(s.card!(n => n, false)) + JSON.stringify(s.card!(n => n, true));
    expect(text).not.toMatch(/link|Instagram/i);
  });
});
