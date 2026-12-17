/**
 * Counting figures: pick a figure and what to count, then step through the
 * shapes one at a time, smallest first. Each shape is lit as it is counted,
 * and the running count is kept by size (how many of the smallest regions the
 * shape covers), the way to count without missing or repeating one.
 * Every shape comes from utils/reasoning/lineFigures.js, by enumeration.
 * Plot kind: linecount (components/reasoningPlotsLineFigures.js).
 */

import { countShapes, fanFigure, fanTriangles, gridFigure, gridRectangles, gridSquares, polygon } from '../utils/reasoning/lineFigures.js';

const SQUARE = polygon([0, 0], [8, 0], [8, 8], [0, 8]);
const DIAGONALS = [[0, 0, 8, 8], [8, 0, 0, 8]];
const MIDLINES = [[4, 0, 4, 8], [0, 4, 8, 4]];
const R = 10;
const PENT = [0, 1, 2, 3, 4].map((k) => [Number((12 + R * Math.sin((2 * Math.PI * k) / 5)).toFixed(3)), Number((11 - R * Math.cos((2 * Math.PI * k) / 5)).toFixed(3))]);

const FIGURES = [
  { id: 'fan-2', label: 'Triangle, 2 lines from the top', lines: fanFigure([8, 16]), fan: [2, 0] },
  { id: 'fan-3', label: 'Triangle, 3 lines from the top', lines: fanFigure([6, 12, 18]), fan: [3, 0] },
  { id: 'fan-3-cross', label: 'Triangle, 3 lines from the top, 1 across', lines: fanFigure([6, 12, 18], [6]), fan: [3, 1] },
  { id: 'sq-diag', label: 'Square with both diagonals', lines: [...SQUARE, ...DIAGONALS] },
  { id: 'sq-diag-mid', label: 'Square with diagonals and midlines', lines: [...SQUARE, ...DIAGONALS, ...MIDLINES] },
  { id: 'sq-full', label: 'The same, with the inner diamond', lines: [...SQUARE, ...DIAGONALS, ...MIDLINES, ...polygon([4, 0], [8, 4], [4, 8], [0, 4])] },
  { id: 'grid-3x3', label: '3 by 3 grid', lines: gridFigure(3, 3, 2), grid: [3, 3] },
  { id: 'grid-2x3', label: '2 by 3 grid', lines: gridFigure(2, 3, 2), grid: [2, 3] },
  { id: 'star', label: 'Five-pointed star in a pentagon', lines: [...[0, 1, 2, 3, 4].map((k) => [...PENT[k], ...PENT[(k + 2) % 5]]), ...polygon(...PENT)] }
];
const KINDS = [
  { id: 'triangles', label: 'Triangles', one: 'triangle' },
  { id: 'squares', label: 'Squares', one: 'square' },
  { id: 'rectangles', label: 'Rectangles (squares too)', one: 'rectangle' }
];

const pieceWords = (k) => `${k} piece${k === 1 ? '' : 's'}`;
const groupsText = (bySize) =>
  Object.entries(bySize)
    .sort((a, b) => a[0] - b[0])
    .map(([k, n]) => `${pieceWords(Number(k))}: ${n}`)
    .join(', ');

/** The formula that gives the total at once, where one applies. */
function formulaFor(figure, kind, total) {
  if (figure.fan && kind === 'triangles') {
    const [k, m] = figure.fan;
    return `${m + 1} × (${k + 1} × ${k + 2})/2 = ${fanTriangles(k, m)}`;
  }
  if (figure.grid && kind === 'rectangles') {
    const [m, n] = figure.grid;
    return `C(${m + 1}, 2) × C(${n + 1}, 2) = ${gridRectangles(m, n)}`;
  }
  if (figure.grid && kind === 'squares') {
    const [m, n] = figure.grid;
    const terms = [];
    for (let k = 1; k <= Math.min(m, n); k++) terms.push(`${m - k + 1}×${n - k + 1}`);
    return `${terms.join(' + ')} = ${gridSquares(m, n)}`;
  }
  return total ? 'no formula: count size by size' : 'nothing to count';
}

