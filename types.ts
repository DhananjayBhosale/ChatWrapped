export type MediaKind = 'photo' | 'video' | 'voice' | 'sticker' | 'gif' | 'document' | 'contact' | 'location' | 'media';

export interface Message {
  date: Date;
  sender: string;
  /** Text of the message; empty for media and deleted messages. */
  content: string;
  kind: 'text' | 'media' | 'deleted';
  media?: MediaKind;
  edited?: boolean;
}

export type DateOrder = 'DMY' | 'MDY' | 'YMD';

export interface ParseResult {
  messages: Message[];
  dateOrder: DateOrder;
  /** True when every date could be read both ways and nothing in the file settles it. */
  ambiguous: boolean;
  skipped: number;
  lineCount: number;
  /** An AM/PM word in a script we don't know yet. The times can't be read safely, so the app says so. */
  unknownTimeMarker?: string;
}

export interface Count<T = string> { key: T; n: number }

export interface UserStat {
  name: string;
  color: string;
  messages: number;
  textMessages: number;
  words: number;
  avgWords: number;
  emojis: Count[];
  emojiCount: number;
  signature: string[];
  replyCount: number;
  /** Middle (median) reply time in seconds, or null if too few replies. */
  replyMedianSec: number | null;
  gm: number;
  gn: number;
  laughs: number;
  media: Partial<Record<MediaKind, number>>;
  mediaTotal: number;
  starts: number;
  night: number;
  early: number;
  leftOnRead: number;
  doubleTexts: number;
}

export interface Personality {
  title: string;
  emoji: string;
  line: string;
  traits: string[];
}

export interface Award { title: string; emoji: string; name: string; detail: string }

export interface Analysis {
  year: number | null;
  isGroup: boolean;
  total: number;
  activeDays: number;
  perDay: number;
  dateRange: { start: Date; end: Date };
  users: UserStat[];
  hourly: number[];
  weekday: number[];
  peakHour: number;
  /** One entry per day of the period shown on the calendar slide. */
  calendar: { start: Date; counts: number[] };
  /** words: said far more on that day than in the rest of the chat (at most 3; empty when nothing stands out). */
  biggestDay: { date: Date; n: number; times: number; words: string[] } | null;
  streak: { days: number; start: Date | null; end: Date | null };
  silence: { hours: number; start: Date | null; end: Date | null; breaker: string } | null;
  rapid: { n: number; date: Date | null };
  topEmojis: Count[];
  emojiTotal: number;
  topPhrase: { phrase: string; n: number; by: string } | null;
  firstMessage: { sender: string; content: string; date: Date } | null;
  longestMessage: { sender: string; content: string; date: Date; words: number } | null;
  ghost: { name: string; other: string; count: number; longestWaitHours: number } | null;
  laughs: { total: number; longest: string; longestBy: string };
  gmTotal: number;
  gnTotal: number;
  mediaTotals: Partial<Record<MediaKind, number>>;
  mediaTotal: number;
  /** Links in written messages. site: the well-known site most of them go to ("Instagram"), when one clearly leads. */
  links: { n: number; site: string | null };
  awards: Award[];
  personality: Personality;
  yearOptions: number[];
  yearTotals: Record<number, number>;
  /** Change in messages vs the year before (percent), when there is one. */
  vsLastYear: number | null;
  /** vsLastYear compares with the same days of last year (this year is not over in the export). */
  vsSameDays: boolean;
  /** The chosen year is the newest in the export and the export stops before 31 December. */
  yearInProgress: boolean;
}
