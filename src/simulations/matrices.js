/**
 * Simulation: what a 2 × 2 matrix does to the unit square (matrices-determinants).
 *
 * Four sliders set A = [a, b; c, d]. The columns of A are where the unit
 * vectors land, so the unit square becomes the parallelogram on (a, c) and
 * (b, d); its area is |det A| = |ad − bc|, the shape flips over when det A is
 * negative and flattens onto a line when det A = 0 (A is singular, with no
 * inverse). The readouts give det A, the trace, A² and A⁻¹ by the adjugate
 * rule. The maths comes from utils/matrices.js.
 */

import { show } from './core.js';
import { det, equalM, identity, inverse, matText, mulM, scaleM, trace } from '../utils/matrices.js';

const RANGE = { min: -4, max: 4, step: 1 };

export const matrixTransform = {
  id: 'matrix-transform',
  topicId: 'matrices-determinants',
  title: 'What a matrix does to a square',
  summary: 'Set the four entries of a 2 × 2 matrix and watch the unit square become a parallelogram whose area is the determinant. Make it flip, flatten it to a line (a singular matrix), and find a matrix that is its own inverse.',
  controls: [
    { id: 'a', label: 'a (row 1, column 1)', type: 'range', ...RANGE, default: 2 },
    { id: 'b', label: 'b (row 1, column 2)', type: 'range', ...RANGE, default: 1 },
    { id: 'c', label: 'c (row 2, column 1)', type: 'range', ...RANGE, default: 1 },
    { id: 'd', label: 'd (row 2, column 2)', type: 'range', ...RANGE, default: 2 }
  ],
  compute(values) {
    const { a, b, c, d } = values;
    const A = [[a, b], [c, d]];
    const D = det(A);
    const square = mulM(A, A);
    const inv = inverse(A);
    const ownInverse = equalM(square, identity(2)) && !equalM(A, identity(2)) && !equalM(A, scaleM(-1, identity(2)));
    const orientation = D === 0 ? 'Flattened onto a line (or a point)' : D > 0 ? 'Kept (anticlockwise order stays)' : 'Flipped over (a mirror image)';
    return {
      numbers: { det: D, area: Math.abs(D), trace: trace(A), ownInverse, singular: D === 0 },
      readouts: [
        { label: 'A', value: matText(A) },
        { label: 'det A = ad − bc', value: `${show(a)} × ${show(d)} − ${show(b)} × ${show(c)} = ${show(D)}` },
        { label: 'Area of the image of the unit square', value: show(Math.abs(D)) },
        { label: 'Orientation', value: orientation },
        { label: 'Trace a + d', value: show(trace(A)) },
        { label: 'A²', value: matText(square) },
        { label: 'A⁻¹ = (1/det A)[d, −b; −c, a]', value: inv ? matText(inv) : 'None: det A = 0, so A is singular' }
      ],
      plot: {
        kind: 'matrixmap',
        matrix: A,
        det: D,
        summary: `The unit square is carried to the parallelogram on the columns (${show(a)}, ${show(c)}) and (${show(b)}, ${show(d)}). det A = ${show(D)}, so its area is ${show(Math.abs(D))}${D < 0 ? ' and it is flipped over' : D === 0 ? ': it is flattened' : ''}.`
      },
      insight:
        D === 0
          ? 'The two columns lie on one line, so the square is squashed flat: area 0. A singular matrix loses a direction, so nothing can undo it; there is no inverse.'
          : ownInverse
            ? 'A² = I: doing A twice gets you back where you started, so A is its own inverse. Every power of A is A or I.'
            : D < 0
              ? `The area is |det A| = ${show(Math.abs(D))}; the minus sign says the square has been turned over, like a reflection.`
              : `The columns of A, (${show(a)}, ${show(c)}) and (${show(b)}, ${show(d)}), are where the sides of the unit square land. The parallelogram they make has area ad − bc = ${show(D)}.`
    };
  },
  tasks: [
    {
      id: 'singular',
      prompt: 'Make A singular: squash the square flat so that det A = 0, without making every entry zero.',
      check: (values, n) => n.singular && [values.a, values.b, values.c, values.d].some((x) => x !== 0),
      solution: { a: 2, b: 4, c: 1, d: 2 }
    },
    {
      id: 'flip-six',
      prompt: 'Make the parallelogram’s area 6 with the square flipped over (det A = −6).',
      check: (values, n) => n.det === -6,
      solution: { a: 1, b: 3, c: 3, d: 3 }
    },
    {
      id: 'own-inverse',
      prompt: 'Find a matrix, other than I and −I, that is its own inverse (A² = I).',
      check: (values, n) => n.ownInverse,
      solution: { a: 0, b: 1, c: 1, d: 0 }
    }
  ]
};

export const matricesSims = [matrixTransform];
