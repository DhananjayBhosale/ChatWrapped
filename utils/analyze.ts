// Turns messages into the numbers the story shows. Pure and local.

import type { Analysis, Award, Count, MediaKind, Message, Personality, UserStat } from '../types';
import { countLinks, topSite } from './links';
import { GM, GN, LAUGH_EMOJI, LAUGH_TEXT, LONG_LAUGH, emojiKey, emojisIn, isContentWord, isStop, tokenize } from './text';

export const COLORS = ['#ff5a36', '#2f5bff', '#16a34a', '#b45cf0', '#f59e0b', '#e11d74', '#0891b2', '#7c3aed', '#ca8a04', '#0d9488', '#4f46e5', '#dc2626'];

const DAY = 86_400_000;
const HOUR = 3_600_000;

/** A message that ends a conversation: nobody owes an answer to it. */
export const SIGN_OFF = /^(?:ok+|okay|k+|bye+|ok bye|chal(?:o)? bye|tata|ttyl|tc|take care|see (?:you|ya)|cya|gn+|good\s*night|shubh\s*ratri|thanks?|thank you|thx|ty|done|theek hai|thik hai|chalo|accha|achha|haan|hmm+|(?:ha){2,}|(?:he){2,}|lo+l|😂+|🤣+|👍|🙏)[\s.!,🙏👍😊🙂❤️😴🌙]*$/iu;

/** Day key in the phone's own time (not UTC), so 1:30 AM stays on its own date. */
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const daysBetween = (a: Date, b: Date) => Math.round((dayStart(b).getTime() - dayStart(a).getTime()) / DAY);

const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

const top = <T,>(m: Map<T, number>, n: number): Count<T>[] =>
  [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([key, v]) => ({ key, n: v }));

/** Which year the story should open on. In January the newest year is nearly empty, so use the one before. */
export const defaultYear = (messages: Message[]): number | null => {
  if (!messages.length) return null;
  const last = messages[messages.length - 1].date;
  const y = last.getFullYear();
  const firstOfYear = messages.find(m => m.date.getFullYear() === y)!.date;
  const hasPrev = messages[0].date.getFullYear() < y;
  if (hasPrev && daysBetween(firstOfYear, last) < 28) return y - 1;
  return y;
};

export const yearsIn = (messages: Message[]) => {
  const totals: Record<number, number> = {};
  for (const m of messages) totals[m.date.getFullYear()] = (totals[m.date.getFullYear()] || 0) + 1;
  return totals;
};

interface U {
  messages: number; textMessages: number; words: number; emojis: Map<string, number>; emojiForm: Map<string, string>;
  wordFreq: Map<string, number>; replies: number[]; gm: number; gn: number; laughs: number;
  media: Partial<Record<MediaKind, number>>; mediaTotal: number; starts: number; night: number; early: number;
  leftOnRead: number; doubleTexts: number; emojiCount: number;
}
const newU = (): U => ({
  messages: 0, textMessages: 0, words: 0, emojis: new Map(), emojiForm: new Map(), wordFreq: new Map(), replies: [],
  gm: 0, gn: 0, laughs: 0, media: {}, mediaTotal: 0, starts: 0, night: 0, early: 0, leftOnRead: 0, doubleTexts: 0, emojiCount: 0,
});

/** Words one person uses far more than everyone else. */
const signatureWords = (mine: Map<string, number>, all: Map<string, number>, myTotal: number, allTotal: number): string[] => {
  const others = Math.max(1, allTotal - myTotal);
  const scored: [string, number][] = [];
  for (const [w, c] of mine) {
    if (c < 3) continue;
    const rest = (all.get(w) || 0) - c;
    const ratio = (c / Math.max(1, myTotal)) / ((rest + 1) / others);
    scored.push([w, Math.log(c + 1) * Math.min(ratio, 20)]);
  }
  return scored.sort((a, b) => b[1] - a[1]).slice(0, 4).map(([w]) => w);
};

/**
 * When the biggest day gets its words. The day needs enough written messages, and so do the other days.
 * A word must be in `messages` messages of the day from `senders` people, and the share of the day's messages
 * that have it must be `ratio` times the share on other days. A word longer than `letters` does not fit the slide.
 */
const DAY_WORDS = { dayMessages: 20, otherMessages: 50, messages: 4, senders: 2, ratio: 3, show: 3, letters: 14 };
// Not a word of the day: an @mention, an email address, a link written without http, or anything with a digit in it.
const NOT_A_WORD = /[@/\p{N}]|\p{L}\.\p{L}/u;
// "yaaar", "achaaaa": a stretched word is a mood, not what the day was about.
const STRETCHED = /(\p{L})\1\1/u;

