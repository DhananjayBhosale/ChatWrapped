// Share sheet: after "Hide names", colour or stamp changes, the picture made before must not be shared or saved.
import { describe, expect, it } from 'vitest';
import * as Sheet from '../components/story/ShareSheet';

describe('share sheet picture', () => {
  const named = { names: 'shown' };
  const hidden = { names: 'hidden' };
  const file = new File(['png'], 'chatwrapped-test.png', { type: 'image/png' });
  const current = (Sheet as Record<string, unknown>).currentFile as
    ((made: { file: File; spec: object; stamp: boolean } | null, spec: object, stamp: boolean) => File | null) | undefined;

  // Before the fix the sheet kept the last File whatever changed, so there was no rule to ask.
  const offered = (made: { file: File; spec: object; stamp: boolean } | null, spec: object, stamp: boolean) =>
    current ? current(made, spec, stamp) : made ? made.file : null;

  it('offers the picture made for the current card and stamp', () => {
    expect(offered({ file, spec: named, stamp: true }, named, true)).toBe(file);
  });
  it('offers nothing while the picture for "Hide names" is still being drawn', () => {
    expect(offered({ file, spec: named, stamp: true }, hidden, true)).toBeNull();
  });
  it('offers nothing after the stamp is switched off until the new picture exists', () => {
    expect(offered({ file, spec: named, stamp: true }, named, false)).toBeNull();
  });
  it('offers nothing before the first picture', () => {
    expect(offered(null, named, true)).toBeNull();
  });
});
