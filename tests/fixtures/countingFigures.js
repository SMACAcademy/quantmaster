/**
 * The hand-written counting-figures questions in structured form (see
 * tests/counting-figures.test.js). The stored figure must be exactly the one
 * built here, and the test counts it again with the engine
 * (utils/reasoning/lineFigures.js).
 *
 *   count     `what` to count in `lines`: triangles, squares, rectangles or
 *             lines. Options in stored order, each one of
 *               { answer: true }     the engine's count
 *               { only: [sizes] }    only the shapes of those sizes (pieces)
 *               { skip: [sizes] }    every shape except those sizes
 *               { edges: true }      the short pieces between crossings, taken for lines
 *               { value: n }         a named slip with the number it gives
 *             and every wrong option has a `why`.
 *   embedded  `target` hides in exactly one of the four answer figures
 *             (`choices`), the same way up and the same size. A wrong figure
 *             may hide it changed (`has`: { turn, reflect, scale }); the test
 *             checks that it does.
 */

import { countEdges, countLines, countShapes, fanFigure, gridFigure, place, polygon } from '../../src/utils/reasoning/lineFigures.js';

const frame = (n) => polygon([0, 0], [n, 0], [n, n], [0, n]);
const SQUARE8 = polygon([0, 0], [8, 0], [8, 8], [0, 8]);
const DIAGONALS8 = [[0, 0, 8, 8], [8, 0, 0, 8]];
const MIDLINES8 = [[4, 0, 4, 8], [0, 4, 8, 4]];
const DIAMOND8 = polygon([4, 0], [8, 4], [4, 8], [0, 4]);
const R = 10;
const PENT = [0, 1, 2, 3, 4].map((k) => [Number((12 + R * Math.sin((2 * Math.PI * k) / 5)).toFixed(3)), Number((11 - R * Math.cos((2 * Math.PI * k) / 5)).toFixed(3))]);
const STAR = [0, 1, 2, 3, 4].map((k) => [...PENT[k], ...PENT[(k + 2) % 5]]);

/** A rows × cols grid of cells w wide and h tall. */
function strips(rows, cols, w, h) {
  const lines = [];
  for (let r = 0; r <= rows; r++) lines.push([0, r * h, cols * w, r * h]);
  for (let c = 0; c <= cols; c++) lines.push([c * w, 0, c * w, rows * h]);
  return lines;
}

/* Targets for the embedded figures. */
const RIGHT = polygon([0, 0], [0, 3], [3, 3]);
const FLAG = [[0, 0, 0, 4], [0, 0, 2, 1], [2, 1, 0, 2]];
const SLASHED = [...polygon([0, 0], [3, 0], [3, 3], [0, 3]), [0, 0, 3, 3]];
const TRAPEZIUM = polygon([0, 0], [2, 0], [3, 2], [0, 2]);
const WEDGE = [[0, 0, 4, 0], [0, 0, 0, 2], [0, 2, 4, 0], [2, 0, 2, 1]];
const ENVELOPE = [...polygon([0, 0], [4, 0], [4, 2], [0, 2]), [0, 0, 2, 2], [4, 0, 2, 2]];