/**
 * What one day was about: the words said in far more of its messages than on all other days.
 * Messages are compared with messages: a word counts once per message on both sides, so one message that repeats
 * a word ("goa goa goa"), or one very long message, changes nothing. `wordMessages` is the number of written
 * messages of the whole period that have each word; `names` are words from the names of everyone in the file,
 * also people who did not write in this period. Returns nothing when any rule in DAY_WORDS is not met.
 */
const dayWordsOf = (msgs: Message[], day: Date, wordMessages: Map<string, number>, names: Set<string>): string[] => {
  const y = day.getFullYear(), mo = day.getMonth(), d = day.getDate();
  const seen = new Map<string, { n: number; by: Set<string> }>();
  let texts = 0, dayTexts = 0;
  for (const m of msgs) {
    if (m.kind !== 'text') continue;
    texts++;
    if (m.date.getDate() !== d || m.date.getMonth() !== mo || m.date.getFullYear() !== y) continue;
    dayTexts++;
    const plain = m.content.split(/\s+/).filter(t => !NOT_A_WORD.test(t)).join(' ');
    for (const w of new Set(tokenize(plain))) {
      if (!isContentWord(w) || names.has(w) || STRETCHED.test(w) || [...w].length > DAY_WORDS.letters) continue;
      let e = seen.get(w);
      if (!e) { e = { n: 0, by: new Set() }; seen.set(w, e); }
      e.n++; e.by.add(m.sender);
    }
  }
  const otherTexts = texts - dayTexts;
  if (dayTexts < DAY_WORDS.dayMessages || otherTexts < DAY_WORDS.otherMessages) return [];
  const scored: [string, number][] = [];
  for (const [w, e] of seen) {
    if (e.n < DAY_WORDS.messages || e.by.size < DAY_WORDS.senders) continue;
    // Messages with the word on other days. One more is added, so a word never seen elsewhere still needs a real count here.
    const rest = Math.max(0, (wordMessages.get(w) || 0) - e.n) + 1;
    const ratio = (e.n / dayTexts) / (rest / otherTexts);
    // Whole numbers decide, so a word at exactly 3 times is not lost to rounding.
    if (e.n * otherTexts >= DAY_WORDS.ratio * rest * dayTexts) scored.push([w, Math.log(e.n + 1) * Math.min(ratio, 20)]);
  }
  return scored.sort((a, b) => b[1] - a[1]).slice(0, DAY_WORDS.show).map(([w]) => w);
};

const fmtHour = (h: number) => `${h % 12 || 12} ${h >= 12 ? 'PM' : 'AM'}`;

export const formatDuration = (sec: number): string => {
  if (sec < 60) return `${Math.max(1, Math.round(sec))} sec`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  if (h < 24) return m ? `${h} h ${m} min` : `${h} h`;
  const d = Math.floor(h / 24), hh = h % 24;
  return hh ? `${d} d ${hh} h` : `${d} d`;
};

