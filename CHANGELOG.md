# Changelog

## 2.2.0

### Changed

- **A cleaner look.** One typeface (Onest), ink on paper with a single orange accent, thin lines instead of heavy
  outlines and shadows, and left-aligned text throughout. The numbers and charts are the design now.
- **The story** uses two backgrounds, light and dark, instead of nine colours. Stickers, floating shapes, colour wipes
  and the emoji burst are gone; one-liners sit as plain text under a thin rule. Slides change in a quarter of a second
  and nothing loops.
- **Share images** are laid out like a poster: one column, a big number, thin bars and a quiet footer.
- **Start page, Compare and Word Hunter** follow the same system. Compare shows the two years as a table.
- New icon colours, link preview image and README screenshots to match.
- The design rules are written down in `docs/design.md`.

Every feature from 2.1 is still here: WhatsApp and Arattai chats, the install section, share images with Hide names,
Word Hunter, Compare, offline use, and nothing ever uploaded.

## 2.1.0

Thanks to [Shivansh Raj Srivastava](https://github.com/ShivanshRajSrivastava) for Arattai support and the install
section.

### New

- **Arattai support.** Choose the zip Arattai makes when you export a chat (it holds `chat_messages.txt`), or share
  it straight to the installed app on Android. Arattai does not publish its line format, so the reader accepts the
  common shapes: WhatsApp-style lines, dates with month names, year-first dates, and a date written once above the
  times. Its "Image omitted" style placeholders count as photos, videos, voice notes and files.
- **Install button.** The start page has an "Add it to your phone" section: an Install button where the browser
  offers one, and the steps for iPhone and other browsers.
- The export steps on the start page have a WhatsApp / Arattai switch, and the FAQ covers Arattai and installing.

### Fixed

- Chats exported from phones set to Arabic now read correctly, and Thai Buddhist-calendar years (2569) are read as 2026.
- The Back button closes Compare and then the story, instead of leaving the site.
- A group member whose number changed counts as one person, not two.
- A group stays a group in a year when only two members wrote.
- A chat where only one person wrote says "This chat" instead of "You two".
- "Meme supplier" now counts photos, videos and files, as it says.

## 2.0.0

ChatWrapped 2.0 is a rebuild by [Shivansh Raj Srivastava](https://github.com/ShivanshRajSrivastava). Thank you, Shivansh!

### New

- **A new look:** a bold story with a new slide for each stat, big numbers and Hinglish one-liners.
- **The story** covers who talks more, every day of the year, the hour you talk most, the ghost of the year,
  good mornings vs good nights, signature words, group awards and your chat's personality.
- **Share images** for any slide, with a **Hide names** switch that turns names, including the group's name, into initials.
- **Word hunt:** count any word, phrase or emoji.
- **Compare two years** side by side.
- **Works offline.** After the first visit the app is saved on your phone. Add it to your home screen and,
  on Android, it shows up in WhatsApp's share menu.
- **Privacy lock:** the page blocks every connection except to the app itself, and a badge during the story
  counts requests since you opened your chat. It stays at 0.
- **Motion that means something:** stickers slap on, the clock hand sweeps round, who-talks-more is a tug of war,
  the calendar fills in month by month, and the ghost leaves you on blue ticks. Turn on "reduce motion" on your
  phone and every slide appears finished, with nothing moving.

### Fixed

- **Correct numbers for Indian chats:** exports from phones set to Hindi, Marathi, Bengali and other Indian languages
  are read correctly, including their own digits and their words for AM, PM, morning and night.
- **Better counting:** flag and keycap emojis count as one, names with quotes are read properly, and the ghost of the
  year is measured from the first message left unanswered.
- **Big chats don't freeze the page.** Counting happens in the background, so a 100,000-message chat stays smooth.
- **Every slide fits** on small phones, including iPhones with Safari's toolbars showing.
- **Share images never print words over each other**, and long names shrink before they break.
- **"vs last year"** compares the same days while the year is still going, and Compare says when a year isn't over yet.
- **Pause** stops the story moving on without freezing the slide you're on.
- **Updates arrive cleanly:** a new version replaces the old one on the next visit, and the offline copy is never
  replaced by an error page.
- **Clearer messages** when a file isn't a WhatsApp export or can't be read.
- Dialogs work with the keyboard and screen readers.
