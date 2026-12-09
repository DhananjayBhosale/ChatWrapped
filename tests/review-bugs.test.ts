// Reviewer's tests for PR #2: KNOWN BUGS. Every test here failed on 6ffc80d; all pass after the chatwrapped-impl fixes.
// Each one states what a correct result looks like, so the implementer can fix the code and keep the test.
// IDs match REVIEW.md: S = "Should fix", N = "Nice to have".

import { describe, expect, it } from 'vitest';
import { parseChatText } from '../utils/parser';
import { analyze } from '../utils/analyze';
import { emojisIn, isContentWord, tokenize } from '../utils/text';

const at = (y: number, mo: number, d: number, h = 0, mi = 0) => new Date(y, mo - 1, d, h, mi);

describe('S1: phones set to an Indian language', () => {
  // Android writes dates in the phone language. Marathi (also Bengali, Nepali, Arabic, Persian…) phones
  // use their own digits by default. \d in the parser only matches 0-9.
  it('reads a Marathi-phone export written with Devanagari digits', () => {
    const r = parseChatText(['२५/१२/२५, ९:०५ PM - आशा: उद्या भेटू', '२५/१२/२५, ९:०६ PM - रवी: चालेल'].join('\n'));
    expect(r.messages).toHaveLength(2);
    expect(r.messages[0].date).toEqual(at(2025, 12, 25, 21, 5));
  });

  // Some languages write AM/PM in their own script (Marathi म.पू./म.उ., Kannada ಪೂರ್ವಾಹ್ನ/ಅಪರಾಹ್ನ, Punjabi ਪੂ.ਦੁ./ਬਾ.ਦੁ.).
  // Today the line is accepted, the marker is glued onto the sender's name and 9 PM is counted as 9 AM.
  it('does not turn a non-English PM marker into part of the name (and 9 PM into 9 AM)', () => {
    const m = parseChatText('25/12/25, 9:05 म.उ. - आशा: उद्या भेटू').messages[0];
    expect(m?.sender).toBe('आशा');
    expect(m?.date.getHours()).toBe(21);
  });
});

describe('S2: emoji that are not counted', () => {
  it('counts flags (🇮🇳 is two "regional indicator" letters, which the emoji test skips)', () => {
    expect(emojisIn('jeet gaye 🇮🇳🇮🇳')).toEqual(['🇮🇳', '🇮🇳']);
  });
  it('counts keycap emoji (1️⃣)', () => {
    expect(emojisIn('1️⃣ first')).toEqual(['1️⃣']);
  });
});

describe('S3: a contact saved with quotes or a notice-like word in the name loses every message', () => {
  it('keeps messages from Ravi "RK" Kumar', () => {
    const r = parseChatText('25/12/25, 9:05 pm - Ravi "RK" Kumar: hi\n25/12/25, 9:06 pm - Asha: yo');
    expect(r.messages.map(m => m.sender)).toEqual(['Ravi "RK" Kumar', 'Asha']);
  });
  it('keeps messages from a contact saved as "Sharma ji left wing"', () => {
    const r = parseChatText('25/12/25, 9:05 pm - Sharma ji left wing: hi\n25/12/25, 9:06 pm - Asha: yo');
    expect(r.messages).toHaveLength(2);
  });
});

describe('S4: ghost of the year blames the wrong person', () => {
  const chat = (lines: string[]) => parseChatText(lines.join('\n')).messages;
  it('counts a wait from the FIRST unanswered message, not the last one', () => {
    // Asha writes on the 1st, 2nd and 3rd; Ravi answers one minute after her third message. He kept her
    // waiting 2 days, four times over. Today that counts as zero because only the gap to the previous
    // message is looked at.
    const lines: string[] = [];
    for (let k = 0; k < 4; k++) {
      const d = 1 + k * 5;
      lines.push(`${String(d).padStart(2, '0')}/03/25, 9:00 am - Asha: hello?`, `${String(d + 1).padStart(2, '0')}/03/25, 9:00 am - Asha: you there?`, `${String(d + 2).padStart(2, '0')}/03/25, 9:00 am - Asha: ok then`, `${String(d + 2).padStart(2, '0')}/03/25, 9:01 am - Ravi: sorry busy`);
    }
    const a = analyze(chat(lines), null);
    expect(a.ghost?.name).toBe('Ravi');
  });
});

describe('N1: text handling in Indian scripts', () => {
  it('does not cut a Marathi word in two at a joiner (र्‍य)', () => {
    expect(tokenize('दर्‍या खोर्‍यात')).toEqual(['दर्‍या', 'खोर्‍यात']);
  });
  it('treats common Marathi filler as filler, like Hindi', () => {
    for (const w of ['आहे', 'नाही', 'काय', 'आणि', 'पण', 'मी', 'तू', 'होय', 'मला', 'तुला']) expect([w, isContentWord(w)]).toEqual([w, false]);
  });
});

describe('N2: a sentence that ends in "… video omitted" is counted as a video', () => {
  it('keeps "why was the video omitted" as text', () => {
    const m = parseChatText('25/12/25, 9:05 pm - Asha: why was the video omitted').messages[0];
    expect(m.kind).toBe('text');
  });
});

describe('N3: admin deletions are read as ordinary text (exact WhatsApp wording not verified)', () => {
  it('marks "This message was deleted by admin Ravi." as deleted', () => {
    const m = parseChatText('25/12/25, 9:05 pm - Asha: This message was deleted by admin Ravi.').messages[0];
    expect(m.kind).toBe('deleted');
  });
});