export const analyze = (all: Message[], year: number | null): Analysis => {
  const msgs = year === null ? all : all.filter(m => m.date.getFullYear() === year);
  const yearTotals = yearsIn(all);
  const yearOptions = Object.keys(yearTotals).map(Number).sort((a, b) => b - a);

  const users = new Map<string, U>();
  const u = (name: string) => { let x = users.get(name); if (!x) { x = newU(); users.set(name, x); } return x; };

  const hourly = new Array(24).fill(0);
  const weekday = new Array(7).fill(0);
  const daily = new Map<string, number>();
  const perMinute = new Map<number, number>();
  const allWords = new Map<string, number>();
  const allEmojis = new Map<string, number>();
  const emojiForm = new Map<string, string>();
  const phrases = new Map<string, { n: number; by: Map<string, number> }>();
  const pairReplies = new Map<string, number>();
  let longest: Analysis['longestMessage'] = null;
  let first: Analysis['firstMessage'] = null;
  let silence: Analysis['silence'] = null;
  let longestLaugh = '', longestLaughBy = '';
  let laughTotal = 0, gmTotal = 0, gnTotal = 0;
  const mediaTotals: Partial<Record<MediaKind, number>> = {};
  const linksFrom = new Map<string, number>();
  let links = 0;
  let mediaTotal = 0;
  let quickReplies = 0;

  // People's names (from @mentions) are not anyone's signature word.
  const nameWords = new Set<string>();
  for (const m of msgs) for (const w of tokenize(m.sender)) nameWords.add(w);
  // For the words of the biggest day: in how many written messages each word is, and the names of everyone in the file.
  const wordMessages = new Map<string, number>();
  const inThis = new Set<string>();

  // Left on read: when the other person's first message still waiting for an answer was sent.
  // A sign-off ("gn", "ok bye", "haha") is not waiting for anything.
  const signsOff = (m: Message) => m.kind === 'text' && SIGN_OFF.test(m.content.trim());
  let waitingSince: number | null = null;
  const longestWait = new Map<string, number>();
  msgs.forEach((m, i) => {
    const s = u(m.sender);
    s.messages++;
    const t = m.date.getTime();
    const h = m.date.getHours();
    hourly[h]++;
    weekday[m.date.getDay()]++;
    if (h < 5) s.night++; else if (h < 9) s.early++;
    const dk = dayKey(m.date);
    daily.set(dk, (daily.get(dk) || 0) + 1);
    const minute = Math.floor(t / 60_000);
    perMinute.set(minute, (perMinute.get(minute) || 0) + 1);

    const prev = i > 0 ? msgs[i - 1] : null;
    if (prev) {
      const gap = t - prev.date.getTime();
      if (prev.sender !== m.sender) {
        if (gap <= 6 * HOUR) {
          s.replies.push(gap / 1000);
          if (gap <= 90_000) quickReplies++;
        }
        if (gap <= 10 * 60_000) {
          const k = [prev.sender, m.sender].sort().join('\u0000');
          pairReplies.set(k, (pairReplies.get(k) || 0) + 1);
        }
        if (waitingSince !== null && t - waitingSince >= DAY) {
          s.leftOnRead++;
          const wait = t - waitingSince;
          if (wait > (longestWait.get(m.sender) || 0)) longestWait.set(m.sender, wait);
        }
        waitingSince = null;
      } else if (gap >= DAY) {
        s.doubleTexts++;
      }
      if (gap >= 6 * HOUR) s.starts++;
      if (!silence || gap / HOUR > silence.hours) silence = { hours: gap / HOUR, start: prev.date, end: m.date, breaker: m.sender };
    } else {
      s.starts++;
    }
    if (signsOff(m)) waitingSince = null;
    else if (waitingSince === null) waitingSince = t;

    if (m.kind === 'media') {
      const k = m.media || 'media';
      s.media[k] = (s.media[k] || 0) + 1; s.mediaTotal++;
      mediaTotals[k] = (mediaTotals[k] || 0) + 1; mediaTotal++;
      return;
    }
    if (m.kind !== 'text') return;

    s.textMessages++;
    const text = m.content;
    if (!first) first = { sender: m.sender, content: text, date: m.date };
    links += countLinks(text, linksFrom);
    const words = tokenize(text);
    s.words += words.length;
    if (!longest || words.length > longest.words) longest = { sender: m.sender, content: text, date: m.date, words: words.length };

    const es = emojisIn(text);
    for (const e of es) {
      const k = emojiKey(e);
      s.emojis.set(k, (s.emojis.get(k) || 0) + 1);
      allEmojis.set(k, (allEmojis.get(k) || 0) + 1);
      if (!emojiForm.has(k) || e.includes('️')) emojiForm.set(k, e);
    }
    s.emojiCount += es.length;

    inThis.clear();
    for (const w of words) {
      if (!isContentWord(w) || nameWords.has(w)) continue;
      s.wordFreq.set(w, (s.wordFreq.get(w) || 0) + 1);
      allWords.set(w, (allWords.get(w) || 0) + 1);
      if (!inThis.has(w)) { inThis.add(w); wordMessages.set(w, (wordMessages.get(w) || 0) + 1); }
    }
    for (let j = 0; j < words.length - 1; j++) {
      const a = words[j], b = words[j + 1];
      if (isStop(a) && isStop(b)) continue;
      if (nameWords.has(a) || nameWords.has(b)) continue;
      if (/^\p{N}+$/u.test(a) || /^\p{N}+$/u.test(b) || a === b) continue;
      const p = `${a} ${b}`;
      let e = phrases.get(p);
      if (!e) { e = { n: 0, by: new Map() }; phrases.set(p, e); }
      e.n++; e.by.set(m.sender, (e.by.get(m.sender) || 0) + 1);
    }

    if (GM.test(text)) { s.gm++; gmTotal++; }
    if (GN.test(text)) { s.gn++; gnTotal++; }
    if (LAUGH_TEXT.test(text) || LAUGH_EMOJI.test(text)) { s.laughs++; laughTotal++; }
    for (const l of text.match(LONG_LAUGH) || []) if (l.length > longestLaugh.length) { longestLaugh = l.toLowerCase(); longestLaughBy = m.sender; }
  });

  const total = msgs.length;
  const names = [...users.keys()].sort((a, b) => users.get(b)!.messages - users.get(a)!.messages);
  // A group stays a group in a year when only two of its members wrote.
  const isGroup = names.length > 2 || new Set(all.map(m => m.sender)).size > 2;
  const totalWords = [...allWords.values()].reduce((a, b) => a + b, 0);

  const userStats: UserStat[] = names.map((name, i) => {
    const s = users.get(name)!;
    const myWords = [...s.wordFreq.values()].reduce((a, b) => a + b, 0);
    return {
      name, color: COLORS[i % COLORS.length], messages: s.messages, textMessages: s.textMessages, words: s.words,
      avgWords: s.textMessages ? s.words / s.textMessages : 0,
      emojis: top(s.emojis, 5).map(c => ({ key: emojiForm.get(c.key) || c.key, n: c.n })), emojiCount: s.emojiCount,
      signature: signatureWords(s.wordFreq, allWords, myWords, totalWords),
      replyCount: s.replies.length, replyMedianSec: s.replies.length >= 20 ? median(s.replies) : null,
      gm: s.gm, gn: s.gn, laughs: s.laughs, media: s.media, mediaTotal: s.mediaTotal, starts: s.starts,
      night: s.night, early: s.early, leftOnRead: s.leftOnRead, doubleTexts: s.doubleTexts,
    };
  });

  // Days, streak, biggest day
  const dayKeys = [...daily.keys()].sort();
  let streak = { days: 0, start: null as Date | null, end: null as Date | null };
  let run = 0, runStart: Date | null = null, prevDay: Date | null = null;
  for (const k of dayKeys) {
    const [y, mo, d] = k.split('-').map(Number);
    const day = new Date(y, mo - 1, d);
    if (prevDay && daysBetween(prevDay, day) === 1) run++; else { run = 1; runStart = day; }
    if (run > streak.days) streak = { days: run, start: runStart, end: day };
    prevDay = day;
  }
  let biggest: Analysis['biggestDay'] = null;
  for (const [k, n] of daily) {
    if (!biggest || n > biggest.n) { const [y, mo, d] = k.split('-').map(Number); biggest = { date: new Date(y, mo - 1, d), n, times: 0, words: [] }; }
  }
  const activeDays = daily.size;
  const perDay = activeDays ? total / activeDays : 0;
  if (biggest) biggest.times = perDay ? biggest.n / perDay : 0;
  if (biggest) {
    const names = new Set<string>();
    for (const sender of new Set(all.map(m => m.sender))) for (const w of tokenize(sender)) names.add(w);
    biggest.words = dayWordsOf(msgs, biggest.date, wordMessages, names);
  }

  // Calendar: the whole year, or the last 365 days of the chat for "All time".
  let calStart: Date;
  let calLen: number;
  if (year !== null) { calStart = new Date(year, 0, 1); calLen = daysBetween(calStart, new Date(year, 11, 31)) + 1; }
  else {
    const end = msgs.length ? dayStart(msgs[msgs.length - 1].date) : dayStart(new Date());
    calStart = new Date(end.getTime() - 364 * DAY); calStart = dayStart(new Date(calStart.getTime() + 12 * HOUR)); calLen = 365;
  }
  const calendar = { start: calStart, counts: Array.from({ length: calLen }, (_, i) => daily.get(dayKey(new Date(calStart.getFullYear(), calStart.getMonth(), calStart.getDate() + i))) || 0) };

  let rapid = { n: 0, date: null as Date | null };
  for (const [min, n] of perMinute) if (n > rapid.n) rapid = { n, date: new Date(min * 60_000) };

  let peakHour = 0;
  hourly.forEach((n, h) => { if (n > hourly[peakHour]) peakHour = h; });

  let topPhrase: Analysis['topPhrase'] = null;
  for (const [p, e] of phrases) {
    if (e.n >= 10 && (!topPhrase || e.n > topPhrase.n)) {
      const by = top(e.by, 1)[0].key;
      topPhrase = { phrase: p, n: e.n, by };
    }
  }

  // Ghost: in a two-person chat, who left the other on read for a day or more.
  let ghost: Analysis['ghost'] = null;
  if (!isGroup && userStats.length === 2) {
    const [a, b] = userStats;
    const g = a.leftOnRead >= b.leftOnRead ? a : b;
    const o = g === a ? b : a;
    if (g.leftOnRead >= 3) ghost = { name: g.name, other: o.name, count: g.leftOnRead, longestWaitHours: (longestWait.get(g.name) || 0) / HOUR };
  }

  const awards = isGroup ? groupAwards(userStats, pairReplies) : [];
  // Compare like with like: if this is the newest year in the export (still going), compare with the
  // same days of the year before (1 Jan up to the same date and time), not with that whole year.
  let lastMsg: Date | undefined;
  for (const m of all) if (!lastMsg || m.date > lastMsg) lastMsg = m.date;
  const vsSameDays = year !== null && !!lastMsg && lastMsg.getFullYear() === year && !(lastMsg.getMonth() === 11 && lastMsg.getDate() === 31);
  let prevTotal = year !== null ? yearTotals[year - 1] || 0 : 0;
  if (vsSameDays && prevTotal) {
    const cutoff = new Date(year! - 1, lastMsg!.getMonth(), lastMsg!.getDate(), lastMsg!.getHours(), lastMsg!.getMinutes(), 59, 999);
    prevTotal = all.filter(m => m.date.getFullYear() === year! - 1 && m.date <= cutoff).length;
  }
  const vsLastYear = year !== null && prevTotal ? ((total - prevTotal) / prevTotal) * 100 : null;

  const base = {
    year, isGroup, total, activeDays, perDay,
    dateRange: { start: msgs[0]?.date ?? new Date(), end: msgs[msgs.length - 1]?.date ?? new Date() },
    users: userStats, hourly, weekday, peakHour, calendar, biggestDay: biggest, streak,
    silence: silence && (silence as NonNullable<Analysis['silence']>).hours >= 24 ? silence : null,
    rapid, topEmojis: top(allEmojis, 5).map(c => ({ key: emojiForm.get(c.key) || c.key, n: c.n })),
    emojiTotal: [...allEmojis.values()].reduce((a, b) => a + b, 0), topPhrase,
    firstMessage: first, longestMessage: longest, ghost,
    laughs: { total: laughTotal, longest: longestLaugh, longestBy: longestLaughBy }, gmTotal, gnTotal,
    mediaTotals, mediaTotal, links: { n: links, site: topSite(linksFrom) }, awards, yearOptions, yearTotals, vsLastYear, vsSameDays: vsSameDays && vsLastYear !== null, yearInProgress: vsSameDays,
  };
  return { ...base, personality: personality(base, quickReplies) };
};

