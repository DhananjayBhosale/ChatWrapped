// Reads a WhatsApp or Arattai chat export (.txt) into messages.
// Everything here runs on the user's device; nothing is sent anywhere.
//
// Handles Android ("12/03/26, 10:30 pm - Name: text") and iPhone
// ("[12/03/26, 10:30:15 PM] Name: text") exports, 12 and 24 hour clocks,
// day/month, month/day and year-first dates, multi-line messages,
// group notices, media, deleted and edited messages.
//
// Arattai (Zoho) exports a zip with chat_messages.txt. Arattai does not document the line format, so
// this also reads the other common shapes: dates with month names ("9 Dec 2026, 10:30 PM - Name: text",
// "Dec 9, 2026 10:30 PM"), year-first dates ("2026-12-09 22:30:15 Name: text"), a "|" between the time
// and the name, and a date written once on its own line with only times on the lines under it.

import type { DateOrder, MediaKind, Message, ParseResult } from '../types';

// Start of a message line: date, time, optional AM/PM, then " - " (Android) or "] " (iPhone).
// Arabic phones put a right-to-left mark after each part of the date and use the Arabic comma ("١٢/٣/٢٠٢٦، ١٠:٣٠ م").
// Group 8 is an AM/PM word written in another script (Marathi "म.उ.", Punjabi "ਬਾ.ਦੁ." …), only accepted
// right before the " - " or "]" that ends the date part, so it is never glued onto the sender's name.
const LINE =
  /^\[?(\d{1,4})\u200f?[./-]\u200f?(\d{1,2})\u200f?[./-]\u200f?(\d{1,4})[\u200e\u200f]?[,،]?\s+(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?(?:\s*([aApP])\.?\s*[mM]\.?|\s*([^\s\d\]\-–:,.][^\s\]]{0,15}(?:\s[^\s\d\]\-–]{1,15})?)(?=\]|\s*[-–|•·]\s))?\]?(?:\s*[-–|•·]\s+|\s+)/;

// AM/PM written in the phone's language. Keys have dots and spaces removed.
// 'a' = AM, 'p' = PM, 'n' = "at night" (after 6 it is PM, before it AM: रात्री १०:०० is 10 PM, रात्री १:०० is 1 AM).
const NATIVE_AMPM: Record<string, 'a' | 'p' | 'n'> = {
  'मपू': 'a', 'मउ': 'p', // Marathi (Android writes म.पू. / म.उ.)
  // Times of day some phones write instead of AM/PM (Marathi, then Hindi).
  'पहाटे': 'a', 'सकाळी': 'a', 'सकाळ': 'a', 'दुपारी': 'p', 'दुपार': 'p', 'संध्याकाळी': 'p', 'सायंकाळी': 'p', 'संध्याकाळ': 'p', 'रात्री': 'n', 'रात्र': 'n',
  'सुबह': 'a', 'दोपहर': 'p', 'शाम': 'p', 'रात': 'n',
  'पूर्वाह्न': 'a', 'अपराह्न': 'p', // Hindi, Nepali
  'ಪೂರ್ವಾಹ್ನ': 'a', 'ಅಪರಾಹ್ನ': 'p', // Kannada
  'ਪੂਦੁ': 'a', 'ਬਾਦੁ': 'p', // Punjabi
  'পূর্বাহ্ণ': 'a', 'অপরাহ্ণ': 'p', // Bengali
  'முற்பகல்': 'a', 'பிற்பகல்': 'p', // Tamil
  'పూర్వాహ్నం': 'a', 'అపరాహ్నం': 'p', // Telugu
  'ص': 'a', 'م': 'p', // Arabic
  'قبلدوپہر': 'a', 'بعددوپہر': 'p', // Urdu
  'قظ': 'a', 'بظ': 'p', // Persian
};
const ampmKey = (s: string) => s.replace(/[.\s\u200c-\u200f]/g, '');

