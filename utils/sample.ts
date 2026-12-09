// A made-up chat between two friends, so people can see the story before exporting their own.
// The same every time (seeded), in the Android export format.

const A = 'Aarav';
const B = 'Meera';

const LINES: [string, number][] = [
  ['haan bhai kya scene hai', 3], ['kal milte hai na?', 3], ['😂😂😂', 5], ['bas yaar thak gaya', 2], ['❤️', 4], ['ok', 4],
  ['acha theek hai', 3], ['nahi yaar abhi nahi', 2], ['kya kar rahi hai', 2], ['<Media omitted>', 5], ['This message was deleted', 1],
  ['sahi hai 🔥', 2], ['gn', 3], ['good morning ☀️', 3], ['tu kab aa raha hai', 2], ['mujhe nahi pata', 2], ['chal theek hai bye', 2],
  ['arre wah 👍🏽', 2], ['नहीं यार 😭', 1], ['bhai ye reel dekh', 3], ['hahahaha sahi', 2], ['main bhi', 2], ['pakka?', 2], ['lol', 2],
  ['miss you ❤️', 1], ['pizza order karein?', 2], ['momos > pizza, fight me', 1], ['exam kal hai 😭', 1], ['chai peete hai', 2],
  ['metro mein hu', 1], ['traffic is insane today', 1], ['send the notes please 🙏', 1], ['cricket dekh raha hai?', 1],
  ['hahahahahahaha', 1], ['ok ok', 1], ['🥲', 1], ['call kar', 2], ['reached 👍', 1],
];

const LONG = 'Itna lamba message isliye likh rahi hoon kyunki mujhe sach mein samajh nahi aa raha ki weekend pe kya karna hai, sab log alag alag bol rahe hai, koi movie bol raha hai koi trek, toh tu hi bata kya karein, aur haan is baar late mat aana please';

export const sampleChat = (): string => {
  let s = 20260101;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const pool: string[] = [];
  for (const [l, w] of LINES) for (let i = 0; i < w; i++) pool.push(l);
  const pad = (n: number) => String(n).padStart(2, '0');
  const out = ['01/01/25, 12:00 am - Messages and calls are end-to-end encrypted. Only people in this chat can read, listen to, or share them.'];
  let t = new Date(2025, 0, 1, 0, 5).getTime();
  const end = new Date(2025, 11, 31, 23, 0).getTime();
  let who = A;
  while (t < end) {
    const d = new Date(t);
    // More chatting late at night, a little in the morning.
    const n = 4 + Math.floor(rnd() * (d.getHours() >= 21 || d.getHours() < 2 ? 40 : 18));
    for (let i = 0; i < n; i++) {
      t += (8 + Math.floor(rnd() * (rnd() < 0.85 ? 150 : 1500))) * 1000;
      if (rnd() < 0.62) who = who === A ? B : A;
      const msg = rnd() < 0.01 ? LONG : pool[Math.floor(rnd() * pool.length)];
      const dd = new Date(t);
      const h = dd.getHours() % 12 || 12;
      out.push(`${pad(dd.getDate())}/${pad(dd.getMonth() + 1)}/${pad(dd.getFullYear() % 100)}, ${h}:${pad(dd.getMinutes())} ${dd.getHours() >= 12 ? 'pm' : 'am'} - ${who}: ${msg}`);
    }
    const gaps = [2, 3, 5, 9, 12, 14, 20, 26, 40];
    t += (gaps[Math.floor(rnd() * gaps.length)] * 3600 + Math.floor(rnd() * 3600)) * 1000;
  }
  return out.join('\n') + '\n';
};

export const SAMPLE_NAME = `WhatsApp Chat with ${B}.txt`;
