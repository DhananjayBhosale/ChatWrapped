import React, { useCallback, useEffect, useRef, useState } from 'react';
import Landing from './components/landing/Landing';
import Loading from './components/Loading';
import AskDate from './components/AskDate';
import StoryView from './components/story/StoryView';
import ComparisonView from './components/ComparisonView';
import Start from './components/menu/Start';
import Everyone from './components/menu/Everyone';
import HeadToHead from './components/menu/HeadToHead';
import WhoSaidIt from './components/menu/WhoSaidIt';
import WordHunter from './components/story/WordHunter';
import YearPicker from './components/story/YearPicker';
import type { Analysis, DateOrder } from './types';
import { chatNameFromFile } from './utils/parser';
import { ERROR_TEXT, clearSharedInbox, loadChat, takeSharedChat, type Chat, type LoadStage } from './utils/load';
import { SAMPLE_NAME, sampleChat } from './utils/sample';
import { backButton } from './utils/back';
import { closeTopSheet } from './utils/topSheet';

/** After a chat is read, the start menu ('menu') opens; the story and the tools open from it. */
type View = 'landing' | 'loading' | 'ask' | 'menu' | 'everyone' | 'pair' | 'quiz' | 'story' | 'compare';
const TOOLS: View[] = ['everyone', 'pair', 'quiz'];
type Input = { file?: File; text?: string; name: string; sample: boolean };

const titleFor = (input: Input, inner: string | null, senders: string[]) => {
  const fromFile = chatNameFromFile(input.name) || (inner ? chatNameFromFile(inner) : null);
  if (fromFile) return fromFile;
  return senders.length === 2 ? senders.join(' & ') : senders.length > 2 ? 'Your group chat' : senders[0] || 'Your chat';
};

/** Shown instead of the story only if counting a year takes longer than this (ms). */
const COUNTING_DELAY = 150;

