import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Share2, X, ChevronDown, Pause, Play } from 'lucide-react';
import type { Analysis } from '../../types';
import type { SearchResult } from '../../utils/search';
import { buildSlides, type Slide } from './slides';
import { Bubbles, Shapes, reducedMotion, useRequestCount } from './parts';
import ShareSheet from './ShareSheet';
import WordHunter from './WordHunter';
import YearPicker from './YearPicker';
import EndScreen from './EndScreen';

interface Props {
  a: Analysis;
  chatName: string;
  isSample: boolean;
  /** When the chat was opened: requests after this are counted on the badge. */
  since: number;
  onYear: (year: number | null) => void;
  onCompare: () => void;
  onRestart: () => void;
  /** Word Hunter: counts a word in this year, in the background worker. */
  search: (term: string) => Promise<SearchResult | null>;
  /** Open on the last screen (coming back from Compare). */
  startAtEnd?: boolean;
}

/** How long the colour wipe takes before the headline slide's content starts (ms). */
const WIPE_MS = 270;

const NetBadge: React.FC<{ since: number; ink: string }> = ({ since, ink }) => {
  const n = useRequestCount(since);
  return (
    <span className="inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold border-2" style={{ borderColor: ink, color: ink }}>
      <span className="w-2.5 h-2.5 rounded-full" style={{ background: n === 0 ? '#16a34a' : '#f59e0b' }} aria-hidden="true" />
      🔒 {n === 0 ? '0 requests sent since you opened your chat' : `${n} file${n === 1 ? '' : 's'} loaded for the app itself; your chat stays here`}
    </span>
  );
};

