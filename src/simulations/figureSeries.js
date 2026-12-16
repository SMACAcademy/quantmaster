/**
 * Figure series: pick a shape, how it turns and how a dot moves round the
 * box, and step through the series; the next figure is drawn from the rules
 * (utils/reasoning/figures.js), and the app says when the figure first comes
 * back to how it started, or when a turn cannot be seen at all.
 * Plot kind: figurerow (components/reasoningPlotsFigures.js).
 */

import { cellKey, describeCell, seriesCell, shownTurn } from '../utils/reasoning/figures.js';

const SHAPES = [
  { id: 'arrow', label: 'Arrow', el: { shape: 'arrow' } },
  { id: 'flag', label: 'Flag', el: { shape: 'flag' } },
  { id: 'half', label: 'Half-shaded circle', el: { shape: 'circle', fill: 'half' } },
  { id: 'square', label: 'Plain square', el: { shape: 'square' } }
];
const TURNS = [
  { id: 'none', label: 'No turn', rule: {} },
  { id: '45cw', label: '45° clockwise', rule: { turn: 1 } },
  { id: '90cw', label: '90° clockwise', rule: { turn: 2 } },
  { id: '45acw', label: '45° anticlockwise', rule: { turn: -1 } },
  { id: '90acw', label: '90° anticlockwise', rule: { turn: -2 } },
  { id: 'grow', label: 'Growing: 45°, 90°, 135°, ...', rule: { turn: 1, turnAcc: 1 } }
];
const MOVES = [
  { id: 'stay', label: 'Stays at the top', rule: {} },
  { id: '1cw', label: '1 place clockwise', rule: { move: 1 } },
  { id: '2cw', label: '2 places clockwise', rule: { move: 2 } },
  { id: '3cw', label: '3 places clockwise', rule: { move: 3 } },
  { id: '1acw', label: '1 place anticlockwise', rule: { move: -1 } }
];
const DIR = ['up', 'up-right', 'right', 'down-right', 'down', 'down-left', 'left', 'up-left'];

export const figureStepper = {
  id: 'figure-stepper',
  topicId: 'figure-series',
  title: 'Step through a figure series',
  summary: 'Pick a shape, how it turns and how a dot moves round the box. The series is drawn figure by figure with the next one worked out from the rules, and the app tells you when the figure first comes back to how it started, or when a turn cannot be seen at all.',
  controls: [
    { id: 'shape', label: 'Shape in the centre', type: 'choice', options: SHAPES.map(({ id, label }) => ({ id, label })), default: 'arrow' },
    { id: 'turn', label: 'It turns', type: 'choice', options: TURNS.map(({ id, label }) => ({ id, label })), default: '45cw' },
    { id: 'move', label: 'The dot moves', type: 'choice', options: MOVES.map(({ id, label }) => ({ id, label })), default: '2cw' },
    { id: 'shown', label: 'Problem figures shown', type: 'range', min: 3, max: 6, step: 1, default: 4 }
  ],
  compute(values) {
    const shape = SHAPES.find((s) => s.id === values.shape) || SHAPES[0];
    const turnRule = (TURNS.find((t) => t.id === values.turn) || TURNS[0]).rule;
    const moveRule = (MOVES.find((m) => m.id === values.move) || MOVES[0]).rule;
    const start = [shape.el, { shape: 'dot', pos: 'n', size: 's' }];
    const rules = [turnRule, moveRule];
    const cells = Array.from({ length: 9 }, (_, i) => seriesCell(start, rules, i));
    const n = values.shown;
    const next = cells[n];
    const keys = cells.map(cellKey);
    const back = keys.findIndex((k, i) => i > 0 && k === keys[0]);
    const turnVisible = values.turn !== 'none' && new Set(cells.map((c) => shownTurn(c.parts[0]))).size > 1;
    const turnHidden = values.turn !== 'none' && !turnVisible;
    const fifth = cells[4];
    const nextWords = describeCell(next);
    return {
      numbers: {
        returnsAt: back > 0 ? back : null,
        turnVisible,
        turnHidden,
        shapeAt5: shownTurn(fifth.parts[0]),
        dotAt5: fifth.parts[1].pos,
        nextKey: keys[n]
      },
      readouts: [
        { label: `Figure ${n + 1} (next)`, value: nextWords.charAt(0).toUpperCase() + nextWords.slice(1) },
        { label: 'Back to how it started', value: back > 0 ? `at figure ${back + 1}` : 'not within 9 figures' },
        { label: 'Turn you can see', value: values.turn === 'none' ? 'no turn' : turnVisible ? 'yes' : 'no: the shape looks the same after each turn' },
        { label: 'Shape in figure 5', value: values.shape === 'arrow' ? `points ${DIR[shownTurn(fifth.parts[0]) / 45]}` : `turned ${shownTurn(fifth.parts[0])}° from figure 1` }
      ],
      plot: {
        kind: 'figurerow',
        cells: cells.slice(0, n + 1),
        highlight: n,
        summary: `Figures 1 to ${n + 1}. ${cells.slice(0, n + 1).map((c, i) => `${i + 1}${i === n ? ' (next)' : ''}: ${describeCell(c)}`).join('. ')}.`
      },
      insight: turnHidden
        ? 'This turn is invisible: a square turned 90° looks the same, so a setter would never use it. Turn a shape that shows its direction.'
        : back > 0
          ? `Every rule here repeats, so the whole figure comes back to its start at figure ${back + 1}: a useful check when the series is long.`
          : 'Each element follows its own rule. Find each rule from two neighbouring figures, then check it against the rest.'
    };
  },
  tasks: [
    {
      id: 'full-circle',
      prompt: 'Choose a turn and a move (both real changes) so that figure 5 looks exactly like figure 1.',
      check: (values, n) => n.returnsAt === 4 && values.turn !== 'none' && values.move !== 'stay' && n.turnVisible,
      solution: { shape: 'arrow', turn: '90cw', move: '2cw' }
    },
    {
      id: 'invisible',
      prompt: 'Find a shape and a turn where the turn cannot be seen at all.',
      check: (values, n) => n.turnHidden,
      solution: { shape: 'square', turn: '90cw' }
    },
    {
      id: 'down-bottom',
      prompt: 'Make figure 5 show the arrow pointing down with the dot at the bottom.',
      check: (values, n) => values.shape === 'arrow' && n.shapeAt5 === 180 && n.dotAt5 === 's',
      solution: { shape: 'arrow', turn: '45cw', move: '1cw' }
    }
  ]
};

export const figureSeriesSims = [figureStepper];
