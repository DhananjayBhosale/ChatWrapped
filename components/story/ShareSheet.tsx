import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Download, Share2, X } from 'lucide-react';
import type { Slide } from './slides';
import { drawCard, maskName } from '../../utils/card';
import { CARD_THEMES, paintStamp, stampFor, themeFor, themed } from '../../utils/cardThemes';
import { captionFor } from '../../utils/voice';
import { buzz } from '../../utils/haptics';
import { pushSheet } from '../../utils/topSheet';
import { useDialog } from '../useDialog';
import { reducedMotion } from './parts';

/** Instagram, Facebook and similar apps open links in their own browser, which often can't share or download files. */
export const inAppBrowser = (ua: string) => /Instagram|FBAN|FBAV|FB_IAB|FBIOS|Line\/|Snapchat|musical_ly|BytedanceWebview|Twitter/i.test(ua);

/** The picture that may be shared or saved: only one drawn for the current card and stamp, else none. */
export const currentFile = <S,>(made: { file: File; spec: S; stamp: boolean } | null, spec: S, stamp: boolean) =>
  made && made.spec === spec && made.stamp === stamp ? made.file : null;

/** Anything that can become a share image: a slide, a year comparison, a Word Hunter count, one person's numbers, a quiz score. */
export type Shareable = Pick<Slide, 'id' | 'bg' | 'card'> & {
  /** There is no name on this image, so the "Hide names" switch is left out. */
  noNames?: boolean;
};

