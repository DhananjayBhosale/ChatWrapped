// The phone's Back button closes the story instead of leaving the site.
// Opening the story adds one history entry; Back removes it and calls onBack.

type Hist = Pick<History, 'pushState' | 'back'>;

export const backButton = (h: Hist, onBack: () => void) => {
  let pushed = false;
  return {
    /** The story is on screen: give Back something to close. */
    open() { if (!pushed) { h.pushState({ chatwrapped: 'story' }, ''); pushed = true; } },
    /** The app closed the story itself (Start over, an error): take the entry away again. */
    close() { if (pushed) { pushed = false; h.back(); } },
    /** Call from 'popstate'. */
    popped() { if (!pushed) return; pushed = false; onBack(); },
  };
};
