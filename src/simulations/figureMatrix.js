/**
 * Figure matrix: choose how the shape, the shading and the number of dots
 * vary over a 3 × 3 matrix (along the rows, down the columns, once in every
 * row and column, or not at all), hide a cell, and see each candidate figure
 * marked right or wrong with the rule it breaks.
 * Plot kind: figuregrid (components/reasoningPlotsFigures.js).
 */

import { cellKey, describeCell } from '../utils/reasoning/figures.js';

const MODES = [
  { id: 'same', label: 'Stays the same' },
  { id: 'rows', label: 'Changes along each row' },
  { id: 'cols', label: 'Changes down each column' },
  { id: 'three', label: 'Once in every row and column' }
];
const FEATURES = [
  { id: 'shape', label: 'Shape', values: ['circle', 'square', 'triangle'], words: ['a circle', 'a square', 'a triangle'], shift: 1, default: 'three' },
  { id: 'fill', label: 'Shading', values: ['none', 'hatch', 'full'], words: ['a white shape', 'a striped shape', 'a black shape'], shift: 2, default: 'same' },
  { id: 'dots', label: 'Dots', values: [1, 2, 3], words: ['one dot', 'two dots', 'three dots'], shift: 2, default: 'same' }
];
const LABELS = ['(a)', '(b)', '(c)', '(d)'];

/** Index of the value a feature takes in row r, column c. */
function valueAt(mode, shift, r, c) {
  if (mode === 'rows') return c;
  if (mode === 'cols') return r;
  if (mode === 'three') return (c + shift * r) % 3;
  return 0;
}

function cellFrom(idx) {
  return {
    parts: [
      { shape: FEATURES[0].values[idx[0]], fill: FEATURES[1].values[idx[1]] },
      { shape: 'dot', pos: 's', size: 's', count: FEATURES[2].values[idx[2]] }
    ]
  };
}

/** Why the value with index `wrong` cannot go in row r, column c. */
function reason(feature, mode, r, c, wrong) {
  const word = feature.words[wrong];
  if (mode === 'same') return `every figure has ${feature.words[0]}, not ${word}`;
  if (mode === 'rows') return `column ${c + 1} always has ${feature.words[c]}, not ${word}`;
  if (mode === 'cols') return `row ${r + 1} always has ${feature.words[r]}, not ${word}`;
  return `row ${r + 1} already has ${word}`;
}

export const matrixBuilder = {
  id: 'matrix-builder',
  topicId: 'figure-matrix',
  title: 'Build a figure matrix',
  summary: 'Choose how the shape, the shading and the number of dots change over a 3 × 3 matrix, hide one cell, and see which candidate fits it. Each wrong candidate is marked with the rule it breaks.',
  controls: [
    ...FEATURES.map((f) => ({ id: f.id, label: f.label, type: 'choice', options: MODES, default: f.default })),
    { id: 'hidden', label: 'Hidden cell (1 to 9, row by row)', type: 'range', min: 1, max: 9, step: 1, default: 9 }
  ],
  compute(values) {
    const modes = FEATURES.map((f) => (MODES.some((m) => m.id === values[f.id]) ? values[f.id] : f.default));
    const index = (r, c) => FEATURES.map((f, k) => valueAt(modes[k], f.shift, r, c));
    const cells = Array.from({ length: 9 }, (_, i) => cellFrom(index(Math.floor(i / 3), i % 3)));
    const hidden = Math.min(9, Math.max(1, Math.round(values.hidden))) - 1;
    const r = Math.floor(hidden / 3);
    const c = hidden % 3;
    const right = index(r, c);
    const wrongs = FEATURES.map((f, k) => {
      const idx = [...right];
      idx[k] = (right[k] + 1) % 3;
      return { cell: cellFrom(idx), right: false, reason: `is wrong: ${reason(f, modes[k], r, c, idx[k])}.` };
    });
    const rules = FEATURES.map((f, k) => `${f.label.toLowerCase()}: ${MODES.find((m) => m.id === modes[k]).label.toLowerCase()}`);
    const answer = { cell: cells[hidden], right: true, reason: `is right: it fits every rule (${rules.join('; ')}).` };
    const at = hidden % 4;
    const candidates = [...wrongs.slice(0, at), answer, ...wrongs.slice(at)].map((cand, i) => ({ ...cand, label: LABELS[i] }));
    const distinct = new Set(cells.map(cellKey)).size;
    const threes = modes.filter((m) => m === 'three').length;
    const words = describeCell(cells[hidden]);
    return {
      numbers: { distinct, threes, hidden: hidden + 1, answerAt: at, shapeMode: modes[0], fillMode: modes[1], dotsMode: modes[2] },
      readouts: [
        { label: `Hidden cell (row ${r + 1}, column ${c + 1})`, value: words.charAt(0).toUpperCase() + words.slice(1) },
        { label: 'Right candidate', value: LABELS[at] },
        { label: 'Different figures in the matrix', value: `${distinct} of 9` }
      ],
      plot: {
        kind: 'figuregrid',
        cells,
        hidden,
        candidates,
        summary: `A 3 by 3 matrix. ${cells.map((cell, i) => `Row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}: ${i === hidden ? 'hidden' : describeCell(cell)}`).join('. ')}. Candidates: ${candidates.map((cand) => `${cand.label}: ${describeCell(cand.cell)}, ${cand.right ? 'right' : 'wrong'}`).join('. ')}.`
      },
      insight: distinct === 1
        ? 'Nothing changes, so every cell is the same and the question would be trivial. Give at least one feature a rule.'
        : threes > 0
          ? 'With "once in every row and column" the hidden cell takes whatever its row has not used yet; the column gives the same answer, so use it as a check.'
          : 'Each feature here depends on the row or the column only: read it from the cells in line with the hidden one.'
    };
  },
  tasks: [
    {
      id: 'all-different',
      prompt: 'Make a matrix in which no two of the nine figures look the same.',
      check: (values, n) => n.distinct === 9,
      solution: { shape: 'rows', fill: 'cols', dots: 'same' }
    },
    {
      id: 'two-threes',
      prompt: 'Give two features the rule "once in every row and column", then hide the centre cell.',
      check: (values, n) => n.threes >= 2 && n.hidden === 5,
      solution: { shape: 'three', fill: 'three', hidden: 5 }
    },
    {
      id: 'column-dots',
      prompt: 'Make the number of dots change down each column, then hide a cell in the top row.',
      check: (values, n) => n.dotsMode === 'cols' && n.hidden <= 3,
      solution: { dots: 'cols', hidden: 2 }
    }
  ]
};

export const figureMatrixSims = [matrixBuilder];
