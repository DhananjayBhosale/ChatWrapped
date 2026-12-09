// Tests for the fixes made after the review of PR #2 (see REVIEW.md ids in each describe).
import { describe, expect, it } from 'vitest';
import { mediaKind, parseChatText } from '../utils/parser';
import { analyze } from '../utils/analyze';
import { emojisIn, tokenize } from '../utils/text';

const at = (y: number, mo: number, d: number, h = 0, mi = 0) => new Date(y, mo - 1, d, h, mi);

describe('S1: dates and times written in Indian languages', () => {
  it('keeps the original digits in the message text', () => {
    const m = parseChatText('२५/१२/२५, ९:०५ PM - आशा: ९ वाजता भेटू').messages[0];
    expect(m.content).toBe('९ वाजता भेटू');
    expect(m.date).toEqual(at(2025, 12, 25, 21, 5));
  });
  it('reads Bengali digits and the Marathi AM marker', () => {
    const r = parseChatText(['২৫/১২/২৫, ৯:০৫ am - A: hi', '25/12/25, 9:05 म.पू. - B: hello'].join('\n'));
    expect(r.messages.map(m => [m.sender, m.date.getHours()])).toEqual([['A', 9], ['B', 9]]);
  });
  it('reads Punjabi and Kannada PM markers', () => {
    const r = parseChatText(['25/12/25, 9:05 ਬਾ.ਦੁ. - A: hi', '25/12/25, 9:06 ಅಪರಾಹ್ನ - B: hello'].join('\n'));
    expect(r.messages.map(m => [m.sender, m.date.getHours()])).toEqual([['A', 21], ['B', 21]]);
    expect(r.unknownTimeMarker).toBeUndefined();
  });
  it('does not guess an AM/PM word it does not know: it reports it instead', () => {
    const r = parseChatText('25/12/25, 9:05 ཕྱི་དྲོ - A: hi');
    expect(r.messages).toHaveLength(0);
    expect(r.unknownTimeMarker).toBe('ཕྱི་དྲོ');
  });
  it('still reads ordinary 24-hour and iPhone lines', () => {
    const r = parseChatText(['25/12/25, 21:05 - A: hi', '[25/12/25, 21:06:00] B: yo', '[25/12/25, 9:07:00 PM] C: ok'].join('\n'));
    expect(r.messages.map(m => m.sender)).toEqual(['A', 'B', 'C']);
  });
});

describe('S3: names that look like notices', () => {
  it('still drops a real subject change that has a colon inside the quotes', () => {
    const r = parseChatText('25/12/25, 9:05 pm - Asha changed the subject from "Goa" to "Goa: final plan"\n25/12/25, 9:06 pm - Ravi: ok');
    expect(r.messages.map(m => m.sender)).toEqual(['Ravi']);
  });
});

describe('S4: ghost of the year', () => {
  const chat = (lines: string[]) => parseChatText(lines.join('\n')).messages;
  it('does not blame the person who starts a new topic after the other said good night', () => {
    const lines: string[] = [];
    for (let k = 0; k < 5; k++) {
      const d = String(1 + k * 4).padStart(2, '0'), d2 = String(3 + k * 4).padStart(2, '0');
      lines.push(`${d}/03/25, 9:00 pm - Asha: so that's the plan`, `${d}/03/25, 9:01 pm - Ravi: perfect`, `${d}/03/25, 9:02 pm - Asha: gn`, `${d2}/03/25, 9:00 am - Ravi: new day new plan`, `${d2}/03/25, 9:05 am - Asha: haha`);
    }
    const a = analyze(chat(lines), null);
    expect(a.ghost).toBeNull();
  });
  it('measures the longest wait from the first unanswered message', () => {
    const a = analyze(chat([
      '01/03/25, 9:00 am - Asha: hello?', '02/03/25, 9:00 am - Asha: hello??', '03/03/25, 9:00 am - Asha: ??', '03/03/25, 9:01 am - Ravi: sorry',
      '05/03/25, 9:00 am - Asha: hey', '06/03/25, 9:00 am - Ravi: hi', '08/03/25, 9:00 am - Asha: yo', '09/03/25, 10:00 am - Ravi: yo',
    ]), null);
    expect(a.ghost?.name).toBe('Ravi');
    expect(Math.round(a.ghost!.longestWaitHours)).toBe(48);
  });
});

