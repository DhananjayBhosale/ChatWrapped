<p align="center">
  <a href="https://chatwrapped.dhananjaytech.app"><img src="docs/readme/hero.svg" alt="ChatWrapped. Who kept the chat alive? Find out, slide by slide." width="100%"></a>
</p>

<h3 align="center">Turn a WhatsApp or Arattai chat into a story.<br>It is made on your phone, and it stays there.</h3>

<p align="center">
  <a href="https://chatwrapped.dhananjaytech.app"><img src="docs/readme/open.webp" alt="Open ChatWrapped" width="260"></a>
</p>

<p align="center">
  <a href="https://github.com/DhananjayBhosale/ChatWrapped/actions/workflows/ci.yml"><img src="https://github.com/DhananjayBhosale/ChatWrapped/actions/workflows/ci.yml/badge.svg" alt="Tests"></a>
  <a href="#your-chat-never-leaves-your-phone"><img src="https://img.shields.io/badge/uploads-0-bfe3d0?labelColor=2b2a33" alt="0 uploads"></a>
  <a href="#install-it"><img src="https://img.shields.io/badge/works-offline-c4dcf5?labelColor=2b2a33" alt="Works offline"></a>
  <a href="CHANGELOG.md"><img src="https://img.shields.io/github/package-json/v/DhananjayBhosale/ChatWrapped?color=f7e3a1&labelColor=2b2a33&label=version" alt="Version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-AGPL--3.0-d9cdf3?labelColor=2b2a33" alt="Licence: AGPL-3.0"></a>
</p>

## Three taps, then chai

| 1. Choose your chat | 2. Pick what to see | 3. Watch the story |
| :---: | :---: | :---: |
| <img src="docs/readme/landing.webp" alt="The start page, with the button Choose your chat file" width="250"> | <img src="docs/readme/menu.webp" alt="The menu: 7,908 messages, and tiles for the story, Everyone, Word Hunter, Who said it? and Head to head" width="250"> | <img src="docs/readme/story.webp" alt="The story playing: messages sent, top talkers, biggest day, longest streak, every day of the year, busiest hour" width="250"> |

No chat at hand? Tap **See a sample story** on the start page. Every chat in these pictures is made up.

**The story counts** who talks more, the biggest day, the longest streak, the longest silence, the busiest hour, every
day of the year, good mornings and good nights, top emojis, laughs, the words each person uses more, the longest
message, replies after a day and, in groups, the group awards. It says what was counted, never what kind of person
someone is.

## Then dig in

<p align="center">
  <img src="docs/readme/everyone.webp" alt="Everyone: every person, every count. Sort by anything." width="49%">
  <img src="docs/readme/word-hunter.webp" alt="Word Hunter: who says it most, and who said it first. The word chai came up 289 times." width="49%">
  <img src="docs/readme/who-said-it.webp" alt="Who said it? Ten real messages. Guess who sent each one." width="49%">
  <img src="docs/readme/head-to-head.webp" alt="Head to head: pick two people and see every count side by side." width="49%">
</p>

You can also **compare two years** side by side. Groups work, and so do Hindi, Marathi and other Indian scripts,
Hinglish, and whole emojis like ❤️ and 👍🏽.

## Made to share

<p align="center"><img src="docs/readme/share.webp" alt="Five share images: 779 laughs, 340 days out of 365, 447 photos, videos and files, busiest at 1 AM, biggest day 16 May" width="100%"></p>

Share a slide, a Word Hunter count, your quiz score or one person's numbers. **Hide names** turns names into initials,
and it is already on for groups.

## Your chat never leaves your phone

<p align="center"><img src="docs/readme/zero.webp" alt="0 requests sent since you opened your chat. No server, no accounts, no trackers. Turn the internet off and it still works." width="100%"></p>

- The chat is read and counted **in your browser**. There is no server code, no database and no accounts.
- **No analytics, trackers or third-party scripts.** Fonts and everything else come from the app itself.
- The browser itself **blocks** any attempt to send data anywhere else: the page sets a Content Security Policy with
  `connect-src 'self'` (see `vite.config.ts` and `public/_headers`).
- The story shows a live count of the network requests made since you opened your chat. It stays at 0.
- Share images are drawn on the device (`utils/card.ts`) and only go where you send them.

<details>
<summary><b>Check it yourself in DevTools</b></summary>

