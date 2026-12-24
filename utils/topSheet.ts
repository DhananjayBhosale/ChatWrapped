// The sheet that is open on top of everything else (a share sheet). The phone's Back button closes it first,
// before the tool or the story underneath.

let open: (() => void)[] = [];

/** A sheet says it is on top; the function it gets back takes it off again. */
export const pushSheet = (close: () => void): (() => void) => {
  open.push(close);
  return () => { open = open.filter(c => c !== close); };
};

/** Closes the top sheet, if there is one. False when nothing was open. */
export const closeTopSheet = (): boolean => {
  const close = open[open.length - 1];
  if (!close) return false;
  close();
  return true;
};