describe('S2 and N1–N3', () => {
  it('counts a flag inside a sentence and keeps two flags apart', () => {
    expect(emojisIn('India 🇮🇳 vs 🇦🇺 Australia')).toEqual(['🇮🇳', '🇦🇺']);
  });
  it('does not count a lone regional-indicator letter', () => {
    expect(emojisIn('🇮 alone')).toEqual([]);
  });
  it('does not leave a joiner behind as a word after an emoji family', () => {
    expect(tokenize('👨‍👩‍👧 family time')).toEqual(['family', 'time']);
  });
  it('keeps "document omitted" lines with a file name as documents, and sentences as text', () => {
    expect(mediaKind('Report.pdf • 3 pages document omitted')).toBe('document');
    expect(mediaKind('the photo omitted part')).toBeNull();
    expect(mediaKind('they said the document omitted')).toBeNull();
  });
});

describe('N4: the year-on-year change compares like with like', () => {
  // 10 messages a month all through 2024, then 10 a month in 2025 up to 15 March.
  const line = (y: number, mo: number, d: number) => `${String(d).padStart(2, '0')}/${String(mo).padStart(2, '0')}/${String(y).slice(2)}, 10:00 - ${d % 2 ? 'A' : 'B'}: hi`;
  const lines: string[] = [];
  for (let mo = 1; mo <= 12; mo++) for (let d = 1; d <= 10; d++) lines.push(line(2024, mo, d));
  for (let mo = 1; mo <= 3; mo++) for (let d = 1; d <= 10; d++) lines.push(line(2025, mo, d + 5));
  const msgs = parseChatText(lines.join('\n')).messages;
  it('compares a year still in progress with the same days of last year', () => {
    const a = analyze(msgs, 2025);
    // 2025 up to 15 Mar: 30. 2024 up to 15 Mar: 20 (Jan, Feb) + 10 (1-10 Mar) = 30.
    expect(a.total).toBe(30);
    expect(a.vsSameDays).toBe(true);
    expect(a.vsLastYear).toBe(0);
  });
  it('compares a finished year with the whole year before (lines out of date order)', () => {
    const more = parseChatText([...lines.map(l => l.replace('/24,', '/23,')), ...lines.filter(l => l.includes('/24,'))].join('\n')).messages;
    const a = analyze(more, 2024);
    expect(a.vsSameDays).toBe(false);
    expect(a.vsLastYear).toBe(0);
  });
});

