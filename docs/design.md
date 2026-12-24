# ChatWrapped design

One idea: **pastel blocks.** Calm pastel tiles with ink text, centred; the numbers are the design.

- **Surfaces.** `paper` #fbf7f0 for pages, and five pastels for tiles, slides and table rows: `peach` #f6c9b4, `sky` #c4dcf5, `butter` #f7e3a1, `mint` #bfe3d0, `lilac` #d9cdf3. Text on all of them is `ink` #2b2a33 (at least 9:1). `chip` #eee7dc for sort chips, `canvas` #e8e2d8 around the story on a laptop.
- **Slides.** Each slide takes the next pastel in turn (never the same twice in a row) and has its own small scene in two other pastels: a rocket for the streak, a cactus for the silence, a skyline for the busiest hour. Text is centred in a column of at most 560px. See "Scenes" below.
- **Marks.** The one mark that matters (the busiest bar, the progress bar, a selected chip) is solid `ink`; the rest is ink at 20–30%. Share images are the same pastel block as their slide, with the same scene, calendar and dial (`utils/card.ts`, `utils/cardArt.ts`); the colour choices in the share sheet are the five pastels and one dark `ink` card (`utils/cardThemes.ts`). The start page uses the same tiles. The only orange left is the app icon.
- **Data colours.** A chart has at most two series: the first in ink, the second in ink at 30% opacity. No other hues. The one exception is the calendar.
- **Calendar.** Days are read like a contribution graph, so they are green (`CAL_COLORS` in `utils/calendar.ts`): `#e8e3d8` for a silent day, then `#9ad6a4`, `#5cb772`, `#2c8547`, `#12502b`. Each step is clearly darker than the one before, so they are told apart without colour. The steps are quarters of the days with messages, so one huge day does not turn the rest of the year pale. The grid sits on a `paper` card and nothing is drawn over the cells. The busiest day has an ink ring outside its cell, never another cell colour. The key uses the same colours and the same ring.
- **Dial.** The busiest hour is a 24-hour ring (`utils/dial.ts`): midnight at the top, one slot for each hour, a bar as long as the hour is busy. The peak bar is ink and the peak hour is the hero number in the middle. The others are ink at a low opacity, with 12 AM, 6 AM, 12 PM and 6 PM around it.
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
- **Slides.** Kicker (label size, quieter) → hero number → one plain sentence. Centred, vertically centred. Nothing sits behind the text.
- **Menu header.** One fact on each line, in this order: the number, "messages", the chat's name, how many people, from when to when. The name is the page heading, on a `butter` highlight, and its size follows its length, so a name of 100 characters is shown whole.
- **A number keeps its unit.** A line never ends inside "7:51 pm", "9 Jan 2026" or "43 times": `nb`, `plural1` and the date and time helpers in `components/story/parts.tsx` join them with a no-break space, and the share image does it for every number (`glue` in `utils/card.ts`). A date and its time go on a line of their own, not after a name.
- **Motion.** Modern and alive: every screen moves, and every movement has a reason. It explains the data (a bar grows from zero, a hand sweeps the dial and each hour grows as it passes, a number counts up), it behaves like a chat (typing dots, then the message lands), or it celebrates (one burst on the summary). See "Motion" below.
- **Emoji.** Only when the emoji is the data (the chat's top emoji). Never as decoration in headings, buttons or lists.
- **Words about people.** Counts only, the same for everyone: "Most shared", never a label for what kind of person someone is. Never guess what kind of chat it is; it may be a work group.
- **Voice.** Short, plain and warm, the way you would say it to a friend. No hype words, no exclamation marks. A Hinglish one-liner is welcome when it reads naturally; it lands as a small chat message, flat and upright.

## Scenes

Small flat pictures, made of the slide's own colours. All of it is path data in `utils/scenes.ts`: no image files.

- **Where.** Only in the free space: the sky above the text, the land below it. `Body` (`components/story/bits.tsx`) gives each half what the text leaves over, so a scene and the text can never meet. With little room the pieces shrink, then go; the ground stays. On a laptop there is no text beside the column, so the pieces at the sides may be taller, and a piece that would be tiny under the text stands in the left margin.
- **What.** One idea from the slide. The main piece may have a simple face. Never something that looks like data, and never a guess about the people. Two slides in a row do not share a scene.
- **Colours.** The slide's two other pastels, `paper`, and `ink` for faces and lines. The hill at the back is paler, so what stands in front of it keeps its outline. A sun is butter, a heart peach and a cactus mint, unless the slide has that colour.
- **Size.** `--k` scales the pieces and `--ground` sets the height of the ground (`styles/scene.css`). The slide's buttons sit on the front of the ground: ink on a pastel, as everywhere.
- **Elsewhere.** The same scenes stand under Word Hunter and the quiz, on the share images of every screen and on the start page. A new scene is a line in `SCENES`, and a new shape is an entry in `PIECES`.

## Motion

- **Only transform and opacity** are animated, so it stays at 60 fps on a slow phone. One exception: when a menu tile opens into its screen, a layer of pictures over the page is clipped (`clip-path`), so the corners stay round and nothing is stretched or laid out again.
- **Easing.** `--ease-out` for everything that enters; `--ease-spring` (one small overshoot) for things that land: a number, a message bubble, a podium place. Nothing wobbles or swings back and forth.
- **Timing.** Press feedback 100–150ms. Text entering 400–550ms, staggered 60–90ms. Charts 700–1000ms. Slide change about 450ms. A change the user makes has its own lengths, in `index.css` and in `components/motion.ts`: `--t-quick` 200ms (an icon or a value swaps, a sheet leaves) and `--t-move` 300ms (a row or a bar goes to its new place). A tile opens in 420ms and closes in 315ms. A slide has finished arriving within about 1.5s, so there is time to read it.
- **Story.** The segment of the progress bar that is playing fills in ink. Slides push in with depth (the old one slides away a third and dims). Headline slides arrive with a wipe from the corner in the next slide's surface colour. Numbers roll like a meter. Bars, the dial, the calendar and the split bar draw themselves. The ground of a scene grows from the bottom edge and its pieces pop up from behind it. Lists arrive one row at a time. One-liners land as a chat message. The summary gets one short burst in the palette.
- **A change keeps its place.** An entrance plays once, on arrival. After that, what the user changes moves from where it is: sorted rows glide to their new place, a number rolls on from its old value, a bar slides, and everything that did not change stays still. A screen the user comes back to is simply there.
- **Menu.** A tile opens into its screen and Menu closes the screen back into the tile. The app has already changed when the movement starts and taps go through it, so it never holds anyone up.
- **Swipe.** A finger that moves sideways takes the slide with it, and the push carries on from where the finger left it. A sheet that is closed slides away.
- **Start page.** The headline and buttons rise in on load; the phone plays a short loop of pastel slides with the sample chat's real numbers; each section rises in once as it scrolls into view; buttons press in.
- **Loops** are allowed only for the hero phone, progress bars, loading, and the slow drift of what hangs in the sky of a scene (a few pixels in 9 seconds; Pause stops it). Nothing else repeats.
- **Colour.** Motion uses the same palette: ink, paper and the five pastels. No rainbow confetti, no gradients, no sparkles.
- **Reduced motion.** Everything is shown in its end state at once; loops stop; the scene stands still, whole; the burst is not drawn.
