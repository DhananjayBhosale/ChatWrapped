// The FAQ is shown on the page and also given to search engines (FAQPage data in index.html).
// Keep every answer exactly true.

export const FAQS: { q: string; a: string }[] = [
  {
    q: 'Is my WhatsApp chat uploaded anywhere?',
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
    q: 'Is this an official WhatsApp product?',
    a: 'No. ChatWrapped is an independent tool and is not affiliated with WhatsApp or Meta.',
  },
];