describe('S1: likely Marathi export forms (no real Marathi export seen yet, so these are defensive)', () => {
  const one = (line: string) => parseChatText(line).messages[0];
  const hm = (line: string) => { const m = one(line); return m && [m.sender, m.date.getHours(), m.date.getMinutes()]; };
  it('reads Android lines with म.उ. / म.पू., with a normal or a narrow no-break space, or a space inside', () => {
    expect(hm('२५/१२/२५, ९:०५ म.उ. - आशा: नमस्कार')).toEqual(['आशा', 21, 5]);
    expect(hm('२५/१२/२५, ९:०५ म.पू. - आशा: नमस्कार')).toEqual(['आशा', 9, 5]);
    expect(hm('२५/१२/२५, १२:३० म. उ. - आशा: जेवण झालं?')).toEqual(['आशा', 12, 30]);
    expect(hm('२५/१२/२५, १२:१० म.पू. - आशा: झोप')).toEqual(['आशा', 0, 10]);
  });
  it('reads iPhone lines in brackets with seconds', () => {
    const m = one('[२५/१२/२५, ९:०५:१२ म.उ.] आशा: नमस्कार');
    expect([m.sender, m.date.getHours(), m.date.getSeconds(), m.content]).toEqual(['आशा', 21, 12, 'नमस्कार']);
  });
  it('reads 24-hour times and four-digit years in Devanagari digits', () => {
    expect(hm('२५/१२/२०२५, २१:०५ - आशा: hi')).toEqual(['आशा', 21, 5]);
    expect(one('२५/१२/२०२५, २१:०५ - आशा: hi').date.getFullYear()).toBe(2025);
  });
  it('reads times of day written as words (सकाळी, दुपारी, संध्याकाळी, रात्री)', () => {
    expect(hm('२५/१२/२५, ९:०५ सकाळी - आशा: hi')).toEqual(['आशा', 9, 5]);
    expect(hm('२५/१२/२५, १२:३० दुपारी - आशा: hi')).toEqual(['आशा', 12, 30]);
    expect(hm('२५/१२/२५, ६:१५ संध्याकाळी - आशा: hi')).toEqual(['आशा', 18, 15]);
    expect(hm('२५/१२/२५, १०:०० रात्री - आशा: hi')).toEqual(['आशा', 22, 0]);
    expect(hm('२५/१२/२५, १:०० रात्री - आशा: hi')).toEqual(['आशा', 1, 0]);
  });
  it('keeps a multi-line Marathi message together and skips the encryption notice', () => {
    const r = parseChatText([
      '२५/१२/२५, ९:०० म.पू. - संदेश आणि कॉल एंड-टू-एंड एनक्रिप्ट केलेले आहेत.',
      '२५/१२/२५, ९:०५ म.पू. - आशा: पहिली ओळ',
      'दुसरी ओळ',
      '२५/१२/२५, ९:०६ म.पू. - रवी: ठीक आहे',
    ].join('\n'));
    expect(r.messages.map(m => [m.sender, m.content])).toEqual([['आशा', 'पहिली ओळ\nदुसरी ओळ'], ['रवी', 'ठीक आहे']]);
  });
});

describe('A line that only looks like a dated line does not stop the whole chat', () => {
  it('keeps a pasted log line inside the message it belongs to', () => {
    const r = parseChatText([
      '12/03/25, 10:14 - Ravi: server is down again',
      '2025-03-12 10:15:32 ERROR - Connection: refused',
      '12/03/25, 10:16 - Asha: restart it',
    ].join('\n'));
    expect(r.unknownTimeMarker).toBeUndefined();
    expect(r.messages.map(m => [m.sender, m.content])).toEqual([
      ['Ravi', 'server is down again\n2025-03-12 10:15:32 ERROR - Connection: refused'],
      ['Asha', 'restart it'],
    ]);
  });
  it('keeps a pasted appointment line as text', () => {
    const r = parseChatText(['12/03/25, 9:00 am - Asha: reminder:', '12/03/2025 10:15 Dentist - Dr Rao: bring reports', '12/03/25, 9:01 am - Ravi: ok'].join('\n'));
    expect(r.unknownTimeMarker).toBeUndefined();
    expect(r.messages).toHaveLength(2);
    expect(r.messages[0].content).toContain('Dentist - Dr Rao');
  });
  it('still reports a chat whose times all use an AM/PM word it does not know', () => {
    const r = parseChatText(['25/12/25, 9:05 ཕྱི་དྲོ - A: hi', '25/12/25, 9:06 ཕྱི་དྲོ - B: hello', '25/12/25, 9:07 ཕྱི་དྲོ - A: ok'].join('\n'));
    expect(r.unknownTimeMarker).toBe('ཕྱི་དྲོ');
  });
});

describe('Compare: a year still going in the export is marked', () => {
  const lines: string[] = [];
  for (let mo = 1; mo <= 12; mo++) lines.push(`05/${String(mo).padStart(2, '0')}/24, 10:00 - A: hi`, `06/${String(mo).padStart(2, '0')}/24, 10:00 - B: yo`);
  lines.push('05/02/25, 10:00 - A: hi', '06/02/25, 10:00 - B: yo');
  const msgs = parseChatText(lines.join('\n')).messages;
  it('marks the newest year when the export stops before 31 December', () => {
    expect(analyze(msgs, 2025).yearInProgress).toBe(true);
    expect(analyze(msgs, 2024).yearInProgress).toBe(false);
    expect(analyze(msgs, null).yearInProgress).toBe(false);
  });
});
