// Bugs found in the 11 Dec live-site check. Synthetic chats only.
import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { parseChatText } from '../utils/parser';
import { analyze } from '../utils/analyze';
import { buildSlides } from '../components/story/slides';
import { sampleChat } from '../utils/sample';

const classesOf = (html: string) => [...html.matchAll(/class="([^"]*)"/g)].map(m => m[1].split(/\s+/));
const VERTICAL_PADDING = /^(?:[a-z]+:)*(?:p|py|pt|pb)-/;

describe('line-clamped text', () => {
  // A clamp hides the lines after the last one, but they still sit in the box's padding,
  // so on a 360 x 740 phone the top half of the next line showed under the "…".
  it('never shares its element with vertical padding, so no extra line peeks out below', () => {
    const a = analyze(parseChatText(sampleChat()).messages, null);
    const slides = buildSlides({ a, chatName: 'Sample', yearLabel: 'All time', isSample: true, badge: null, end: null });
    const essay = slides.find(s => s.id === 'essay');
    expect(essay).toBeDefined();
    const bad: string[] = [];
    for (const s of slides) {
      for (const cls of classesOf(renderToStaticMarkup(<>{s.render()}</>))) {
        if (cls.some(c => /(?:^|:)line-clamp-/.test(c)) && cls.some(c => VERTICAL_PADDING.test(c))) bad.push(`${s.id}: ${cls.join(' ')}`);
      }
    }
    expect(bad).toEqual([]);
  });
});

describe('landing page for screen readers', () => {
  // Lighthouse (11 Dec): the export steps list had role="tabpanel" on the <ol>, which hides that it is a list,
  // and the hidden file input had no name.
  const render = async () => {
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }), addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal('navigator', { userAgent: 'test', standalone: false });
    try {
      const { default: Landing } = await import('../components/landing/Landing');
      return renderToStaticMarkup(<Landing onFile={() => {}} onSample={() => {}} error={null} />);
    } finally { vi.unstubAllGlobals(); }
  };
  it('keeps lists as lists: no role on <ol> or <ul>', async () => {
    expect((await render()).match(/<(ol|ul)\b[^>]*\brole=/g)).toBeNull();
  });
  it('gives the file input a name', async () => {
    const input = (await render()).match(/<input[^>]*type="file"[^>]*>/)?.[0] ?? '';
    expect(input).toMatch(/aria-label="[^"]+"/);
  });
});

describe('Head to head with large text', () => {
  // With the phone's text size at 150% (360px wide) or 175% (390px), the table scrolled sideways and the right-hand
  // numbers were cut off: the cells' side padding and minimum width were in rem, so they grew with the text, and
  // labels like "mornings" could not break. Measured in Chromium: 13px over at 150%, 76px at 175%, 138px at 200%.
  const cells = async () => {
    const { default: HeadToHead } = await import('../components/menu/HeadToHead');
    const a = analyze(parseChatText(sampleChat()).messages, null);
    const html = renderToStaticMarkup(<HeadToHead a={a} onBack={() => {}} />);
    return classesOf(html).filter(c => c.includes('tile-in') && !c.includes('mt-6'));
  };
  it('sizes the table cells in px, so only the text grows', async () => {
    const remSized = (await cells()).flat().filter(c => /^(?:px|pl|pr|mx)-\d/.test(c) || /^min-w-\[[\d.]+rem\]$/.test(c));
    expect(remSized).toEqual([]);
  });
  it('lets a long label break inside a word instead of widening the table', async () => {
    const labels = (await cells()).filter(c => c.includes('self-center'));
    expect(labels.length).toBeGreaterThan(5);
    for (const c of labels) expect(c).toContain('[overflow-wrap:anywhere]');
  });
});

describe('the day-by-day calendar fits the screen', () => {
  // On 1280x720 to 1680x1050 screens the slide is 520px wide, so 3 months a row made the year about 670px tall:
  // Oct-Dec, "You talked on … days" and the key ran under the previous/next buttons (measured in Chromium).
  const calendarSlide = () => {
    const a = analyze(parseChatText(sampleChat()).messages, 2025);
    const s = buildSlides({ a, chatName: 'Sample', yearLabel: '2025', isSample: true, badge: null, end: null }).find(x => x.id === 'calendar');
    expect(s).toBeDefined();
    return classesOf(renderToStaticMarkup(<>{s!.render()}</>));
  };
  it('puts 4 months in a row from tablet width up, as it already did on short screens', () => {
    const grid = calendarSlide().find(c => c.includes('grid-cols-3'));
    expect(grid).toContain('md:grid-cols-4');
  });
  it('keeps the calendar no wider than the screen height allows', () => {
    const wrap = calendarSlide().find(c => c.some(x => x.startsWith('md:max-w-')));
    expect(wrap?.find(x => x.startsWith('md:max-w-'))).toMatch(/svh/);
  });
  // In Safari on a 6.9" iPhone (440 wide, about 760-800 tall) 3 months a row made the year about 630px tall, so
  // "Busiest …" and the Quiet-Busy key ran under the Share button (measured in Chromium: 28-44px at 440x761-780).
  it('on phones too, puts 4 months in a row unless the screen is more than 19/9 as tall as it is wide', () => {
    const grid = calendarSlide().find(c => c.includes('grid-cols-3'));
    expect(grid).toContain('[@media(min-aspect-ratio:9/19)]:grid-cols-4');
  });
});

describe('Everyone with a one-message chat', () => {
  // The menu said "1 message", but Everyone said "1 person · 1 messages".
  it('says "1 message", not "1 messages"', async () => {
    const { default: Everyone } = await import('../components/menu/Everyone');
    const a = analyze(parseChatText('13/02/25, 9:15 pm - Priya: hi').messages, null);
    const html = renderToStaticMarkup(<Everyone a={a} onBack={() => {}} onHunt={() => {}} />);
    expect(html).not.toMatch(/\b1 messages\b/);
    expect(html).toMatch(/\b1 message\b/);
  });
});