const groupAwards = (users: UserStat[], pairs: Map<string, number>): Award[] => {
  const out: Award[] = [];
  const best = <T,>(xs: T[], f: (x: T) => number, min = 1) => {
    let b: T | null = null, bv = -Infinity;
    for (const x of xs) { const v = f(x); if (v >= min && v > bv) { b = x; bv = v; } }
    return b;
  };
  const owl = best(users, x => x.night, 10);
  if (owl) out.push({ title: 'Most after midnight', emoji: '🌙', name: owl.name, detail: `${owl.night.toLocaleString('en-IN')} messages after midnight` });
  const bird = best(users, x => x.early, 10);
  if (bird) out.push({ title: 'Most from 5 to 9 AM', emoji: '🌅', name: bird.name, detail: `${bird.early.toLocaleString('en-IN')} messages from 5 to 9 AM` });
  let duo: [string, number] | null = null;
  for (const [k, n] of pairs) if (!duo || n > duo[1]) duo = [k, n];
  if (duo && duo[1] >= 20) out.push({ title: 'Most replies to each other', emoji: '👯', name: duo[0].split('\u0000').join(' & '), detail: `replied to each other ${duo[1].toLocaleString('en-IN')} times` });
  const fast = users.filter(x => x.replyMedianSec !== null).sort((a, b) => a.replyMedianSec! - b.replyMedianSec!)[0];
  if (fast) out.push({ title: 'Fastest replies', emoji: '⚡', name: fast.name, detail: `usually replies in ${formatDuration(fast.replyMedianSec!)}` });
  const mediaKing = best(users, x => x.mediaTotal, 10);
  if (mediaKing) out.push({ title: 'Most shared', emoji: '📎', name: mediaKing.name, detail: `${mediaKing.mediaTotal.toLocaleString('en-IN')} photos, videos and files shared` });
  const writer = best(users.filter(x => x.textMessages >= 50), x => x.avgWords, 1);
  if (writer) out.push({ title: 'Longest messages', emoji: '✍️', name: writer.name, detail: `${writer.avgWords.toFixed(1)} words per message` });
  const quiet = [...users].filter(x => x.messages > 0).sort((a, b) => a.messages - b.messages)[0];
  if (quiet && users.length > 3) out.push({ title: 'Fewest messages', emoji: '🤫', name: quiet.name, detail: `just ${quiet.messages.toLocaleString('en-IN')} messages` });
  return out;
};