const App: React.FC = () => {
  const [view, setView] = useState<View>('landing');
  const [progress, setProgress] = useState<{ p: number; stage: LoadStage }>({ p: 0, stage: 'read' });
  const [error, setError] = useState<{ title: string; body: string } | null>(null);
  const [input, setInput] = useState<Input | null>(null);
  const [chat, setChat] = useState<Chat | null>(null);
  const [a, setA] = useState<Analysis | null>(null);
  const [chatName, setChatName] = useState('');
  const [year, setYear] = useState<number | null>(null);
  const [counting, setCounting] = useState<string | null>(null);
  const [since, setSince] = useState(0);
  const [backFromCompare, setBackFromCompare] = useState(false);
  /** Word Hunter over the menu or a tool: the word to start with ('' for none), or null when closed. */
  const [hunt, setHunt] = useState<string | null>(null);
  const [years, setYears] = useState(false);
  const runId = useRef(0);
  const search = useCallback((term: string) => (chat ? chat.search(term, year) : Promise.resolve(null)), [chat, year]);
  const quiz = useCallback((n: number) => (chat ? chat.quiz(year, n) : Promise.resolve([])), [chat, year]);
  const chatRef = useRef<Chat | null>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const onBack = useRef(() => {});
  const [nav] = useState(() => backButton(history, () => onBack.current()));

  const forget = () => { chatRef.current?.close(); chatRef.current = null; setChat(null); setA(null); };

  const fail = (title: string, body: string) => { nav.close(); forget(); setError({ title, body }); setView('landing'); };

  /** Counts one year in the background. The story stays on screen; a "Counting…" screen shows only if it takes a while. */
  const showYear = useCallback(async (c: Chat, y: number | null, id: number, then: View = 'story') => {
    const label = y === null ? 'all time' : String(y);
    const slow = c.hasAnalysis(y) ? 0 : window.setTimeout(() => { if (runId.current === id) setCounting(label); }, COUNTING_DELAY);
    try {
      const next = await c.analyze(y);
      if (runId.current !== id) return;
      setA(next);
      setYear(y);
      setView(then);
    } catch {
      if (runId.current === id) fail(ERROR_TEXT.read.title, ERROR_TEXT.read.body);
    } finally {
      window.clearTimeout(slow);
      if (runId.current === id) setCounting(null);
    }
  }, []);

  const run = useCallback(async (inp: Input, order?: DateOrder) => {
    const id = ++runId.current;
    forget();
    setInput(inp);
    setError(null);
    setProgress({ p: 0, stage: inp.file && /\.zip$/i.test(inp.file.name) ? 'unzip' : 'read' });
    setView('loading');
    const r = await loadChat({ file: inp.file, text: inp.text }, order, (p, stage) => { if (runId.current === id) setProgress({ p, stage }); });
    if (runId.current !== id) { if ('chat' in r) r.chat.close(); return; }
    if ('error' in r) { fail(ERROR_TEXT[r.error].title, ERROR_TEXT[r.error].body); return; }
    const c = r.chat;
    chatRef.current = c;
    setChat(c);
    setChatName(titleFor(inp, c.innerName, c.senders));
    setSince(performance.timeOrigin + performance.now());
    setBackFromCompare(false);
    window.scrollTo(0, 0);
    if (c.ambiguous && !order) { setView('ask'); return; }
    setProgress({ p: 1, stage: 'count' });
    await showYear(c, c.defaultYear, id, 'menu');
  }, [showYear]);

  const onFile = useCallback((file: File) => run({ file, name: file.name, sample: false }), [run]);
  const onSample = useCallback(() => run({ text: sampleChat(), name: SAMPLE_NAME, sample: true }), [run]);

  // A chat shared from WhatsApp's share menu (Android, after adding ChatWrapped to the home screen).
  // Any other start clears a shared chat that was never picked up, so nothing stays on the device.
  useEffect(() => {
    if (!new URLSearchParams(location.search).has('shared')) { clearSharedInbox(); return; }
    history.replaceState(null, '', '/');
    takeSharedChat().then(f => { if (f) onFile(f); });
  }, [onFile]);

  // Keep the app on the device so it opens offline next time.
  useEffect(() => {
    if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);

  const restart = () => { nav.close(); runId.current++; forget(); setBackFromCompare(false); setHunt(null); setYears(false); setInput(null); setYear(null); setView('landing'); };
  const toMenu = () => { setHunt(null); setBackFromCompare(false); setView('menu'); window.scrollTo(0, 0); };

  const story = view === 'story' || view === 'compare';
  const inside = story || view === 'menu' || TOOLS.includes(view);

  // Back closes Word Hunter, Compare, the story or a tool, then the menu (like Open another chat), instead of leaving the site.
  const huntRef = useRef(hunt);
  huntRef.current = hunt;
  onBack.current = () => {
    // A share sheet on top closes first; what is under it stays, and Back keeps something to close.
    if (closeTopSheet()) { nav.open(); return; }
    const v = viewRef.current;
    if (huntRef.current !== null && v !== 'story') setHunt(null);
    else if (v === 'compare') { setBackFromCompare(true); setView('story'); }
    else if (v === 'story' || TOOLS.includes(v)) toMenu();
    else restart();
  };
  useEffect(() => { if (inside) nav.open(); }, [inside, view, hunt, nav]);
  useEffect(() => {
    const on = () => nav.popped();
    window.addEventListener('popstate', on);
    return () => window.removeEventListener('popstate', on);
  }, [nav]);
  const overlay = counting && inside ? <Loading p={-1} stage="count" label={counting} /> : null;

  if (view === 'loading') return <Loading p={progress.p} stage={progress.stage} />;
  if (view === 'ask' && input && chat) {
    return (
      <AskDate sample={chat.askSample ?? new Date()} onCancel={restart} onPick={o => {
        if (o !== 'DMY') { run(input, o); return; }
        setProgress({ p: 1, stage: 'count' });
        setView('loading');
        showYear(chat, chat.defaultYear, runId.current);
      }} />
    );
  }
  if (view === 'compare' && chat && a && year !== null) {
    return (
      <>
        <ComparisonView chat={chat} base={a} baseYear={year} years={a.yearOptions} onClose={() => { setBackFromCompare(true); setView('story'); }} />
        {overlay}
      </>
    );
  }
  const yearLabel = year === null ? 'All time' : String(year);
  const sheets = a && (
    <>
      {hunt !== null && <WordHunter key={hunt} a={a} search={search} initial={hunt} names={chat?.senders ?? []} onClose={() => setHunt(null)} />}
      {years && <YearPicker a={a} onPick={y => { setYears(false); if (chat && y !== a.year) showYear(chat, y, runId.current, view === 'story' ? 'story' : view); }} onClose={() => setYears(false)} />}
    </>
  );
  if (view === 'menu' && chat && a) {
    return (
      <>
        <Start a={a} chatName={chatName} yearLabel={yearLabel} isSample={!!input?.sample}
          onStory={() => { setBackFromCompare(false); setView('story'); }}
          onEveryone={() => setView('everyone')}
          onHunt={t => setHunt(t ?? '')}
          onQuiz={() => setView('quiz')}
          onPair={() => setView('pair')}
          onYears={a.yearOptions.length > 1 ? () => setYears(true) : undefined}
          onRestart={restart} />
        {sheets}
        {overlay}
      </>
    );
  }
  if (view === 'everyone' && a) return <><Everyone a={a} onBack={toMenu} onHunt={() => setHunt('')} onPair={a.users.length >= 2 ? () => setView('pair') : undefined} />{sheets}</>;
  if (view === 'pair' && a) return <><HeadToHead a={a} onBack={toMenu} />{sheets}</>;
  if (view === 'quiz' && a) return <WhoSaidIt key={String(year)} quiz={quiz} yearLabel={yearLabel} onBack={toMenu} />;
  if (view === 'story' && chat && a) {
    return (
      <>
        <StoryView
          key={`${year}`}
          a={a}
          chatName={chatName}
          isSample={!!input?.sample}
          since={since}
          startAtEnd={backFromCompare}
          search={search}
          names={chat?.senders ?? []}
          onYear={y => { setBackFromCompare(false); showYear(chat, y, runId.current); }}
          onCompare={() => {
            if (year !== null) { setView('compare'); return; }
            // From "All time", compare the newest year.
            const y = a.yearOptions[0];
            showYear(chat, y, runId.current).then(() => setView('compare'));
          }}
          onRestart={restart}
          onMenu={toMenu}
        />
        {overlay}
      </>
    );
  }
  return <Landing onFile={onFile} onSample={onSample} error={error} />;
};

export default App;
