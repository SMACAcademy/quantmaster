/**
 * Fold, punch, open: fold a square sheet step by step, punch a hole (or cut
 * a notch where the folds meet), and open it again one fold at a time; each
 * opening adds the mirror-image twins of the holes, shown in the accent. A
 * second mode shows a figure in a mirror, in water, or in both.
 * Models: utils/reasoning/foldPunch.js and figureImages.js.
 * Plot kinds: punchsteps and mirrorview (components/reasoningPlotsImages.js).
 */

import { cellKey, describeCell, norm, rotateCell } from '../utils/reasoning/figures.js';
import { imageOf } from '../utils/reasoning/figureImages.js';
import { describeHoles, foldShort, unfoldStages } from '../utils/reasoning/foldPunch.js';

/** Fold plans, with three places to punch on the folded paper: near an open edge, near the last fold, and a cut where the folds meet. */
const PLANS = [
  { id: 'l', label: 'Once: left half onto right', folds: ['left'], open: [0.8, 0.3], fold: [0.6, 0.65], cut: [0.5, 0.35] },
  { id: 'd', label: 'Once: along a diagonal', folds: ['diag'], open: [0.2, 0.78], fold: [0.35, 0.52], cut: [0.6, 0.6] },
  { id: 'lt', label: 'Twice: left onto right, then top down', folds: ['left', 'top'], open: [0.82, 0.75], fold: [0.75, 0.6], cut: [0.5, 0.5] },
  { id: 'da', label: 'Twice: along both diagonals', folds: ['diag', 'anti'], open: [0.45, 0.88], fold: [0.3, 0.84], cut: [0.5, 0.5] },
  { id: 'ltd', label: 'Three times: left, top, then a diagonal', folds: ['left', 'top', 'diag'], open: [0.62, 0.88], fold: [0.6, 0.76], cut: [0.5, 0.5] },
  { id: 'dal', label: 'Three times: both diagonals, then left', folds: ['diag', 'anti', 'left'], open: [0.68, 0.88], fold: [0.6, 0.85], cut: [0.5, 0.5] }
];
const SHAPES = [
  { id: 'triangle', label: 'Triangle pointing right', hole: { shape: 'triangle', rot: 90, size: 's' } },
  { id: 'circle', label: 'Circle', hole: { shape: 'circle', size: 's' } }
];
const SPOTS = [
  { id: 'open', label: 'Punch near an open edge' },
  { id: 'fold', label: 'Punch near the last fold' },
  { id: 'cut', label: 'Cut a round notch where the folds meet' }
];
const FIGURES = [
  { id: 'flag', label: 'Flag and dot', parts: [{ shape: 'flag', size: 'l' }, { shape: 'dot', pos: 'ne', size: 's' }] },
  { id: 'arrow', label: 'Arrow, square and circle', parts: [{ shape: 'arrow', rot: 45 }, { shape: 'square', fill: 'full', pos: 'ne', size: 's' }, { shape: 'circle', pos: 'w', size: 's' }] },
  { id: 'busy', label: 'Four parts', parts: [{ shape: 'circle', fill: 'half', rot: 45 }, { shape: 'flag', pos: 'nw', size: 's' }, { shape: 'dot', pos: 'e', size: 's' }, { shape: 'triangle', rot: 90, pos: 's', size: 's' }] }
];
const VIEWS = [
  { id: 'mirror', label: 'Mirror on the right', view: 'mirror-right', rule: 'left and right swap; top and bottom stay' },
  { id: 'water', label: 'Water below', view: 'water', rule: 'top and bottom swap; left and right stay' },
  { id: 'both', label: 'Mirror, then water', view: 'mirror-water', rule: 'both swap: a half turn' }
];
const find = (list, id) => list.find((x) => x.id === id) || list[0];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function paper(values) {
  const plan = find(PLANS, values.folds);
  const n = plan.folds.length;
  const k = Math.min(values.unfold, n);
  const spot = find(SPOTS, values.spot);
  const [x, y] = plan[spot.id];
  const punch = spot.id === 'cut' ? { shape: 'circle', x, y, size: 's' } : { ...find(SHAPES, values.shape).hole, x, y };
  const stages = unfoldStages(plan.folds, [punch]);
  const now = stages[k];
  const final = stages[n];
  const centreHole = now.holes.some((h) => Math.abs(h.x - 0.5) < 1e-6 && Math.abs(h.y - 0.5) < 1e-6);
  const plot = {
    kind: 'punchsteps',
    folds: plan.folds,
    punches: [punch],
    opened: k,
    summary: `The sheet is folded ${n === 1 ? 'once' : `${n} times`} (${plan.folds.map(foldShort).join('; then ')}) and punched through all ${2 ** n} layers. ${k === 0 ? 'Not opened yet' : `${k} of ${n} fold${n > 1 ? 's' : ''} opened`}: ${describeHoles(now.holes)}.`
  };
  return {
    numbers: { layers: 2 ** n, folds: n, opened: k, allOpen: k === n, holesNow: now.holes.length, holesFinal: final.holes.length, added: now.added.length, centreHole },
    readouts: [
      { label: 'Layers punched', value: `${2 ** n} (2${['⁰', '¹', '²', '³'][n]})` },
      { label: 'Folds opened', value: `${k} of ${n}` },
      { label: 'Holes now', value: k ? `${now.holes.length} (${now.added.length} new)` : `${now.holes.length} on the folded paper` },
      { label: 'Holes when fully open', value: String(final.holes.length) }
    ],
    plot,
    insight:
      spot.id === 'cut'
        ? `A cut on a fold opens into one shape: its layers meet along the fold. Fully open, this cut makes ${final.holes.length === 1 ? 'one hole' : `${final.holes.length} holes`}, not ${2 ** n}.`
        : k === 0
          ? 'The last fold is on top, so it opens first. Slide "Folds opened" to see each pair of twins appear.'
          : `Each opening reflects every hole in that fold line: the new twins are mirror images, so a triangle pointing away from the fold has a twin pointing away from it too.`
  };
}