export const questions = [
  /* ---------------- easy ---------------- */
  {
    id: 'counting-figures-q-001', kind: 'count', what: 'triangles',
    lines: fanFigure([8, 16]),
    labels: { A: [12, 0], B: [0, 12], D: [8, 12], E: [16, 12], C: [24, 12] },
    options: [
      { only: [1], why: 'counts only the three smallest triangles' },
      { skip: [3], why: 'misses the whole triangle ABC' },
      { answer: true },
      { skip: [2], why: 'misses the two triangles made of two pieces, ABE and ADC' }
    ]
  },
  {
    id: 'counting-figures-q-002', kind: 'count', what: 'triangles',
    lines: [...SQUARE8, ...DIAGONALS8],
    options: [
      { only: [1], why: 'counts only the four small triangles round the centre' },
      { answer: true },
      { value: 6, why: 'counts the halves made by one diagonal only' },
      { value: 12, why: 'counts each half-square twice' }
    ]
  },
  {
    id: 'counting-figures-q-003', kind: 'count', what: 'squares',
    lines: gridFigure(3, 3, 2),
    options: [
      { answer: true },
      { only: [1], why: 'counts only the nine small squares' },
      { skip: [9], why: 'misses the whole figure, itself a square' },
      { skip: [4], why: 'misses the four 2 by 2 squares' }
    ]
  },
  {
    id: 'counting-figures-q-004', kind: 'count', what: 'rectangles',
    lines: strips(1, 4, 4, 9),
    options: [
      { only: [1], why: 'counts only the four strips' },
      { only: [1, 2], why: 'stops after rectangles two strips wide' },
      { skip: [4], why: 'misses the whole figure, itself a rectangle' },
      { answer: true }
    ]
  },
  {
    id: 'counting-figures-q-005', kind: 'count', what: 'lines',
    lines: [...polygon([0, 8], [12, 8], [12, 20], [0, 20]), [6, 0, 0, 8], [6, 0, 12, 8], [0, 8, 12, 20], [12, 8, 0, 20]],
    options: [
      { edges: true, why: 'counts the short pieces between crossings, not whole lines' },
      { value: 9, why: 'counts the top of the square twice, once for the roof and once for the square' },
      { answer: true },
      { value: 6, why: 'forgets the two diagonals' }
    ]
  },
  {
    id: 'counting-figures-q-006', kind: 'embedded', target: RIGHT,
    choices: [
      { lines: [...frame(6), ...place(RIGHT, { reflect: 'v', x: 1, y: 2 })], has: { reflect: 'v' }, why: 'hides its mirror image: the right angle is at the bottom right' },
      { lines: [...frame(6), [0, 0, 6, 6]], has: { scale: 2 }, why: 'has the same shape twice as big, and no resizing is allowed' },
      { lines: [...frame(6), [0, 3, 6, 3], [3, 3, 3, 6], [3, 3, 6, 6]], answer: true },
      { lines: [...frame(6), ...place(RIGHT, { turn: 1, x: 2, y: 1 })], has: { turn: 1 }, why: 'hides it turned a quarter turn: the right angle is at the top left' }
    ]
  },
  {
    id: 'counting-figures-q-007', kind: 'embedded', target: FLAG,
    choices: [
      { lines: [...frame(6), ...place(FLAG, { reflect: 'v', x: 2, y: 1 })], has: { reflect: 'v' }, why: 'has the flag flying to the left: a mirror image' },
      { lines: [...frame(6), ...place(FLAG, { turn: 2, x: 2, y: 1 })], has: { turn: 2 }, why: 'has the flag upside down: a half turn' },
      { lines: [...frame(6), ...place(FLAG, { scale: 1.5, x: 0, y: 0 })], has: { scale: 1.5 }, why: 'has a flag half as big again, and no resizing is allowed' },
      { lines: [...frame(6), [0, 3, 6, 3], ...place(FLAG, { x: 1, y: 1 })], answer: true }
    ]
  },
  /* ---------------- medium ---------------- */
  {
    id: 'counting-figures-q-008', kind: 'count', what: 'triangles',
    lines: fanFigure([6, 12, 18], [6]),
    options: [
      { value: 10, why: 'ignores the line across and counts only the triangles standing on the base' },
      { only: [1], why: 'counts only the smallest triangles' },
      { value: 30, why: 'multiplies by 3, as if there were two lines across' },
      { answer: true }
    ]
  },
  {
    id: 'counting-figures-q-009', kind: 'count', what: 'triangles',
    lines: [...SQUARE8, ...DIAGONALS8, ...MIDLINES8],
    options: [
      { only: [1], why: 'counts only the eight smallest triangles' },
      { answer: true },
      { skip: [4], why: 'misses the four half-squares cut off by the diagonals' },
      { value: 20, why: 'counts each quarter of the square as a triangle too' }
    ]
  },
  {
    id: 'counting-figures-q-010', kind: 'count', what: 'squares',
    lines: gridFigure(4, 4, 2),
    options: [
      { only: [1], why: 'counts only the sixteen small squares' },
      { skip: [16], why: 'misses the whole figure' },
      { skip: [9], why: 'misses the four 3 by 3 squares' },
      { answer: true }
    ]
  },
  {
    id: 'counting-figures-q-011', kind: 'count', what: 'rectangles',
    lines: gridFigure(2, 3, 2),
    options: [
      { answer: true },
      { only: [1], why: 'counts only the six small squares' },
      { value: 8, why: 'counts only the squares, but every square is a rectangle and so is every other box' },
      { skip: [6], why: 'misses the whole figure' }
    ]
  },
  {
    id: 'counting-figures-q-012', kind: 'count', what: 'triangles',
    lines: [...polygon([12, 0], [24, 12], [0, 12]), [12, 0, 12, 12], [0, 12, 18, 6]],
    labels: { A: [12, 0], B: [0, 12], C: [24, 12], D: [12, 12], E: [18, 6], O: [12, 8, 'nw'] },
    options: [
      { only: [1], why: 'counts only the smallest triangles' },
      { value: 6, why: 'misses ABE and BEC, the two triangles with BE as a whole side' },
      { answer: true },
      { skip: [4], why: 'misses the whole triangle ABC' }
    ]
  },
  {
    id: 'counting-figures-q-013', kind: 'embedded', target: SLASHED,
    choices: [
      { lines: [...frame(6), [3, 0, 3, 6], [0, 3, 6, 3], [3, 3, 6, 6], [6, 0, 3, 3]], answer: true },
      { lines: [...frame(6), [3, 0, 3, 6], [0, 3, 6, 3], [3, 0, 0, 3], [6, 0, 3, 3], [3, 3, 0, 6]], has: { turn: 1 }, why: 'has the square, but every diagonal in it runs the other way: the figure turned' },
      { lines: [...frame(6), [0, 0, 6, 6], [6, 0, 0, 6]], has: { scale: 2 }, why: 'has a square with a diagonal twice as big' },
      { lines: [...frame(6), [3, 0, 3, 6], [0, 0, 3, 3], [3, 3, 6, 6]], why: 'has the slanting line, but no line closes the small square under it' }
    ]
  },
  {
    id: 'counting-figures-q-014', kind: 'embedded', target: TRAPEZIUM,
    choices: [
      { lines: [...frame(6), ...place(TRAPEZIUM, { reflect: 'h', x: 0, y: 4 }), [3, 0, 3, 4]], has: { reflect: 'h' }, why: 'has it mirrored top to bottom: the slanting side leans the other way' },
      { lines: [...frame(6), ...place(TRAPEZIUM, { turn: 2, x: 3, y: 2 }), [0, 2, 3, 2]], has: { turn: 2 }, why: 'has it turned upside down' },
      { lines: [...frame(6), [0, 2, 6, 2], [2, 0, 3, 2], [3, 2, 3, 6], [3, 2, 6, 6]], answer: true },
      { lines: [...frame(6), [0, 3, 6, 3], [3, 0, 4.5, 3], [0, 3, 3, 6]], has: { scale: 1.5 }, why: 'has the same shape half as big again' }
    ]
  },
  /* ---------------- complex ---------------- */
  {
    id: 'counting-figures-q-015', kind: 'count', what: 'triangles',
    lines: [...STAR, ...polygon(...PENT)],
    options: [
      { answer: true },
      { value: 10, why: 'counts only the star\'s own ten triangles and forgets the pentagon round it' },
      { skip: [5], why: 'misses the five largest triangles, each a side of the pentagon with the star point opposite it' },
      { only: [1, 2], why: 'stops after triangles of two pieces' }
    ]
  },
  {
    id: 'counting-figures-q-016', kind: 'count', what: 'triangles',
    lines: fanFigure([5, 10, 14, 19], [4, 8]),
    options: [
      { value: 15, why: 'ignores the two lines across' },
      { value: 30, why: 'multiplies by 2, forgetting that the base is itself one of the lines across' },
      { value: 63, why: 'treats the two sides as two more lines from the top: (6 × 7)/2 = 21, times 3' },
      { answer: true }
    ]
  },
  {
    id: 'counting-figures-q-017', kind: 'count', what: 'squares',
    lines: [...SQUARE8, ...DIAGONALS8, ...MIDLINES8, ...DIAMOND8],
    options: [
      { value: 5, why: 'counts only the upright squares and misses all the tilted ones' },
      { answer: true },
      { skip: [2], why: 'finds the tilted middle square but not the four small tilted squares inside it' },
      { skip: [16], why: 'misses the whole figure' }
    ]
  },
  {
    id: 'counting-figures-q-018', kind: 'count', what: 'triangles',
    lines: [...SQUARE8, ...DIAGONALS8, ...MIDLINES8, ...DIAMOND8],
    options: [
      { only: [1], why: 'counts only the sixteen smallest triangles' },
      { only: [1, 2], why: 'stops after triangles of two pieces' },
      { skip: [8], why: 'misses the four half-squares cut off by the diagonals' },
      { answer: true }
    ]
  },
  {
    id: 'counting-figures-q-019', kind: 'count', what: 'rectangles',
    lines: gridFigure(3, 4, 2),
    options: [
      { value: 20, why: 'counts only the squares' },
      { value: 18, why: 'chooses 2 of the 3 rows and 2 of the 4 columns of boxes, not 2 of the 4 and 5 lines' },
      { answer: true },
      { only: [1], why: 'counts only the twelve small squares' }
    ]
  },
  {
    id: 'counting-figures-q-020', kind: 'embedded', target: WEDGE,
    choices: [
      { lines: [...frame(8), [0, 4, 8, 4], [4, 0, 4, 8], ...place(WEDGE, { reflect: 'v', x: 4, y: 4 }), [0, 0, 4, 4]], has: { reflect: 'v' }, why: 'hides its mirror image: the long side slopes down to the left' },
      { lines: [...frame(8), [0, 4, 8, 4], [4, 0, 4, 8], [0, 2, 4, 0], [2, 0, 2, 1], [4, 6, 8, 4], [4, 4, 8, 8]], answer: true },
      { lines: [...frame(8), [0, 4, 8, 4], [4, 0, 4, 8], [4, 6, 8, 4], [0, 2, 4, 0], [6, 4, 8, 8]], why: 'has the slanting triangle but not the short line inside it' },
      { lines: [...frame(8), [0, 4, 8, 4], [4, 0, 4, 8], ...place(WEDGE, { turn: 2, x: 4, y: 0 }), [0, 4, 4, 8]], has: { turn: 2 }, why: 'hides it turned upside down' }
    ]
  },
  {
    id: 'counting-figures-q-021', kind: 'embedded', target: ENVELOPE,
    choices: [
      { lines: [...frame(8), [0, 4, 8, 4], ...place(ENVELOPE, { turn: 2, x: 2, y: 4 }), [4, 0, 4, 4]], has: { turn: 2 }, why: 'has the envelope upside down: its point is at the top' },
      { lines: [...frame(8), [0, 3, 8, 3], ...place(ENVELOPE, { scale: 1.5, x: 1, y: 3 })], has: { scale: 1.5 }, why: 'has an envelope half as big again' },
      { lines: [...frame(8), [0, 2, 8, 2], [4, 0, 4, 8], ...place(ENVELOPE, { turn: 1, x: 5, y: 2 })], has: { turn: 1 }, why: 'has the envelope turned a quarter turn, standing on its end' },
      { lines: [...frame(8), [0, 4, 8, 4], [0, 6, 8, 6], [2, 4, 2, 8], [6, 4, 6, 6], [2, 4, 4, 6], [6, 4, 4, 6], [4, 0, 4, 4]], answer: true }
    ]
  }
];

/** The number a count option shows, worked out from the figure. */
export function optionValue(spec, option) {
  if (spec.what === 'lines') {
    const total = countLines(spec.lines);
    return option.answer ? total : option.edges ? countEdges(spec.lines) : option.value;
  }
  const { total, bySize } = countShapes(spec.lines, spec.what);
  const sum = (sizes) => sizes.reduce((s, k) => s + (bySize[k] || 0), 0);
  if (option.answer) return total;
  if (option.only) return sum(option.only);
  if (option.skip) return total - sum(option.skip);
  return option.value;
}