const StoryView: React.FC<Props> = ({ a, chatName, isSample, since, onYear, onCompare, onRestart, search, startAtEnd }) => {
  const yearLabel = a.year === null ? 'All time' : String(a.year);
  const [rawIdx, setIdx] = useState(startAtEnd ? Number.MAX_SAFE_INTEGER : 0);
  const [leaving, setLeaving] = useState<{ i: number; dir: 'next' | 'prev' } | null>(null);
  const [wipe, setWipe] = useState<{ to: number; color: string } | null>(null);
  const [held, setHeld] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [hidden, setHidden] = useState(document.hidden);
  const [scrolled, setScrolled] = useState(false);
  const [share, setShare] = useState<Slide | null>(null);
  const [hunter, setHunter] = useState(false);
  const [years, setYears] = useState(false);
  const reduced = useMemo(reducedMotion, []);
  const stageRef = useRef<HTMLDivElement>(null);
  const leaveTimer = useRef<number>();
  const wipeTimer = useRef<number>();

  const slidesRef = useRef<Slide[]>([]);
  const goRef = useRef<(to: number) => void>(() => {});
  const end = (
    <EndScreen
      a={a} yearLabel={yearLabel}
      onShare={() => setShare(slidesRef.current.find(s => s.id === 'summary') || null)}
      onHunt={() => setHunter(true)}
      onCompare={a.yearOptions.length > 1 ? onCompare : undefined}
      onYears={a.yearOptions.length > 1 ? () => setYears(true) : undefined}
      onReplay={() => goRef.current(0)}
      onRestart={onRestart}
    />
  );
  const slides = useMemo(
    () => buildSlides({ a, chatName, yearLabel, isSample, badge: <NetBadge since={since} ink="currentColor" />, end }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [a, chatName, yearLabel, isSample, since],
  );
  slidesRef.current = slides;
  const idx = Math.min(rawIdx, slides.length - 1);
  const slide = slides[idx];
  const overlay = !!share || hunter || years;
  const auto = !reduced && !slide.interactive;
  // The pause button only means something while the story plays by itself.
  const isStopped = stopped && auto;
  // Holding, a hidden tab or an open sheet freezes everything. The pause button stops the clock and
  // the drifting background, but lets the slide finish arriving, so its text never stays half-faded.
  const paused = held || hidden || overlay;

  const go = useCallback((to: number) => {
    if (to < 0 || to >= slides.length || to === idx || wipe) return;
    window.clearTimeout(leaveTimer.current);
    // Moving on plays again (as in story apps): a slide that arrives paused would stay blank.
    setStopped(false);
    // Headline slides arrive with a colour wipe from the corner (going forward only).
    if (!reduced && to === idx + 1 && slides[to].wipe) {
      setLeaving(null);
      setWipe({ to, color: slides[to].bg });
      wipeTimer.current = window.setTimeout(() => { setIdx(to); setWipe(null); }, WIPE_MS);
      return;
    }
    setLeaving(reduced ? null : { i: idx, dir: to > idx ? 'next' : 'prev' });
    setScrolled(false);
    setIdx(to);
    leaveTimer.current = window.setTimeout(() => setLeaving(null), 470);
  }, [idx, slides, reduced, wipe]);
  goRef.current = go;
  useEffect(() => () => { window.clearTimeout(leaveTimer.current); window.clearTimeout(wipeTimer.current); }, []);

  // Pause when the tab is hidden.
  useEffect(() => {
    const on = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);

  // Keys: arrows and space move, P (or K) pauses, Esc skips to the end. Open sheets handle their own keys.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (overlay) return;
      const el = e.target instanceof Element ? e.target : null;
      if (el?.closest('input,textarea')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && !el?.closest('button,a'))) { e.preventDefault(); go(idx + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(idx - 1); }
      else if ((e.key === 'p' || e.key === 'P' || e.key === 'k' || e.key === 'K') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (!auto) return;
        e.preventDefault(); setStopped(s => !s);
      }
      else if (e.key === 'Escape') go(slides.length - 1);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [go, idx, overlay, slides.length, auto]);

  // A small buzz when the sticker lands (Android).
  useEffect(() => {
    if (!slide.haptic || reduced || !('vibrate' in navigator)) return;
    const t = window.setTimeout(() => { try { navigator.vibrate(14); } catch { /* not allowed */ } }, typeof slide.haptic === 'number' ? slide.haptic : 420);
    return () => window.clearTimeout(t);
  }, [idx, slide.haptic, reduced]);

  // Tap left/right, swipe, or hold to pause.
  const press = useRef<{ x: number; y: number; t: number; hold: number } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button,a,input,textarea,[data-no-nav]')) return;
    const hold = window.setTimeout(() => setHeld(true), 220);
    press.current = { x: e.clientX, y: e.clientY, t: Date.now(), hold };
  };
  const onUp = (e: React.PointerEvent) => {
    const p = press.current;
    press.current = null;
    if (!p) return;
    window.clearTimeout(p.hold);
    if (held) { setHeld(false); return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { go(dx < 0 ? idx + 1 : idx - 1); return; }
    if (Math.abs(dy) > 12) return; // a scroll, not a tap
    const w = stageRef.current?.clientWidth || window.innerWidth;
    const left = (stageRef.current?.getBoundingClientRect().left || 0);
    go(e.clientX - left < w * 0.3 ? idx - 1 : idx + 1);
  };
  const onCancel = () => { if (press.current) window.clearTimeout(press.current.hold); press.current = null; setHeld(false); };

  const panel = (s: Slide, i: number, cls: string) => (
    <section
      key={s.id + i}
      className={`absolute inset-0 overflow-y-auto ${s.interactive ? '' : 'no-scrollbar'} ${cls}`}
      style={{ background: s.bg, color: s.ink }}
      aria-hidden={i !== idx}
      aria-roledescription="slide"
      aria-label={`${i + 1} of ${slides.length}`}
      onScroll={s.interactive && i === idx ? e => setScrolled(e.currentTarget.scrollTop > 4) : undefined}
    >
      {/* The bottom shape sits behind the footer. Screens that scroll (summary, last screen) have none, so nothing scrolls onto it. */}
      <Shapes accent={s.accent} variant={i} bottom={!s.interactive} />
      {!reduced && <Bubbles ink={s.ink} />}
      <div className="relative max-w-md mx-auto min-h-full flex flex-col [container-type:inline-size]">{s.render()}</div>
    </section>
  );

  // The footer (credit and Share) floats over the slide. The last screen has its own links instead.
  const showFooter = slide.id !== 'end';
  const iconBtn = 'shrink-0 w-11 h-11 grid place-items-center rounded-full';

  return (
    <>
    <div className={`fixed inset-0 select-none ${paused ? 'is-paused' : ''} ${isStopped ? 'is-stopped' : ''}`} style={{ background: slide.bg, color: slide.ink }}>
      <div ref={stageRef} className="absolute inset-0 overflow-hidden touch-pan-y" onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={onCancel} onContextMenu={e => e.preventDefault()}>
        {leaving && leaving.i !== idx && panel(slides[leaving.i], leaving.i, leaving.dir === 'next' ? 'out-next' : 'out-prev')}
        {panel(slide, idx, leaving ? (leaving.dir === 'next' ? 'in-next' : 'in-prev') : '')}
        {wipe && <div className="absolute inset-0 overflow-hidden z-10 pointer-events-none" aria-hidden="true"><div className="wipe" style={{ background: wipe.color }} /></div>}
      </div>

      {/* Top: progress, chat name, year, pause, skip */}
      <header className={`absolute top-0 inset-x-0 z-20 pointer-events-none ${slide.interactive && scrolled && !wipe ? 'pb-2' : ''}`} style={{ paddingTop: 'max(8px, env(safe-area-inset-top))', color: wipe ? slides[wipe.to].ink : undefined, background: slide.interactive && scrolled && !wipe ? slide.bg : undefined }}>
        <div className="max-w-md mx-auto px-3">
          <div className="flex gap-1" aria-hidden="true">
            {slides.map((s, i) => (
              <div key={s.id} className="relative flex-1 h-[5px] rounded-full overflow-hidden">
                <span className="absolute inset-0" style={{ background: 'currentColor', opacity: i < idx ? 1 : 0.28 }} />
                {i === idx && (
                  <div
                    key={`${idx}-${a.year}`}
                    className="absolute inset-0 origin-left progress-fill"
                    style={{ background: 'currentColor', animation: auto ? `fill ${s.duration}ms linear both` : 'none', transform: auto ? undefined : 'scaleX(1)' }}
                    onAnimationEnd={e => { if (e.animationName === 'fill' && auto) go(idx + 1); }}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-1.5 mt-2 pointer-events-auto">
            <p className="font-semibold text-sm truncate min-w-0">{chatName}</p>
            <button type="button" onClick={() => setYears(true)} className="shrink-0 inline-flex items-center gap-0.5 rounded-full border-2 border-current px-2.5 h-9 text-sm font-bold" aria-label={`Showing ${yearLabel}. Change year`}>
              {yearLabel}<ChevronDown size={16} aria-hidden="true" />
            </button>
            <span className="flex-1" />
            {auto && (
              <button type="button" onClick={() => setStopped(s => !s)} className={iconBtn} style={{ background: wipe ? slides[wipe.to].bg : slide.bg }} aria-label={isStopped ? 'Play the story' : 'Pause the story'}>
                {isStopped ? <Play size={22} aria-hidden="true" /> : <Pause size={22} aria-hidden="true" />}
              </button>
            )}
            {idx < slides.length - 1 && (
              <button type="button" onClick={() => go(slides.length - 1)} className={`${iconBtn} -mr-1`} style={{ background: wipe ? slides[wipe.to].bg : slide.bg }} aria-label="Skip to the end">
                <X size={24} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Bottom: share and credit */}
      {showFooter && (
        <footer className="absolute bottom-0 inset-x-0 z-20 pointer-events-none" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
          <div className="max-w-md mx-auto px-4 flex items-center justify-between gap-3">
            <a href="https://www.instagram.com/dhananjay_tech/" target="_blank" rel="noopener noreferrer" className="pointer-events-auto text-sm font-semibold opacity-80 hover:opacity-100 py-2">ChatWrapped by @Dhananjay_Tech</a>
            {slide.card && (
              <button type="button" onClick={() => setShare(slide)} className={`pointer-events-auto inline-flex items-center gap-2 rounded-full px-5 h-12 font-bold text-base shadow-[3px_3px_0_rgba(0,0,0,0.85)] border-2 border-ink bg-white text-ink active:translate-y-[2px] active:shadow-none transition-transform ${slide.id === 'summary' ? 'nudge' : ''}`}>
                <Share2 size={18} aria-hidden="true" /> Share
              </button>
            )}
          </div>
        </footer>
      )}

      {(held || isStopped) && !overlay && <div className="absolute inset-x-0 top-24 z-20 text-center text-sm font-bold opacity-80 pointer-events-none">Paused</div>}
      <p className="sr-only" aria-live="polite">{`Slide ${idx + 1} of ${slides.length}`}{isStopped ? ', paused' : ''}</p>
    </div>

      {share?.card && <ShareSheet slide={share} isGroup={a.isGroup} onClose={() => setShare(null)} />}
      {hunter && <WordHunter a={a} search={search} onClose={() => setHunter(false)} />}
      {years && <YearPicker a={a} onPick={y => { setYears(false); if (y !== a.year) onYear(y); }} onClose={() => setYears(false)} />}
    </>
  );
};

export default StoryView;
