// A made-up group chat of any size, the same every time (seeded). Android export format, Hinglish + Hindi + emoji.
const NAMES = ['Aarav', 'Meera', 'Rohan Deshmukh', 'प्रिया', 'Kabir', '+91 98765 43210', 'Sneha 💫', 'Ishaan', 'Tanvi', 'Dev', 'Nikhil', 'Zoya'];
const LINES = [
  'haan bhai kya scene hai', 'kal milte hai na?', '😂😂😂', 'bas yaar thak gaya', '❤️', 'ok', 'acha theek hai', 'nahi yaar abhi nahi',
  '<Media omitted>', 'This message was deleted', 'sahi hai 🔥', 'gn', 'good morning ☀️', 'tu kab aa raha hai', 'arre wah 👍🏽', 'नहीं यार 😭',
  'उद्या भेटू या', 'bhai ye reel dekh https://example.com/reel/12345', 'hahahaha sahi', 'pizza order karein?', 'exam kal hai 😭',
  'IMG-20250101-WA0001.jpg (file attached)', 'chai peete hai ☕', 'traffic is insane today', 'send the notes please 🙏', 'family 👨‍👩‍👧‍👦 dinner tonight',
  'ek kaam kar, pehle station pe mil, phir wahan se saath chalte hai, ticket main le lunga', 'lol', 'miss you ❤️', 'cricket dekh raha hai? 🇮🇳',
];
export const bigChat = (n: number, startYear = 2023): string => {
  let s = 20260101;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const pad = (x: number) => String(x).padStart(2, '0');
  const out: string[] = ['01/01/' + pad(startYear % 100) + ', 12:00 am - Messages and calls are end-to-end encrypted. Only people in this chat can read, listen to, or share them.'];
  let t = new Date(startYear, 0, 1, 0, 5).getTime();
  for (let i = 0; i < n; i++) {
    t += (5 + Math.floor(rnd() * (rnd() < 0.9 ? 600 : 40000))) * 1000;
    const d = new Date(t);
    const h = d.getHours() % 12 || 12;
    const who = NAMES[Math.floor(rnd() * rnd() * NAMES.length)];
    let msg = LINES[Math.floor(rnd() * LINES.length)];
    if (rnd() < 0.03) msg += '\nand one more line';
    out.push(`${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${pad(d.getFullYear() % 100)}, ${h}:${pad(d.getMinutes())} ${d.getHours() >= 12 ? 'pm' : 'am'} - ${who}: ${msg}`);
  }
  return out.join('\n') + '\n';
};
