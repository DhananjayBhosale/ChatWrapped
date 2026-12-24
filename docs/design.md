# ChatWrapped design

One idea: **pastel blocks.** Calm pastel tiles with ink text, centred; the numbers are the design.

- **Surfaces.** `paper` #fbf7f0 for pages, and five pastels for tiles, slides and table rows: `peach` #f6c9b4, `sky` #c4dcf5, `butter` #f7e3a1, `mint` #bfe3d0, `lilac` #d9cdf3. Text on all of them is `ink` #2b2a33 (at least 9:1). `chip` #eee7dc for sort chips, `canvas` #e8e2d8 around the story on a laptop.
- **Slides.** Each slide takes the next pastel in turn (never the same twice in a row), with a big circle and a quarter circle in two other pastels behind it (`Ambient` in parts.tsx). Text is centred in a column of at most 560px.
- **Marks.** The one mark that matters (the busiest bar, the progress bar, a selected chip) is solid `ink`; the rest is ink at 20–30%. Share images are the same pastel block as their slide, shapes included (`utils/card.ts`); the colour choices in the share sheet are the five pastels and one dark `ink` card (`utils/cardThemes.ts`). The start page uses the same tiles. The only orange left is the app icon.
- **Data colours.** A chart has at most two series: the first in ink, the second in ink at 30% opacity. No other hues.
- **Text.** `ink` on paper, `paper` on ink. Secondary text is `muted` #5f5e5a on paper and `paper` at 65% on ink.
- **Lines.** 1px `line` #dedcd5 on paper, white at 14% on ink. No drop shadows, no offset shadows, no thick outlines. Only a sheet over a dimmed page may have a soft shadow.
- **Type.** One family, Onest, weights 400, 500 and 600 only. Sentence case everywhere.
  - Hero number: `clamp(3.5rem, 22cqw, 8.5rem)`, 600, line-height 0.95, tracking −0.045em, tabular figures.
  - Page title: `clamp(2.5rem, 7vw, 4.5rem)`, 600, line-height 1.02, tracking −0.035em.
  - Section title: 1.75rem (1.5rem on phones), 600, tracking −0.02em.
  - Body: 1.0625rem / 1.55, 400. Label: 0.875rem, 500, `muted`.
- **Layout.** Menus, slides and page titles are centred; tables and lists read left to right. Page column is `max-w-5xl` with a 20px gutter on phones and 32px from `md`; reading text stops at 60 characters. Sections are separated by 1px lines and 64px (phone) or 96px of space; inside a section, pastel tiles group things (the five tools on the start page, the menu).
- **Shape.** Radius 12px for buttons and inputs, 16px for cards and rows, 28px (`rounded-tile`) for tiles and sheets. Pills for chips and the story progress bar.
- **Controls.** Primary button: `ink` fill, `paper` text, 48px tall, 600. Secondary: 1px `line` border on `surface`. Links: underlined, 1px, offset 4px. Every target is at least 44px.
- **Slides.** Kicker (label size, 65% opacity) → hero number → one plain sentence. Centred, vertically centred; only the two pastel shapes sit behind the text.
- **Motion.** Modern and alive: every screen moves, and every movement has a reason. It explains the data (a bar grows from zero, a hand sweeps the clock, a number counts up), it behaves like a chat (typing dots, then the message lands), or it celebrates (one burst on the summary). See "Motion" below.
- **Emoji.** Only when the emoji is the data (the chat's top emoji). Never as decoration in headings, buttons or lists.
- **Words about people.** Counts only, the same for everyone: "Most shared", never a label for what kind of person someone is. Never guess what kind of chat it is; it may be a work group.
- **Voice.** Short, plain and warm, the way you would say it to a friend. No hype words, no exclamation marks. A Hinglish one-liner is welcome when it reads naturally; it lands as a small chat message, flat and upright.

## Motion

- **Only transform and opacity** are animated, so it stays at 60 fps on a slow phone. One exception: when a menu tile opens into its screen, a layer of pictures over the page is clipped (`clip-path`), so the corners stay round and nothing is stretched or laid out again.
- **Easing.** `--ease-out` for everything that enters; `--ease-spring` (one small overshoot) for things that land: a number, a message bubble, a podium place. Nothing wobbles or swings back and forth.
- **Timing.** Press feedback 100–150ms. Text entering 400–550ms, staggered 60–90ms. Charts 700–1000ms. Slide change about 450ms. A change the user makes has its own lengths, in `index.css` and in `components/motion.ts`: `--t-quick` 200ms (an icon or a value swaps, a sheet leaves) and `--t-move` 300ms (a row or a bar goes to its new place). A tile opens in 420ms and closes in 315ms. A slide has finished arriving within about 1.5s, so there is time to read it.
- **Story.** The segment of the progress bar that is playing fills in ink. Slides push in with depth (the old one slides away a third and dims). Headline slides arrive with a wipe from the corner in the next slide's surface colour. Numbers roll like a meter. Bars, the clock, the calendar and the split bar draw themselves. Lists arrive one row at a time. One-liners land as a chat message. The summary gets one short burst in the palette.
- **A change keeps its place.** An entrance plays once, on arrival. After that, what the user changes moves from where it is: sorted rows glide to their new place, a number rolls on from its old value, a bar slides, and everything that did not change stays still. A screen the user comes back to is simply there.
- **Menu.** A tile opens into its screen and Menu closes the screen back into the tile. The app has already changed when the movement starts and taps go through it, so it never holds anyone up.
- **Swipe.** A finger that moves sideways takes the slide with it, and the push carries on from where the finger left it. A sheet that is closed slides away.
- **Start page.** The headline and buttons rise in on load; the phone plays a short loop of pastel slides with the sample chat's real numbers; each section rises in once as it scrolls into view; buttons press in.
- **Loops** are allowed only for the hero phone, progress bars, loading, and slow background drift at low contrast. Nothing else repeats.
- **Colour.** Motion uses the same palette: ink, paper and the five pastels. No rainbow confetti, no gradients, no sparkles.
- **Reduced motion.** Everything is shown in its end state at once; loops stop; the burst is not drawn.
