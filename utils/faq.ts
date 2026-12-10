// The FAQ is shown on the page and also given to search engines (FAQPage data in index.html).
// Keep every answer exactly true.

export const FAQS: { q: string; a: string }[] = [
  {
    q: 'Is my chat uploaded anywhere?',
    a: 'No. Your chat is read and counted inside your browser, on your own phone or computer. It is never sent to any server.',
  },
  {
    q: 'Does this app send any data at all?',
    a: 'No. There are no analytics, no trackers and no third-party scripts. The page tells your browser to block every connection except to this app itself, so even by mistake nothing could be sent. During your story, a small badge counts the network requests made since you opened your chat: it stays at 0.',
  },
  {
    q: 'Can I really turn off the internet and try?',
    a: 'Yes. After your first visit, ChatWrapped is saved on your device. Turn off Wi-Fi and mobile data, open the page, and choose your chat. Everything still works.',
  },
  {
    q: 'Is my chat stored anywhere?',
    a: 'No. It is only kept in the page’s memory while your story is open. Close or refresh the page and it is gone.',
  },
  {
    q: 'What about the images I share?',
    a: 'Share images are made on your device. You choose where they go, and the “Hide names” switch turns names into initials first.',
  },
  {
    q: 'Do I need to sign up or log in?',
    a: 'No accounts, no sign-ups, no logins.',
  },
  {
    q: 'Is this open source?',
    a: 'Yes. The code is public on GitHub (DhananjayBhosale/ChatWrapped). The part that reads your chat is a single file, utils/parser.ts.',
  },
  {
    q: 'Which apps does it work with?',
    a: 'WhatsApp (Android and iPhone) and Arattai. Export the chat from the app and choose the .txt or .zip file here. Arattai can export one-to-one chats only, not groups.',
  },
  {
    q: 'Can I install it on my phone?',
    a: 'Yes, as a web app: no app store and no APK. Once it is on your home screen it opens like an app and works offline. On Android it also appears in WhatsApp’s and Arattai’s share menu, so you can send an exported chat straight to it. iPhone does not let web apps appear in the share menu, so there you save the export to Files and choose it in ChatWrapped.',
  },
  {
    q: 'Is this an official WhatsApp or Arattai product?',
    a: 'No. ChatWrapped is an independent tool and is not affiliated with WhatsApp, Meta, Arattai or Zoho.',
  },
];
