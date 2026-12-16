/**
 * The hand-written figure-matrix questions in structured form (see
 * tests/figure-matrix.test.js). Each spec builds the question's figure with
 * buildQuestionFigure (utils/reasoning/figures.js); the test checks that the
 * stored figure is exactly that, that the solver finds one answer from the
 * pictures alone, and that it is the keyed option.
 *
 *   matrix  rule 'latin': every cell is `base` with each feature set to
 *             values[(column + shift × row) mod 3] (byCol: rows and columns
 *             swap roles); attr 'turn' turns the element by that many 45° steps
 *           rule 'rows' / 'cols': each row (column) starts with `first[k]`
 *             and the transform T carries each figure to the next
 *           rule 'xor' / 'union': the third figure of each row (or column,
 *             byCols) is the first two superimposed, common parts cancelling
 *             (xor) or all kept (union)
 *           `ask` is the hidden cell (default the last)
 *   pattern a square pattern with a `symmetry` (mirrorLeftRight,
 *           mirrorTopBottom, bothMirrors, quarterTurn, halfTurn) built from
 *           the quarters in `quads`; the quarter `missing` is asked
 * Options: { answer: true }, the answer with one named mistake `edits`, or
 * a copy of quarter (or cell) `copy`, perhaps changed; `why` names the mistake.
 */

const MATRIX = ['which answer figure', 'missing'];
const PATTERN = ['which answer figure', 'completes the pattern'];

