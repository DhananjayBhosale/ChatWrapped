import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { Analysis, UserStat } from '../../types';
import { Odometer, fmt, useChanged } from '../story/parts';
import Page from './Page';
import { METRICS, showValue } from './metrics';

interface Props { a: Analysis; onBack: () => void }

const d = (ms: number) => ({ '--d': `${ms}ms` } as React.CSSProperties);

const Pick: React.FC<{ label: string; value: string; users: UserStat[]; other: string; onChange: (v: string) => void; bg: string }> = ({ label, value, users, other, onChange, bg }) => (
  <label className={`relative flex-1 min-w-[8rem] ${bg} rounded-tile px-4 md:px-6 py-3 md:py-4 block`}>
    <span className="block text-[0.8125rem]">{label}</span>
    <span className="flex items-center gap-1.5">
      <select value={value} onChange={e => onChange(e.target.value)}
        className="appearance-none bg-transparent w-full min-w-0 truncate pr-6 text-xl md:text-[1.75rem] font-semibold tracking-[-0.02em] focus:outline-none">
        {users.filter(u => u.name !== other).map(u => <option key={u.name} value={u.name}>{u.name}</option>)}
      </select>
      <ChevronDown size={20} className="absolute right-4 md:right-6 bottom-4 md:bottom-5 pointer-events-none" aria-hidden="true" />
    </span>
  </label>
);

/** Two people, every count side by side. The bigger number of each pair is in a block; no one is called anything. */
const HeadToHead: React.FC<Props> = ({ a, onBack }) => {
  const [l, setL] = useState(a.users[0]?.name ?? '');
  const [r, setR] = useState(a.users[1]?.name ?? '');
  // Someone else was picked: that side's values swap in. Until then the rows have their entrance.
  const newL = useChanged(l), newR = useChanged(r);
  const L = a.users.find(u => u.name === l) ?? a.users[0];
  const R = a.users.find(u => u.name === r) ?? a.users[1];
  if (!L || !R) return null;
  const both = L.messages + R.messages || 1;
  const lPct = Math.round((L.messages / both) * 100);

  return (
    <Page title="Head to head" onBack={onBack} bg="bg-paper" tile="pair" sub="Pick any two people">
      <div className="mt-6 flex flex-wrap gap-2.5 md:gap-4 items-stretch">
        <Pick label="One" value={l} users={a.users} other={r} onChange={setL} bg="bg-peach" />
        <Pick label="Other" value={r} users={a.users} other={l} onChange={setR} bg="bg-sky" />
      </div>

      <div className="mt-6 tile-in" style={d(80)}>
        <div className="flex justify-between text-[0.9375rem] font-semibold tnum"><Odometer value={lPct} suffix="%" settled className="items-center" /><Odometer value={100 - lPct} suffix="%" settled className="items-center" /></div>
        <div className="mt-1.5 h-3 rounded-full overflow-hidden bg-sky" aria-hidden="true">
          <span className="split-fill block h-full bg-peach" style={{ transform: `scaleX(${lPct / 100})` }} />
        </div>
        <p className="mt-1.5 text-center text-[0.8125rem]">of the {fmt(L.messages + R.messages)} messages these two sent</p>
      </div>

      {/* Widths and side padding in px, and labels that may break inside a word: with large text (phone setting)
          the three columns still fit a 360px screen instead of scrolling sideways. At normal size nothing changes. */}
      <div className="mt-6 grid grid-cols-[1fr_auto_1fr] w300:grid-cols-1 gap-y-1.5 text-[0.9375rem] md:text-base tnum">
        {METRICS.map((m, i) => {
          const lv = m.value(L, a), rv = m.value(R, a);
          // The larger count, or the shorter reply time, sits in a block. Ties (as shown) and missing values: neither.
          const same = lv === null || rv === null || showValue(m, L, a) === showValue(m, R, a);
          const lead = same ? 0 : (m.asc ? lv! < rv! : lv! > rv!) ? -1 : 1;
          return (
            <div key={m.key} className="contents w300:grid w300:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] w300:gap-y-0.5">
              <span key={`l${l}`} style={d(120 + i * 30)} className={`${newL ? 'swap-in' : 'tile-in'} justify-self-end w300:justify-self-start min-w-[72px] w300:min-w-0 text-right w300:text-left px-[12px] py-1.5 rounded-full ${lead === -1 ? 'bg-peach font-semibold' : ''}`}>{showValue(m, L, a)}</span>
              <span className="tile-in self-center text-center w300:order-first w300:col-span-2 px-[12px] md:px-8 text-[0.8125rem] md:text-sm [overflow-wrap:anywhere] hyphens-auto" style={d(120 + i * 30)}>{m.label}</span>
              <span key={`r${r}`} style={d(120 + i * 30)} className={`${newR ? 'swap-in' : 'tile-in'} justify-self-start w300:justify-self-end min-w-[72px] w300:min-w-0 px-[12px] py-1.5 rounded-full ${lead === 1 ? 'bg-sky font-semibold' : ''}`}>{showValue(m, R, a)}</span>
            </div>
          );
        })}
      </div>
    </Page>
  );
};

export default HeadToHead;
