# Changelog

## 2.6.0

### New

- **Every slide has its own little scene:** a gift, balloons, a city at night, a cactus for the longest silence. They
  are on the share images too.
- **The calendar is green,** like a contribution graph, and **the busiest hour is a 24-hour ring.**
- **Share from more places:** a Word Hunter count, your score in Who said it?, or one person's numbers.
- **The biggest day shows the words** people used far more that day, and the Shared slide counts links.
- **More motion.** A menu tile opens into its screen, the story follows your finger, and sorted rows glide to their
  new place.

### Changed

- The menu shows the chat's name big, and a time is never split across two lines.
- Text, buttons and tables fit very narrow screens and very large text.
- Word Hunter suggests only words that occur in the chat.

### Fixed

- **`.zip` chats open on iPhone.** Safari ran a second, empty copy of the part that holds the chat, so every zip
  ended in "Couldn't read that file".
- Quick replies are counted across the whole chat.
- A share image always matches the names, colour and stamp you chose.
- On Android, a shared chat that could not be saved opens the normal start page.
- Media in other languages counts as media, and Word Hunter counts "don't" and "don’t" together.

## 2.5.0

### Changed

- **The start page is pastel blocks too.** The headline's second line sits on a peach block, the preview phone plays
  pastel slides with the sample chat's real numbers, and "What you get" shows the five tiles of the menu in their
  colours, then what the story counts.
- **Share images match their slide:** the same pastel, ink text, and the same circle and quarter circle behind the
  text. The colour choices are the five pastels and one dark card; it opens on the slide's own colour.
- **Compare years**, the year picker and the link preview images (`og-image.png`, the GitHub preview and the README
  banner) use the same look. The README screenshots and the story preview are new.
- **Counts, not labels.** Slides and share images say what was counted, never what kind of person someone is or what
  kind of chat it is: "Ghost of the year" is now **Replies after a day**, the chat type is now **What stands out** (with
  the number behind it), the clock slide no longer says "night owls", and the group awards are **Most after
  midnight**, **Most before 9 AM**, **Most replies to each other**, **Fastest replies** and **Longest messages**. Two
  share-image stamps changed for the same reason (**Fully counted**, **Peak hour**).

## 2.4.0

### New

- **A start menu.** Once the chat is read, ChatWrapped asks what you want to see instead of starting the story:
  **Show me the story**, **Everyone**, **Word Hunter**, **Who said it?** and **Head to head**.
- **Everyone:** a table of every person in the chat (messages, share, words per message, media, typical reply,
  laughs, emojis, conversations started, good mornings), sortable by any column. Tap a name for everything about
  that person: good nights, messages from 12 to 5 AM and 5 to 9 AM, top emojis, the words they use more than others
  and what they shared. On a phone it is a list with sort chips.
- **Who said it?:** ten real messages from the chat; guess who sent each one. Every sender comes up about equally
  often, so the answer is not simply whoever writes most. It all stays on the device.
- **Head to head:** pick any two people and see every count side by side.
- **Word Hunter** now also says who said the word first, and shows it month by month. It opens from the menu, with
  the word already typed on a laptop.

### Changed

- **Pastel blocks.** Every screen is a calm pastel block (peach, sky, butter, mint, lilac) with ink text, centred,
  with a big circle and a quarter circle behind the slides. The story's progress bar is ink.
- **On a laptop** the story fills a wide block with previous and next buttons, and the menu is a grid of tiles.
- Word Hunter's starter words are ones any chat has, work groups included: ok, haha, thanks, sorry, good morning.
- The last slide has **Back to the menu**, and the story's top bar has a menu button.
- Share images keep their own colours (Classic, Midnight, Mango and the rest) for now.

## 2.3.1

### New

- **Three more slides**, from numbers the app already counted: **After midnight** (how much of the chat happens
  between 12 and 5 AM), **No reply? No problem** (who wrote again after a full day of silence) and **Weekend chat /
  Weekday chat**. Each is left out when the chat has nothing to say about it.
- **Share images in six colours** (Classic, Midnight, Mango, Rani pink, Paan, Chai), with an optional stamp such as
  "Certified yappers" or "No days off".
- **A caption to copy** with your share image. It uses only what is on the image, so hidden names stay hidden.
- **Word Hunter starts with a question** and five words to tap: yaar, haha, sorry, love you, good morning.

### Changed

- The start page asks "Who kept the chat alive?" and has a proper **See a sample story** button. Tap the phone
  preview to flip to its next slide.
- In the story, the part of the progress bar that is playing is orange.
- A short first message ("ok") is shown big, the way it deserves.
- The chat type arrives like a poster, and its traits sit in a tidy row.
- The clock slide goes dark when your busiest hour is at night.
- The story ends on your total again, rolling up one more time.
- The share sheet puts the picture first, with its colours right under it.

### Fixed

- The share sheet no longer stutters as it opens on a slow phone: the picture is drawn after the sheet has slid up.
- The ghost slide no longer says someone was "left on read". An exported chat cannot show whether a message was read,
  so it now says what the numbers show: a reply that took a day or more.

## 2.3.0

### Changed

- **The motion is back, in the new look.** 2.2 made everything calm and also took out nearly every animation. They
  return here, redrawn in ink, paper and the one accent.
- **In the story:** slides push in with depth, and headline slides arrive with a wipe from the corner. Numbers roll
  like a meter. The split bar, the clock, the calendar and every bar draw themselves; lists arrive one row at a
  time. One-liners land as a chat message, some after typing dots. The emoji drop onto their podium, the ghost
  floats up and its ticks turn blue, rapid fire opens with a burst of bubbles, and the summary ends with one short
  burst. A quiet shape drifts behind the slides you only watch.
- **On the start page:** the headline rises in word by word, the phone plays a loop of five real slides, each
  section rises in the first time you scroll to it, and a live line counts the requests the page has made since it
  loaded (it stays at 0).
- **Everywhere:** buttons press in, sheets slide up, the share image scales into place, the loading screen shows a
  smooth bar with typing dots, and Word Hunter and Compare count up.
- Only position, size and opacity are animated, so it holds 60 frames a second on a slow phone. With "reduce motion"
  switched on, everything simply appears in its final place.
- The motion rules are written down in `docs/design.md`.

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
