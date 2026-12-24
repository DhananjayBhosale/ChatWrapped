import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Share2, SkipForward, ChevronDown, ChevronLeft, ChevronRight, LayoutGrid, Pause, Play, Lock } from 'lucide-react';
import { SLIDE_INK } from './bits';
import type { Analysis } from '../../types';
import type { SearchResult } from '../../utils/search';
import { buildSlides, type Slide } from './slides';
import { Ambient, reducedMotion, useRequestCount } from './parts';
import ShareSheet from './ShareSheet';
import WordHunter from './WordHunter';
import YearPicker from './YearPicker';
import EndScreen from './EndScreen';
import { EASE_OUT, T, closeInto } from '../motion';

interface Props {
  a: Analysis;
  chatName: string;
  isSample: boolean;
  /** When the chat was opened: requests after this are counted on the badge. */
  since: number;
  onYear: (year: number | null) => void;
  onCompare: () => void;
  onRestart: () => void;
  /** Back to the start menu (everyone, Word Hunter, the quiz). */
  onMenu: () => void;
  /** Word Hunter: counts a word in this year, in the background worker. */
  search: (term: string) => Promise<SearchResult | null>;
  /** Everyone in the file, also people who did not write in this period: Word Hunter hides their names on its share image. */
  names: string[];
  /** Open on the last screen (coming back from Compare). */
  startAtEnd?: boolean;
}

/** The slide push takes 440ms (see .in-next in styles/story-chrome.css); the old slide is removed just after. */
const LEAVE_MS = 460;
/** The colour wipe on headline slides takes 300ms (see .wipe); then the slide's content starts. */
const WIPE_MS = 300;
/** By this point the wipe has passed over the header, so the header takes the next slide's text colour. */
const WIPE_HEADER_MS = 130;
/** A finger that moves DRAG_PX sideways takes the slide with it. Let go beyond SWIPE_PX, or within FLICK_MS, and the slide changes. */
const DRAG_PX = 16, SWIPE_PX = 50, FLICK_MS = 250;

/** Proof that nothing is being sent: the number of network requests since the chat was opened. */
const NetBadge: React.FC<{ since: number }> = ({ since }) => {
  const n = useRequestCount(since);
  return (
    <span className="flex items-start gap-2 text-sm leading-snug opacity-[0.8]">
      <Lock size={14} strokeWidth={1.75} className="shrink-0 mt-[0.2em]" aria-hidden="true" />
      <span>{n === 0 ? '0 requests sent since you opened your chat' : `${n} file${n === 1 ? '' : 's'} loaded for the app itself; your chat stays here`}</span>
    </span>
  );
};

