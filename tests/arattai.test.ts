// Arattai (Zoho) exports a zip with chat_messages.txt. Its line format is not documented, so these
// cover every shape the parser accepts for it, and check WhatsApp files are read exactly as before.
import { describe, expect, it } from 'vitest';
import { chatNameFromFile, mediaKind, parseChatText } from '../utils/parser';

describe('Arattai exports', () => {
  it('names the chat from the zip', () => {
    expect(chatNameFromFile('Arattai Chat - Priya.zip')).toBe('Priya');
    expect(chatNameFromFile('Arattai Chat - Priya Sharma (2).zip')).toBe('Priya Sharma');
    expect(chatNameFromFile('Arattai Chat with Rohan.txt')).toBe('Rohan');
    expect(chatNameFromFile('chat_messages.txt')).toBeNull();
  });

  it('reads a real Arattai export line (iPhone-style brackets, 24-hour clock with seconds, no line break at the end)', () => {
    // The shape of a real chat_messages.txt from Arattai (2026-12-09), with the name changed.
    const r = parseChatText('[09/12/26, 20:44:52] Priya Sharma: Hello');
    expect(r.messages).toHaveLength(1);
    expect(r.messages[0]).toMatchObject({ sender: 'Priya Sharma', content: 'Hello', kind: 'text' });
    expect(r.messages[0].date).toEqual(new Date(2026, 11, 9, 20, 44, 52));
    // Only dates up to the 12th: the app asks once whether 09/12 is 9 December or 12 September.
    expect(r.ambiguous).toBe(true);
    const later = parseChatText('[09/12/26, 20:44:52] Priya Sharma: Hello\n[15/12/26, 08:02:10] Rohan: Hi');
    expect(later.ambiguous).toBe(false);
    expect(later.dateOrder).toBe('DMY');
    expect(chatNameFromFile('Arattai Chat - F Priya Sharma ECE.zip')).toBe('F Priya Sharma ECE');
  });

  it('reads WhatsApp-style lines', () => {
    const r = parseChatText(['09/12/2026, 10:30 PM - Priya: hi', '09/12/2026, 10:31 PM - Rohan: hello'].join('\n'));
    expect(r.messages.map(m => [m.sender, m.content])).toEqual([['Priya', 'hi'], ['Rohan', 'hello']]);
  });

  it('reads dates written with month names', () => {
    const r = parseChatText([
      '9 Dec 2026, 10:30 PM - Priya: hi',
      '09-Dec-2026 10:31 PM - Rohan: hello',
      'Dec 10, 2026, 8:05 AM - Priya: good morning',
      '[11 December 2026, 9:00:05 PM] Rohan: kal milte hai',
      'Sat, 12 Dec 2026, 7:00 PM - Priya: ok',
    ].join('\n'));
    expect(r.messages).toHaveLength(5);
    expect(r.ambiguous).toBe(false);
    expect(r.messages[0].date).toEqual(new Date(2026, 11, 9, 22, 30));
    expect(r.messages[2].date).toEqual(new Date(2026, 11, 10, 8, 5));
    expect(r.messages[3]).toMatchObject({ sender: 'Rohan', content: 'kal milte hai' });
    expect(r.messages[4].date).toEqual(new Date(2026, 11, 12, 19, 0));
  });

  it('reads year-first dates and a | after the time', () => {
    const r = parseChatText(['2026-12-09 22:30:15 | Priya: hi', '2026-12-09 22:31:00 - Rohan: hello', '2026-12-10 08:00:00 Priya: gm'].join('\n'));
    expect(r.dateOrder).toBe('YMD');
    expect(r.messages.map(m => m.sender)).toEqual(['Priya', 'Rohan', 'Priya']);
    expect(r.messages[0].date).toEqual(new Date(2026, 11, 9, 22, 30, 15));
  });

  it('reads a date written once above the times', () => {
    const r = parseChatText([
      '09/12/2026',
      '10:30 PM - Priya: hi',
      '10:31 PM - Rohan: hello',
      'second line',
      'Thursday, 10 December 2026',
      '[08:05] Priya: gm',
    ].join('\n'));
    expect(r.messages).toHaveLength(3);
    expect(r.messages[0].date).toEqual(new Date(2026, 11, 9, 22, 30));
    expect(r.messages[1].content).toBe('hello\nsecond line');
    expect(r.messages[2].date).toEqual(new Date(2026, 11, 10, 8, 5));
  });

  it('counts media placeholders and file names as media', () => {
    expect(mediaKind('Image omitted')).toBe('photo');
    expect(mediaKind('Voice note omitted')).toBe('voice');
    expect(mediaKind('File omitted')).toBe('document');
    expect(mediaKind('<Video omitted>')).toBe('video');
    expect(mediaKind('Attachment: IMG_20261209.jpg')).toBe('photo');
    expect(mediaKind('VID-20261209-0001.mp4')).toBe('video');
    expect(mediaKind('report.pdf is attached below')).toBeNull();
    expect(mediaKind('https://example.com/a.jpg')).toBeNull();
  });

  it('reads "Message deleted" as a deleted message', () => {
    const r = parseChatText('09/12/2026, 10:30 PM - Priya: Message deleted');
    expect(r.messages[0].kind).toBe('deleted');
  });
});

describe('WhatsApp text that only looks like the new shapes', () => {
  it('keeps a line that starts with a month-name date as text', () => {
    const r = parseChatText(['09/12/2026, 10:30 PM - Priya: plans', '9 Dec 2026 is the party', '12/12/2026, 9:00 AM - Rohan: ok'].join('\n'));
    expect(r.messages[0].content).toBe('plans\n9 Dec 2026 is the party');
  });

  it('keeps a date on its own line as text when no times follow', () => {
    const r = parseChatText(['09/12/2026, 10:30 PM - Priya: the date is', '25/12/2026', 'ok?', '12/12/2026, 9:00 AM - Rohan: ok'].join('\n'));
    expect(r.messages[0].content).toBe('the date is\n25/12/2026\nok?');
    expect(r.messages).toHaveLength(2);
  });
});