// Phones set to Marathi, Bengali, Nepali, Arabic… write dates with their own digits ("२५/१२/२५, ९:०५").
const DIGIT_ZEROS = [0x660, 0x6f0, 0x7c0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0xde6, 0xe50, 0xed0, 0xf20, 0x1040, 0x1090, 0x17e0, 0x1810, 0xff10];
const asciiDigit = (ch: string): string => {
  const cp = ch.charCodeAt(0);
  for (const z of DIGIT_ZEROS) if (cp >= z && cp <= z + 9) return String(cp - z);
  return ch;
};
/** Turns other digit sets into 0-9 at the start of a line. Keeps the length, so offsets still match the original line. */
const asciiHead = (line: string): string => {
  // A date line starts with a digit (or "[" then a digit). Only look further when that digit isn't 0-9.
  if (line.charCodeAt(line.charCodeAt(0) === 91 ? 1 : 0) < 0x80) return line;
  return line.slice(0, 40).replace(/\p{Nd}/gu, asciiDigit) + line.slice(40);
};

// Month names, for exports that write "9 Dec 2026" or "December 9, 2026".
const MONTHS: Record<string, number> = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5, jun: 6, june: 6,
  jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
};
const WEEKDAY = '(?:(?:mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun)(?:day|nesday|sday|urday)?,?\\s+)?';
// "9 Dec 2026", "09-Dec-2026" and "Dec 9, 2026" (an optional weekday first), at the start of a line.
const DMON = new RegExp(`^(\\[?)${WEEKDAY}(\\d{1,2})(?:st|nd|rd|th)?[\\s-]([A-Za-z]{3,9})\\.?[\\s,-]+(\\d{4}|\\d{2}(?=,))`, 'i');
const MOND = new RegExp(`^(\\[?)${WEEKDAY}([A-Za-z]{3,9})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})`, 'i');
/** Rewrites a month-name date at the start of a line as "2026-12-09" (year first, so it can't be misread). */
const monthHead = (line: string): string | null => {
  let m = DMON.exec(line), day: string, mon: string, year: string;
  if (m) [day, mon, year] = [m[2], m[3], m[4]];
  else if ((m = MOND.exec(line))) [mon, day, year] = [m[2], m[3], m[4]];
  else return null;
  const month = MONTHS[mon.toLowerCase()];
  if (!month) return null;
  const y = year.length === 2 ? `20${year}` : year;
  return `${m[1]}${y}-${String(month).padStart(2, '0')}-${day.padStart(2, '0')}${line.slice(m[0].length)}`;
};