const StoryView: React.FC<Props> = ({ a, chatName, isSample, since, onYear, onCompare, onRestart, onMenu, search, names, startAtEnd }) => {
  const yearLabel = a.year === null ? 'All time' : String(a.year);
  const [rawIdx, setIdx] = useState(startAtEnd ? Number.MAX_SAFE_INTEGER : 0);
  const [leaving, setLeaving] = useState<{ i: number; dir: 'next' | 'prev' } | null>(null);
  const [wipe, setWipe] = useState<{ to: number; color: string; covered: boolean } | null>(null);
  const [flash, setFlash] = useState<{ side: 'left' | 'right'; n: number } | null>(null);
  const [held, setHeld] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [hidden, setHidden] = useState(document.hidden);
  const [scrolled, setScrolled] = useState(false);
  const [share, setShare] = useState<Slide | null>(null);
  const [hunter, setHunter] = useState(false);
  const [years, setYears] = useState(false);
  const reduced = useMemo(reducedMotion, []);
  const stageRef = useRef<HTMLDivElement>(null);
  /** The slide on screen, and the plain block in the next slide's colour that a finger pulls in over it. */
  const slideRef = useRef<HTMLDivElement>(null);
  const peekRef = useRef<HTMLDivElement>(null);
  const settling = useRef<Animation[]>([]);
  const leaveTimer = useRef<number>();
  const wipeTimer = useRef<number>();
  const wipeHeaderTimer = useRef<number>();

  const slidesRef = useRef<Slide[]>([]);
  const goRef = useRef<(to: number) => void>(() => {});
  /** Back from Compare: the end screen was just there, so it does not arrive again. Any move through the story ends that. */
  const endSeen = useRef(!!startAtEnd);
  const end = (
    <EndScreen
      a={a} yearLabel={yearLabel} seen={endSeen}
      onShare={() => setShare(slidesRef.current.find(s => s.id === 'summary') || null)}
      onHunt={() => setHunter(true)}
      onCompare={a.yearOptions.length > 1 ? onCompare : undefined}
      onYears={a.yearOptions.length > 1 ? () => setYears(true) : undefined}
      onReplay={() => goRef.current(0)}
      onMenu={() => closeInto(onMenu, 'story')}
      onRestart={onRestart}
    />
  );
  const slides = useMemo(
    () => buildSlides({ a, chatName, yearLabel, isSample, badge: <NetBadge since={since} />, end }),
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
  // Holding, a hidden tab or an open sheet freezes everything. The pause button stops only the clock,
  // and lets the slide finish arriving, so its text never stays half-faded.
  const paused = held || hidden || overlay || dragging;

  /** `drag`: the change was pulled in by a finger; the push carries on from where the two slides are. */
  const go = useCallback((to: number, drag?: { out: string; in: string }) => {
    // While the wipe is running, the change is already on its way.
    if (to < 0 || to >= slides.length || to === idx || wipe) return;
    endSeen.current = false;
    window.clearTimeout(leaveTimer.current);
    stageRef.current?.style.setProperty('--out-from', drag?.out ?? 'none');
    stageRef.current?.style.setProperty('--in-from', drag?.in ?? (to > idx ? 'translateX(100%)' : 'translateX(-100%)'));
    // Moving on plays again (as in story apps): a slide that arrives paused would stay blank.
    setStopped(false);
    // Headline slides arrive with a colour wipe from the corner (going forward only).
    if (!reduced && !drag && to === idx + 1 && slides[to].wipe) {
      setLeaving(null);
      setWipe({ to, color: slides[to].bg, covered: false });
      wipeHeaderTimer.current = window.setTimeout(() => setWipe(w => w && { ...w, covered: true }), WIPE_HEADER_MS);
      wipeTimer.current = window.setTimeout(() => { setScrolled(false); setIdx(to); setWipe(null); }, WIPE_MS);
      return;
    }
    setLeaving(reduced ? null : { i: idx, dir: to > idx ? 'next' : 'prev' });
    setScrolled(false);
    setIdx(to);
    if (!reduced) leaveTimer.current = window.setTimeout(() => setLeaving(null), LEAVE_MS);
  }, [idx, slides, reduced, wipe]);
  goRef.current = go;
  useEffect(() => () => {
    window.clearTimeout(leaveTimer.current);
    window.clearTimeout(wipeTimer.current);
    window.clearTimeout(wipeHeaderTimer.current);
  }, []);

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

  // A small buzz as the number lands (Android).
  useEffect(() => {
    if (!slide.haptic || reduced || !('vibrate' in navigator)) return;
    const t = window.setTimeout(() => { try { navigator.vibrate(14); } catch { /* not allowed */ } }, typeof slide.haptic === 'number' ? slide.haptic : 420);
    return () => window.clearTimeout(t);
  }, [idx, slide.haptic, reduced]);

  // Tap left/right, swipe, or hold to pause.
  const press = useRef<{ id: number; x: number; y: number; t: number; hold: number; drag?: boolean; dx?: number } | null>(null);
  /** Puts the slide and the next slide's colour where the finger is: the same picture as the push, by hand. No React render per move. */
  const follow = (moved: number) => {
    // From where it starts to follow, so nothing jumps.
    const dx = Math.sign(moved) * Math.max(0, Math.abs(moved) - DRAG_PX);
    const el = slideRef.current, peek = peekRef.current, w = stageRef.current?.clientWidth || window.innerWidth;
    if (!el || !peek) return;
    const to = dx ? slides[dx < 0 ? idx + 1 : idx - 1] : undefined;
    peek.style.display = to ? 'block' : 'none';
    // The first and the last slide give a little and stay.
    if (!to) { el.style.transform = `translateX(${dx * 0.12}px)`; return; }
    el.style.transform = `translateX(${dx / 3}px) scale(${1 - 0.04 * Math.min(1, Math.abs(dx) / w)})`;
    peek.style.background = to.bg;
    peek.style.transform = `translateX(calc(${dx < 0 ? 100 : -100}% + ${dx}px))`;
  };
  /** The finger let go: on to the other slide, or back. */
  const letGo = (dx: number, change: boolean) => {
    const el = slideRef.current, peek = peekRef.current;
    setDragging(false);
    if (!el || !peek) return;
    const at = { out: el.style.transform, in: peek.style.transform }, pulled = peek.style.display === 'block';
    el.style.transform = el.style.willChange = '';
    if (change && pulled) { peek.style.display = 'none'; go(dx < 0 ? idx + 1 : idx - 1, at); return; }
    const back = { duration: T.quick, easing: EASE_OUT };
    settling.current = [el.animate([{ transform: at.out }, { transform: 'none' }], back)];
    if (!pulled) return;
    const away = peek.animate([{ transform: at.in }, { transform: `translateX(${dx < 0 ? 100 : -100}%)` }], back);
    away.onfinish = () => { peek.style.display = 'none'; };
    settling.current.push(away);
  };
  const onDown = (e: React.PointerEvent) => {
    // One finger at a time. The stage keeps it, so letting go outside (a mouse) also ends the press.
    if (press.current || (e.target as HTMLElement).closest('button,a,input,textarea,[data-no-nav]')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const hold = window.setTimeout(() => setHeld(true), 220);
    press.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now(), hold };
  };
  const onMove = (e: React.PointerEvent) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId || held) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (!p.drag) {
      if (Math.abs(dx) < DRAG_PX || Math.abs(dx) <= Math.abs(dy)) return;
      window.clearTimeout(p.hold);
      // A slide that is still arriving finishes first; letting go still counts as a swipe.
      if (reduced || wipe || leaving) return;
      p.drag = true;
      settling.current.forEach(a => a.cancel());
      if (slideRef.current) slideRef.current.style.willChange = 'transform';
      setDragging(true);
    }
    follow(p.dx = dx);
  };
  const onUp = (e: React.PointerEvent) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    press.current = null;
    window.clearTimeout(p.hold);
    if (held) { setHeld(false); return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (p.drag) { follow(dx); letGo(dx, Math.abs(dx) > SWIPE_PX || Date.now() - p.t < FLICK_MS); return; }
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) { go(dx < 0 ? idx + 1 : idx - 1); return; }
    if (Math.abs(dy) > 12) return; // a scroll, not a tap
    const w = stageRef.current?.clientWidth || window.innerWidth;
    const left = (stageRef.current?.getBoundingClientRect().left || 0);
    const back = e.clientX - left < w * 0.3;
    // A quiet acknowledgement on the side that was tapped.
    if (!reduced) setFlash(f => ({ side: back ? 'left' : 'right', n: (f?.n ?? 0) + 1 }));
    go(back ? idx - 1 : idx + 1);
  };
  const onCancel = (e: React.PointerEvent) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    press.current = null;
    window.clearTimeout(p.hold);
    if (p.drag) letGo(p.dx ?? 0, false);
    setHeld(false);
  };

  const panel = (s: Slide, i: number, cls: string) => (
    // One layer per slide: it carries the surface colour and is the only thing that moves during a change.
    <div key={s.id + i} ref={i === idx ? slideRef : undefined} className={`absolute inset-0 ${cls}`} style={{ background: s.bg, color: s.ink }}>
      {/* The drifting background stays put behind the text (it does not scroll) and never catches a tap. */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <Ambient ink={s.ink} accent={s.accent} variant={i} quiet={s.interactive} shapes={s.shapes} />
      </div>
      <section
        // A box that scrolls decides for itself what a finger does: up and down it scrolls, sideways is ours (a swipe).
        className={`absolute inset-0 overflow-y-auto touch-pan-y ${s.interactive ? '' : 'no-scrollbar'}`}
        style={{ color: s.ink }}
        aria-hidden={i !== idx}
        aria-roledescription="slide"
        aria-label={`${i + 1} of ${slides.length}`}
        onScroll={s.interactive && i === idx ? e => setScrolled(e.currentTarget.scrollTop > 4) : undefined}
      >
        <div className="relative min-h-full flex flex-col [container-type:inline-size]">{s.render()}</div>
      </section>
    </div>
  );

  // The footer (credit and Share) floats over the slide. The last screen has its own links instead.
  const showFooter = slide.id !== 'end';
  const iconBtn = 'icon-press shrink-0 w-11 h-11 grid place-items-center rounded-control opacity-[0.8] hover:opacity-100';
  const solidHeader = !!slide.interactive && scrolled && !wipe;
  // During the wipe the header changes to the next slide's text colour once the colour has passed under it.
  const headerInk = wipe?.covered ? slides[wipe.to].ink : undefined;

  return (
    <>
    {/* A phone-width column; on a laptop a wide block in the middle of a quiet page. */}
    <div className={`story-open fixed inset-0 select-none bg-canvas w260:[--band-top:calc(max(5.75rem,14svh)+2.75rem)] ${paused ? 'is-paused' : ''} ${isStopped ? 'is-stopped' : ''} ${held ? 'is-held' : ''}`}>
      <div className="absolute inset-0 mx-auto w-full max-w-[440px] overflow-hidden sm:inset-y-6 sm:rounded-tile md:max-w-[1120px] md:inset-8 lg:inset-y-10" style={{ background: slide.bg, color: slide.ink }}>
        <div ref={stageRef} className="story-stage absolute inset-0 overflow-hidden touch-pan-y" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onCancel} onLostPointerCapture={onCancel} onContextMenu={e => e.preventDefault()}>
          {leaving && leaving.i !== idx && panel(slides[leaving.i], leaving.i, leaving.dir === 'next' ? 'out-next' : 'out-prev')}
          {panel(slide, idx, leaving ? (leaving.dir === 'next' ? 'in-next' : 'in-prev') : '')}
          <div ref={peekRef} className="story-peek" aria-hidden="true" />
          {wipe && <div className="absolute inset-0 overflow-hidden z-10 pointer-events-none" aria-hidden="true"><div className="wipe" style={{ background: wipe.color }} /></div>}
        </div>
        {flash && <div key={flash.n} className={`tap-flash ${flash.side === 'left' ? 'left-0' : 'right-0'}`} aria-hidden="true" onAnimationEnd={() => setFlash(null)} />}

        {/* Top: progress, chat name, year, pause, skip */}
        <header className={`story-chrome chrome-in-top absolute top-0 inset-x-0 z-20 pointer-events-none ${solidHeader ? 'pb-1' : ''}`} style={{ paddingTop: 'max(10px, env(safe-area-inset-top))', color: headerInk, background: solidHeader ? slide.bg : undefined }}>
          <div className="px-5 md:px-8">
            <div className="flex gap-1" aria-hidden="true">
              {slides.map((s, i) => (
                <div key={s.id} className="relative flex-1 h-[4px] rounded-full overflow-hidden">
                  <span className="absolute inset-0" style={{ background: 'currentColor', opacity: i < idx ? 1 : 0.25 }} />
                  {i === idx && (
                    <div
                      key={`${idx}-${a.year}`}
                      className="absolute inset-0 origin-left progress-fill"
                      style={{ background: SLIDE_INK, animation: auto ? `fill ${s.duration}ms linear both` : 'none', transform: auto ? undefined : 'scaleX(1)' }}
                      onAnimationEnd={e => { if (e.animationName === 'fill' && auto) go(idx + 1); }}
                    />
                  )}
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 mt-1.5 pointer-events-auto w260:flex-wrap w260:gap-y-0">
              <p className="text-label truncate min-w-0 w260:flex-1">{chatName}</p>
              <button type="button" onClick={() => setYears(true)} className="icon-press group shrink-0 h-11 inline-flex items-center" aria-label={`Showing ${yearLabel}. Change year`}>
                <span className="s-line inline-flex items-center gap-1 h-8 pl-2.5 pr-1.5 rounded-control text-label tnum opacity-[0.85] group-hover:opacity-100 transition-opacity duration-150">
                  {yearLabel}<ChevronDown size={16} strokeWidth={1.75} aria-hidden="true" />
                </span>
              </button>
              <span className="hidden w260:block basis-full h-0" aria-hidden="true" />
              <span className="flex-1" />
              {auto && (
                <button type="button" onClick={() => setStopped(s => !s)} className={`${iconBtn} ${idx < slides.length - 1 ? '' : '-mr-3'}`} aria-label={isStopped ? 'Play the story' : 'Pause the story'}>
                  <span className="icon-swap" aria-hidden="true">
                    <Pause size={20} strokeWidth={1.75} className={isStopped ? 'is-off' : ''} />
                    <Play size={20} strokeWidth={1.75} className={isStopped ? '' : 'is-off'} />
                  </span>
                </button>
              )}
              <button type="button" onClick={() => closeInto(onMenu, 'story')} className={iconBtn} aria-label="Back to the menu">
                <LayoutGrid size={20} strokeWidth={1.75} aria-hidden="true" />
              </button>
              {idx < slides.length - 1 && (
                <button type="button" onClick={() => go(slides.length - 1)} className={`${iconBtn} -mr-3`} aria-label="Skip to the end">
                  <SkipForward size={22} strokeWidth={1.75} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Bottom: credit and share */}
        {showFooter && (
          <footer className="story-chrome chrome-in-bottom absolute bottom-0 inset-x-0 z-20 pointer-events-none" style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}>
            <div className="px-5 md:px-8 flex items-center justify-between gap-3">
              {/* On a laptop there is no tapping the sides: previous and next sit in the middle. */}
              <div className="hidden md:flex absolute left-1/2 -translate-x-1/2 bottom-[max(16px,env(safe-area-inset-bottom))] items-center gap-4 pointer-events-auto" data-no-nav>
                <button type="button" onClick={() => go(idx - 1)} disabled={idx === 0} className="icon-press w-12 h-12 grid place-items-center rounded-full bg-paper text-ink disabled:opacity-40" aria-label="Previous slide"><ChevronLeft size={22} strokeWidth={2.25} aria-hidden="true" /></button>
                <span className="text-label tnum min-w-[3.5rem] text-center">{idx + 1} / {slides.length}</span>
                <button type="button" onClick={() => go(idx + 1)} className="icon-press w-12 h-12 grid place-items-center rounded-full bg-paper text-ink" aria-label="Next slide"><ChevronRight size={22} strokeWidth={2.25} aria-hidden="true" /></button>
              </div>
              <a href="https://www.instagram.com/dhananjay_tech/" target="_blank" rel="noopener noreferrer" className="pointer-events-auto min-w-0 truncate text-[0.8125rem] opacity-[0.75] hover:opacity-100 transition-opacity duration-150 py-3">ChatWrapped by @Dhananjay_Tech</a>
              {slide.card && (
                // The nudge is on a wrapper, so it never fights the button's own press feedback. It plays once per arrival.
                <span key={slide.id} className={`pointer-events-auto shrink-0 inline-flex ${slide.interactive ? 'nudge' : ''}`}>
                  <button type="button" onClick={() => setShare(slide)} className="btn-secondary shrink-0 !bg-paper !border-transparent">
                    <Share2 size={18} strokeWidth={1.75} aria-hidden="true" /> Share
                  </button>
                </span>
              )}
            </div>
          </footer>
        )}

        {(held || isStopped) && !overlay && <div className="absolute left-6 tiny:left-5 top-[calc(max(10px,env(safe-area-inset-top))+3.5rem)] w260:top-[calc(max(10px,env(safe-area-inset-top))+6.25rem)] z-20 text-label opacity-[0.65] pointer-events-none">Paused</div>}
      </div>
      <p className="sr-only" aria-live="polite">{`Slide ${idx + 1} of ${slides.length}`}{isStopped ? ', paused' : ''}</p>
    </div>

      {share?.card && <ShareSheet slide={share} isGroup={a.isGroup} onClose={() => setShare(null)} />}
      {hunter && <WordHunter a={a} search={search} names={names} onClose={() => setHunter(false)} />}
      {years && <YearPicker a={a} onPick={y => { setYears(false); if (y !== a.year) onYear(y); }} onClose={() => setYears(false)} />}
    </>
  );
};

export default StoryView;
