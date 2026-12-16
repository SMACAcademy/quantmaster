/**
 * The hand-written figure-series questions in structured form (see
 * tests/figure-series.test.js). Each spec builds the question's figure with
 * buildQuestionFigure (utils/reasoning/figures.js); the test checks that the
 * stored figure is exactly that, that the solver finds one answer from the
 * pictures alone, and that it is the keyed option.
 *
 *   series   `start` elements, each changed by its own rule in `rules`
 *            (turn, move, fills, count, sides, flips; see seriesElement);
 *            `length` figures, the one at `ask` (default the last) is "?"
 *   analogy  a : T(a) :: c : ?, the change T as in applyTransform
 *   odd      `base` drawn four times, turned or mirrored (`figures`); the
 *            figure at `answer` is the odd one out
 * Options: { answer: true }, or the answer with one named mistake `edits`,
 * or a copy of problem figure `copy`; `why` says what the mistake is.
 * `texts` must appear in order in the printed question.
 */

const NEXT = ['comes next'];
const GAP = ['fills the gap'];
const ANALOGY = ['figure 1 is related to figure 2', 'figure 3'];
const ODD = ['odd one out'];

export const questions = [
  /* ---------------- easy ---------------- */
  {
    id: 'figure-series-q-001', kind: 'series', texts: NEXT,
    start: [{ shape: 'arrow', size: 'l' }], rules: [{ turn: 1 }], length: 5,
    options: [
      { edits: [{ el: 0, turn: 1 }], why: 'turned the arrow 90° after figure 4 instead of 45°' },
      { copy: 3, why: 'copied figure 4: the last 45° turn is missing' },
      { answer: true },
      { edits: [{ el: 0, turn: -2 }], why: 'turned the arrow anticlockwise from figure 4' }
    ]
  },
  {
    id: 'figure-series-q-002', kind: 'series', texts: NEXT,
    start: [{ shape: 'square' }, { shape: 'dot', pos: 'nw', size: 's' }], rules: [{}, { move: 2 }], length: 5,
    options: [
      { answer: true },
      { copy: 3, why: 'left the dot in the corner of figure 4' },
      { edits: [{ el: 1, move: 2 }], why: 'moved the dot two corners instead of one' },
      { edits: [{ el: 1, move: -1 }], why: 'moved the dot one place (to the middle of a side) instead of to the next corner' }
    ]
  },
  {
    id: 'figure-series-q-003', kind: 'series', texts: NEXT,
    start: [{ shape: 'triangle', size: 'l' }], rules: [{ sides: 1 }], length: 4,
    options: [
      { copy: 2, why: 'copied figure 3: no side added' },
      { edits: [{ el: 0, fill: 'full' }], why: 'right number of sides, but shaded; nothing in the series is shaded' },
      { edits: [{ el: 0, shape: 'square' }], why: 'went back to four sides' },
      { answer: true }
    ]
  },
  {
    id: 'figure-series-q-004', kind: 'series', texts: NEXT,
    start: [{ shape: 'line', count: 1 }], rules: [{ count: 1 }], length: 5,
    options: [
      { edits: [{ el: 0, turn: 2 }], why: 'right number of lines, but lying flat' },
      { answer: true },
      { copy: 3, why: 'copied figure 4: four lines' },
      { edits: [{ el: 0, count: -2 }], why: 'counted down instead of up' }
    ]
  },
  {
    id: 'figure-series-q-005', kind: 'analogy', texts: ANALOGY,
    a: [{ shape: 'flag' }, { shape: 'dot', pos: 'n', size: 's' }], T: { rotate: 2 },
    c: [{ shape: 'arrow', rot: 45 }, { shape: 'square', pos: 'w', size: 's' }],
    options: [
      { edits: [{ cell: 'rotate', steps: -4 }], why: 'turned figure 3 a quarter turn anticlockwise' },
      { answer: true },
      { edits: [{ el: 1, pos: 'w' }], why: 'turned the arrow but left the square where it was' },
      { edits: [{ cell: 'reflect', axis: 'v' }], why: 'the mirror image of the right answer' }
    ]
  },
  {
    id: 'figure-series-q-006', kind: 'odd', texts: ODD,
    base: [{ shape: 'pentagon', size: 'l' }],
    figures: [{}, { edits: [{ el: 0, shape: 'star' }] }, { edits: [{ el: 0, shape: 'semicircle' }] }, { edits: [{ el: 0, shape: 'hexagon' }] }],
    answer: 2
  },
  {
    id: 'figure-series-q-007', kind: 'series', texts: GAP,
    start: [{ shape: 'semicircle', size: 'l' }], rules: [{ turn: 2 }], length: 5, ask: 3,
    options: [
      { answer: true },
      { copy: 1, why: 'turned figure 3 anticlockwise; figure 5 shows the turns are clockwise' },
      { copy: 2, why: 'copied figure 3' },
      { edits: [{ el: 0, fill: 'full' }], why: 'right way round, but shaded' }
    ]
  },
  /* ---------------- medium ---------------- */
  {
    id: 'figure-series-q-008', kind: 'series', texts: NEXT,
    start: [{ shape: 'arrow' }, { shape: 'dot', pos: 'ne', size: 's' }], rules: [{ turn: 2 }, { move: -1 }], length: 5,
    options: [
      { edits: [{ el: 0, turn: 4 }], why: 'turned the arrow anticlockwise; it turns 90° clockwise' },
      { edits: [{ el: 1, move: 2 }], why: 'moved the dot clockwise; it moves one place anticlockwise' },
      { edits: [{ el: 0, turn: -2 }], why: 'moved the dot but forgot to turn the arrow' },
      { answer: true }
    ]
  },
  {
    id: 'figure-series-q-009', kind: 'series', texts: NEXT,
    start: [{ shape: 'circle' }, { shape: 'triangle', pos: 'nw', size: 's' }], rules: [{ fills: ['none', 'hatch', 'full'] }, { move: 2 }], length: 5,
    options: [
      { answer: true },
      { edits: [{ el: 0, fill: 'full' }], why: 'the circle should be striped: the shading repeats white, striped, black' },
      { edits: [{ el: 1, move: -2 }], why: 'left the triangle in the corner of figure 4' },
      { edits: [{ el: 0, fill: 'none' }], why: 'left the circle white' }
    ]
  },
  {
    id: 'figure-series-q-010', kind: 'series', texts: NEXT,
    start: [{ shape: 'flag' }, { shape: 'dot', pos: 's', size: 's' }], rules: [{ turn: -1 }, { count: 1 }], length: 4,
    options: [
      { edits: [{ el: 0, turn: 2 }], why: 'turned the flag clockwise; it turns 45° anticlockwise' },
      { edits: [{ el: 1, count: -1 }], why: 'kept three dots; one is added each time' },
      { edits: [{ el: 0, flip: true }], why: 'the flag flies on the wrong side of its pole (a mirror image)' },
      { answer: true }
    ]
  },
  {
    id: 'figure-series-q-011', kind: 'analogy', texts: ANALOGY,
    a: [{ shape: 'flag' }, { shape: 'dot', pos: 'ne', size: 's' }], T: { reflect: 'v' },
    c: [{ shape: 'arrow', rot: 45 }, { shape: 'triangle', pos: 'se', size: 's' }],
    options: [
      { edits: [{ cell: 'reflect', axis: 'v' }, { cell: 'rotate', steps: 2 }], why: 'turned figure 3 a quarter turn instead of mirroring it' },
      { answer: true },
      { edits: [{ cell: 'reflect', axis: 'v' }, { cell: 'reflect', axis: 'h' }], why: 'mirrored top to bottom instead of left to right' },
      { edits: [{ el: 1, pos: 'se' }], why: 'mirrored the arrow but left the triangle where it was' }
    ]
  },
  {
    id: 'figure-series-q-012', kind: 'odd', texts: ODD,
    base: [{ shape: 'flag' }, { shape: 'dot', pos: 'ne', size: 's' }],
    figures: [{ rotate: 6 }, {}, { rotate: 2 }, { reflect: 'v', rotate: 4 }],
    answer: 3
  },
  {
    id: 'figure-series-q-013', kind: 'analogy', texts: ANALOGY,
    a: [{ shape: 'square', size: 'l' }, { shape: 'circle', size: 's' }], T: { swap: true },
    c: [{ shape: 'pentagon', size: 'l' }, { shape: 'square', size: 's' }],
    options: [
      { copy: 2, why: 'copied figure 3: the shapes did not change places' },
      { edits: [{ el: 0, turn: 4 }], why: 'right swap, but the pentagon is upside down' },
      { answer: true },
      { edits: [{ el: 1, shape: 'circle' }], why: 'kept the outer circle of figure 2 instead of using figure 3’s square' }
    ]
  },
  {
    id: 'figure-series-q-014', kind: 'series', texts: GAP,
    start: [{ shape: 'circle', fill: 'half' }, { shape: 'square', pos: 'ne', size: 's', fill: 'full' }], rules: [{ turn: 2 }, { move: 2 }], length: 5, ask: 2,
    options: [
      { edits: [{ el: 0, turn: 4 }], why: 'the black half is on the left: the circle was not turned' },
      { answer: true },
      { edits: [{ el: 1, move: -2 }], why: 'the square has not moved on from figure 2' },
      { edits: [{ el: 1, fill: 'none' }], why: 'the square should stay black' }
    ]
  },
  /* ---------------- complex ---------------- */
  {
    id: 'figure-series-q-015', kind: 'series', texts: NEXT,
    start: [{ shape: 'arrow' }, { shape: 'triangle', pos: 'ne', size: 's' }], rules: [{ turn: 1, turnAcc: 1 }, { move: -2, fills: ['none', 'full'] }], length: 5,
    options: [
      { edits: [{ el: 0, turn: -1 }], why: 'turned the arrow 135° again; each turn is 45° more than the one before' },
      { edits: [{ el: 1, fill: 'full' }], why: 'the triangle should be white: it is white and black in turn' },
      { edits: [{ el: 1, move: 4 }], why: 'moved the triangle clockwise; it moves anticlockwise, corner to corner' },
      { answer: true }
    ]
  },
  {
    id: 'figure-series-q-016', kind: 'series', texts: NEXT,
    start: [{ shape: 'flag' }, { shape: 'dot', pos: 'n', size: 's' }, { shape: 'square', pos: 'sw', size: 's' }], rules: [{ turn: -2 }, { move: 1 }, { move: -1 }], length: 5,
    options: [
      { answer: true },
      { edits: [{ el: 0, turn: 4 }], why: 'the flag points down: it was turned the wrong way' },
      { edits: [{ swap: [1, 2] }], why: 'the dot and the square are in each other’s places' },
      { edits: [{ el: 2, move: 2 }], why: 'moved the square clockwise; it moves anticlockwise' }
    ]
  },
  {
    id: 'figure-series-q-017', kind: 'analogy', texts: ANALOGY,
    a: [{ shape: 'flag', fill: 'full' }, { shape: 'circle', pos: 'n', size: 's' }], T: { rotate: 2, fill: 'invert' },
    c: [{ shape: 'triangle', fill: 'full' }, { shape: 'square', pos: 'sw', size: 's' }],
    options: [
      { edits: [{ el: 0, fill: 'full' }, { el: 1, fill: 'none' }], why: 'turned it correctly but kept the old shading' },
      { edits: [{ cell: 'rotate', steps: -4 }], why: 'turned it anticlockwise' },
      { answer: true },
      { edits: [{ cell: 'rotate', steps: -2 }], why: 'swapped black and white but did not turn the figure' }
    ]
  },
  {
    id: 'figure-series-q-018', kind: 'odd', texts: ODD,
    base: [{ shape: 'arrow', rot: 45 }, { shape: 'dot', pos: 'nw', size: 's' }, { shape: 'square', pos: 's', size: 's', fill: 'full' }],
    figures: [{ rotate: 2 }, { reflect: 'v', rotate: 4 }, { rotate: 6 }, {}],
    answer: 1
  },
  {
    id: 'figure-series-q-019', kind: 'series', texts: NEXT,
    start: [{ shape: 'triangle' }, { shape: 'dot', pos: 's', size: 's', count: 4 }], rules: [{ sides: 1, fills: ['none', 'hatch'] }, { count: -1 }], length: 4,
    options: [
      { edits: [{ el: 0, fill: 'none' }], why: 'right shape, but white; it is white and striped in turn' },
      { edits: [{ el: 1, count: 1 }], why: 'kept two dots; one dot goes each time' },
      { answer: true },
      { edits: [{ el: 0, shape: 'pentagon' }], why: 'no side added' }
    ]
  },
  {
    id: 'figure-series-q-020', kind: 'analogy', texts: ANALOGY,
    a: [{ shape: 'triangle' }, { shape: 'dot', pos: 's', size: 's', count: 2 }], T: { sides: 1, count: 1 },
    c: [{ shape: 'square' }, { shape: 'dot', pos: 's', size: 's' }],
    options: [
      { answer: true },
      { edits: [{ el: 0, shape: 'square' }], why: 'added a dot but no side' },
      { edits: [{ el: 1, count: -1 }], why: 'added a side but no dot' },
      { edits: [{ el: 1, count: 1 }], why: 'added two dots instead of one' }
    ]
  },
  {
    id: 'figure-series-q-021', kind: 'series', texts: GAP,
    start: [{ shape: 'flag' }, { shape: 'dot', pos: 'n', size: 's' }], rules: [{ turn: 2, flips: [false, true] }, { move: 3 }], length: 5, ask: 3,
    options: [
      { edits: [{ el: 0, flip: true }], why: 'right direction, but the flag flies on the wrong side; it changes side every time' },
      { answer: true },
      { edits: [{ el: 1, move: -1 }], why: 'moved the dot two places instead of three' },
      { edits: [{ el: 0, turn: 4 }], why: 'turned the flag anticlockwise' }
    ]
  }
];
