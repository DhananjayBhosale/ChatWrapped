<p align="center">
  <a href="https://chatwrapped.dhananjaytech.app"><img src="docs/readme/banner.png" alt="ChatWrapped: your WhatsApp chat, wrapped" width="100%"></a>
</p>

<p align="center">
  <a href="https://chatwrapped.dhananjaytech.app"><img src="https://img.shields.io/badge/live-chatwrapped.dhananjaytech.app-ff5a36?style=flat-square" alt="Live site"></a>
  <a href="https://github.com/DhananjayBhosale/ChatWrapped/actions/workflows/ci.yml"><img src="https://github.com/DhananjayBhosale/ChatWrapped/actions/workflows/ci.yml/badge.svg" alt="Tests"></a>
  <a href="#your-chat-never-leaves-your-phone"><img src="https://img.shields.io/badge/0_requests-leave_your_phone-121212?style=flat-square" alt="0 requests leave your phone"></a>
  <a href="#your-chat-never-leaves-your-phone"><img src="https://img.shields.io/badge/PWA-works_offline-121212?style=flat-square" alt="PWA, works offline"></a>
</p>

<p align="center"><b>Turn a WhatsApp or Arattai chat export into a story you can share, without the chat ever leaving your phone.</b></p>

<table>
  <tr>
    <td width="38%" align="center"><img src="docs/readme/story.webp" alt="The story playing: messages sent, who talks more, biggest day, longest streak, every day of the year, busiest hour" width="270"></td>
    <td>

## What you get

- **A menu as soon as the chat is read:** the story, **Everyone** (a table of every person, sortable by any
  column, with everything about each one), **Word Hunter**, **Who said it?** (guess who sent a real message) and
  **Head to head** (any two people, count by count).
- **A story, slide by slide:** how many messages, who talks more, your longest streak, the hour you talk most,
  every day of the year, replies after a day, top emojis, laughs, good mornings and good nights,
  words each person uses more, group awards and what stands out. Every slide says what was counted, never what kind
  of person someone is or what kind of chat it is.
- **Share images** of any slide, in the same pastel as the slide (or one of the other pastels, or dark), with a
  **Hide names** switch that turns names into initials.
- **Word Hunter:** how many times each person said any word, phrase or emoji, who said it first, and month by month.
- **Compare two years** side by side.
- **Groups** work too, and so do Hindi, Marathi and other Indian scripts, Hinglish, and whole emojis like ❤️ and 👍🏽.
- **WhatsApp and Arattai.** Arattai exports one-to-one chats only; choose the zip it makes.
- **Install it from the page.** No app store, no APK: tap **Install ChatWrapped** on the start page (or **Share →
  Add to Home Screen** on iPhone). It opens with no internet, and on Android it appears in WhatsApp's and Arattai's
  share menu.

Try it with the made-up sample chat first: <https://chatwrapped.dhananjaytech.app>

  </td>
  </tr>
</table>

| Start page | Menu | Who talks more | Share |
| :---: | :---: | :---: | :---: |
| <img src="docs/readme/landing.png" alt="Start page" width="200"> | <img src="docs/readme/menu.png" alt="The menu that opens with a chat" width="200"> | <img src="docs/readme/slide-tug.png" alt="Who talks more slide" width="200"> | <img src="docs/readme/share.png" alt="Share sheet with a share image" width="200"> |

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

The part that reads your chat is one file: [`utils/parser.ts`](utils/parser.ts). The counting is
[`utils/analyze.ts`](utils/analyze.ts).

## Export a WhatsApp or Arattai chat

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

**Arattai** works the same way: in the chat, tap **⋮** → **More** → **Export chat** → **Without media** on Android
(on iPhone, tap the name → **Export chat** → **Export without media**), then choose the zip here. Arattai can only
export one-to-one chats.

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
utils/quiz.ts         picks the messages for Who said it?
utils/text.ts         words, emojis and filler words
utils/card.ts         share images, drawn on the device
components/menu/      the start menu and its tools: Start, Everyone, HeadToHead, WhoSaidIt
components/story/     the story: slides.tsx, StoryView.tsx (the player), ShareSheet, WordHunter, YearPicker
components/landing/   the start page
components/ComparisonView.tsx   year vs year
sw/sw.js              offline copy of the app and the share target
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

## Contributors

- Shivansh Raj Srivastava ([@ShivanshRajSrivastava](https://github.com/ShivanshRajSrivastava)): 2.0 rebuild, Arattai support

Font: Onest (SIL Open Font License, `public/fonts/OFL.txt`).
Not affiliated with WhatsApp, Meta, Arattai or Zoho.

## Licence

Copyright (C) 2026 Dhananjay Bhosale. ChatWrapped is free software under the
[GNU Affero General Public License, version 3](LICENSE): you may use, change and share it, and if you share it or
run a changed copy as a website, you must share your source code under the same licence.
