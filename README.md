<p align="center">
  <a href="https://chatwrapped.dhananjaytech.app"><img src="public/og-image.png" alt="ChatWrapped: a summary of your WhatsApp or Arattai chat" width="100%"></a>
</p>

<p align="center">
  <a href="https://chatwrapped.dhananjaytech.app"><img src="https://img.shields.io/badge/live-chatwrapped.dhananjaytech.app-e39d7e?style=flat-square" alt="Live site"></a>
  <a href="https://github.com/DhananjayBhosale/ChatWrapped/actions/workflows/ci.yml"><img src="https://github.com/DhananjayBhosale/ChatWrapped/actions/workflows/ci.yml/badge.svg" alt="Tests"></a>
  <a href="#your-chat-never-leaves-your-phone"><img src="https://img.shields.io/badge/0_requests-leave_your_phone-6fb994?style=flat-square" alt="0 requests leave your phone"></a>
  <a href="#install-it-on-your-phone"><img src="https://img.shields.io/badge/PWA-works_offline-7ca3d4?style=flat-square" alt="PWA, works offline"></a>
</p>

<p align="center"><b>Turn a WhatsApp or Arattai chat export into a short story of plain numbers, without the chat ever leaving your phone.</b></p>

## What you get

- **A story, slide by slide:** messages and how many each person sent, busiest day and hour, most days in a row,
  every day of the year, the longest gap, usual reply times, most used emojis, messages with a laugh, good morning
  and good night messages, words each person uses more, and, in groups, who did what most.
- **Plain, fair wording.** Every slide says what was counted. No labels about what kind of person someone is, and no
  guesses about what a message was: a photo is counted as a photo, not as a meme.
- **Share images** of any slide, with a **Hide names** switch that turns names into initials.
- **Count a word:** how many times each person wrote any word, phrase or emoji.
- **Compare two years** side by side.
- **WhatsApp and Arattai.** Groups work too (Arattai exports one-to-one chats only), and so do Hindi, Marathi and
  other Indian scripts, Hinglish, and whole emojis like ❤️ and 👍🏽.

Try it with the made-up sample chat first: <https://chatwrapped.dhananjaytech.app>

## Install it on your phone

ChatWrapped is a web app (PWA): no app store and no APK. Open the site and use **Install ChatWrapped** on the page
(Android Chrome and desktop Chrome or Edge), or **Share → Add to Home Screen** in Safari on iPhone. Once installed it
opens like an app and works offline. On Android it also appears in WhatsApp's and Arattai's share menu: export the
chat and pick ChatWrapped. iPhone does not let web apps appear in the share menu, so there you save the export to
Files and choose it in ChatWrapped.

## Your chat never leaves your phone

- The chat is read and counted **in your browser**. There is no server code, no database and no accounts.
- **No analytics, trackers or third-party scripts.** Fonts and everything else come from the app itself.
- The page sets a **Content Security Policy** with `connect-src 'self'` (see `vite.config.ts` and `public/_headers`),
  so the browser itself blocks any attempt to send data anywhere else.
- During the story, a badge counts the network requests made since you opened your chat. It stays at 0.
- After the first visit the app is saved on the device (`sw/sw.js`), so it works with the internet off.
- Share images are drawn on the device (`utils/card.ts`) and only go where you send them.

**Check it yourself in DevTools**

1. Open the site on a computer, press <kbd>F12</kbd> and go to the **Network** tab. Tick **Preserve log**.
2. Choose your chat file (or the sample) and play the story, share an image, hunt for a word.
3. Every request in the list is a `GET` for the app's own files on `chatwrapped.dhananjaytech.app`. Nothing is sent
   after you open your chat, and nothing goes to any other site.
4. Want to be sure? Set the Network tab to **Offline** and reload. Everything still works.

The part that reads your chat (WhatsApp and Arattai) is one file: [`utils/parser.ts`](utils/parser.ts). The counting is
[`utils/analyze.ts`](utils/analyze.ts).

## Export a WhatsApp chat

Use **Without media**: ChatWrapped only needs the text, and the file stays small. Group chats work too.

**Android**

1. Open the chat in WhatsApp.
2. Tap **⋮** (top right) → **More** → **Export chat** → **Without media**.
3. Pick **ChatWrapped** if you've added it to your home screen, or save the file to Files or Drive.
4. Open ChatWrapped and tap **Choose your chat file**.

**iPhone**

1. Open the chat in WhatsApp.
2. Tap the **name** at the top, scroll down → **Export Chat** → **Without Media**.
3. Tap **Save to Files**. No need to open the zip.
4. Open ChatWrapped and tap **Choose your chat file**.

Both Android (`12/03/26, 10:30 pm - Name: text`) and iPhone (`[12/03/26, 10:30:15 PM] Name: text`) exports work,
as `.txt` or the `.zip` WhatsApp makes, with 12 or 24 hour clocks and any date order. If a chat's date order is
truly ambiguous, the app asks one question.

## Run locally

Needs Node 20.19 or newer (`.nvmrc` says 22).

```bash
npm ci
npm run dev      # local dev server
npm run build    # production build in dist/ (also writes dist/sw.js)
npm run preview  # serve the build
```

Hosting: any static host. `public/_headers` sets the security headers on Cloudflare Pages.

## Tests

```bash
npm test
```

The tests cover the chat reader (Android, iPhone, Indian languages, odd dates and times), the counting,
the share-image layout and the fixes in `CHANGELOG.md`. They run on every push and pull request
(`.github/workflows/ci.yml`).

## Project layout

```text
utils/parser.ts       reads the export (the only code that sees your chat text)
utils/worker.ts       runs the reading and counting in the background
utils/analyze.ts      every number in the story
utils/text.ts         words, emojis and filler words
utils/card.ts         share images, drawn on the device
components/story/     the story: slides.tsx, StoryView.tsx (the player), ShareSheet, WordHunter, YearPicker
components/landing/   the start page
components/ComparisonView.tsx   year vs year
sw/sw.js              offline copy of the app and the WhatsApp share target
design/               sources of the link preview, banner and icons
tests/                vitest tests
```

## Contributing

Bug reports, ideas and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first.
**Never paste or attach a real chat** in an issue: describe the format, or make up a few lines.
Security problems: see [SECURITY.md](SECURITY.md).

## Credits

Made by [@Dhananjay_Tech](https://www.instagram.com/dhananjay_tech/).

Thank you to **Shivansh Raj Srivastava** ([@ShivanshRajSrivastava](https://github.com/ShivanshRajSrivastava))
for the 2.0 rebuild: correct numbers for Indian chats, share images, the new look, offline use and the privacy lock.

Fonts: Bricolage Grotesque and Onest (SIL Open Font License, `public/fonts/OFL.txt`).
Not affiliated with WhatsApp or Meta.

## Licence

<!-- LICENSE: pending owner -->
