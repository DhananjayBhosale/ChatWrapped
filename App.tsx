import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Landing from './components/landing/Landing';
import Loading from './components/Loading';
import AskDate from './components/AskDate';
import StoryView from './components/story/StoryView';
import ComparisonView from './components/ComparisonView';
import type { DateOrder, Message } from './types';
import { analyze, defaultYear } from './utils/analyze';
import { chatNameFromFile } from './utils/parser';
import { ERROR_TEXT, loadChat, takeSharedChat, type LoadStage } from './utils/load';
import { SAMPLE_NAME, sampleChat } from './utils/sample';

type View = 'landing' | 'loading' | 'ask' | 'story' | 'compare';
type Input = { file?: File; text?: string; name: string; sample: boolean };

const titleFor = (input: Input, inner: string | null, messages: Message[]) => {
  const fromFile = chatNameFromFile(input.name) || (inner ? chatNameFromFile(inner) : null);
  if (fromFile) return fromFile;
  const names = [...new Set(messages.map(m => m.sender))];
  return names.length === 2 ? names.join(' & ') : names.length > 2 ? 'Your group chat' : names[0] || 'Your chat';
};

const App: React.FC = () => {
  const [view, setView] = useState<View>('landing');
  const [progress, setProgress] = useState<{ p: number; stage: LoadStage }>({ p: 0, stage: 'read' });
  const [error, setError] = useState<{ title: string; body: string } | null>(null);
  const [input, setInput] = useState<Input | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatName, setChatName] = useState('');
  const [year, setYear] = useState<number | null>(null);
  const [since, setSince] = useState(0);
  const [backFromCompare, setBackFromCompare] = useState(false);

  const run = useCallback(async (inp: Input, order?: DateOrder) => {
    setInput(inp);
    setError(null);
    setProgress({ p: 0, stage: inp.file && /\.zip$/i.test(inp.file.name) ? 'unzip' : 'read' });
    setView('loading');
    const r = await loadChat({ file: inp.file, text: inp.text }, order, (p, stage) => setProgress({ p, stage }));
    if ('error' in r) {
      setError(ERROR_TEXT[r.error]);
      setView('landing');
      return;
    }
    setMessages(r.messages);
    setChatName(titleFor(inp, r.innerName, r.messages));
    setYear(defaultYear(r.messages));
    setSince(performance.timeOrigin + performance.now());
    setBackFromCompare(false);
    setView(r.ambiguous && !order ? 'ask' : 'story');
    window.scrollTo(0, 0);
  }, []);

  const onFile = useCallback((file: File) => run({ file, name: file.name, sample: false }), [run]);
  const onSample = useCallback(() => run({ text: sampleChat(), name: SAMPLE_NAME, sample: true }), [run]);

  // A chat shared from WhatsApp's share menu (Android, after adding ChatWrapped to the home screen).
  useEffect(() => {
    if (!new URLSearchParams(location.search).has('shared')) return;
    history.replaceState(null, '', '/');
    takeSharedChat().then(f => { if (f) onFile(f); });
  }, [onFile]);

  // Keep the app on the device so it opens offline next time.
  useEffect(() => {
    if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);

  const a = useMemo(() => (view === 'story' || view === 'compare') && messages.length ? analyze(messages, year) : null, [messages, year, view]);

  const restart = () => { setBackFromCompare(false); setMessages([]); setInput(null); setYear(null); setView('landing'); };

  if (view === 'loading') return <Loading p={progress.p} stage={progress.stage} />;
  if (view === 'ask' && input) {
    const sample = messages.find(m => m.date.getDate() !== m.date.getMonth() + 1) || messages[0];
    return <AskDate sample={sample} onPick={o => (o === 'DMY' ? setView('story') : run(input, o))} />;
  }
  if (view === 'compare' && a && year !== null) {
    return <ComparisonView messages={messages} baseYear={year} years={a.yearOptions} onClose={() => { setBackFromCompare(true); setView('story'); }} />;
  }
  if (view === 'story' && a) {
    return (
      <StoryView
        key={`${year}`}
        a={a}
        chatName={chatName}
        isSample={!!input?.sample}
        since={since}
        startAtEnd={backFromCompare}
        onYear={y => { setBackFromCompare(false); setYear(y); }}
        onCompare={() => { if (year === null) setYear(a.yearOptions[0]); setView('compare'); }}
        onRestart={restart}
      />
    );
  }
  return <Landing onFile={onFile} onSample={onSample} error={error} />;
};

export default App;