const personality = (a: Omit<Analysis, 'personality'>, quickReplies: number): Personality => {
  const t = Math.max(1, a.total);
  const late = (a.hourly[22] + a.hourly[23] + a.hourly[0] + a.hourly[1] + a.hourly[2]) / t;
  const morning = (a.hourly[5] + a.hourly[6] + a.hourly[7] + a.hourly[8]) / t;
  const media = a.mediaTotal / t;
  const laughs = a.laughs.total / t;
  const words = a.users.reduce((s, u) => s + u.words, 0) / Math.max(1, a.users.reduce((s, u) => s + u.textMessages, 0));
  const greet = (a.gmTotal + a.gnTotal) / Math.max(1, a.activeDays);
  const replies = a.users.reduce((sum, u) => sum + u.replyCount, 0);
  // Compete for the title once at least half of 20 or more replies were quick.
  const quickScore = replies >= 20 ? 2 * quickReplies / replies : 0;
  const voice = (a.mediaTotals.voice || 0) / t;

  // What stands out in this chat, said as a count. Never a guess at what kind of chat it is (it may be a work group).
  const pct = (x: number) => `${Math.min(100, Math.round(x * 100))}%`;
  const types: [number, Personality][] = [
    [late / 0.3, { title: 'Late-night messages', emoji: '🌙', line: `${pct(late)} of messages are sent between 10 PM and 3 AM.`, traits: [] }],
    [morning / 0.2, { title: 'Early-morning messages', emoji: '🌅', line: `${pct(morning)} of messages are sent between 5 and 9 AM.`, traits: [] }],
    [voice / 0.06, { title: 'Voice notes', emoji: '🎙️', line: `${pct(voice)} of messages are voice notes.`, traits: [] }],
    [media / 0.22, { title: 'Photos, videos and files', emoji: '📎', line: `${pct(media)} of messages are photos, videos or files.`, traits: [] }],
    [laughs / 0.14, { title: 'Laughs', emoji: '😂', line: `${a.laughs.total.toLocaleString('en-IN')} laughs in ${a.total.toLocaleString('en-IN')} messages.`, traits: [] }],
    [words / 9, { title: 'Long messages', emoji: '✍️', line: `${words.toFixed(1)} words a message on average.`, traits: [] }],
    [greet / 0.6, { title: 'Good mornings and good nights', emoji: '☀️', line: `${(a.gmTotal + a.gnTotal).toLocaleString('en-IN')} of them, on ${a.activeDays.toLocaleString('en-IN')} days with messages.`, traits: [] }],
    [quickScore, { title: 'Quick replies', emoji: '⚡', line: `${quickReplies.toLocaleString('en-IN')} of ${replies.toLocaleString('en-IN')} replies came within 90 seconds.`, traits: [] }],
    [a.streak.days / 30, { title: 'Messages every day', emoji: '🔥', line: `${a.streak.days} days in a row with messages.`, traits: [] }],
  ];
  types.sort((x, y) => y[0] - x[0]);
  const pick = types[0][0] >= 1 ? types[0][1] : { title: 'Steady messages', emoji: '💬', line: `Messages on ${a.activeDays.toLocaleString('en-IN')} days.`, traits: [] as string[] };

  const traits: string[] = [`Busiest at ${fmtHour(a.peakHour)}`];
  if (a.streak.days >= 3) traits.push(`${a.streak.days}-day streak`);
  if (a.topEmojis[0]) traits.push(`Favourite emoji ${a.topEmojis[0].key}`);
  if (pick.title !== 'Long messages') traits.push(`${words.toFixed(1)} words a message`);
  return { ...pick, traits: traits.slice(0, 4) };
};
