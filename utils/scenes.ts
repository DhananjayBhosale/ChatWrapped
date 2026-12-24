// The small pastel scenes behind the slides: what is in each one and where it stands.
// Only shapes as path data, so the slide (SVG, components/story/Scene.tsx) and its share image (canvas, utils/card.ts)
// draw the same picture. Every scene uses the slide's own colour, its two other pastels, paper, and ink for faces and lines.
// A scene never sits behind text: it is given the free space above the text (the sky) and below it (the land), and shrinks to fit.

/**
 * a, b: the slide's two other pastels. bg: the slide's own colour, for lines and holes. far: b, quieter, for the ground at the back,
 * so what stands in front of it keeps its outline. sun, rose, leaf: butter, peach and mint for things that are that colour
 * (a sun, a heart, a cactus), or another pastel on a slide in the same colour.
 */
export type Role = 'a' | 'b' | 'bg' | 'far' | 'sun' | 'rose' | 'leaf' | 'paper' | 'ink';
/** A filled path, or a line when it has a width. */
export type Mark = [Role, string, number?];
export interface Piece { w: number; h: number; marks: Mark[] }

export const PAPER = '#fbf7f0', INK = '#2b2a33';
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
/** The colour halfway between two. */
const between = (x: string, y: string) => { const q = rgb(y); return `#${rgb(x).map((v, i) => Math.round((v + q[i]) / 2).toString(16).padStart(2, '0')).join('')}`; };
export const paint = (bg: string, [a, b]: [string, string]): Record<Role, string> => {
  const own = (hex: string, other: string) => (bg.toLowerCase() === hex ? other : hex);
  // Towards paper; on the dark theme towards the dark, where a pale hill would shout.
  return { a, b, bg, far: between(b, rgb(bg)[1] < 100 ? bg : PAPER), sun: own('#f7e3a1', '#f6c9b4'), rose: own('#f6c9b4', b), leaf: own('#bfe3d0', b), paper: PAPER, ink: INK };
};