1. Open the site on a computer, press <kbd>F12</kbd> and go to the **Network** tab. Tick **Preserve log**.
2. Choose your chat file (or the sample) and play the story, share an image, hunt for a word.
3. Every request in the list is a `GET` for the app's own files on `chatwrapped.dhananjaytech.app`. Nothing is sent
   after you open your chat, and nothing goes to any other site.
4. Want to be sure? Set the Network tab to **Offline** and reload. Everything still works.

The part that reads your chat is one file: [`utils/parser.ts`](utils/parser.ts). The counting is
[`utils/analyze.ts`](utils/analyze.ts).

</details>

## Get your chat file

Choose **Without media**: ChatWrapped only needs the text, and the file stays small.

| | WhatsApp | Arattai |
| --- | --- | --- |
| **Android** | Open the chat → **⋮** → **More** → **Export chat** → **Without media** | Open the chat → **⋮** → **More** → **Export chat** → **Without media** |
| **iPhone** | Open the chat → tap the **name** → **Export Chat** → **Without Media** → **Save to Files** | Open the chat → tap the **name** → **Export chat** → **Export without media** → **Save to Files** |

Then open ChatWrapped and tap **Choose your chat file**. A `.zip` is fine as it is; no need to open it.

<details>
<summary><b>Which files work</b></summary>

Both Android (`12/03/26, 10:30 pm - Name: text`) and iPhone (`[12/03/26, 10:30:15 PM] Name: text`) exports work,
as `.txt` or the `.zip` WhatsApp makes, with 12 or 24 hour clocks and any date order. If a chat's date order is
truly ambiguous, the app asks one question. Arattai can only export one-to-one chats; choose the zip it makes.

</details>

## Install it

No app store, no APK. Tap **Install ChatWrapped** on the start page, or **Share → Add to Home Screen** on iPhone. It
opens with no internet, and on Android it appears in WhatsApp's and Arattai's share menu.

## For developers

<details>
<summary><b>Run it, test it, find your way around</b></summary>

### Run locally

Needs Node 20.19 or newer (`.nvmrc` says 22).

```bash
npm ci
npm run dev      # local dev server
npm run build    # production build in dist/ (also writes dist/sw.js)
npm run preview  # serve the build
```

Hosting: any static host. `public/_headers` sets the security headers on Cloudflare Pages.

### Tests

```bash
npm test
```

The tests cover the chat reader (Android, iPhone, Indian languages, odd dates and times), the counting,
the share-image layout and the fixes in `CHANGELOG.md`. They run on every push and pull request
(`.github/workflows/ci.yml`).

### Project layout

```text
utils/parser.ts       reads the export (the only code that sees your chat text)
utils/worker.ts       runs the reading and counting in the background
utils/analyze.ts      every number in the story
utils/quiz.ts         picks the messages for Who said it?
utils/text.ts         words, emojis and filler words
utils/card.ts         share images, drawn on the device
components/menu/      the start menu and its tools: Start, Everyone, HeadToHead, WhoSaidIt
components/story/     the story: slides.tsx, StoryView.tsx (the player), ShareSheet, WordHunter, YearPicker
components/landing/   the start page
components/ComparisonView.tsx   year vs year
sw/sw.js              offline copy of the app and the share target
utils/scenes.ts       the little drawings behind the slides
design/               sources of the link preview, the icons and the pictures on this page
tests/                vitest tests
```

</details>

## Contributing

Bug reports, ideas and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first.
**Never paste or attach a real chat** in an issue: describe the format, or make up a few lines.
Security problems: see [SECURITY.md](SECURITY.md).

## Credits

Made by [@Dhananjay_Tech](https://www.instagram.com/dhananjay_tech/).

Thank you to **Shivansh Raj Srivastava** ([@ShivanshRajSrivastava](https://github.com/ShivanshRajSrivastava))
for the 2.0 rebuild: correct numbers for Indian chats, share images, the new look, offline use and the privacy lock.

## Contributors

- Shivansh Raj Srivastava ([@ShivanshRajSrivastava](https://github.com/ShivanshRajSrivastava)): 2.0 rebuild, Arattai support

Font: Onest (SIL Open Font License, `public/fonts/OFL.txt`).
Not affiliated with WhatsApp, Meta, Arattai or Zoho.

## Licence

Copyright (C) 2026 Dhananjay Bhosale. ChatWrapped is free software under the
[GNU Affero General Public License, version 3](LICENSE): you may use, change and share it, and if you share it or
run a changed copy as a website, you must share your source code under the same licence.