/** Make the share image on the device, preview it, then share or save it. isGroup: names start hidden. */
const ShareSheet: React.FC<{ slide: Shareable; isGroup: boolean; onClose: () => void }> = ({ slide, isGroup, onClose }) => {
  const [hide, setHide] = useState(isGroup);
  const [url, setUrl] = useState<string | null>(null);
  // The picture before this one. It stays on screen under the new one, so changing "Hide names" fades across instead of blinking.
  const [old, setOld] = useState<string | null>(null);
  const last = useRef<string | null>(null);
  const swap = useRef(false);
  const [made, setMade] = useState<{ file: File; spec: ReturnType<typeof themed>; stamp: boolean } | null>(null);
  const [msg, setMsg] = useState('');
  const [big, setBig] = useState(false);
  const [theme, setTheme] = useState(() => themeFor(slide.bg));
  const [stamp, setStamp] = useState(true);
  const inApp = useMemo(() => inAppBrowser(navigator.userAgent), []);
  const closeRef = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  useDialog(box, onClose);
  // The phone's Back button closes this sheet, not what is under it.
  const closeNow = useRef(onClose);
  closeNow.current = onClose;
  useEffect(() => pushSheet(() => closeNow.current()), []);

  const spec = useMemo(() => themed(slide.card!(n => maskName(n, hide), hide), theme), [slide, hide, theme]);
  // Only the picture drawn for the current names, colour and stamp may be shared or saved. While a new one is drawn
  // (or if drawing fails) there is none, so an image with the names showing can't go out after "Hide names" is turned on.
  const file = currentFile(made, spec, stamp);
  const caption = useMemo(() => captionFor(slide.id, spec), [slide.id, spec]);

  const opened = useRef(false);
  useEffect(() => {
    let live = true;
    setOld(last.current);
    setUrl(null); // nothing can be saved until the new picture exists
    // The first picture is drawn after the sheet has slid up, so the drawing never makes the sheet stutter.
    const wait = opened.current || reducedMotion() ? 0 : 380;
    opened.current = true;
    const timer = window.setTimeout(() => drawCard(spec, stamp ? paintStamp(stampFor(slide.id)) : undefined).then(blob => {
      if (!live) return;
      const before = last.current;
      const made = URL.createObjectURL(blob);
      last.current = made;
      swap.current = !!before;
      setUrl(made);
      setMade({ spec, stamp, file: new File([blob], `chatwrapped-${slide.id}.png`, { type: 'image/png' }) });
      // The old picture is already on screen; its address is freed once the fade is over.
      if (before) window.setTimeout(() => URL.revokeObjectURL(before), 1000);
    }).catch(() => { if (live) { setOld(null); setMsg('Couldn’t make the image on this browser.'); } }), wait);
    return () => { live = false; window.clearTimeout(timer); };
  }, [spec, slide.id, stamp]);
  useEffect(() => () => { if (last.current) URL.revokeObjectURL(last.current); }, []);

  useEffect(() => { closeRef.current?.focus(); }, []);

  // Whether this browser can share pictures at all is judged from the last one made, so the button stays in place
  // (dimmed) while a new picture is drawn instead of disappearing and coming back.
  const canShare = !!made && typeof navigator.canShare === 'function' && navigator.canShare({ files: [made.file] });

  const doShare = async () => {
    if (!file) return;
    try { await navigator.share({ files: [file], title: 'My ChatWrapped' }); setMsg(''); buzz('win'); }
    catch (e) { if ((e as Error).name !== 'AbortError') setMsg('Sharing didn’t work here. Use “Save image” instead.'); }
  };

  const copyCaption = async () => {
    try { await navigator.clipboard.writeText(caption); setMsg('Caption copied. Paste it with your story.'); buzz('tick'); }
    catch { setMsg('Couldn’t copy here. Press and hold the caption to copy it.'); }
  };

  const toggle = "relative shrink-0 w-11 h-6 rounded-full bg-muted/70 transition-colors duration-150 peer-checked:bg-ink after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-5 after:h-5 after:rounded-full after:bg-surface after:transition-transform after:duration-150 peer-checked:after:translate-x-5 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink";

  return (
    <div ref={box} className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-in" role="dialog" aria-modal="true" aria-label="Share image" data-no-nav
      onPointerDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet-up sheet-max bg-surface text-ink w-full sm:max-w-xl rounded-t-[20px] sm:rounded-card px-5 pt-2 overflow-y-auto">
        <div className="flex items-center justify-between mb-1 sm:mb-3">
          <h2 className="text-section">Share image</h2>
          <button ref={closeRef} type="button" onClick={onClose} className="-mr-2.5 w-11 h-11 grid place-items-center rounded-control hover:bg-ink/5" aria-label="Close"><X size={20} /></button>
        </div>
        {/* Phones: the picture on top, its colours right under it, then the switches, the caption and the buttons. Wider: picture left, the rest right. */}
        <div className="sm:grid sm:grid-cols-[34%_minmax(0,1fr)] sm:gap-x-5 sm:items-start">
          <div className="relative mx-auto w-[min(46vw,26svh)] sm:w-full aspect-[9/16] rounded-control overflow-hidden border border-line bg-paper">
            {!url && !old && <div className="w-full h-full bg-ink/10 skeleton" />}
            {old && <img src={old} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover" />}
            {/* First picture: scales in. A changed picture: fades over the old one. */}
            {url && (
              <button key={url} type="button" onClick={() => setBig(true)} onAnimationEnd={() => setOld(null)}
                className={`relative block w-full h-full ${swap.current ? 'xfade' : 'poster-in'}`} aria-label="Show the image full size">
                <img src={url} alt="Preview of the image you will share" className="w-full h-full object-cover" />
              </button>
            )}
          </div>
          <div className="min-w-0">
            <div className="mt-2 sm:mt-0 w-fit max-w-full mx-auto sm:mx-0 flex gap-2.5 overflow-x-auto no-scrollbar w300:flex-wrap w300:justify-center w300:overflow-visible p-1 sm:-ml-1" role="radiogroup" aria-label="Colour">
              {CARD_THEMES.map(t => {
                const on = t.id === theme.id;
                return (
                  <button key={t.id} type="button" role="radio" aria-checked={on} aria-label={t.name} title={t.name}
                    onClick={() => { setTheme(t); buzz('tap'); }}
                    className={`press shrink-0 w-11 h-11 rounded-full grid place-items-center border ${on ? 'border-ink ring-2 ring-ink ring-offset-2 ring-offset-surface' : 'border-line'}`}
                    style={{ background: t.bg }}>
                    <span className="w-3.5 h-3.5 rounded-full" style={{ background: t.accent }} />
                  </button>
                );
              })}
            </div>
            {!slide.noNames && (
              <label className="relative flex items-center justify-between gap-3 min-h-[48px] mt-1 py-1 border-b border-line cursor-pointer">
                <span><span className="block font-medium leading-snug">Hide names</span><span className="label block">Names become initials</span></span>
                <input type="checkbox" checked={hide} onChange={e => setHide(e.target.checked)} className="peer sr-only" />
                <span aria-hidden="true" className={toggle} />
              </label>
            )}
            <label className={`relative flex items-center justify-between gap-3 min-h-[44px] py-1 border-b border-line cursor-pointer ${slide.noNames ? 'mt-1' : ''}`}>
              <span className="font-medium leading-snug">Show stamp</span>
              <input type="checkbox" checked={stamp} onChange={e => { setStamp(e.target.checked); buzz('tap'); }} className="peer sr-only" />
              <span aria-hidden="true" className={toggle} />
            </label>
            <div className="mt-3 flex items-start gap-3 rounded-control border border-line bg-paper p-3">
              <p className="flex-1 min-w-0 text-label text-ink whitespace-pre-line break-words select-text">{caption}</p>
              <button type="button" onClick={copyCaption} className="shrink-0 -m-1 w-11 h-11 grid place-items-center rounded-control hover:bg-ink/5" aria-label="Copy the caption"><Copy size={18} aria-hidden="true" /></button>
            </div>
            {inApp
              ? <p className="mt-2 text-label text-ink">In this app, saving may not work. Tap the picture, then press and hold it to save. Or open this page in Chrome or Safari.</p>
              : <p className="label mt-2">Made on this device. It goes only where you send it.</p>}
            {/* On a short phone the sheet scrolls; the buttons stay at the bottom of it. */}
            <div className="sticky bottom-0 -mx-5 px-5 sm:static sm:mx-0 sm:px-0 bg-surface pt-3 pb-[max(20px,env(safe-area-inset-bottom))] space-y-2">
              {msg && <p key={msg} className="text-label text-ink font-medium note-in" role="status">{msg}</p>}
              {canShare && (
                <button type="button" onClick={doShare} disabled={!file} className={`btn-primary w-full ${file ? '' : 'opacity-50 pointer-events-none'}`}>
                  <Share2 size={18} aria-hidden="true" /> Share
                </button>
              )}
              <a href={file && url || undefined} download={file?.name} aria-disabled={!file || !url}
                className={`${canShare ? 'btn-secondary' : 'btn-primary'} w-full ${file && url ? '' : 'opacity-50 pointer-events-none'}`}>
                <Download size={18} aria-hidden="true" /> Save image
              </a>
            </div>
          </div>
        </div>
      </div>
      {big && url && (
        <div className="fixed inset-0 z-10 bg-black/90 grid place-items-center p-4 fade-in" onClick={() => setBig(false)}>
          <img src={url} alt="Your share image. Press and hold to save it." className="max-h-[85dvh] max-w-full rounded-control zoom-in" onClick={e => e.stopPropagation()} />
          <p className="text-label text-paper text-center mt-3 fade-d" style={{ '--d': '150ms' } as React.CSSProperties}>Press and hold the picture to save it. Tap anywhere else to go back.</p>
        </div>
      )}
    </div>
  );
};

export default ShareSheet;
