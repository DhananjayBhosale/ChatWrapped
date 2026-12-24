import React, { useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { Analysis } from '../../types';
import { isClosing, openFrom } from '../motion';
import { Odometer, fmt, plural1, useChanged } from '../story/parts';
import { SceneArt } from '../story/Scene';
import { pastelFor } from '../story/bits';
import { FindIcon, GuessIcon, ListIcon, PairIcon, PlayDisc } from './icons';
import { rangeLabel } from './metrics';

interface Props {
  a: Analysis;
  chatName: string;
  yearLabel: string;
  isSample: boolean;
  onStory: () => void;
  onEveryone: () => void;
  /** Word Hunter, optionally with a word already typed. */
  onHunt: (term?: string) => void;
  onQuiz: () => void;
  onPair: () => void;
  /** Another year or all time; only when the chat covers more than one year. */
  onYears?: () => void;
  onRestart: () => void;
}

/** The colours of the story's first slide, which this tile opens into. */
const STORY = pastelFor(0);
const d = (ms: number) => ({ '--d': `${ms}ms` } as React.CSSProperties);
const TILE = 'press tile-in rounded-tile flex flex-col justify-between items-start text-left p-4 md:p-[22px] min-w-0 text-ink';
const LABEL = 'text-[0.9375rem] md:text-xl font-medium md:font-semibold leading-tight';

/** The chat's name is the second biggest thing on the screen. A long one (a group name may have 100 characters) gets a smaller size, so all of it is seen. */
const nameSize = (name: string) => {
  const n = [...name].length;
  return n <= 18 ? 'text-[clamp(1.75rem,8.6vw,3rem)]' : n <= 40 ? 'text-[clamp(1.5rem,6.8vw,2.5rem)]' : 'text-[clamp(1.25rem,5.4vw,2rem)]';
};

/**
 * What to do with the chat, right after it is read: the story, everyone side by side, Word Hunter, a guessing game
 * and two people compared. Pastel blocks: a big total in the middle, then tiles.
 */
const Start: React.FC<Props> = ({ a, chatName, yearLabel, isSample, onStory, onEveryone, onHunt, onQuiz, onPair, onYears, onRestart }) => {
  const [word, setWord] = useState('');
  // Coming back from a screen that closes into its tile: the menu is simply there.
  const [settled] = useState(isClosing);
  // Another year was chosen: the numbers move to their new values instead of jumping.
  const swap = useChanged(yearLabel) ? 'swap-in' : '';
  const open = (run: () => void) => (e: React.MouseEvent<HTMLElement>) => openFrom(e.currentTarget, run);
  const huntTile = useRef<HTMLDivElement>(null);
  const many = a.users.length >= 2;
  const people = a.users.length;
  const name = isSample ? 'Sample chat' : chatName;

  return (
    <main className={`min-h-[100svh] bg-paper text-ink ${settled ? 'is-settled' : ''}`}>
      <div className="max-w-[1168px] min-h-[100svh] mx-auto px-5 md:px-14 pt-[max(14px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))] flex flex-col">
        <div className="flex items-center justify-between gap-3 h-11 w300:h-auto w300:min-h-11 w300:flex-wrap fade-in">
          <span className="text-[0.9375rem] font-semibold">ChatWrapped</span>
          <div className="flex items-center gap-4">
            {onYears ? (
              <button type="button" onClick={onYears} className="press relative before:absolute before:-inset-1 inline-flex items-center gap-1 h-9 pl-3 pr-2 rounded-full bg-chip text-label tnum" aria-label={`Showing ${yearLabel}. Change year`}>
                {yearLabel}<ChevronDown size={16} strokeWidth={1.75} aria-hidden="true" />
              </button>
            ) : <span className="inline-flex items-center h-9 px-3 rounded-full bg-chip text-label tnum">{yearLabel}</span>}
            <button type="button" onClick={onRestart} className="hidden md:inline link text-label" title="Clears this chat from the page">Open another chat</button>
          </div>
        </div>

        {/* One fact per line, the chat's name in a highlighter: how many, of what, in which chat, how many people, from when to when. */}
        <div className="flex-1 flex flex-col justify-center py-7 short:py-5 md:py-4 text-center">
          <p className="font-semibold leading-none tracking-[-0.04em] text-[clamp(3.25rem,15vw,6.5rem)] md:text-[clamp(4.5rem,12svh,6.5rem)] pop"><Odometer value={a.total} settled /></p>
          <p className="mt-1.5 text-lg md:text-xl font-medium leading-tight rise-d" style={d(60)}>{a.total === 1 ? 'message' : 'messages'}</p>
          <h1 className={`mt-4 short:mt-3 mx-auto max-w-[44rem] px-2 font-semibold leading-[1.32] tracking-[-0.03em] break-words [text-wrap:balance] line-clamp-5 rise-d ${nameSize(name)}`} style={d(120)}>
            <span className="bg-butter rounded-[0.28em] px-[0.28em] py-[0.06em] [box-decoration-break:clone] [-webkit-box-decoration-break:clone]">{name}</span>
          </h1>
          <p className="mt-3 text-[1.0625rem] md:text-lg font-semibold leading-tight tnum rise-d" style={d(180)}>{plural1(people, 'person', 'people')}</p>
          <p className="mt-1 text-[0.9375rem] md:text-base leading-tight text-muted tnum rise-d" style={d(220)}><span key={yearLabel} className={`inline-block ${swap}`}>{rangeLabel(a)}</span></p>
        </div>

        <nav aria-label="What to see" className="grid grid-cols-2 w300:grid-cols-1 gap-2.5 md:gap-4 md:grid-cols-[1.5fr_1fr_1fr] md:auto-rows-[clamp(184px,calc((100svh-436px)/2),214px)]">
          <button type="button" data-tile="story" onClick={open(onStory)} style={d(120)}
            className={`${TILE} col-span-2 w300:col-span-1 md:col-span-1 md:row-span-2 bg-peach relative overflow-hidden !flex-row md:!flex-col !items-center md:!items-start min-h-[88px] md:p-8`}>
            {/* On a laptop the tile is big enough for the story's own look: the words stand on the ground, the little people look over it. */}
            <span aria-hidden="true" className="hidden md:block absolute inset-0 [--ground:204px]"><SceneArt name="pals" {...STORY} part="land" className="!top-16" /></span>
            <span className="relative hidden md:block text-[0.9375rem] font-medium">{yearLabel}</span>
            <span className="relative flex w-full items-center md:items-end justify-between md:justify-end gap-5">
              <span className="text-lg md:text-[2.5rem] font-semibold leading-[1.05] tracking-[-0.02em] md:text-right">Show me<span className="md:hidden"> </span><br className="hidden md:block" />the story</span>
              <span className="shrink-0 md:hidden"><PlayDisc size={44} fill={STORY.bg} /></span>
              <span className="shrink-0 hidden md:block"><PlayDisc size={84} fill={STORY.shapes[0]} /></span>
            </span>
          </button>

          <button type="button" data-tile="everyone" onClick={open(onEveryone)} style={d(180)} className={`${TILE} bg-mint min-h-[104px]`}>
            <ListIcon />
            <span key={yearLabel} className={`hidden md:flex w-full flex-col gap-1 text-sm ${swap}`} aria-hidden="true">
              {a.users.slice(0, 3).map(u => (
                <span key={u.name} className="flex justify-between gap-3"><span className="truncate">{u.name}</span><span className="font-semibold tnum">{fmt(u.messages)}</span></span>
              ))}
            </span>
            <span className={LABEL}>Everyone</span>
          </button>

          {/* Word Hunter: a button on a phone; on a laptop the box takes a word right here. */}
          <button type="button" data-tile="hunt" onClick={open(() => onHunt())} style={d(240)} className={`${TILE} bg-butter min-h-[104px] md:hidden`}>
            <FindIcon /><span className={LABEL}>Word Hunter</span>
          </button>
          <div ref={huntTile} data-tile="hunt" style={d(240)} className={`${TILE.replace('press ', '')} bg-butter hidden md:flex`}>
            <FindIcon />
            <form className="w-full" role="search" onSubmit={e => { e.preventDefault(); if (huntTile.current) openFrom(huntTile.current, () => onHunt(word.trim() || undefined)); }}>
              <label className="sr-only" htmlFor="hunt-word">A word, phrase or emoji to count</label>
              <span className="flex items-center gap-2 bg-paper rounded-control pl-3 pr-1 h-11">
                <input id="hunt-word" value={word} onChange={e => setWord(e.target.value)} placeholder="Any word or emoji"
                  className="flex-1 min-w-0 bg-transparent text-[0.9375rem] placeholder:text-muted focus:outline-none" />
                <button type="submit" className="press h-9 px-3 rounded-[10px] bg-ink text-paper text-sm font-semibold">Count</button>
              </span>
            </form>
            <span className={LABEL}>Word Hunter</span>
          </div>

          {many && (
            <button type="button" data-tile="quiz" onClick={open(onQuiz)} style={d(300)} className={`${TILE} bg-lilac min-h-[104px]`}>
              <GuessIcon /><span className={LABEL}>Who said it?</span>
            </button>
          )}
          {many && (
            <button type="button" data-tile="pair" onClick={open(onPair)} style={d(360)} className={`${TILE} bg-sky min-h-[104px]`}>
              <PairIcon /><span className={LABEL}>Head to head</span>
            </button>
          )}
        </nav>

        <p className="mt-4 text-center md:hidden fade-d" style={d(420)}>
          <button type="button" onClick={onRestart} className="link text-label min-h-[44px]" title="Clears this chat from the page">Open another chat</button>
        </p>
      </div>
    </main>
  );
};

export default Start;
