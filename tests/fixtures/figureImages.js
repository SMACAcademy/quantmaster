/**
 * The hand-written figure-images-cutting questions in structured form (see
 * tests/figure-images-cutting.test.js). Each spec builds the question's
 * figure with buildImagesQuestion (utils/reasoning/figureImages.js); the test
 * checks that the stored figure is exactly that, that the answer found
 * independently (moving every drawn point, or folding every point of the
 * sheet) is the keyed option and no other, and that each wrong option is its
 * named mistake.
 *
 *   mirror  `view` and the problem figure's elements `cell`; options are the
 *           answer or a mirror mistake (as, turn, keep, moveOnly, flipOnly)
 *   unfold  `folds` and `punches` (a punch centred on a fold edge is a cut);
 *           options are the answer, the answer with unfolding mistakes
 *           (skip, slide, cross: fold indices from 0) and pattern edits
 *           (mirror, drop), the pattern of another punch (punchesAs), or
 *           explicit holes
 *   refold  `folds` and the punch that made the opened sheet; options are the
 *           answer or another punch on the folded paper
 * `why` names the mistake; `texts` must appear in order in the question.
 */

const MIRROR = ['upright mirror', 'mirror image'];
const WATER = ['water image'];
const BOTH = ['mirror', 'water'];
const OPEN = ['folded', 'opened out'];
const REFOLD = ['opened', 'where the punch was made'];

const circle = (x, y, size = 'm') => ({ shape: 'circle', x, y, size });
const tri = (x, y, rot, size = 'm') => ({ shape: 'triangle', x, y, rot, size });
const square = (x, y, rot = 0, size = 'm') => ({ shape: 'square', x, y, rot, size });

