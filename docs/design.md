# ChatWrapped design

One idea: **ink on paper, one accent.** The numbers are the design; everything else gets out of their way.

- **Surfaces.** Two only: `paper` #f6f5f1 (pages, light slides) and `ink` #121212 (dark slides, primary buttons). Cards and sheets are `surface` #ffffff on paper.
- **Accent.** One: `accent` #ff5a36, for the single most important number or mark on a screen, and for the focus ring. As small text on paper use `accent-ink` #c2361a (AA). Never two accents side by side.
- **Data colours.** A chart has at most two series: the first in `accent`, the second in the text colour at 30% opacity. No other hues.
- **Text.** `ink` on paper, `paper` on ink. Secondary text is `muted` #5f5e5a on paper and `paper` at 65% on ink.
- **Lines.** 1px `line` #dedcd5 on paper, white at 14% on ink. No drop shadows, no offset shadows, no thick outlines. Only a sheet over a dimmed page may have a soft shadow.
- **Type.** One family, Onest, weights 400, 500 and 600 only. Sentence case everywhere.
  - Hero number: `clamp(3.5rem, 22cqw, 8.5rem)`, 600, line-height 0.95, tracking −0.045em, tabular figures.
  - Page title: `clamp(2.5rem, 7vw, 4.5rem)`, 600, line-height 1.02, tracking −0.035em.
  - Section title: 1.75rem (1.5rem on phones), 600, tracking −0.02em.
  - Body: 1.0625rem / 1.55, 400. Label: 0.875rem, 500, `muted`.
- **Layout.** Left-aligned. Page column is `max-w-5xl` with a 20px gutter on phones and 32px from `md`; reading text stops at 60 characters. Sections are separated by 1px lines and 64px (phone) or 96px of space, not by colour blocks.
- **Shape.** Radius 12px for buttons and inputs, 16px for cards and sheets. Full pills only for the story progress bar.
- **Controls.** Primary button: `ink` fill, `paper` text, 48px tall, 600. Secondary: 1px `line` border on `surface`. Links: underlined, 1px, offset 4px. Every target is at least 44px.
- **Slides.** Kicker (label size, 65% opacity) → hero number → one plain sentence. Left-aligned, vertically centred, nothing decorative behind the text. Most slides are paper; the opening, the summary and a few headline slides are ink.
- **Motion.** Modern and alive: every screen moves, and every movement has a reason. It explains the data (a bar grows from zero, a hand sweeps the clock, a number counts up), it behaves like a chat (typing dots, then the message lands), or it celebrates (one burst on the summary). See "Motion" below.
- **Emoji.** Only when the emoji is the data (the chat's top emoji). Never as decoration in headings, buttons or lists.
- **Voice.** Short, plain and warm, the way you would say it to a friend. No hype words, no exclamation marks. A Hinglish one-liner is welcome when it reads naturally; it lands as a small chat message, flat and upright.

## Motion

- **Only transform and opacity** are animated, so it stays at 60 fps on a slow phone.
- **Easing.** `--ease-out` for everything that enters; `--ease-spring` (one small overshoot) for things that land: a number, a message bubble, a podium place. Nothing wobbles or swings back and forth.
- **Timing.** Press feedback 100–150ms. Text entering 400–550ms, staggered 60–90ms. Charts 700–1000ms. Slide change about 450ms. A slide has finished arriving within about 1.5s, so there is time to read it.
- **Story.** The segment of the progress bar that is playing is the accent. Slides push in with depth (the old one slides away a third and dims). Headline slides arrive with a wipe from the corner in the next slide's surface colour. Numbers roll like a meter. Bars, the clock, the calendar and the split bar draw themselves. Lists arrive one row at a time. One-liners land as a chat message. The summary gets one short burst in the palette.
- **Start page.** The headline and buttons rise in on load; the phone plays a short loop of real slides; each section rises in once as it scrolls into view; buttons press in.
- **Loops** are allowed only for the hero phone, progress bars, loading, and slow background drift at low contrast. Nothing else repeats.
- **Colour.** Motion uses the same palette: ink, paper and the one accent. No rainbow confetti, no gradients, no sparkles.
- **Reduced motion.** Everything is shown in its end state at once; loops stop; the burst is not drawn.
