import type { Analysis, MediaKind, UserStat } from '../../types';
import { formatDuration } from '../../utils/analyze';
import { fmt } from '../story/parts';

/** One number per person. Every label says what was counted, never what kind of person it is. */
export interface Metric {
  key: string;
  label: string;
  value: (u: UserStat, a: Analysis) => number | null;
  show: (v: number) => string;
  /** Sorting starts with the smallest first (a reply time). */
  asc?: boolean;
  /** Shown in the table on a wide screen (the rest are in each person's sheet). */
  table?: boolean;
}

const count = (key: string, label: string, value: (u: UserStat) => number, table = false): Metric => ({ key, label, value, show: fmt, table });

export const METRICS: Metric[] = [
  count('messages', 'Messages', u => u.messages, true),
  { key: 'share', label: '% of messages', value: (u, a) => (a.total ? (u.messages / a.total) * 100 : 0), show: v => `${v.toFixed(1)}%`, table: true },
  { key: 'words', label: 'Words / msg', value: u => (u.textMessages ? u.avgWords : null), show: v => v.toFixed(1), table: true },
  count('media', 'Media', u => u.mediaTotal, true),
  { key: 'reply', label: 'Typical reply', value: u => u.replyMedianSec, show: v => formatDuration(v), asc: true, table: true },
  count('laughs', 'Laughs', u => u.laughs, true),
  count('emojis', 'Emojis', u => u.emojiCount, true),
  count('starts', 'Starts talks', u => u.starts, true),
  count('gm', 'Good mornings', u => u.gm, true),
  count('gn', 'Good nights', u => u.gn),
  count('night', '12 AM – 5 AM', u => u.night),
  count('early', '5 AM – 9 AM', u => u.early),
  count('again', 'Wrote again after a day', u => u.doubleTexts),
  count('late', 'Replies after a day', u => u.leftOnRead),
];

export const metric = (key: string) => METRICS.find(m => m.key === key) ?? METRICS[0];

/** People sorted by one metric. A missing value (too few replies to time) always goes last. */
export const sortUsers = (a: Analysis, m: Metric, dir: 'asc' | 'desc') =>
  [...a.users].sort((x, y) => {
    const vx = m.value(x, a), vy = m.value(y, a);
    if (vx === null && vy === null) return y.messages - x.messages;
    if (vx === null) return 1;
    if (vy === null) return -1;
    return dir === 'asc' ? vx - vy : vy - vx;
  });

export const showValue = (m: Metric, u: UserStat, a: Analysis) => {
  const v = m.value(u, a);
  return v === null ? '–' : m.show(v);
};

/** The row colours, in turn. */
export const ROW_BG = ['bg-peach', 'bg-mint', 'bg-butter', 'bg-lilac', 'bg-sky'];

export const MEDIA_NAMES: Record<MediaKind, string> = {
  photo: 'Photos', video: 'Videos', voice: 'Voice notes', sticker: 'Stickers', gif: 'GIFs',
  document: 'Documents', contact: 'Contacts', location: 'Locations', media: 'Photos or videos',
};

const MONTH = (d: Date) => d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }).replace(/ /g, '\u00a0');
/** "Oct 2025 – Dec 2026" (kept on one line), or one month. */
export const rangeLabel = (a: Analysis) => {
  const s = MONTH(new Date(a.dateRange.start)), e = MONTH(new Date(a.dateRange.end));
  return s === e ? s : `${s}\u00a0–\u2060\u00a0${e}`; // the word joiner stops a break after the dash
};