const n = (v: number) => Math.round(v * 10) / 10;
/** All shapes run clockwise, so shapes that overlap in one path join instead of cutting a hole. */
const dot = (x: number, y: number, r: number) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 1 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 1 ${n(-2 * r)} 0z`;
const box = (x: number, y: number, w: number, h: number, r = 0) =>
  `M${n(x + r)} ${n(y)}h${n(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${n(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}h${n(2 * r - w)}a${r} ${r} 0 0 1 ${-r} ${-r}v${n(2 * r - h)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const spark = (x: number, y: number, r: number) => { const k = r * 0.16; return `M${n(x)} ${n(y - r)}Q${n(x + k)} ${n(y - k)} ${n(x + r)} ${n(y)}Q${n(x + k)} ${n(y + k)} ${n(x)} ${n(y + r)}Q${n(x - k)} ${n(y + k)} ${n(x - r)} ${n(y)}Q${n(x - k)} ${n(y - k)} ${n(x)} ${n(y - r)}z`; };
const star = (x: number, y: number, r: number, inner = 0.5) =>
  `M${Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, k = i % 2 ? r * inner : r; return `${n(x + Math.cos(a) * k)} ${n(y + Math.sin(a) * k)}`; }).join('L')}z`;
/** Lines from a centre outwards. */
const rays = (x: number, y: number, r0: number, r1: number, count: number) =>
  Array.from({ length: count }, (_, i) => { const a = (i / count) * Math.PI * 2; return `M${n(x + Math.cos(a) * r0)} ${n(y + Math.sin(a) * r0)}L${n(x + Math.cos(a) * r1)} ${n(y + Math.sin(a) * r1)}`; }).join('');
const bubble = (x: number, y: number, w: number, h: number, r: number, tail: 'l' | 'r') =>
  box(x, y, w, h, r) + (tail === 'l' ? `M${x} ${n(y + h - r)}h${r}v${r}h${-r}z` : `M${n(x + w - r)} ${n(y + h - r)}h${r}v${r}h${-r}z`);
const three = (x: number, y: number, r: number, gap: number) => dot(x - gap, y, r) + dot(x, y, r) + dot(x + gap, y, r);
/** A round-topped little person that looks out from behind the ground. */
const pal = (x: number, base: number, w: number, h: number, role: Role): Mark[] => {
  const top = base - h, e = top + w * 0.5;
  return [
    [role, `M${x} ${base}V${n(top + w / 2)}A${n(w / 2)} ${n(w / 2)} 0 0 1 ${x + w} ${n(top + w / 2)}V${base}z`],
    ['ink', dot(x + w * 0.35, e, w * 0.055) + dot(x + w * 0.65, e, w * 0.055)],
    ['ink', `M${n(x + w * 0.4)} ${n(e + w * 0.15)}q${n(w * 0.1)} ${n(w * 0.12)} ${n(w * 0.2)} 0`, w * 0.05],
  ];
};
const flame = (x: number, base: number, k: number, role: Role): Mark[] => {
  const p = (px: number, py: number) => `${n(x + px * k)} ${n(base + (py - 150) * k)}`;
  return [
    [role, `M${p(58, 0)}C${p(64, 36)} ${p(105, 56)} ${p(105, 100)}C${p(105, 134)} ${p(82, 150)} ${p(55, 150)}C${p(28, 150)} ${p(5, 134)} ${p(5, 100)}C${p(5, 72)} ${p(24, 60)} ${p(28, 34)}C${p(40, 42)} ${p(44, 52)} ${p(44, 60)}C${p(58, 44)} ${p(62, 20)} ${p(58, 0)}z`],
    ['ink', dot(x + 42 * k, base - 46 * k, 4.5 * k) + dot(x + 68 * k, base - 46 * k, 4.5 * k)],
    ['ink', `M${p(47, 116)}q${n(8 * k)} ${n(9 * k)} ${n(16 * k)} 0`, 4 * k],
  ];
};
const balloon = (x: number, y: number, r: number, role: Role, to: number): Mark[] => [
  ['ink', `M${x} ${n(y + r * 1.3)}Q${n(x + 8)} ${n((y + to) / 2 + 14)} ${x} ${to}`, 1.6],
  [role, `M${x} ${n(y - r)}C${n(x + r * 1.2)} ${n(y - r)} ${n(x + r * 1.2)} ${n(y + r * 0.6)} ${x} ${n(y + r * 1.25)}C${n(x - r * 1.2)} ${n(y + r * 0.6)} ${n(x - r * 1.2)} ${n(y - r)} ${x} ${n(y - r)}zM${n(x - 5)} ${n(y + r * 1.4)}L${x} ${n(y + r * 1.15)}L${n(x + 5)} ${n(y + r * 1.4)}z`],
];
const windows = (x: number, y: number, cols: number, rows: number, skip: number) =>
  Array.from({ length: cols * rows }, (_, i) => ((i * 7 + skip) % 5 < 2 ? '' : box(x + (i % cols) * 16, y + Math.floor(i / cols) * 20, 8, 11, 1))).join('');
const FLAGS: Role[] = ['a', 'paper', 'b', 'a', 'paper', 'b', 'a'];

export const PIECES = {
  sun: { w: 160, h: 160, marks: [['sun', rays(80, 80, 60, 74, 12), 9], ['sun', dot(80, 80, 46)]] },
  moon: { w: 110, h: 110, marks: [['paper', 'M66 6A50 50 0 1 0 104 76A42 42 0 1 1 66 6z'], ['a', spark(88, 28, 13)]] },
  stars: { w: 110, h: 90, marks: [['paper', spark(30, 32, 26)], ['b', spark(82, 62, 20)], ['a', spark(86, 14, 11)], ['a', dot(20, 78, 5)]] },
  cloud: { w: 130, h: 74, marks: [['paper', dot(30, 50, 24) + dot(62, 34, 34) + dot(100, 48, 26) + box(30, 44, 70, 30)]] },
  confetti: { w: 150, h: 100, marks: [
    ['a', dot(20, 24, 11) + 'M112 62l24 10l-20 16z'], ['b', box(56, 10, 20, 20, 5) + dot(74, 82, 8)], ['paper', 'M10 66l22-8l4 24z' + spark(108, 26, 17)], ['ink', dot(46, 54, 4) + dot(140, 40, 4) + dot(94, 60, 3)],
  ] },
  burst: { w: 120, h: 120, marks: [['paper', rays(60, 60, 26, 54, 12), 6], ['b', rays(60, 60, 14, 38, 6), 8], ['ink', dot(60, 60, 6)]] },
  bunting: { w: 360, h: 92, marks: [
    ...FLAGS.map((role, i): Mark => { const x = 26 + i * 46, y = 10 + 34 * Math.sin(((x + 16) / 360) * Math.PI); return [role, `M${n(x)} ${n(y)}h34l-17 42z`]; }),
    ['ink', 'M2 8Q180 78 358 8', 2.4],
  ] },
  balloons: { w: 150, h: 210, marks: [...balloon(40, 74, 34, 'b', 210), ...balloon(112, 92, 30, 'paper', 210), ...balloon(78, 38, 34, 'a', 210)] },
  gift: { w: 150, h: 170, marks: [
    ['paper', bubble(8, 50, 134, 104, 26, 'l') + 'M8 128v42l40-20z'], ['a', box(66, 50, 18, 104) + box(8, 92, 134, 18)],
    ['b', 'M75 50C62 14 26 8 26 30C26 48 54 52 75 50zM75 50C96 52 124 48 124 30C124 8 88 14 75 50z'], ['ink', dot(75, 47, 8)],
  ] },
  bubbles: { w: 270, h: 150, marks: [
    ['b', bubble(0, 84, 118, 66, 22, 'l')], ['paper', bubble(126, 96, 144, 54, 20, 'r')], ['a', bubble(44, 34, 96, 44, 18, 'r')], ['b', bubble(150, 46, 84, 42, 18, 'r')], ['paper', bubble(84, 0, 62, 28, 13, 'l')],
    ['bg', box(20, 106, 76, 7, 3.5) + box(20, 121, 48, 7, 3.5)], ['ink', three(198, 123, 5.5, 18)], ['bg', box(62, 52, 58, 7, 3.5)],
  ] },
  talk: { w: 240, h: 96, marks: [['paper', bubble(0, 0, 112, 58, 24, 'l')], ['b', bubble(128, 34, 112, 58, 24, 'r')], ['ink', three(56, 29, 5.5, 18)], ['ink', three(184, 63, 5.5, 18)]] },
  pair: { w: 190, h: 124, marks: [...pal(0, 124, 86, 100, 'b'), ...pal(104, 124, 86, 124, 'paper')] },
  pals: { w: 290, h: 130, marks: [...pal(0, 130, 66, 88, 'paper'), ...pal(76, 130, 72, 124, 'b'), ...pal(158, 130, 62, 100, 'paper'), ...pal(230, 130, 60, 76, 'b')] },
  pal: { w: 96, h: 120, marks: pal(0, 120, 96, 120, 'b') },
  podium: { w: 250, h: 214, marks: [
    ['b', box(0, 146, 84, 68, 8)], ['b', box(166, 164, 84, 50, 8)], ['paper', box(80, 116, 90, 98, 8)],
    ['a', 'M95 22H80V38C80 54 90 62 104 62M155 22H170V38C170 54 160 62 146 62', 7],
    ['a', 'M93 8H157V44C157 66 144 78 130 80V94H146V108H104V94H120V80C106 78 93 66 93 44z'], ['ink', star(125, 38, 15)],
    ['ink', star(125, 150, 13) + star(42, 172, 9) + star(208, 186, 8)],
  ] },
  flames: { w: 250, h: 160, marks: [...flame(0, 160, 0.66, 'b'), ...flame(166, 160, 0.76, 'b'), ...flame(66, 160, 1.06, 'paper')] },
  cactus: { w: 120, h: 170, marks: [
    ['leaf', 'M60 170V28', 34], ['leaf', 'M60 120H20V80', 22], ['leaf', 'M60 98H100V54', 22],
    ['bg', 'M60 40v14M60 74v14M60 108v14M20 88v10M100 66v10', 3.5], ['paper', dot(60, 10, 9)], ['a', dot(60, 10, 4)],
  ] },
  ghost: { w: 150, h: 176, marks: [
    ['paper', 'M10 176V74A65 65 0 0 1 140 74V176z'], ['ink', dot(54, 72, 8) + dot(96, 72, 8) + 'M64 96a11 14 0 1 1 22 0a11 14 0 1 1 -22 0z'], ['b', dot(36, 92, 9) + dot(114, 92, 9)],
  ] },
  rocket: { w: 110, h: 180, marks: [
    ['b', 'M22 84L0 132V148L26 134zM88 84L110 132V148L84 134z'], ['a', 'M38 134H72L55 180z'], ['paper', 'M55 0C82 26 92 66 88 138H22C18 66 28 26 55 0z'], ['b', dot(55, 66, 17)], ['ink', dot(55, 66, 17), 5], ['ink', dot(50, 65, 2.6) + dot(60, 65, 2.6)],
  ] },
  cup: { w: 160, h: 150, marks: [
    ['paper', 'M52 40q-12-12 0-24M80 40q-12-14 0-30M108 40q-12-12 0-24', 6], ['paper', 'M118 78h16a16 16 0 0 1 0 34h-20', 10],
    ['paper', 'M28 56H124V100C124 130 106 142 76 142C46 142 28 130 28 100z'], ['b', 'M28 56H124V70H28z'], ['ink', dot(62, 96, 5) + dot(90, 96, 5)], ['ink', 'M69 107q7 8 14 0', 4],
  ] },
  heart: { w: 110, h: 100, marks: [['rose', 'M55 98C20 72 2 52 2 30A27 27 0 0 1 55 20A27 27 0 0 1 108 30C108 52 90 72 55 98z'], ['paper', 'M20 32A14 14 0 0 1 32 18', 6]] },
  laugh: { w: 180, h: 180, marks: [
    ['b', dot(90, 90, 90)], ['ink', 'M40 72q16-22 32 0M108 72q16-22 32 0', 8], ['ink', 'M40 98H140A50 50 0 0 1 40 98z'], ['paper', 'M50 98H130V104A6 6 0 0 1 124 110H56A6 6 0 0 1 50 104z'], ['a', dot(90, 136, 11)],
  ] },
  quotes: { w: 130, h: 92, marks: [['b', dot(28, 64, 28) + 'M0 64C0 28 18 8 48 0L54 14C38 22 32 32 32 44zM76 64C76 28 94 8 124 0L130 14C114 22 108 32 108 44z' + dot(104, 64, 28)]] },
  note: { w: 76, h: 90, marks: [['paper', dot(18, 74, 16) + dot(58, 66, 16)], ['paper', 'M30 74V14L70 6V66', 8]] },
  vinyl: { w: 190, h: 190, marks: [['b', dot(95, 95, 95)], ['bg', dot(95, 95, 78) + dot(95, 95, 62), 4], ['paper', dot(95, 95, 40)], ['ink', dot(81, 88, 4.5) + dot(109, 88, 4.5)], ['ink', 'M86 102q9 10 18 0', 4.5]] },
  camera: { w: 190, h: 140, marks: [
    ['b', box(62, 0, 66, 40, 10) + box(20, 12, 28, 20, 6)], ['paper', box(0, 24, 190, 116, 22)], ['a', box(0, 56, 190, 14)], ['b', dot(95, 86, 42)], ['ink', dot(95, 86, 27)], ['paper', dot(86, 76, 7)], ['ink', dot(166, 42, 5)],
  ] },
  bolt: { w: 80, h: 130, marks: [['paper', 'M50 0L6 74H38L26 130L76 52H46z']] },
  sheet: { w: 140, h: 180, marks: [['paper', 'M10 0H96L130 34V180H10z'], ['a', 'M96 0V34H130z'], ['bg', [38, 58, 78, 98, 118, 138].map((y, i) => box(28, y + 6, i % 3 === 2 ? 52 : 84, 7, 3.5)).join('')]] },
  rosette: { w: 120, h: 160, marks: [
    ['a', 'M34 84L16 156L44 142L60 104zM86 84L104 156L76 142L60 104z'], ['b', Array.from({ length: 12 }, (_, i) => dot(60 + Math.cos((i * Math.PI) / 6) * 42, 60 + Math.sin((i * Math.PI) / 6) * 42, 15)).join('') + dot(60, 60, 44)], ['paper', dot(60, 60, 34)], ['ink', star(60, 60, 20)],
  ] },
  shine: { w: 170, h: 164, marks: [['paper', star(85, 88, 84, 0.56)], ['paper', star(85, 88, 80, 0.56), 14], ['ink', dot(68, 84, 6) + dot(102, 84, 6)], ['ink', 'M74 100q11 13 22 0', 5.5], ['b', dot(54, 100, 7) + dot(116, 100, 7)]] },
  city: { w: 320, h: 170, marks: [
    ['b', box(0, 76, 64, 94, 6) + box(196, 40, 60, 130, 6)], ['paper', box(70, 14, 60, 156, 6) + box(262, 88, 58, 82, 6)], ['b', box(136, 96, 54, 74, 6)],
    ['ink', windows(82, 30, 3, 6, 1) + windows(276, 104, 2, 3, 3)], ['paper', windows(12, 92, 3, 3, 2) + windows(208, 58, 3, 5, 0) + windows(150, 112, 2, 2, 4)],
  ] },
  plane: { w: 170, h: 110, marks: [['paper', 'M4 104q16-2 26-14M42 78q8-6 12-14', 4], ['paper', 'M44 40L168 2L128 100L98 68z'], ['b', 'M98 68L168 2L80 60L84 92z']] },
  umbrella: { w: 200, h: 190, marks: [
    ['ink', 'M100 90V190', 6], ['b', 'M4 92A96 88 0 0 1 196 92z'], ['paper', 'M66 92C68 48 84 14 100 4C116 14 132 48 134 92z'], ['ink', dot(100, 4, 4)], ['paper', dot(172, 168, 20)], ['a', 'M172 148a20 20 0 0 1 0 40a34 34 0 0 0 0-40z'],
  ] },
  lens: { w: 150, h: 160, marks: [['ink', 'M96 100L134 146', 16], ['paper', dot(64, 64, 58)], ['b', dot(64, 64, 45)], ['ink', dot(50, 60, 5) + dot(78, 60, 5)], ['ink', 'M56 76q8 9 16 0', 4.5]] },
  ask: { w: 110, h: 160, marks: [['paper', 'M22 46A33 33 0 1 1 72 74C58 82 55 90 55 106', 24], ['paper', dot(55, 142, 15)]] },
} satisfies Record<string, Piece>;
export type PieceName = keyof typeof PIECES;

/** The ground across the bottom edge, 100 by 100, stretched to the width. The footer sits in the front layer. */
export interface Ground { back: string; front: string }
export const GROUNDS = {
  hills: { back: 'M0 100V40C16 6 38 2 60 26C76 42 90 28 100 14V100z', front: 'M0 100V28C20 18 38 34 58 42C76 48 90 42 100 34V100z' },
  dunes: { back: 'M0 100V20C22 30 34 46 54 34C72 22 84 4 100 4V100z', front: 'M0 100V40C16 40 28 20 44 22C62 24 74 44 100 40V100z' },
  waves: { back: 'M0 18C6 4 14 4 20 18S34 32 40 18S54 4 60 18S74 32 80 18S94 4 100 18V100H0z', front: 'M0 36C6 46 14 46 20 36S34 24 40 36S54 46 60 36S74 24 80 36S94 46 100 36V100H0z' },
  puffs: { back: 'M0 34A8 22 0 0 1 16 24A10 24 0 0 1 36 20A9 22 0 0 1 54 22A11 26 0 0 1 76 18A8 20 0 0 1 90 26A8 20 0 0 1 100 24V100H0z', front: 'M0 42A7 16 0 0 1 14 38A10 20 0 0 1 34 36A9 17 0 0 1 52 40A10 20 0 0 1 72 36A8 16 0 0 1 88 40A8 16 0 0 1 100 38V100H0z' },
  peaks: { back: 'M0 100V38L14 12L30 40L50 2L70 38L84 16L100 36V100z', front: 'M0 100V34C20 26 36 44 56 40C76 36 88 30 100 36V100z' },
  flat: { back: 'M0 32H100V100H0z', front: 'M0 40H100V100H0z' },
} satisfies Record<string, Ground>;

/** One piece in a scene. x: where its middle is across the slide, 0 to 1. w: its width on a phone, in px. y: how far down the sky it hangs, 0 to 1. */
export interface Put { p: PieceName; x: number; w: number; y?: number }
export interface SceneSpec { sky: Put[]; land: Put[]; ground: keyof typeof GROUNDS }

export const SCENES = {
  gift: { sky: [{ p: 'confetti', x: 0.2, w: 110, y: 0.5 }, { p: 'stars', x: 0.82, w: 80, y: 0.5 }], land: [{ p: 'gift', x: 0.5, w: 160 }], ground: 'hills' },
  sunrise: { sky: [{ p: 'cloud', x: 0.2, w: 104, y: 0.35 }, { p: 'cloud', x: 0.83, w: 78, y: 0.8 }], land: [{ p: 'sun', x: 0.5, w: 210 }], ground: 'hills' },
  bubbles: { sky: [{ p: 'talk', x: 0.5, w: 230, y: 0.6 }], land: [{ p: 'bubbles', x: 0.5, w: 290 }], ground: 'waves' },
  pair: { sky: [{ p: 'talk', x: 0.5, w: 240, y: 0.7 }], land: [{ p: 'pair', x: 0.5, w: 210 }], ground: 'hills' },
  podium: { sky: [{ p: 'confetti', x: 0.2, w: 118, y: 0.6 }, { p: 'burst', x: 0.8, w: 88, y: 0.3 }], land: [{ p: 'podium', x: 0.5, w: 230 }], ground: 'flat' },
  party: { sky: [{ p: 'burst', x: 0.22, w: 120, y: 0.3 }, { p: 'burst', x: 0.8, w: 88, y: 0.85 }], land: [{ p: 'balloons', x: 0.22, w: 128 }, { p: 'balloons', x: 0.8, w: 104 }], ground: 'hills' },
  flames: { sky: [{ p: 'stars', x: 0.2, w: 96, y: 0.4 }, { p: 'stars', x: 0.8, w: 72, y: 0.8 }], land: [{ p: 'flames', x: 0.5, w: 250 }], ground: 'peaks' },
  meadow: { sky: [{ p: 'cloud', x: 0.18, w: 86, y: 0.4 }, { p: 'sun', x: 0.84, w: 74, y: 0.4 }], land: [{ p: 'pal', x: 0.5, w: 74 }], ground: 'hills' },
  night: { sky: [{ p: 'stars', x: 0.17, w: 84, y: 0.6 }, { p: 'moon', x: 0.83, w: 84, y: 0.5 }], land: [{ p: 'city', x: 0.5, w: 300 }], ground: 'flat' },
  day: { sky: [{ p: 'sun', x: 0.18, w: 96, y: 0.5 }, { p: 'cloud', x: 0.83, w: 92, y: 0.6 }], land: [{ p: 'cup', x: 0.5, w: 120 }], ground: 'dunes' },
  flags: { sky: [{ p: 'bunting', x: 0.5, w: 360, y: 0.3 }], land: [{ p: 'pals', x: 0.5, w: 270 }], ground: 'peaks' },
  desert: { sky: [{ p: 'sun', x: 0.8, w: 116, y: 0.5 }], land: [{ p: 'cactus', x: 0.22, w: 104 }, { p: 'cactus', x: 0.8, w: 66 }], ground: 'dunes' },
  ghost: { sky: [{ p: 'stars', x: 0.2, w: 90, y: 0.7 }, { p: 'moon', x: 0.8, w: 92, y: 0.35 }], land: [{ p: 'ghost', x: 0.5, w: 150 }], ground: 'hills' },
  rocket: { sky: [{ p: 'cloud', x: 0.22, w: 110, y: 0.3 }, { p: 'cloud', x: 0.82, w: 80, y: 0.8 }], land: [{ p: 'rocket', x: 0.5, w: 112 }], ground: 'puffs' },
  chai: { sky: [{ p: 'sun', x: 0.2, w: 124, y: 0.5 }, { p: 'moon', x: 0.8, w: 92, y: 0.5 }], land: [{ p: 'cup', x: 0.5, w: 150 }], ground: 'hills' },
  hearts: { sky: [{ p: 'heart', x: 0.22, w: 92, y: 0.4 }, { p: 'heart', x: 0.8, w: 60, y: 0.8 }], land: [{ p: 'laugh', x: 0.5, w: 180 }], ground: 'waves' },
  laugh: { sky: [{ p: 'stars', x: 0.2, w: 96, y: 0.7 }, { p: 'confetti', x: 0.78, w: 124, y: 0.4 }], land: [{ p: 'laugh', x: 0.5, w: 210 }], ground: 'puffs' },
  quotes: { sky: [{ p: 'quotes', x: 0.22, w: 108, y: 0.5 }, { p: 'talk', x: 0.76, w: 120, y: 0.6 }], land: [{ p: 'pals', x: 0.5, w: 250 }], ground: 'hills' },
  vinyl: { sky: [{ p: 'note', x: 0.24, w: 66, y: 0.7 }, { p: 'note', x: 0.76, w: 88, y: 0.4 }], land: [{ p: 'vinyl', x: 0.5, w: 210 }], ground: 'flat' },
  camera: { sky: [{ p: 'burst', x: 0.22, w: 96, y: 0.6 }, { p: 'stars', x: 0.8, w: 90, y: 0.4 }], land: [{ p: 'camera', x: 0.5, w: 200 }], ground: 'dunes' },
  storm: { sky: [{ p: 'bolt', x: 0.2, w: 76, y: 0.3 }, { p: 'cloud', x: 0.5, w: 110, y: 0.1 }, { p: 'bolt', x: 0.82, w: 54, y: 0.7 }], land: [{ p: 'bubbles', x: 0.5, w: 290 }], ground: 'peaks' },
  essay: { sky: [{ p: 'quotes', x: 0.5, w: 120, y: 0.7 }], land: [{ p: 'sheet', x: 0.5, w: 140 }], ground: 'flat' },
  awards: { sky: [{ p: 'confetti', x: 0.2, w: 120, y: 0.5 }, { p: 'confetti', x: 0.82, w: 96, y: 0.5 }], land: [{ p: 'rosette', x: 0.5, w: 120 }], ground: 'flat' },
  plane: { sky: [{ p: 'cloud', x: 0.2, w: 96, y: 0.2 }, { p: 'plane', x: 0.7, w: 160, y: 0.7 }], land: [{ p: 'pal', x: 0.5, w: 110 }], ground: 'hills' },
  beach: { sky: [{ p: 'sun', x: 0.2, w: 116, y: 0.4 }, { p: 'cloud', x: 0.8, w: 90, y: 0.7 }], land: [{ p: 'umbrella', x: 0.5, w: 200 }], ground: 'waves' },
  office: { sky: [{ p: 'cloud', x: 0.2, w: 100, y: 0.4 }, { p: 'cloud', x: 0.8, w: 74, y: 0.8 }], land: [{ p: 'city', x: 0.5, w: 310 }], ground: 'flat' },
  shine: { sky: [{ p: 'stars', x: 0.2, w: 100, y: 0.5 }, { p: 'burst', x: 0.8, w: 90, y: 0.5 }], land: [{ p: 'shine', x: 0.5, w: 170 }], ground: 'hills' },
  pals: { sky: [{ p: 'bunting', x: 0.5, w: 350, y: 0 }], land: [{ p: 'pals', x: 0.5, w: 290 }], ground: 'hills' },
  finale: { sky: [{ p: 'confetti', x: 0.2, w: 116, y: 0.5 }, { p: 'burst', x: 0.8, w: 84, y: 0.5 }], land: [{ p: 'pals', x: 0.5, w: 280 }], ground: 'hills' },
  search: { sky: [{ p: 'talk', x: 0.5, w: 220, y: 0.5 }], land: [{ p: 'lens', x: 0.5, w: 150 }], ground: 'dunes' },
  quiz: { sky: [{ p: 'ask', x: 0.22, w: 70, y: 0.5 }, { p: 'ask', x: 0.8, w: 52, y: 0.8 }], land: [{ p: 'pals', x: 0.5, w: 290 }], ground: 'waves' },
} satisfies Record<string, SceneSpec>;
export type SceneName = keyof typeof SCENES;

/** How high the pieces stand (behind the front layer), as a part of the ground's height, and the gap left between the scene and the text, in px on a phone. */
export const STAND_PART = 0.54, GAP = 12;
/** Below this much free height a sky or a stand is too small to be worth drawing. */
export const MIN_SKY = 44, MIN_LAND = 44;

/** How big a piece is in a free space `free` px high: its own width, or less when it would not fit. */
export const sizeOf = (put: Put, free: number) => {
  const { w, h } = PIECES[put.p];
  const width = Math.min(put.w, (free * w) / h);
  return { width, height: (width * h) / w };
};
