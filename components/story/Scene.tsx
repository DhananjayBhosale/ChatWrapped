import React, { createContext, useContext } from 'react';
import { GROUNDS, PIECES, SCENES, paint, type Mark, type Put, type Role, type SceneName, type SceneSpec } from '../../utils/scenes';

export interface SceneLook { name: SceneName; bg: string; shapes: [string, string] }
/** The scene of the slide (or page) being drawn. Body (bits.tsx) puts its two halves in the free space above and below the text. */
export const SceneContext = createContext<SceneLook | null>(null);

const Marks: React.FC<{ marks: Mark[]; ink: Record<Role, string> }> = ({ marks, ink }) => (
  <>{marks.map(([role, d, line], i) => line
    ? <path key={i} d={d} fill="none" stroke={ink[role]} strokeWidth={line} strokeLinecap="round" strokeLinejoin="round" />
    : <path key={i} d={d} fill={ink[role]} />)}</>
);

/** One piece. Its place is on the outer element, so the inner one is free to move. Sizes: see .scene-p in styles/scene.css. */
const Thing: React.FC<{ put: Put; ink: Record<Role, string>; at: number }> = ({ put, ink, at }) => {
  const { w, h, marks } = PIECES[put.p];
  const side = put.x < 0.35 ? 'scene-side is-l' : put.x > 0.65 ? 'scene-side is-r' : '';
  return (
    <div className={`scene-p ${side}`} style={{ ['--x' as string]: put.x, ['--w' as string]: put.w, ['--ar' as string]: +(w / h).toFixed(3), ['--y' as string]: put.y ?? 0.5 }}>
      <svg viewBox={`0 0 ${w} ${h}`} className="scene-in block w-full h-auto overflow-visible" style={{ ['--d' as string]: `${at}ms` }}><Marks marks={marks} ink={ink} /></svg>
    </div>
  );
};

/** Half a scene, filling its parent: the sky hangs in it, the land stands on its bottom edge. Decoration only. */
export const SceneArt: React.FC<SceneLook & { part: 'sky' | 'land'; className?: string }> = ({ name, bg, shapes, part, className = '' }) => {
  const s: SceneSpec = SCENES[name], ink = paint(bg, shapes), g = GROUNDS[s.ground];
  const layer = (d: string, fill: string, at: number) => (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="scene-ground" style={{ ['--d' as string]: `${at}ms` }}><path d={d} fill={fill} /></svg>
  );
  return (
    <div className={`scene scene-${part} ${className}`} aria-hidden="true">
      {part === 'sky'
        ? s.sky.map((put, i) => <Thing key={i} put={put} ink={ink} at={120 + i * 110} />)
        : <>{layer(g.back, ink.far, 0)}{s.land.map((put, i) => <Thing key={i} put={put} ink={ink} at={220 + i * 110} />)}{layer(g.front, ink.a, 60)}</>}
    </div>
  );
};

/** The free space above or below a slide's text, with the scene in it. It takes what the text leaves over, so the two never meet. */
export const SceneSlot: React.FC<{ part: 'sky' | 'land'; className?: string }> = ({ part, className = 'min-h-0' }) => {
  const look = useContext(SceneContext);
  return <div className={`relative flex-1 ${className}`}>{look && <SceneArt {...look} part={part} className="scene-bleed" />}</div>;
};