// A line that is only a date (a day header). The messages under it give only a time.
const DATE_ONLY = /^\[?(\d{1,4})[./-](\d{1,2})[./-](\d{1,4})\]?$/;
// A message line that starts with only a time: "10:30 PM - Name: text", "[22:30] Name: text".
const TIME_LINE = /^\[?(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?(?:\s*([aApP])\.?\s*[mM]\.?)?\]?(?:\s*[-–|•·]\s+|\s+)/;

/** The next line with text starts with a time and a "Name: " (so the line before it was a day header). */
const startsWithTime = (lines: string[], from: number): boolean => {
  for (let j = from; j < Math.min(lines.length, from + 3); j++) {
    const l = lines[j].replace(/^[‎‏﻿]+/, '');
    if (!l.trim()) continue;
    const t = TIME_LINE.exec(l);
    return !!t && l.slice(t[0].length).indexOf(': ') > 0;
  }
  return false;
};

// Invisible direction marks and isolates WhatsApp puts around names and notices.
const MARKS = /[‎‏‪-‮⁦-⁩﻿]/g;

const EDITED = /\s*<?‎?This message was edited>?\s*$/i;
const DELETED = /^(this message (was|has been) deleted\.?|you deleted this message\.?|message deleted\.?|this message was deleted by (an )?admin\b.*|waiting for this message.*)$/i;

// Group notices that slip through with a colon inside quotes ("X changed the subject from "a: b"…").
// Only that exact shape: a notice verb, then an opening quote. A contact saved as Ravi "RK" Kumar
// or "Sharma ji left wing" is a person, not a notice.
const NOTICE_SENDER = /\s(changed|created|renamed)\s[^"“”]*["“”]/i;

// "+91 98765 43210 changed to +91 91234 56789": a member who is not in the contacts got a new number.
const PHONE = String.raw`\+?\d[\d\s()-]{6,}\d`;
const NUMBER_CHANGE = new RegExp(`^(${PHONE}) changed to (${PHONE})$`);

const EXT: Record<string, MediaKind> = {
  jpg: 'photo', jpeg: 'photo', png: 'photo', heic: 'photo',
  webp: 'sticker',
  mp4: 'video', mov: 'video', '3gp': 'video', mkv: 'video',
  opus: 'voice', ogg: 'voice', m4a: 'voice', aac: 'voice', mp3: 'voice', amr: 'voice',
  gif: 'gif',
  pdf: 'document', doc: 'document', docx: 'document', xls: 'document', xlsx: 'document', ppt: 'document', pptx: 'document', txt: 'document', zip: 'document', apk: 'document',
  vcf: 'contact',
};

const KIND: Record<string, MediaKind> = {
  image: 'photo', audio: 'voice', 'voice note': 'voice', 'voice message': 'voice', 'contact card': 'contact', file: 'document',
};

/** What kind of media a message is, or null for a normal text message. */
export const mediaKind = (content: string): MediaKind | null => {
  const c = content.trim();
  if (/^<media omitted>$/i.test(c) || c === 'null') return 'media';
  // The whole message, or (iPhone documents) "Report.pdf • 3 pages document omitted". Not a sentence that ends in it.
  const omitted = c.match(/^[<[(]?(image|photo|video|audio|voice note|voice message|sticker|gif|document|file|contact|contact card|location)\s+omitted[>\])]?$/i) || c.match(/•.*\s(document)\s+omitted$/i);
  if (omitted) {
    const k = omitted[1].toLowerCase();
    return KIND[k] || (k as MediaKind);
  }
  if (/^<.+ omitted>$/i.test(c)) return 'media';
  const att = c.match(/<attached:\s*[^>]*?\.(\w+)>$/i) || c.match(/\.(\w{2,4})\s+\(file attached\)/i)
    || c.match(/^\[?(?:attachment|attached|file):\s*[^\]\n]*\.(\w{2,4})\]?$/i);
  if (att) return EXT[att[1].toLowerCase()] || 'document';
  // A message that is only a file name (an export "with media" that names the file it saved).
  const bare = c.match(/^[^\s/\\<>]{1,120}\.(\w{2,4})$/);
  if (bare && EXT[bare[1].toLowerCase()] && !/^https?:/i.test(c)) return EXT[bare[1].toLowerCase()];
  if (/^location:\s*https?:\/\//i.test(c) || /^live location shared$/i.test(c)) return 'location';
  if (/^(view once (photo|video|voice message)|this message was sent with view once)/i.test(c)) return 'media';
  // Android writes the placeholder in the phone's language, always as the whole message in angle brackets
  // ("<Medien ausgeschlossen>", "<Multimedia omitido>"). Letters and spaces only, so "<3" or "<b>x</b>" stay text,
  // and at least two words (one is enough in scripts written without spaces: Chinese, Japanese, Thai…),
  // so a typed "<sigh>", "<हाहा>" or "<вздох>" stays text.
  const ph = c.match(/^<([\p{L}\p{M}][\p{L}\p{M} \u00a0\u200c\u200d.'’-]{2,60})>$/u);
  if (ph && (/[ \u00a0]/.test(ph[1]) || /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}\u30fc]+$/u.test(ph[1]))) return 'media';
  return null;
};

interface Raw {
  a: number; b: number; c: number;
  h: number; mi: number; s: number; ap: string | undefined;
  sender: string; content: string;
  /** The date was written with a month name, so it is already year-month-day and settles nothing about the others. */
  ymd?: boolean;
}

const buildDate = (r: Raw, order: DateOrder): Date | null => {
  let day: number, month: number, year: number;
  if (r.ymd || order === 'YMD') [year, month, day] = [r.a, r.b, r.c];
  else if (order === 'MDY') [month, day, year] = [r.a, r.b, r.c];
  else [day, month, year] = [r.a, r.b, r.c];
  if (year < 100) year += 2000;
  // Thai phones write the Buddhist-calendar year (2569 = 2026).
  else if (year > 2400) year -= 543;
  let h = r.h;
  if (r.ap) h = (h % 12) + (r.ap === 'p' || (r.ap === 'n' && h % 12 >= 6) ? 12 : 0);
  const d = new Date(year, month - 1, day, h, r.mi, r.s);
  // Refuse dates that roll over (31/02 would otherwise become 3 March).
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day || h > 23 || r.mi > 59) return null;
  return d;
};

/** Picks day/month vs month/day by looking at every date, not just the first few. */
export const detectDateOrder = (all: Raw[], preferred: DateOrder = 'DMY'): { order: DateOrder; ambiguous: boolean } => {
  const raws = all.filter(r => !r.ymd);
  if (raws.length === 0 && all.length) return { order: 'YMD', ambiguous: false };
  if (raws.length === 0) return { order: preferred, ambiguous: false };
  if (raws.some(r => r.a > 31)) return { order: 'YMD', ambiguous: false };
  const dmyOk = raws.every(r => r.b <= 12 && r.a >= 1 && r.b >= 1);
  const mdyOk = raws.every(r => r.a <= 12 && r.a >= 1 && r.b >= 1);
  if (dmyOk && !mdyOk) return { order: 'DMY', ambiguous: false };
  if (mdyOk && !dmyOk) return { order: 'MDY', ambiguous: false };
  if (!dmyOk && !mdyOk) return { order: preferred, ambiguous: false };
  // Both readings are possible: the right one keeps messages in time order.
  const backwards = (order: DateOrder) => {
    let n = 0, prev = -Infinity;
    for (const r of raws) {
      const d = buildDate(r, order);
      if (!d) { n++; continue; }
      const t = d.getTime();
      if (t < prev - 60_000) n++;
      prev = t;
    }
    return n;
  };
  const bd = backwards('DMY'), bm = backwards('MDY');
  if (bd < bm) return { order: 'DMY', ambiguous: false };
  if (bm < bd) return { order: 'MDY', ambiguous: false };
  // Every date reads the same both ways (or there is no evidence at all).
  const sameBothWays = raws.every(r => r.a === r.b);
  return { order: preferred, ambiguous: !sameBothWays };
};

export interface ParseOptions {
  /** Force a date order (after asking the user). */
  dateOrder?: DateOrder;
  /** Called now and then with 0..1 while reading. */
  onProgress?: (p: number) => void;
}

export const parseChatText = (text: string, opts: ParseOptions = {}): ParseResult => {
  const lines = text.split(/\r?\n/);
  const raws: Raw[] = [];
  let last: Raw | null = null;
  let skipped = 0;
  let unknownMarker: string | undefined;
  let unknownLines = 0;
  // The date from the last day header line, for exports that write the date once above a day's messages.
  let day: [number, number, number] | null = null;
  let dayYmd = false;
  const newNumber = new Map<string, string>();

  for (let i = 0; i < lines.length; i++) {
    if (opts.onProgress && i % 20000 === 0) opts.onProgress(i / lines.length);
    const original = lines[i].replace(/^[‎‏﻿]+/, '');
    // A month-name date is read as "2026-12-09", but only when the line then reads as a message or a day header;
    // otherwise it is text and stays exactly as written.
    const named = monthHead(original);
    let line = original;
    let head = asciiHead(line);
    let ymd = false;
    if (named && (LINE.test(named) || DATE_ONLY.test(named.trim()))) { line = named; head = named; ymd = true; }
    // A date on its own line, followed by a line that starts with only a time: a day header.
    const dOnly = DATE_ONLY.exec(head.trim());
    if (dOnly && startsWithTime(lines, i + 1)) { day = [+dOnly[1], +dOnly[2], +dOnly[3]]; dayYmd = ymd; last = null; continue; }
    let m = LINE.exec(head);
    let dmy: [number, number, number] | null = null;
    let tm: { h: string; mi: string; s?: string; ap?: string } | null = null;
    if (m) {
      dmy = [+m[1], +m[2], +m[3]];
      tm = { h: m[4], mi: m[5], s: m[6], ap: m[7] };
    } else if (day && (m = TIME_LINE.exec(head)) && line.slice(m[0].length).indexOf(': ') > 0) {
      dmy = day;
      ymd = dayYmd;
      tm = { h: m[1], mi: m[2], s: m[3], ap: m[4] };
    }
    if (!m || !dmy || !tm) {
      if (last && line.length) last.content += '\n' + line.replace(MARKS, '');
      continue;
    }
    const rest = line.slice(m[0].length);
    const sep = rest.indexOf(': ');
    if (sep <= 0 || sep > 80) { // a notice ("X added Y")
      const nc = NUMBER_CHANGE.exec(rest.replace(MARKS, '').trim());
      if (nc && nc[1] !== nc[2]) newNumber.set(nc[1], nc[2]);
      last = null; skipped++; continue;
    }
    const sender = rest.slice(0, sep).replace(MARKS, '').replace(/^~\s*/, '').trim();
    let content = rest.slice(sep + 2);
    if (!sender || NOTICE_SENDER.test(sender)) { last = null; skipped++; continue; }

    // iPhone marks notices, media and deletions with an invisible mark at the start.
    if (/^[‎‏]/.test(content)) {
      const clean = content.replace(MARKS, '').trim();
      if (!mediaKind(clean) && !DELETED.test(clean) && !/^<attached:/i.test(clean)) { last = null; skipped++; continue; }
    }
    content = content.replace(MARKS, '');
    let ap = tm.ap?.toLowerCase();
    if (m[8]) {
      ap = NATIVE_AMPM[ampmKey(m[8])];
      if (!ap) {
        // A word we don't know where AM/PM would be. If most dated lines have one, the phone writes
        // AM/PM in a language we can't read (reported below). If only a few do, they are text that
        // happens to look like a date (a pasted log line): keep it with the message before.
        unknownMarker ??= m[8]; unknownLines++;
        if (last && line.length) last.content += '\n' + line.replace(MARKS, '');
        continue;
      }
    }
    last = {
      a: dmy[0], b: dmy[1], c: dmy[2], h: +tm.h, mi: +tm.mi, s: tm.s ? +tm.s : 0,
      ap, sender, content, ...(ymd ? { ymd } : {}),
    };
    raws.push(last);
  }

  const { order, ambiguous } = opts.dateOrder
    ? { order: opts.dateOrder, ambiguous: false }
    : detectDateOrder(raws);

  // One person, not two: messages from the old number count under the newest one.
  const latest = (name: string) => { for (let i = 0; i < 10 && newNumber.has(name); i++) name = newNumber.get(name)!; return name; };
  if (newNumber.size) for (const r of raws) r.sender = latest(r.sender);

  const messages: Message[] = [];
  for (const r of raws) {
    const date = buildDate(r, order);
    if (!date) { skipped++; continue; }
    let content = r.content.replace(EDITED, '').trim();
    const edited = content.length !== r.content.trim().length;
    const media = mediaKind(content);
    if (media) messages.push({ date, sender: r.sender, content: '', kind: 'media', media });
    else if (DELETED.test(content)) messages.push({ date, sender: r.sender, content: '', kind: 'deleted' });
    else messages.push({ date, sender: r.sender, content, kind: 'text', ...(edited ? { edited } : {}) });
  }
  // Exports are in order, but be safe (and stable).
  messages.sort((x, y) => x.date.getTime() - y.date.getTime());
  opts.onProgress?.(1);
  return { messages, dateOrder: order, ambiguous, skipped, lineCount: lines.length, ...(unknownMarker && unknownLines * 2 > unknownLines + raws.length ? { unknownTimeMarker: unknownMarker } : {}) };
};

/** "WhatsApp Chat with College Gang.txt" or "Arattai Chat - Priya.zip" -> the chat's name. */
export const chatNameFromFile = (fileName: string): string | null => {
  const base = fileName.replace(/\.(txt|zip)$/i, '').trim();
  const m = base.match(/^(?:WhatsApp|Arattai) Chat\s*(?:with|-|–|:)\s*(.+)$/i);
  if (m) return m[1].replace(/\s*\(\d+\)$/, '').trim() || null;
  return null;
};