export const questions = [
  /* ---------------- easy ---------------- */
  {
    id: 'figure-images-cutting-q-001', kind: 'mirror', view: 'mirror-right', texts: MIRROR,
    cell: [{ shape: 'flag', size: 'l' }, { shape: 'dot', pos: 'ne', size: 's' }],
    options: [
      { moveOnly: [], why: 'moves the dot to the other corner but leaves the flag flying to the right; in the mirror the flag must fly to the left' },
      { answer: true },
      { as: 'water', why: 'is the water image: it swaps top and bottom, but a mirror beside the figure swaps left and right' },
      { keep: true, why: 'is the figure copied unchanged' }
    ]
  },
  {
    id: 'figure-images-cutting-q-002', kind: 'mirror', view: 'water', texts: WATER,
    cell: [{ shape: 'arrow', rot: 45 }, { shape: 'square', fill: 'full', pos: 'sw', size: 's' }],
    options: [
      { as: 'mirror', why: 'is the mirror image: it swaps left and right instead of top and bottom' },
      { turn: 4, why: 'turns the figure upside down (half a turn): the arrow points down-left, but water keeps left and right where they are' },
      { answer: true },
      { moveOnly: [], why: 'moves the square to the top but leaves the arrow pointing up-right' }
    ]
  },
  {
    id: 'figure-images-cutting-q-003', kind: 'unfold', texts: OPEN,
    folds: ['left'], punches: [circle(0.75, 0.3)],
    options: [
      { skip: [0], why: 'shows only the punched hole: the punch went through both layers, so there are two holes' },
      { cross: [0], why: 'puts the copy below the hole, as if the sheet had been folded top to bottom' },
      { mirror: 'h', why: 'puts the holes in the bottom half; the punch was near the top' },
      { answer: true }
    ]
  },
  {
    id: 'figure-images-cutting-q-004', kind: 'mirror', view: 'mirror-left', texts: MIRROR,
    cell: [{ shape: 'semicircle', rot: 90 }, { shape: 'dot', pos: 'se', size: 's' }],
    options: [
      { answer: true },
      { as: 'water', why: 'is the water image: the dot went to the top, but a mirror keeps top and bottom' },
      { moveOnly: [], why: "moves the dot to the left but leaves the half-disc's round side facing right" },
      { turn: 4, why: 'turns the figure half a turn: the dot went up to the top-left corner' }
    ]
  },
  {
    id: 'figure-images-cutting-q-005', kind: 'unfold', texts: OPEN,
    folds: ['top'], punches: [tri(0.3, 0.75, 0)],
    options: [
      { slide: [0], why: 'slides the copy up without flipping it: the top layer lies face down, so its triangle points down' },
      { answer: true },
      { cross: [0], why: 'puts the copy in the right half, as if the sheet had been folded left to right' },
      { mirror: 'v', why: 'puts both holes on the right; the punch was near the left edge' }
    ]
  },
  {
    id: 'figure-images-cutting-q-006', kind: 'unfold', texts: OPEN,
    folds: ['diag'], punches: [circle(0.2, 0.55)],
    options: [
      { cross: [0], why: 'reflects the hole in the other diagonal (top-right to bottom-left)' },
      { skip: [0], why: 'shows only the punched hole: the punch went through both layers' },
      { answer: true },
      { holes: [circle(0.2, 0.55), circle(0.8, 0.55)], why: 'puts the copy straight across, as if the sheet had been folded down the middle' }
    ]
  },
  {
    id: 'figure-images-cutting-q-007', kind: 'mirror', view: 'water', texts: WATER,
    cell: [{ shape: 'circle', fill: 'half' }, { shape: 'triangle', fill: 'full', pos: 'ne', size: 's' }, { shape: 'arrow', rot: 90, pos: 'sw', size: 's' }],
    options: [
      { moveOnly: [], why: 'moves the triangle to the bottom corner but leaves it pointing up; in water it points down' },
      { as: 'mirror', why: 'is the mirror image: the black half went to the right and the arrow points left' },
      { turn: 4, why: 'turns the figure half a turn: the black half went to the right and the arrow points left' },
      { answer: true }
    ]
  },

  /* ---------------- medium ---------------- */
  {
    id: 'figure-images-cutting-q-008', kind: 'unfold', texts: OPEN,
    folds: ['left', 'top'], punches: [circle(0.8, 0.65)],
    options: [
      { answer: true },
      { skip: [0], why: 'opens only the second fold: the left half never comes back, so both holes stay on the right' },
      { mirror: 'd', why: 'swaps the hole\'s distances: it was nearer the right edge than the bottom edge' },
      { skip: [1], why: 'opens only the first fold: the top half never comes back, so both holes stay at the bottom' }
    ]
  },
  {
    id: 'figure-images-cutting-q-009', kind: 'mirror', view: 'mirror-right', texts: MIRROR,
    cell: [{ shape: 'flag', rot: 45 }, { shape: 'triangle', fill: 'full', rot: 90, pos: 'nw', size: 's' }, { shape: 'dot', pos: 's', size: 's' }],
    options: [
      { moveOnly: [1], why: 'moves the triangle to the top-right corner but leaves it pointing right; in the mirror it points left' },
      { as: 'water', why: 'is the water image: the triangle went to the bottom and the dot to the top' },
      { answer: true },
      { flipOnly: [], why: 'flips each part where it stands: the triangle must also cross to the top-right corner' }
    ]
  },
  {
    id: 'figure-images-cutting-q-010', kind: 'unfold', texts: ['folded', 'cut', 'opened out'],
    folds: ['left'], punches: [square(0.5, 0.3, 45, 'l')],
    options: [
      { holes: [square(0.5, 0.3, 0, 'l')], why: 'is a square: the notch has slanting sides, and the two of them open into a diamond' },
      { mirror: 'h', why: 'puts the hole in the bottom half; the cut was near the top' },
      { holes: [square(0.5, 0.3, 45, 'l'), square(0.5, 0.7, 45, 'l')], why: 'adds a copy in the bottom half, as if the sheet had also been folded top to bottom' },
      { answer: true }
    ]
  },
  {
    id: 'figure-images-cutting-q-011', kind: 'refold', texts: REFOLD,
    folds: ['left', 'top'], punches: [tri(0.8, 0.7, 90)],
    options: [
      { punches: [tri(0.8, 0.7, 270)], why: 'points left: the triangles on the right of the opened sheet would point left' },
      { answer: true },
      { punches: [tri(0.7, 0.8, 90)], why: 'is nearer the bottom edge than the side edge: the opened holes would sit closer to the top and bottom' },
      { punches: [tri(0.62, 0.7, 90)], why: 'is too close to the fold: the left and right holes would be closer together' }
    ]
  },
  {
    id: 'figure-images-cutting-q-012', kind: 'mirror', view: 'mirror-water', texts: BOTH,
    cell: [{ shape: 'arrow', rot: 45 }, { shape: 'square', fill: 'full', pos: 'ne', size: 's' }, { shape: 'circle', pos: 'w', size: 's' }],
    options: [
      { answer: true },
      { as: 'mirror', why: 'is only the mirror image: the water step is missing' },
      { as: 'water', why: 'is only the water image: the mirror step is missing' },
      { keep: true, why: 'is the figure unchanged: two flips do not cancel, they make a half turn' }
    ]
  },
  {
    id: 'figure-images-cutting-q-013', kind: 'unfold', texts: OPEN,
    folds: ['bottom', 'right'], punches: [square(0.15, 0.35, 0, 's'), circle(0.35, 0.13, 's')],
    options: [
      { skip: [0], why: 'opens only the last fold: the bottom half never comes back, so there are only four holes' },
      { answer: true },
      { cross: [1], why: 'opens the second fold top to bottom: every hole stays in the left half, but the right half was folded over' },
      { punchesAs: [circle(0.15, 0.35, 's'), square(0.35, 0.13, 0, 's')], why: 'swaps the square and the circle' }
    ]
  },
  {
    id: 'figure-images-cutting-q-014', kind: 'mirror', view: 'water', texts: WATER,
    cell: [{ shape: 'flag', rot: 90 }, { shape: 'dot', count: 2, pos: 'n', size: 's' }, { shape: 'triangle', pos: 'sw', size: 's' }],
    options: [
      { moveOnly: [0], why: "leaves the flag's cloth hanging below its pole; in water the cloth is above it" },
      { as: 'mirror', why: 'is the mirror image: the dots stay at the top and the triangle goes to the right' },
      { turn: 4, why: 'turns the figure half a turn: the pole now points left and the triangle is on the right' },
      { answer: true }
    ]
  },

  /* ---------------- complex ---------------- */
  {
    id: 'figure-images-cutting-q-015', kind: 'unfold', texts: OPEN,
    folds: ['left', 'top', 'diag'], punches: [circle(0.58, 0.8, 's')],
    options: [
      { skip: [2], why: 'misses the diagonal fold: four holes, but the punch went through eight layers' },
      { skip: [0], why: 'never opens the first fold: every hole stays in the right half' },
      { answer: true },
      { cross: [2], why: 'opens the third fold along the other diagonal' }
    ]
  },
  {
    id: 'figure-images-cutting-q-016', kind: 'unfold', texts: ['folded', 'cut', 'opened out'],
    folds: ['left', 'top'], punches: [circle(0.5, 0.5), tri(0.8, 0.8, 180, 's')],
    options: [
      { answer: true },
      { slide: [1], why: 'slides the copies into the top half without flipping them: they must point up' },
      { turn: 2, why: 'turns every triangle round: the punched one pointed down, away from the middle, so the opened ones all point away from it' },
      { drop: [circle(0.5, 0.5)], why: 'forgets the cut at the folded corner, which opens into one circle in the middle' }
    ]
  },
  {
    id: 'figure-images-cutting-q-017', kind: 'refold', texts: REFOLD,
    folds: ['diag', 'anti'], punches: [tri(0.5, 0.85, 180)],
    options: [
      { punches: [tri(0.5, 0.85, 0)], why: 'points up: the four opened triangles would all point in towards the middle' },
      { punches: [tri(0.5, 0.65, 180)], why: 'is too near the middle: the four holes would be closer together' },
      { punches: [tri(0.35, 0.85, 180)], why: 'is off the centre line: the opened holes would not sit on the middle lines of the sheet' },
      { answer: true }
    ]
  },
  {
    id: 'figure-images-cutting-q-018', kind: 'mirror', view: 'mirror-right', texts: MIRROR,
    cell: [{ shape: 'circle', fill: 'half', rot: 45 }, { shape: 'flag', pos: 'nw', size: 's' }, { shape: 'dot', pos: 'e', size: 's' }, { shape: 'triangle', rot: 90, pos: 's', size: 's' }],
    options: [
      { flipOnly: [], why: 'flips each part where it stands: the flag and the dot must also change sides' },
      { answer: true },
      { moveOnly: [1], why: 'moves the flag to the top-right but it still flies to the right; in the mirror it flies to the left' },
      { moveOnly: [3], why: 'leaves the triangle pointing right; in the mirror it points left' }
    ]
  },
  {
    id: 'figure-images-cutting-q-019', kind: 'mirror', view: 'water', texts: WATER,
    cell: [{ shape: 'semicircle', rot: 45 }, { shape: 'star', pos: 'ne', size: 's' }, { shape: 'line', count: 3, pos: 's', size: 's' }, { shape: 'square', fill: 'hatch', pos: 'sw', size: 's' }],
    options: [
      { moveOnly: [1], why: 'moves the star to the bottom but leaves it pointing up; in water its single point is at the bottom' },
      { as: 'mirror', why: 'is the mirror image: the star went to the left and the lines stay at the bottom' },
      { answer: true },
      { turn: 4, why: 'turns the figure half a turn: the striped square went to the top-right corner' }
    ]
  },
  {
    id: 'figure-images-cutting-q-020', kind: 'unfold', texts: OPEN,
    folds: ['diag', 'anti', 'left'], punches: [tri(0.65, 0.88, 90, 's')],
    options: [
      { answer: true },
      { skip: [2], why: 'never opens the last fold (left onto right): only four holes' },
      { slide: [2], why: 'slides the copies from the last fold across without flipping them: they must point left' },
      { skip: [0], why: 'never opens the first diagonal fold: only four holes, all below the diagonal' }
    ]
  },
  {
    id: 'figure-images-cutting-q-021', kind: 'mirror', view: 'mirror-water', texts: BOTH,
    cell: [{ shape: 'flag' }, { shape: 'triangle', fill: 'full', rot: 90, pos: 'se', size: 's' }, { shape: 'circle', pos: 'ne', size: 's' }, { shape: 'arrow', rot: 45, pos: 'sw', size: 's' }],
    options: [
      { as: 'mirror', why: 'stops after the mirror: the water step is missing' },
      { as: 'water', why: 'is only the water image: the mirror step is missing' },
      { flipOnly: [], why: 'turns each part where it stands: the parts must also move to the opposite corners and sides' },
      { answer: true }
    ]
  }
];