export const questions = [
  /* ---------------- easy ---------------- */
  {
    id: 'figure-matrix-q-001', kind: 'matrix', texts: MATRIX, rule: 'latin',
    base: [{ shape: 'circle', size: 'l' }], features: [{ el: 0, attr: 'shape', values: ['circle', 'square', 'triangle'], shift: 1 }],
    options: [
      { edits: [{ el: 0, shape: 'circle' }], why: 'row 3 already has a circle' },
      { edits: [{ el: 0, shape: 'triangle' }], why: 'row 3 already has a triangle' },
      { answer: true },
      { edits: [{ el: 0, fill: 'full' }], why: 'right shape, but nothing in the matrix is shaded' }
    ]
  },
  {
    id: 'figure-matrix-q-002', kind: 'matrix', texts: MATRIX, rule: 'latin',
    base: [{ shape: 'square', size: 'l' }],
    features: [{ el: 0, attr: 'shape', values: ['circle', 'square', 'pentagon'], shift: 0, byCol: true }, { el: 0, attr: 'fill', values: ['none', 'hatch', 'full'], shift: 0 }],
    options: [
      { edits: [{ el: 0, fill: 'hatch' }], why: 'the striped shading belongs to the middle column' },
      { edits: [{ el: 0, shape: 'square' }], why: 'the square belongs to row 2' },
      { edits: [{ el: 0, fill: 'none' }], why: 'white shapes belong to the first column' },
      { answer: true }
    ]
  },
  {
    id: 'figure-matrix-q-003', kind: 'matrix', texts: MATRIX, rule: 'rows', length: 2, T: { rotate: 2 },
    first: [[{ shape: 'flag' }], [{ shape: 'arrow', rot: 315 }]],
    options: [
      { answer: true },
      { edits: [{ el: 0, turn: 4 }], why: 'turned the arrow anticlockwise' },
      { copy: 2, why: 'copied the arrow without turning it' },
      { edits: [{ el: 0, turn: 2 }], why: 'turned the arrow half a turn' }
    ]
  },
  {
    id: 'figure-matrix-q-004', kind: 'matrix', texts: MATRIX, rule: 'rows', T: { count: 1 },
    first: [[{ shape: 'dot', size: 's' }], [{ shape: 'line' }], [{ shape: 'dot', size: 's', count: 2 }]],
    options: [
      { edits: [{ el: 0, count: -1 }], why: 'copied the middle figure of row 3: no dot added' },
      { edits: [{ el: 0, shape: 'line' }], why: 'lines belong to row 2' },
      { edits: [{ el: 0, count: -2 }], why: 'copied the first figure of row 3' },
      { answer: true }
    ]
  },
  {
    id: 'figure-matrix-q-005', kind: 'pattern', texts: PATTERN, symmetry: 'mirrorLeftRight', missing: 'tr',
    quads: { tl: [{ shape: 'arrow', pos: 'se', size: 's' }, { shape: 'dot', pos: 'n', size: 's' }], bl: [{ shape: 'triangle', pos: 'ne', size: 's' }, { shape: 'square', pos: 'sw', size: 's', fill: 'full' }] },
    options: [
      { copy: 0, why: 'copied the top-left quarter without mirroring it' },
      { answer: true },
      { copy: 0, edits: [{ cell: 'rotate', steps: 2 }], why: 'turned the top-left quarter instead of mirroring it' },
      { copy: 0, edits: [{ cell: 'reflect', axis: 'h' }], why: 'mirrored the top-left quarter top to bottom' }
    ]
  },
  {
    id: 'figure-matrix-q-006', kind: 'pattern', texts: PATTERN, symmetry: 'quarterTurn', missing: 'br',
    quads: { tl: [{ shape: 'arrow', pos: 'se', size: 's', rot: 315 }, { shape: 'square', pos: 'n', size: 's' }] },
    options: [
      { copy: 1, why: 'copied the top-right quarter' },
      { copy: 0, why: 'copied the top-left quarter' },
      { answer: true },
      { copy: 2, edits: [{ cell: 'reflect', axis: 'v' }], why: 'mirrored the bottom-left quarter instead of turning it' }
    ]
  },
  {
    id: 'figure-matrix-q-007', kind: 'matrix', texts: MATRIX, rule: 'cols', T: { rotate: 2 },
    first: [[{ shape: 'semicircle' }], [{ shape: 'flag' }], [{ shape: 'arrow', rot: 45 }]],
    options: [
      { edits: [{ el: 0, turn: 4 }], why: 'turned the arrow anticlockwise down the column' },
      { answer: true },
      { edits: [{ el: 0, turn: -2 }], why: 'copied the arrow above it' },
      { edits: [{ el: 0, turn: 2 }], why: 'turned the arrow too far' }
    ]
  },
  /* ---------------- medium ---------------- */
  {
    id: 'figure-matrix-q-008', kind: 'matrix', texts: MATRIX, rule: 'latin',
    base: [{ shape: 'circle', size: 'l' }, { shape: 'dot', size: 's' }],
    features: [{ el: 0, attr: 'shape', values: ['circle', 'square', 'hexagon'], shift: 1 }, { el: 1, attr: 'shape', values: ['dot', 'triangle', 'star'], shift: 2 }],
    options: [
      { edits: [{ el: 1, shape: 'triangle' }], why: 'right outer shape, but row 3 already has a triangle inside' },
      { answer: true },
      { edits: [{ el: 0, shape: 'hexagon' }], why: 'right inner dot, but row 3 already has a hexagon' },
      { edits: [{ el: 0, shape: 'circle' }, { el: 1, shape: 'star' }], why: 'copied the first figure of row 3' }
    ]
  },
  {
    id: 'figure-matrix-q-009', kind: 'matrix', texts: MATRIX, rule: 'xor',
    pairs: [
      [[{ shape: 'dot', pos: 'n', size: 's' }, { shape: 'square', pos: 'e', size: 's' }], [{ shape: 'square', pos: 'e', size: 's' }, { shape: 'triangle', pos: 'w', size: 's' }]],
      [[{ shape: 'triangle', pos: 'ne', size: 's' }, { shape: 'dot', pos: 'sw', size: 's' }], [{ shape: 'dot', pos: 'sw', size: 's' }, { shape: 'square', pos: 'se', size: 's' }]],
      [[{ shape: 'square', pos: 'nw', size: 's' }, { shape: 'triangle', pos: 's', size: 's' }], [{ shape: 'triangle', pos: 's', size: 's' }, { shape: 'dot', pos: 'e', size: 's' }]]
    ],
    options: [
      { edits: [{ add: { shape: 'triangle', pos: 's', size: 's' } }], why: 'kept the triangle that the first two figures share; common parts cancel' },
      { edits: [{ remove: 1 }, { remove: 0 }, { add: { shape: 'triangle', pos: 's', size: 's' } }], why: 'kept only the common part' },
      { edits: [{ el: 1, pos: 'w' }], why: 'the dot is on the wrong side' },
      { answer: true }
    ]
  },
  {
    id: 'figure-matrix-q-010', kind: 'matrix', texts: MATRIX, rule: 'union',
    pairs: [
      [[{ shape: 'square', size: 'l' }], [{ shape: 'dot', pos: 'ne', size: 's' }, { shape: 'dot', pos: 'sw', size: 's' }]],
      [[{ shape: 'circle', size: 'l' }], [{ shape: 'triangle', pos: 'nw', size: 's' }, { shape: 'triangle', pos: 'se', size: 's' }]],
      [[{ shape: 'pentagon', size: 'l' }], [{ shape: 'star', pos: 'ne', size: 's' }, { shape: 'star', pos: 'sw', size: 's' }]]
    ],
    options: [
      { answer: true },
      { edits: [{ remove: 2 }, { remove: 1 }], why: 'only the first figure of the row' },
      { edits: [{ el: 1, pos: 'nw' }, { el: 2, pos: 'se' }], why: 'the stars are in the other two corners' },
      { edits: [{ remove: 0 }], why: 'only the second figure of the row' }
    ]
  },
  {
    id: 'figure-matrix-q-011', kind: 'pattern', texts: PATTERN, symmetry: 'bothMirrors', missing: 'bl',
    quads: { tl: [{ shape: 'flag', pos: 'se', size: 's' }, { shape: 'dot', pos: 'n', size: 's' }, { shape: 'arc', pos: 'w', size: 's', rot: 270 }] },
    options: [
      { copy: 0, why: 'copied the top-left quarter without mirroring it' },
      { copy: 1, why: 'copied the top-right quarter' },
      { copy: 3, why: 'copied the bottom-right quarter' },
      { answer: true }
    ]
  },
  {
    id: 'figure-matrix-q-012', kind: 'matrix', texts: MATRIX, rule: 'rows', T: { turn: 1 },
    first: [[{ shape: 'arrow' }, { shape: 'dot', pos: 'n', size: 's' }], [{ shape: 'flag', rot: 90 }, { shape: 'dot', pos: 'n', size: 's' }], [{ shape: 'semicircle', rot: 180 }, { shape: 'dot', pos: 'n', size: 's' }]],
    options: [
      { edits: [{ el: 0, turn: 1 }], why: 'turned the half-disc 90° from the middle figure instead of 45°' },
      { edits: [{ el: 0, turn: -1 }], why: 'copied the middle figure of row 3' },
      { answer: true },
      { edits: [{ el: 1, pos: 'ne' }], why: 'moved the dot; only the big shape turns' }
    ]
  },
  {
    id: 'figure-matrix-q-013', kind: 'matrix', texts: MATRIX, rule: 'latin',
    base: [{ shape: 'semicircle', size: 'l' }],
    features: [{ el: 0, attr: 'turn', values: [0, 2, 4], shift: 1 }, { el: 0, attr: 'fill', values: ['none', 'hatch', 'full'], shift: 2 }],
    options: [
      { edits: [{ el: 0, fill: 'hatch' }], why: 'right way round, but row 3 already has a striped one' },
      { edits: [{ el: 0, turn: 2 }], why: 'right shading, but row 3 already has one with its round side down' },
      { edits: [{ el: 0, turn: -2 }], why: 'right shading, but row 3 already has one with its round side up' },
      { answer: true }
    ]
  },
  {
    id: 'figure-matrix-q-014', kind: 'pattern', texts: PATTERN, symmetry: 'halfTurn', missing: 'tr',
    quads: { tl: [{ shape: 'triangle', pos: 'se', size: 's', rot: 90 }, { shape: 'dot', pos: 'ne', size: 's' }], tr: [{ shape: 'arrow', pos: 'sw', size: 's', rot: 45 }, { shape: 'square', pos: 'n', size: 's', fill: 'full' }] },
    options: [
      { answer: true },
      { copy: 2, why: 'copied the bottom-left quarter without turning it' },
      { copy: 2, edits: [{ cell: 'reflect', axis: 'v' }], why: 'mirrored the bottom-left quarter instead of turning it half a turn' },
      { edits: [{ cell: 'rotate', steps: 2 }], why: 'turned a quarter turn too far' }
    ]
  },
  /* ---------------- complex ---------------- */
  {
    id: 'figure-matrix-q-015', kind: 'matrix', texts: MATRIX, rule: 'latin',
    base: [{ shape: 'circle' }, { shape: 'dot', size: 's' }, { shape: 'triangle', pos: 'ne', size: 's' }],
    features: [
      { el: 0, attr: 'shape', values: ['circle', 'square', 'hexagon'], shift: 1 },
      { el: 1, attr: 'shape', values: ['dot', 'square', 'star'], shift: 2 },
      { el: 2, attr: 'pos', values: ['ne', 'se', 'sw'], shift: 1 }
    ],
    options: [
      { edits: [{ el: 2, pos: 'sw' }], why: 'the small triangle is in a corner row 3 already uses' },
      { edits: [{ el: 1, shape: 'star' }], why: 'row 3 already has a star inside' },
      { answer: true },
      { edits: [{ el: 0, shape: 'circle' }], why: 'row 3 already has a circle' }
    ]
  },
  {
    id: 'figure-matrix-q-016', kind: 'matrix', texts: MATRIX, rule: 'xor', byCols: true,
    pairs: [
      [[{ shape: 'line', pos: 'n', size: 's', rot: 90 }, { shape: 'circle', pos: 'w', size: 's' }], [{ shape: 'circle', pos: 'w', size: 's' }, { shape: 'line', pos: 's', size: 's', rot: 90 }]],
      [[{ shape: 'arrow', pos: 'nw', size: 's', rot: 315 }, { shape: 'square', pos: 'se', size: 's', fill: 'full' }], [{ shape: 'square', pos: 'se', size: 's', fill: 'full' }, { shape: 'arrow', pos: 'ne', size: 's', rot: 45 }]],
      [[{ shape: 'star', pos: 'n', size: 's' }, { shape: 'dot', pos: 'sw', size: 's' }, { shape: 'triangle', pos: 'e', size: 's' }], [{ shape: 'triangle', pos: 'e', size: 's' }, { shape: 'dot', pos: 'se', size: 's' }]]
    ],
    options: [
      { edits: [{ add: { shape: 'triangle', pos: 'e', size: 's' } }], why: 'kept the triangle the two figures above share; common parts cancel' },
      { answer: true },
      { edits: [{ remove: 2 }], why: 'dropped the dot that only the middle figure has' },
      { edits: [{ el: 1, pos: 'nw' }], why: 'the dot from the top figure is in the wrong corner' }
    ]
  },
  {
    id: 'figure-matrix-q-017', kind: 'matrix', texts: MATRIX, rule: 'rows', T: { rotate: 2, fill: 'invert' },
    first: [
      [{ shape: 'flag', fill: 'full' }, { shape: 'circle', pos: 'n', size: 's' }],
      [{ shape: 'triangle' }, { shape: 'square', pos: 'sw', size: 's', fill: 'full' }],
      [{ shape: 'semicircle', fill: 'full' }, { shape: 'circle', pos: 'ne', size: 's' }]
    ],
    options: [
      { edits: [{ el: 0, fill: 'none' }, { el: 1, fill: 'full' }], why: 'turned correctly, but black and white were not swapped back' },
      { edits: [{ cell: 'rotate', steps: 2 }], why: 'turned a quarter turn too far' },
      { edits: [{ cell: 'rotate', steps: -2 }, { el: 0, fill: 'none' }, { el: 1, fill: 'full' }], why: 'copied the middle figure of row 3' },
      { answer: true }
    ]
  },
  {
    id: 'figure-matrix-q-018', kind: 'pattern', texts: PATTERN, symmetry: 'quarterTurn', missing: 'tl',
    quads: { tl: [{ shape: 'flag', pos: 'c', size: 's', rot: 45 }, { shape: 'dot', pos: 'se', size: 's' }, { shape: 'triangle', pos: 'n', size: 's', fill: 'full' }] },
    options: [
      { copy: 1, why: 'copied the top-right quarter' },
      { answer: true },
      { edits: [{ cell: 'reflect', axis: 'd' }], why: 'the mirror image of the right quarter in its diagonal' },
      { edits: [{ cell: 'rotate', steps: 4 }], why: 'turned half a turn too far' }
    ]
  },
  {
    id: 'figure-matrix-q-019', kind: 'matrix', texts: MATRIX, rule: 'latin',
    base: [{ shape: 'triangle' }, { shape: 'dot', pos: 's', size: 's' }],
    features: [{ el: 0, attr: 'shape', values: ['triangle', 'circle', 'star'], shift: 2 }, { el: 1, attr: 'count', values: [1, 2, 3], shift: 1 }],
    options: [
      { answer: true },
      { edits: [{ el: 1, count: 1 }], why: 'row 3 already has three dots' },
      { edits: [{ el: 0, shape: 'star' }], why: 'row 3 already has a star' },
      { edits: [{ el: 0, shape: 'circle' }, { el: 1, count: -1 }], why: 'copied a figure from row 2' }
    ]
  },
  {
    id: 'figure-matrix-q-020', kind: 'matrix', texts: MATRIX, rule: 'rows', T: { sides: 1, count: 1 },
    first: [
      [{ shape: 'triangle' }, { shape: 'dot', pos: 's', size: 's' }],
      [{ shape: 'square', fill: 'hatch' }, { shape: 'dot', pos: 's', size: 's', count: 2 }],
      [{ shape: 'triangle', fill: 'full' }, { shape: 'dot', pos: 's', size: 's', count: 2 }]
    ],
    options: [
      { edits: [{ el: 1, count: -1 }], why: 'added a side but no dot' },
      { edits: [{ el: 0, fill: 'hatch' }], why: 'the striped shading belongs to row 2' },
      { answer: true },
      { edits: [{ el: 0, shape: 'hexagon' }], why: 'added two sides' }
    ]
  },
  {
    id: 'figure-matrix-q-021', kind: 'matrix', texts: MATRIX, rule: 'latin', ask: 4,
    base: [{ shape: 'arrow' }, { shape: 'square', pos: 'nw', size: 's' }],
    features: [{ el: 0, attr: 'turn', values: [0, 2, 4], shift: 1 }, { el: 1, attr: 'fill', values: ['none', 'hatch', 'full'], shift: 2 }],
    options: [
      { edits: [{ el: 1, fill: 'full' }], why: 'right arrow, but the middle row already has a black square' },
      { edits: [{ el: 0, turn: -2 }], why: 'the middle row already has an arrow pointing right' },
      { edits: [{ el: 0, turn: 2 }], why: 'no arrow in the matrix points left; they point up, right and down' },
      { answer: true }
    ]
  }
];
