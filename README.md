# ChatWrapped

Your WhatsApp year, Wrapped-style: <https://chatwrapped.dhananjaytech.app>

Export a WhatsApp chat, open it here, and get a story you can share: how many messages, who talks more,
your longest streak, the hour you talk most, every day of the year, the ghost of the year, top emojis,
laughs, good mornings vs good nights, signature words, group awards and your chat's personality.
Then share any slide as an image (with a "Hide names" switch), hunt for any word, or compare two years.

Made by [@Dhananjay_Tech](https://www.instagram.com/dhananjay_tech/).

## Your chat never leaves your device

- The chat is read and counted **in your browser**. There is no server code, no database, no accounts.
- **No analytics, trackers or third-party scripts.** Fonts and everything else are served by the app itself.
- The page sets a **Content Security Policy** (`connect-src 'self'`, see `vite.config.ts` and `public/_headers`),
  so the browser itself blocks any attempt to send data elsewhere.
- During the story a badge counts the network requests made since you opened your chat. It stays at 0.
- After the first visit the app is saved on the device (`sw/sw.js`), so it works with the internet off.
- Share images are drawn on the device (`utils/card.ts`) and only go where you send them.

Want to check? The part that reads your chat is one file: [`utils/parser.ts`](utils/parser.ts).
The counting is [`utils/analyze.ts`](utils/analyze.ts).

## What it understands

- Android exports (`12/03/26, 10:30 pm - Name: text`) and iPhone exports (`[12/03/26, 10:30:15 PM] Name: text`),
  `.txt` or the `.zip` WhatsApp makes. 12 and 24 hour clocks, day/month, month/day and year-first dates.
- Day/month vs month/day is worked out from every date in the file and from message order; if a chat is truly
  ambiguous, the app asks one question.
- Group notices ("X added Y", the encryption notice) are skipped, including iPhone ones written under the group's name.
- Media (photos, videos, voice notes, stickers… when the export names them), deleted and edited messages.
- Whole emojis (❤️, 👍🏽, 👨‍👩‍👧), Hindi and other Indian scripts, and Hinglish filler words (hai, kya, nahi…)
  so "signature words" mean something.
- Days follow the phone's own clock, so a 1:30 AM message counts on its own date.
- On Android, after adding ChatWrapped to the home screen, it appears in WhatsApp's share menu (Export chat → ChatWrapped).

## Run it

```bash
npm install
npm run dev      # local dev server
npm test         # tests for the chat reader and the counting
npm run build    # production build in dist/ (also writes dist/sw.js)
npm run preview  # serve the build
```

Hosting: any static host. `public/_headers` sets the security headers on Cloudflare Pages.

## Files

- `utils/parser.ts` reads the export; `utils/worker.ts` runs it in the background; `utils/load.ts` talks to the worker.
- `utils/analyze.ts` all the numbers; `utils/text.ts` words, emojis and filler words.
- `components/story/` the story: `slides.tsx` (every slide and its share image), `StoryView.tsx` (player:
  tap, swipe, keys, hold to pause, auto-advance), `ShareSheet.tsx`, `WordHunter.tsx`, `YearPicker.tsx`, `EndScreen.tsx`.
- `components/landing/Landing.tsx` the first page; `components/ComparisonView.tsx` year vs year.
- `utils/sample.ts` the made-up sample chat behind "Try a sample chat".
- `design/` sources of the link-preview image and icon (rendered to `public/og-image.png`, `public/icon-*.png`).

Not affiliated with WhatsApp or Meta. Fonts: Bricolage Grotesque and Onest (SIL Open Font License, `public/fonts/OFL.txt`).
