import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import type { QuizRound } from '../../utils/quiz';
import { fmtDateY, nb } from '../story/parts';
import { pastelFor } from '../story/bits';
import Page from './Page';
import { quizCard } from '../shareCards';
import ShareSheet from '../story/ShareSheet';

interface Props {
  /** Up to n real messages from this period, from the background worker. */
  quiz: (n: number) => Promise<QuizRound[]>;
  /** "2026" or "All time", for the title of the share image. */
  yearLabel: string;
  onBack: () => void;
}

const ROUNDS = 10;
/** Lilac, the colour of its tile, with the little people who could have said it at the bottom. */
const SCENE = { name: 'quiz' as const, ...pastelFor(4) };
const d = (ms: number) => ({ '--d': `${ms}ms` } as React.CSSProperties);

/** A real message from the chat; guess who sent it. Everything stays on this device. */
const WhoSaidIt: React.FC<Props> = ({ quiz, yearLabel, onBack }) => {
  const [rounds, setRounds] = useState<QuizRound[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  /** Each round so far: guessed right or not. */
  const [marks, setMarks] = useState<boolean[]>([]);
  const score = marks.filter(Boolean).length;
  const [sharing, setSharing] = useState(false);
  // Under the share sheet the page can't be reached by Tab or by a screen reader.
  const page = useRef<HTMLDivElement>(null);
  const openShare = () => { page.current?.setAttribute('inert', ''); setSharing(true); };
  const closeShare = () => { page.current?.removeAttribute('inert'); setSharing(false); };

  const deal = useCallback(() => {
    page.current?.removeAttribute('inert');
    setRounds(null); setFailed(false); setI(0); setPicked(null); setMarks([]); setSharing(false);
    quiz(ROUNDS).then(setRounds, () => setFailed(true));
  }, [quiz]);
  useEffect(() => { deal(); }, [deal]);

  const round = rounds?.[i];
  const done = !!rounds && rounds.length > 0 && i >= rounds.length;
  const pick = (name: string) => {
    if (!round || picked) return;
    setPicked(name);
    setMarks(m => [...m, name === round.sender]);
  };
  const next = () => { setPicked(null); setI(x => x + 1); };
  const card = useMemo(() => quizCard(score, rounds?.length ?? 0, yearLabel), [score, rounds, yearLabel]);

  return (
    <>
    <div ref={page} className="contents">
    <Page title="Who said it?" onBack={onBack} bg="bg-lilac" scene={SCENE}
      sub={round ? `${i + 1} of ${rounds!.length} · ${score} right so far` : undefined}>
      <div className="mt-8 max-w-2xl mx-auto" aria-live="polite">
        {!rounds && !failed && <p className="text-center busy">Picking messages…</p>}
        {failed && <p className="text-center">Couldn’t pick messages. Go back to the menu and try again.</p>}
        {rounds && rounds.length === 0 && <p className="text-center">There aren’t enough written messages from two or more people to guess from.</p>}

        {round && (
          <div key={i}>
            <figure className="pop">
              <blockquote className="mx-auto w-fit max-w-full bg-paper rounded-[24px_24px_24px_6px] px-5 py-4 text-[1.125rem] md:text-[1.375rem] leading-snug break-words">
                {round.text}
              </blockquote>
              <figcaption className="mt-2 text-center text-[0.8125rem]">{fmtDateY(new Date(round.at))}</figcaption>
            </figure>
            <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="group" aria-label="Who sent it?">
              {round.options.map((name, k) => {
                const right = picked !== null && name === round.sender;
                const wrong = picked === name && name !== round.sender;
                return (
                  <button key={name} type="button" onClick={() => pick(name)} disabled={picked !== null} style={d(120 + k * 60)}
                    className={`press tile-in min-h-[56px] px-5 rounded-tile text-left text-[1.0625rem] font-semibold flex items-center justify-between gap-3 transition-colors
                      ${right ? 'bg-ink text-paper' : wrong ? 'bg-paper/60 line-through opacity-70' : 'bg-paper hover:bg-white'}`}>
                    <span className="truncate">{name}</span>
                    {right && <Check size={20} aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
            {picked && (
              <div className="mt-6 text-center rise">
                <p className="mb-3">{picked === round.sender ? 'Right.' : `It was ${round.sender}.`}</p>
                <button type="button" onClick={next} className="btn-primary min-w-[10rem]">{i + 1 < rounds!.length ? 'Next' : 'See the score'}</button>
              </div>
            )}
          </div>
        )}

        {done && (
          <div className="text-center pt-[4svh]">
            <p className="text-[clamp(4.5rem,20vw,7.5rem)] font-semibold leading-none tracking-[-0.045em] pop">{nb(`${score} / ${rounds!.length}`)}</p>
            <p className="mt-3 text-lg">guessed right</p>
            {/* The game again, round by round: a filled mark for each right guess, an empty one for each wrong. */}
            <div className="mt-6 flex justify-center gap-1.5 sm:gap-2.5" aria-hidden="true">
              {marks.map((ok, k) => (
                <span key={k} className={`pop-d !grid !origin-center w-6 h-6 sm:w-8 sm:h-8 rounded-full border-2 border-ink place-items-center ${ok ? 'bg-ink text-paper' : ''}`} style={d(200 + k * 60)}>
                  {ok && <Check className="w-3.5 h-3.5 sm:w-[18px] sm:h-[18px]" strokeWidth={3} />}
                </span>
              ))}
            </div>
            <div className="mt-7 flex flex-wrap justify-center gap-2.5">
              <button type="button" onClick={deal} className="btn-primary">Play again</button>
              {/* The way back to the menu is at the top of the page. */}
              <button type="button" onClick={openShare} className="btn-secondary !border-transparent"><Share2 size={18} strokeWidth={1.75} aria-hidden="true" /> Share score</button>
            </div>
          </div>
        )}
      </div>
    </Page>
    </div>
    {sharing && done && <ShareSheet slide={card} isGroup={false} onClose={closeShare} />}
    </>
  );
};

export default WhoSaidIt;
