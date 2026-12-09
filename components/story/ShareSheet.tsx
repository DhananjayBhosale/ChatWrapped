import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Share2, X } from 'lucide-react';
import type { Slide } from './slides';
import { drawCard, maskName } from '../../utils/card';
import { useDialog } from '../useDialog';

/** Instagram, Facebook and similar apps open links in their own browser, which often can't share or download files. */
export const inAppBrowser = (ua: string) => /Instagram|FBAN|FBAV|FB_IAB|FBIOS|Line\/|Snapchat|musical_ly|BytedanceWebview|Twitter/i.test(ua);

/** Make the share image on the device, preview it, then share or save it. */
const ShareSheet: React.FC<{ slide: Slide; isGroup: boolean; onClose: () => void }> = ({ slide, isGroup, onClose }) => {
  const [hide, setHide] = useState(isGroup);
  const [url, setUrl] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState('');
  const [big, setBig] = useState(false);
  const inApp = useMemo(() => inAppBrowser(navigator.userAgent), []);
  const closeRef = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  useDialog(box, onClose);

  const spec = useMemo(() => slide.card!(n => maskName(n, hide), hide), [slide, hide]);

  useEffect(() => {
    let live = true;
    let made: string | null = null;
    setUrl(null);
    drawCard(spec).then(blob => {
      if (!live) return;
      made = URL.createObjectURL(blob);
      setUrl(made);
      setFile(new File([blob], `chatwrapped-${slide.id}.png`, { type: 'image/png' }));
    }).catch(() => setMsg('Couldn’t make the image on this browser.'));
    return () => { live = false; if (made) URL.revokeObjectURL(made); };
  }, [spec, slide.id]);

  useEffect(() => { closeRef.current?.focus(); }, []);

  const canShare = !!file && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });

  const doShare = async () => {
    if (!file) return;
    try { await navigator.share({ files: [file], title: 'My ChatWrapped' }); setMsg(''); }
    catch (e) { if ((e as Error).name !== 'AbortError') setMsg('Sharing didn’t work here. Use “Save image” instead.'); }
  };

  return (
    <div ref={box} className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 fade-in" role="dialog" aria-modal="true" aria-label="Share this slide" data-no-nav
      onPointerDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet-up bg-cream text-ink w-full sm:max-w-md rounded-t-[28px] sm:rounded-[28px] p-5 pb-[max(20px,env(safe-area-inset-bottom))] max-h-[94vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display font-extrabold text-2xl">Share this</h2>
          <button ref={closeRef} type="button" onClick={onClose} className="w-11 h-11 grid place-items-center rounded-full hover:bg-black/5" aria-label="Close"><X size={24} /></button>
        </div>
        <div className="flex gap-4 items-start">
          <div className="w-[38%] shrink-0 aspect-[9/16] rounded-xl overflow-hidden border-2 border-ink bg-white">
            {url
              ? <button type="button" onClick={() => setBig(true)} className="block w-full h-full" aria-label="Show the image full size"><img src={url} alt="Preview of the image you will share" className="w-full h-full object-cover" /></button>
              : <div className="w-full h-full animate-pulse bg-black/10" />}
          </div>
          <div className="flex-1 min-w-0 space-y-3">
            <label className="flex items-center justify-between gap-3 bg-white border-2 border-ink rounded-2xl px-4 min-h-[56px] cursor-pointer">
              <span><span className="block font-bold">Hide names</span><span className="block text-sm opacity-75">Names become initials</span></span>
              <input type="checkbox" checked={hide} onChange={e => setHide(e.target.checked)} className="w-6 h-6 accent-[#141414]" />
            </label>
            {canShare && (
              <button type="button" onClick={doShare} className="w-full h-14 rounded-2xl bg-ink text-cream font-bold text-lg inline-flex items-center justify-center gap-2">
                <Share2 size={20} aria-hidden="true" /> Share
              </button>
            )}
            <a href={url || undefined} download={file?.name} aria-disabled={!url}
              className={`w-full h-14 rounded-2xl font-bold text-lg inline-flex items-center justify-center gap-2 border-2 border-ink ${canShare ? 'bg-white' : 'bg-ink text-cream'} ${url ? '' : 'opacity-50 pointer-events-none'}`}>
              <Download size={20} aria-hidden="true" /> Save image
            </a>
            {inApp
              ? <p className="text-sm font-semibold">In this app, saving may not work. Tap the picture, then press and hold it to save. Or open this page in Chrome or Safari.</p>
              : <p className="text-sm opacity-75">Made on this device. It goes only where you send it.</p>}
            {msg && <p className="text-sm font-semibold text-[#b42318]">{msg}</p>}
          </div>
        </div>
      </div>
      {big && url && (
        <div className="fixed inset-0 z-10 bg-black/90 grid place-items-center p-4 fade-in" onClick={() => setBig(false)}>
          <img src={url} alt="Your share image. Press and hold to save it." className="max-h-[85dvh] max-w-full rounded-xl" />
          <p className="text-cream font-semibold text-center mt-3">Press and hold the picture to save it. Tap anywhere else to go back.</p>
        </div>
      )}
    </div>
  );
};

export default ShareSheet;
