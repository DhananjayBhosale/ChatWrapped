// Reads a WhatsApp chat export (.txt) into messages.
// Everything here runs on the user's device; nothing is sent anywhere.
//
// Handles Android ("12/03/26, 10:30 pm - Name: text") and iPhone
// ("[12/03/26, 10:30:15 PM] Name: text") exports, 12 and 24 hour clocks,
// day/month, month/day and year-first dates, multi-line messages,
// group notices, media, deleted and edited messages.

import type { DateOrder, MediaKind, Message, ParseResult } from '../types';

// Start of a message line: date, time, optional AM/PM, then " - " (Android) or "] " (iPhone).
const LINE =
  /^\[?(\d{1,4})[./-](\d{1,2})[./-](\d{1,4}),?\s+(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?(?:\s*([aApP])\.?\s*[mM]\.?)?\]?(?:\s*[-–]\s+|\s+)/;

// Invisible direction marks and isolates WhatsApp puts around names and notices.
const MARKS = /[‎‏‪-‮⁦-⁩﻿]/g;

const EDITED = /\s*<?‎?This message was edited>?\s*$/i;
const DELETED = /^(this message was deleted\.?|you deleted this message\.?|waiting for this message.*)$/i;

// Group notices that slip through with a colon in them ("X changed the subject from "a: b"…").
const NOTICE_SENDER = /["“”]|\s(changed|created|added|removed|left|joined|pinned|deleted|turned)\s/i;

const EXT: Record<string, MediaKind> = {
  jpg: 'photo', jpeg: 'photo', png: 'photo', heic: 'photo',
  webp: 'sticker',
  mp4: 'video', mov: 'video', '3gp': 'video', mkv: 'video',
  opus: 'voice', ogg: 'voice', m4a: 'voice', aac: 'voice', mp3: 'voice', amr: 'voice',
  gif: 'gif',
  pdf: 'document', doc: 'document', docx: 'document', xls: 'document', xlsx: 'document', ppt: 'document', pptx: 'document', txt: 'document', zip: 'document', apk: 'document',
  vcf: 'contact',
};

/** What kind of media a message is, or null for a normal text message. */
export const mediaKind = (content: string): MediaKind | null => {
  const c = content.trim();
  if (/^<media omitted>$/i.test(c) || c === 'null' || /^<.+ omitted>$/i.test(c)) return 'media';
  const omitted = c.match(/(image|photo|video|audio|sticker|gif|document|contact card)\s+omitted$/i);
  if (omitted) {
    const k = omitted[1].toLowerCase();
    return k === 'image' ? 'photo' : k === 'audio' ? 'voice' : k === 'contact card' ? 'contact' : (k as MediaKind);
  }
  const att = c.match(/<attached:\s*[^>]*?\.(\w+)>$/i) || c.match(/\.(\w{2,4})\s+\(file attached\)/i);
  if (att) return EXT[att[1].toLowerCase()] || 'document';
  if (/^location:\s*https?:\/\//i.test(c) || /^live location shared$/i.test(c)) return 'location';
  if (/^(view once (photo|video|voice message)|this message was sent with view once)/i.test(c)) return 'media';
  return null;
};

interface Raw {
  a: number; b: number; c: number;
  h: number; mi: number; s: number; ap: string | undefined;
  sender: string; content: string;
}

const buildDate = (r: Raw, order: DateOrder): Date | null => {
  let day: number, month: number, year: number;
  if (order === 'YMD') [year, month, day] = [r.a, r.b, r.c];
  else if (order === 'MDY') [month, day, year] = [r.a, r.b, r.c];
  else [day, month, year] = [r.a, r.b, r.c];
  if (year < 100) year += 2000;
  let h = r.h;
  if (r.ap) h = (h % 12) + (r.ap === 'p' ? 12 : 0);
  const d = new Date(year, month - 1, day, h, r.mi, r.s);
  // Refuse dates that roll over (31/02 would otherwise become 3 March).
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day || h > 23 || r.mi > 59) return null;
  return d;
};

/** Picks day/month vs month/day by looking at every date, not just the first few. */
export const detectDateOrder = (raws: Raw[], preferred: DateOrder = 'DMY'): { order: DateOrder; ambiguous: boolean } => {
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

  for (let i = 0; i < lines.length; i++) {
    if (opts.onProgress && i % 20000 === 0) opts.onProgress(i / lines.length);
    const line = lines[i].replace(/^[‎‏﻿]+/, '');
    const m = LINE.exec(line);
    if (!m) {
      if (last && line.length) last.content += '\n' + line.replace(MARKS, '');
      continue;
    }
    const rest = line.slice(m[0].length);
    const sep = rest.indexOf(': ');
    if (sep <= 0 || sep > 80) { last = null; skipped++; continue; } // a notice ("X added Y")
    const sender = rest.slice(0, sep).replace(MARKS, '').replace(/^~\s*/, '').trim();
    let content = rest.slice(sep + 2);
    if (!sender || NOTICE_SENDER.test(sender)) { last = null; skipped++; continue; }

    // iPhone marks notices, media and deletions with an invisible mark at the start.
    if (/^[‎‏]/.test(content)) {
      const clean = content.replace(MARKS, '').trim();
      if (!mediaKind(clean) && !DELETED.test(clean) && !/^<attached:/i.test(clean)) { last = null; skipped++; continue; }
    }
    content = content.replace(MARKS, '');
    last = {
      a: +m[1], b: +m[2], c: +m[3], h: +m[4], mi: +m[5], s: m[6] ? +m[6] : 0,
      ap: m[7]?.toLowerCase(), sender, content,
    };
    raws.push(last);
  }

  const { order, ambiguous } = opts.dateOrder
    ? { order: opts.dateOrder, ambiguous: false }
    : detectDateOrder(raws);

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
  return { messages, dateOrder: order, ambiguous, skipped, lineCount: lines.length };
};

/** "WhatsApp Chat with College Gang.txt" -> "College Gang". */
export const chatNameFromFile = (fileName: string): string | null => {
  const base = fileName.replace(/\.(txt|zip)$/i, '').trim();
  const m = base.match(/^WhatsApp Chat (?:with|-|–)\s*(.+)$/i);
  if (m) return m[1].replace(/\s*\(\d+\)$/, '').trim() || null;
  return null;
};
