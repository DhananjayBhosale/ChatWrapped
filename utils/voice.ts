// The app's playful lines, in one place: captions to paste next to a share image,
// and lines for the loading screen. Hinglish where it reads naturally, plain English otherwise.

import type { CardSpec } from './card';

export const SITE = 'chatwrapped.dhananjaytech.app';

/** The same input always gives the same line, so a caption doesn't change between taps. */
export const pickLine = <T,>(lines: T[], seed: string): T => {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return lines[h % lines.length];
};

type Line = (big: string, sub: string) => string;
const CAPTIONS: Record<string, Line[]> = {
  total: [
    b => `${b} messages. Aur phir bolte hain “time nahi hai”.`,
    b => `${b} messages. Itni baatein, phir bhi “kuch nahi, tu bata”.`,
  ],
  balance: [
    b => `Who talks more? ${b}. Receipts aa gayi.`,
    b => `${b}. Ab behes khatam.`,
  ],
  biggest: [
    (b, s) => `${b}: ${s}. Us din kya hua tha?`,
  ],
  streak: [
    b => `${b} in a row. Gym mein itni consistency hoti toh…`,
    b => `${b}, ek bhi din miss nahi. Attendance 100%.`,
  ],
  calendar: [
    (b, s) => `We talked on ${b} ${s}. Roz ka scene.`,
  ],
  clock: [
    b => `Peak time: ${b}. Neend optional hai.`,
    b => `Sabse zyada baatein ${b} pe. Subah uthna kiska kaam hai?`,
  ],
  ghost: [
    (b, s) => `${b} ${s}. Sab busy rehte hai.`,
    (b, s) => `Replies after a day: ${b} ${s}.`,
  ],
  replies: [
    b => `Reply time: ${b}. Blue tick se pehle jawab.`,
  ],
  greetings: [
    b => `${b} good mornings and good nights. Family group ko takkar.`,
  ],
  emojis: [
    b => `Poora chat ek emoji mein: ${b}`,
  ],
  laughs: [
    b => `We laughed ${b}. Therapy se sasta.`,
  ],
  phrase: [
    (b, s) => `${b}, ${s}. Record atak gaya hai.`,
  ],
  midnight: [
    b => `${b} of our chat happens after midnight. Neend optional hai.`,
  ],
  followup: [
    (b, s) => `${b} ${s}. Reply nahi aaya, phir bhi likh diya.`,
  ],
  weekend: [
    (b, s) => `${b} ${s}. Mon to Fri busy, Sat Sun full power.`,
  ],
  type: [
    b => `What stands out in our chat: ${b}.`,
    b => `Is saal sabse alag: ${b}.`,
  ],
  quiz: [
    b => `Who said it? ${b} sahi. Apne chat pe try karo.`,
  ],
  person: [
    (b, s) => `${b} ${s} in our chat. Tumhara kitna hai?`,
  ],
  summary: [
    b => `Our year in one screen: ${b} messages. Tumhara kitna hai?`,
    b => `${b} messages ka hisaab. Apna nikaalo.`,
  ],
};

/** A caption to paste with the share image. It uses only what is on the card, so hidden names stay hidden. */
export const captionFor = (slideId: string, spec: CardSpec): string => {
  const sub = spec.sub?.[0] ?? '';
  const lines = CAPTIONS[slideId];
  const first = lines ? pickLine(lines, slideId + spec.big)(spec.big, sub) : `${spec.kicker}: ${spec.big}.`;
  return `${first}\nMade on my phone, nothing uploaded: ${SITE}`;
};

/** Loading screen, in the order they are shown. */
export const LOADING_LINES = [
  'Reading your chat…',
  'Working out who is who…',
  'Counting every “hahaha”…',
  'Finding who texts at 3 AM…',
  'Checking who left whom on seen…',
  'Bas ho gaya…',
];