function mirror(values) {
  const fig = find(FIGURES, values.figure);
  const v = find(VIEWS, values.view);
  const cell = { parts: fig.parts.map(norm) };
  const image = imageOf(cell, v.view);
  const halfTurn = cellKey(image) === cellKey(rotateCell(cell, 4));
  const words = describeCell(image);
  return {
    numbers: { halfTurn, view: v.id, imageKey: cellKey(image) },
    readouts: [
      { label: 'Rule', value: cap(v.rule) },
      { label: 'Image', value: cap(words) },
      { label: 'Same as a half turn', value: halfTurn ? 'yes' : 'no' }
    ],
    plot: { kind: 'mirrorview', view: v.view, cell, image, summary: `Figure: ${describeCell(cell)}. ${v.label}: ${words}.` },
    insight: halfTurn
      ? 'Two flips at right angles never give the figure back: together they turn it half a turn.'
      : `Each part moves to its mirrored place and is flipped as well: watch the ${fig.id === 'arrow' ? 'arrow' : 'flag'}.`
  };
}

export const punchUnfold = {
  id: 'punch-unfold',
  topicId: 'figure-images-cutting',
  title: 'Fold, punch, open',
  summary: 'Fold a square sheet once, twice or along its diagonals, punch a hole or cut a notch where the folds meet, then open it one fold at a time and watch each hole gain its mirror-image twin. A second mode shows a figure in a mirror, in water, or in both.',
  controls: [
    { id: 'mode', label: 'Show', type: 'choice', options: [{ id: 'paper', label: 'Fold, punch, open' }, { id: 'mirror', label: 'Mirror and water images' }], default: 'paper' },
    { id: 'folds', label: 'Folds', type: 'choice', options: PLANS.map(({ id, label }) => ({ id, label })), default: 'l', showWhen: { mode: 'paper' } },
    { id: 'spot', label: 'On the folded paper', type: 'choice', options: SPOTS, default: 'open', showWhen: { mode: 'paper' } },
    { id: 'shape', label: 'Punch shape', type: 'choice', options: SHAPES.map(({ id, label }) => ({ id, label })), default: 'triangle', showWhen: { mode: 'paper' } },
    { id: 'unfold', label: 'Folds opened', type: 'range', min: 0, max: 3, step: 1, default: 0, showWhen: { mode: 'paper' } },
    { id: 'figure', label: 'Figure', type: 'choice', options: FIGURES.map(({ id, label }) => ({ id, label })), default: 'flag', showWhen: { mode: 'mirror' } },
    { id: 'view', label: 'Seen in', type: 'choice', options: VIEWS.map(({ id, label }) => ({ id, label })), default: 'mirror', showWhen: { mode: 'mirror' } }
  ],
  compute(values) {
    return values.mode === 'mirror' ? mirror(values) : paper(values);
  },
  tasks: [
    {
      id: 'eight-holes',
      prompt: 'Fold the sheet so that a single punch makes 8 holes, then open it all the way.',
      check: (values, n) => values.mode === 'paper' && n.allOpen && n.holesNow === 8,
      solution: { mode: 'paper', folds: 'ltd', spot: 'open', unfold: 3 }
    },
    {
      id: 'centre-hole',
      prompt: 'Make one cut that opens into a single hole in the very middle of the sheet.',
      check: (values, n) => values.mode === 'paper' && n.allOpen && n.holesNow === 1 && n.centreHole,
      solution: { mode: 'paper', folds: 'lt', spot: 'cut', unfold: 2 }
    },
    {
      id: 'half-turn',
      prompt: 'Find the view that shows the figure turned half a turn.',
      check: (values, n) => values.mode === 'mirror' && n.halfTurn === true,
      solution: { mode: 'mirror', view: 'both' }
    }
  ]
};

export const figureImagesSims = [punchUnfold];