describe('first message with a very long word', () => {
  // A first message that is one long link or word ran off the right edge of the screen: the bubble sizes to its
  // content, and break-words does not let a word break when the box works out its smallest width.
  it.each([
    ['a long link', 'https://example.com/' + 'a'.repeat(300)],
    ['one long word', 'Supercalifragilisticexpialidocious'],
    ['a 12-letter word (shown at headline size)', 'hahahahahaha'],
  ])('lets %s break inside the bubble', (_, text) => {
    const a = analyze(parseChatText(`13/02/25, 9:15 pm - Priya: ${text}\n13/02/25, 9:16 pm - Rohan: ok`).messages, 2025);
    const s = buildSlides({ a, chatName: 'T', yearLabel: '2025', isSample: false, badge: null, end: null }).find(x => x.id === 'first');
    expect(s).toBeDefined();
    const html = renderToStaticMarkup(<>{s!.render()}</>);
    const p = html.match(/<p class="([^"]*)">[^<]*(Supercali|example\.com|hahahahahaha)/)?.[1] ?? '';
    expect(p).toContain('[overflow-wrap:anywhere]');
  });
});

// A chat where one person types on an iPhone (curly ’, the default) and the other on Android (straight ').
const mixedApostrophes = () => {
  const iphone = ['I’m home', 'don’t worry', 'it’s fine', 'I’m on my way', 'that’s great', 'can’t wait', 'I’m hungry', 'don’t forget the cake', 'it’s raining', 'let’s eat biryani'];
  const android = iphone.map(s => s.replace(/’/g, "'"));
  const lines: string[] = [];
  for (let d = 1; d <= 28; d++) for (let i = 0; i < 10; i++) {
    lines.push(`${String(d).padStart(2, '0')}/03/25, 9:${String(i * 5).padStart(2, '0')} pm - Riya: ${iphone[(i + d) % 10]}`);
    lines.push(`${String(d).padStart(2, '0')}/03/25, 9:${String(i * 5 + 1).padStart(2, '0')} pm - Kabir: ${android[(i + d) % 10]}`);
  }
  return parseChatText(lines.join('\n')).messages;
};

describe('Word Hunter with iPhone and Android apostrophes', () => {
  // Searching "don't" found only the Android person's 56; the iPhone person's 56 "don’t" were missed, and the other way round.
  it.each(["don't", 'don’t'])('counts both kinds when you search %s', async term => {
    const { countTerm } = await import('../utils/search');
    const r = countTerm(mixedApostrophes(), term);
    expect(r?.total).toBe(112);
    expect(Object.fromEntries(r!.rows)).toEqual({ Riya: 56, Kabir: 56 });
  });
  it('still matches whole words only', async () => {
    const { countTerm } = await import('../utils/search');
    const msgs = parseChatText("13/02/25, 9:15 pm - Priya: I'm here, him too\n13/02/25, 9:16 pm - Rohan: I’m late").messages;
    expect(countTerm(msgs, "i'm")?.total).toBe(2);
  });
});

describe('Signature words and top phrase with contractions', () => {
  // Signature words came out as "i’m, don’t, it’s" for the iPhone person and "i'm, don't, it's" for the Android one:
  // the filler list has "im", "dont", "its", but the words kept their apostrophes, and the two kinds counted as different words.
  // The top phrase "don’t worry" was counted 28 times (one person) instead of 56.
  it('leaves out filler contractions and counts both apostrophes as one', () => {
    const a = analyze(mixedApostrophes(), null);
    for (const u of a.users) {
      expect(u.signature.length).toBeGreaterThan(0);
      for (const w of u.signature) expect(w).not.toMatch(/^(i|don|it|that|can)['’]/);
    }
    expect(a.topPhrase?.n).toBe(56);
  });
  it.each(["won't", 'they’re', "what's", 'let’s', "he's", "wouldn't", 'there’s', "you'll"])('treats %s as filler', async w => {
    const { isContentWord, tokenize } = await import('../utils/text');
    expect(tokenize(w).filter(isContentWord)).toEqual([]);
  });
});

describe('Android media placeholder in other languages', () => {
  // A phone set to German, Spanish, Portuguese, French or Hindi writes "<Medien ausgeschlossen>" and so on instead of
  // "<Media omitted>". Those were counted as text messages, so the media count was 0 and "ausgeschlossen" counted as a word.
  it.each(['<Medien ausgeschlossen>', '<Multimedia omitido>', '<Mídia oculta>', '<Médias omis>', '<Media weggelaten>', '<मीडिया छोड़ दिया गया>', '<メディアは含まれていません>', '<ไม่รวมสื่อ>'])('counts %s as media', text => {
    const m = parseChatText(`13/02/25, 21:15 - Priya: ${text}\n13/02/25, 21:16 - Rohan: ok`).messages;
    expect(m[0].kind).toBe('media');
    expect(m[1].kind).toBe('text');
  });
  it.each(['I <3 you', '<3', '<b>bold</b>', 'a < b > c', '<sigh>', '<lol>', '<TODO>', '<हाहा>', '<вздох>', '<تنهد>', '<ㅋㅋㅋ>', '<hugs>\n<more hugs>', '<attached: 00000012-PHOTO-2025-02-13.jpg>'])('leaves %s as it was', text => {
    const m = parseChatText(`13/02/25, 21:15 - Priya: ${text}`).messages;
    expect(m[0].kind).toBe(text.startsWith('<attached') ? 'media' : 'text');
    if (text.startsWith('<attached')) expect(m[0].media).toBe('photo');
  });
});
