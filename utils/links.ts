// Links in a chat: how many there are, and which well-known site most of them go to.
// Only the host name of a link is read. No link is ever opened, and the rest of the address is not kept.

/** show: the story mentions links from this many. site: a site is named only with this many links to it. */
export const LINKS = { show: 10, site: 5 };

// A link written with http(s)://, or one that starts with www. The host is group 1 or group 2.
// "www." counts only at the start of a word: not after a letter, a digit, "_", "@" or "." ("person@www.x.com" is an address).
// The rest of the address is skipped, so a second address inside it is not counted again. < and > end a link.
const LINK = /https?:\/\/([^\s/?#<>]+)[^\s<>]*|(?:^|[^\p{L}\p{M}\p{N}_@.])www\.([^\s/?#<>]+)[^\s<>]*/giu;
// A quick test that most messages fail, so LINK runs only on the few that can hold a link.
const MAYBE = /https?:\/\/|www\./i;
// Punctuation that can follow a link in a sentence and is not part of the host.
const AFTER = '.,;:!?)]}\'"’”>»*_~।॥…';
const HOST_MAX = 253;

// Sites that are named. Any other host is counted but never shown: it can be private (a company page, a bank, a clinic).
// A host matches when it is the domain or ends with "." + the domain.
const SITES: [string, string][] = ([
  ['instagram.com', 'Instagram'], ['instagr.am', 'Instagram'],
  ['youtube.com', 'YouTube'], ['youtu.be', 'YouTube'],
  ['facebook.com', 'Facebook'], ['fb.watch', 'Facebook'],
  ['x.com', 'X'], ['twitter.com', 'X'],
  ['whatsapp.com', 'WhatsApp'], ['wa.me', 'WhatsApp'],
  ['t.me', 'Telegram'],
  ['maps.app.goo.gl', 'Google Maps'], ['maps.google.com', 'Google Maps'],
  ['photos.app.goo.gl', 'Google Photos'], ['photos.google.com', 'Google Photos'],
  ['meet.google.com', 'Google Meet'], ['drive.google.com', 'Google Drive'], ['forms.gle', 'Google Forms'],
  ['google.com', 'Google'], ['google.co.in', 'Google'],
  ['zoom.us', 'Zoom'], ['spotify.com', 'Spotify'], ['linkedin.com', 'LinkedIn'], ['lnkd.in', 'LinkedIn'],
  ['reddit.com', 'Reddit'], ['github.com', 'GitHub'], ['wikipedia.org', 'Wikipedia'],
  ['amazon.in', 'Amazon'], ['amazon.com', 'Amazon'], ['amzn.in', 'Amazon'], ['amzn.to', 'Amazon'],
  ['flipkart.com', 'Flipkart'], ['myntra.com', 'Myntra'], ['meesho.com', 'Meesho'],
  ['swiggy.com', 'Swiggy'], ['zomato.com', 'Zomato'], ['bookmyshow.com', 'BookMyShow'],
  ['snapchat.com', 'Snapchat'], ['pinterest.com', 'Pinterest'], ['pin.it', 'Pinterest'], ['threads.net', 'Threads'],
  ['netflix.com', 'Netflix'], ['makemytrip.com', 'MakeMyTrip'], ['irctc.co.in', 'IRCTC'],
] as [string, string][]).sort((a, b) => b[0].length - a[0].length);

/**
 * The host name of a link, lower case, without "www." and without a port: "WWW.Instagram.com:443" gives "instagram.com".
 * Nothing for an address with a user name in it, a bare number address or a name that is not plain letters, digits and dots.
 */
export const hostOf = (raw: string): string | null => {
  let end = raw.length;
  while (end > 0 && AFTER.includes(raw[end - 1])) end--;
  if (!end || end > HOST_MAX) return null;
  const h = raw.slice(0, end).toLowerCase().replace(/:\d{1,5}$/, '').replace(/^www\./, '');
  return /^(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(h) ? h : null;
};

/** The name of a well-known site for a host ("m.youtube.com" and "youtu.be" give "YouTube"), or nothing. */
export const siteOf = (host: string): string | null => SITES.find(([d]) => host === d || host.endsWith('.' + d))?.[1] ?? null;

/**
 * Counts the links in one message and returns how many. Each link is also added to `from` under its site name, or
 * under "?" + host for a site that is not named, so an unnamed site can still be the one with the most links.
 * A link whose host cannot be read (a number address, another script) goes under "?" alone: all of them together
 * are treated as one site, the worst case for the named ones.
 * Text that starts with www. counts only when a real host name follows ("www.zomato.com", not "www.haha"),
 * and http:// only when a letter or a digit follows ("https://..." is not a link).
 */
export const countLinks = (text: string, from: Map<string, number>): number => {
  if (!MAYBE.test(text)) return 0;
  let n = 0;
  // exec on the one shared pattern, not matchAll (which copies the pattern for every message). With matchAll and no
  // quick test, the built app took about 1.5 s longer from chat to menu in Chromium (measured 24 Dec 2026).
  LINK.lastIndex = 0;
  for (let m = LINK.exec(text); m; m = LINK.exec(text)) {
    const host = hostOf(m[1] ?? m[2]);
    if (!host && (m[1] === undefined || !/[\p{L}\p{N}]/u.test(m[1]))) continue;
    n++;
    const key = host ? siteOf(host) ?? '?' + host : '?';
    from.set(key, (from.get(key) || 0) + 1);
  }
  return n;
};

/** The named site with more links than any other host, when it has LINKS.site or more. Nothing on a tie, or when an unnamed host or the unreadable links lead. */
export const topSite = (from: Map<string, number>): string | null => {
  let best = '', n = 0, tie = false;
  for (const [k, c] of from) {
    if (c > n) { best = k; n = c; tie = false; } else if (c === n) tie = true;
  }
  return !tie && n >= LINKS.site && !best.startsWith('?') ? best : null;
};