export const countingSteps = {
  id: 'counting-steps',
  topicId: 'counting-figures',
  title: 'Count the shapes one by one',
  summary: 'Pick a figure and whether to count triangles, squares or rectangles, then step through them, smallest first. Each shape lights up as it is counted, and the running count is kept size by size, with the formula to check it where there is one.',
  controls: [
    { id: 'figure', label: 'Figure', type: 'choice', options: FIGURES.map(({ id, label }) => ({ id, label })), default: 'fan-2' },
    { id: 'kind', label: 'Count', type: 'choice', options: KINDS.map(({ id, label }) => ({ id, label })), default: 'triangles' },
    { id: 'step', label: 'Shape number', type: 'range', min: 1, max: 60, step: 1, default: 1 }
  ],
  compute(values) {
    const figure = FIGURES.find((f) => f.id === values.figure) || FIGURES[0];
    const kind = KINDS.find((k) => k.id === values.kind) || KINDS[0];
    const { total, bySize, shapes } = countShapes(figure.lines, kind.id);
    const shown = Math.min(values.step, total);
    const current = shown ? shapes[shown - 1] : null;
    const soFar = {};
    for (const s of shapes.slice(0, shown)) soFar[s.pieces] = (soFar[s.pieces] || 0) + 1;
    const firstOfSize = Boolean(current) && (shown === 1 || shapes[shown - 2].pieces !== current.pieces);
    const done = total > 0 && shown === total;
    const corners = current ? current.pts.map(([x, y]) => `(${+x.toFixed(1)}, ${+y.toFixed(1)})`).join(', ') : '';
    return {
      numbers: { total, shown, pieces: current ? current.pieces : 0, firstOfSize, sizes: Object.keys(bySize).length },
      readouts: [
        { label: `${kind.label.split(' ')[0]} in the figure`, value: total ? `${total} (${groupsText(bySize)})` : `none: this figure has no ${kind.id}` },
        { label: 'Lit now', value: current ? `${kind.one} ${shown} of ${total}, made of ${pieceWords(current.pieces)}` : '—' },
        { label: 'Counted so far, by size', value: shown ? groupsText(soFar) : '—' },
        { label: 'Formula check', value: formulaFor(figure, kind.id, total) }
      ],
      plot: {
        kind: 'linecount',
        lines: figure.lines,
        shape: current ? current.pts : null,
        summary: current
          ? `${figure.label}, with ${kind.one} ${shown} of ${total} filled in: corners at ${corners} in grid units, made of ${pieceWords(current.pieces)}.`
          : `${figure.label}. It has no ${kind.id}.`
      },
      insight: !total
        ? `This figure has no ${kind.id}: a check worth making before counting.`
        : done
          ? `All ${total} counted: ${groupsText(bySize)}. Adding the sizes up is how you know none was missed.`
          : firstOfSize && shown > 1
            ? `A new size starts here: ${kind.id} made of ${pieceWords(current.pieces)}. Finish one size before the next.`
            : 'Smallest first, then shapes made of 2 pieces, 3 pieces and so on: each size is a short, separate count.'
    };
  },
  tasks: [
    {
      id: 'all-eight',
      prompt: 'Count every triangle in the square with both diagonals: step on until the last one is lit.',
      check: (values, n) => values.figure === 'sq-diag' && values.kind === 'triangles' && n.total > 0 && n.shown === n.total,
      solution: { figure: 'sq-diag', kind: 'triangles', step: 8 }
    },
    {
      id: 'first-four',
      prompt: 'In the 3 by 3 grid, step to the first square made of 4 small squares.',
      check: (values, n) => values.figure === 'grid-3x3' && values.kind === 'squares' && n.pieces === 4 && n.firstOfSize,
      solution: { figure: 'grid-3x3', kind: 'squares', step: 10 }
    },
    {
      id: 'twenty',
      prompt: 'Find a figure with exactly 20 shapes of one kind to count, and check the total against its formula.',
      check: (values, n) => n.total === 20,
      solution: { figure: 'fan-3-cross', kind: 'triangles' }
    }
  ]
};

export const countingFiguresSims = [countingSteps];
