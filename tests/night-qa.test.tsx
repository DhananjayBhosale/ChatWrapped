// Bugs found in the 11 Dec live-site check. Synthetic chats only.
import { describe, expect, it } from 'vitest';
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
