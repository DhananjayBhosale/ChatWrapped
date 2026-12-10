# Contributing

Thanks for helping make ChatWrapped better.

## Never share a real chat

Don't paste, attach or screenshot a real WhatsApp chat in an issue or pull request, not even a short one.
If a chat doesn't read correctly, describe the format (Android or iPhone, phone language, 12 or 24 hour clock)
and make up two or three lines in the same shape, with invented names.

## Before you start

- For anything bigger than a small fix, open an issue first so we can agree on the idea.
- Keep the promise in the README: the chat is read on the device and nothing is sent anywhere.
  No analytics, trackers, third-party scripts or network calls, ever.

## Making a change

1. Use Node 20.19 or newer (`.nvmrc` says 22), then `npm ci`.
2. `npm run dev` to try it, with the sample chat ("See a sample story").
3. Every change in behaviour comes with a test in `tests/`. Use made-up chats.
4. Before you open the pull request: `npm test` and `npm run build` both pass.
5. For anything you can see, add a before and after screenshot to the pull request.
6. Animations: transform and opacity only, and check that "reduce motion" still shows each slide's end state.

Write commit messages and text in the app in plain English.
