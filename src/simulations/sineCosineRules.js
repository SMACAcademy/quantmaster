/**
 * Simulation: the sine and cosine rules explorer (sine-cosine-rules).
 *
 * Move-a-corner mode: A = (0, 0) and B = (8, 0) are fixed and two sliders
 * move C. The sides and angles are measured from the coordinates (distances
 * and atan2), and the readouts show that a/sin A, b/sin B and c/sin C stay
 * equal to each other and to the circumcircle's diameter, that the cosine
 * rule gives c² back, and that ½ab sin C, Heron and the shoelace area agree.
 * Ambiguous-case mode: angle A, side b = AC and the swinging side a = BC; the
 * picture shows where a meets the base line, giving no, one or two triangles.
 * The maths is in utils/triangleRules.js.
 */

import { show } from './core.js';
import { cosDeg, heron, measure, sinDeg, ssaCase } from '../utils/triangleRules.js';

export const FIXED_B = 8;
const FRAME = { xmin: -3.5, xmax: 11.5, ymin: -1, ymax: 9.5 };
const deg = (v) => `${show(v, 1)}°`;

function dragMode(values) {
  const points = [[0, 0], [FIXED_B, 0], [values.cx, values.cy]];
  const m = measure(points);
  const [a, b, c] = m.sides;
  const [A, B, C] = m.angles;
  const ratios = [a / sinDeg(A), b / sinDeg(B), c / sinDeg(C)];
  const twoR = 2 * m.R;
  const cosineC = a * a + b * b - 2 * a * b * cosDeg(C);
  const halfAbSinC = 0.5 * a * b * sinDeg(C);
  const heronArea = heron(a, b, c);
  const largest = ['A', 'B', 'C'][m.angles.indexOf(Math.max(A, B, C))];
  const kind = Math.max(A, B, C) > 90 + 1e-9 ? 'obtuse' : Math.abs(Math.max(A, B, C) - 90) <= 1e-9 ? 'right' : 'acute';
  return {
    numbers: { mode: 'drag', a, b, c, A, B, C, ratios, twoR, cSquared: c * c, cosineC, area: m.area, halfAbSinC, heron: heronArea, kind },
    readouts: [
      { label: 'Sides a, b, c', value: `${show(a)}, ${show(b)}, ${show(c)}` },
      { label: 'Angles A, B, C', value: `${deg(A)}, ${deg(B)}, ${deg(C)}` },
      { label: 'a/sin A, b/sin B, c/sin C', value: `${show(ratios[0])}, ${show(ratios[1])}, ${show(ratios[2])}` },
      { label: 'Circumcircle diameter 2R', value: show(twoR) },
      { label: 'c² and a² + b² − 2ab cos C', value: `${show(c * c)} and ${show(cosineC)}` },
      { label: 'Area: ½ab sin C, Heron', value: `${show(halfAbSinC)}, ${show(heronArea)}` }
    ],
    plot: {
      kind: 'trirules',
      vertices: points,
      sideLabels: [show(a), show(b), show(c)],
      angleLabels: [deg(A), deg(B), deg(C)],
      circumcircle: { label: 'R' },
      frame: FRAME,
      summary: `Triangle with A at (0, 0), B at (8, 0) and C at (${show(values.cx, 1)}, ${show(values.cy, 1)}): sides ${show(a)}, ${show(b)}, ${show(c)}; angles ${deg(A)}, ${deg(B)}, ${deg(C)}; each side over the sine of its angle is ${show(twoR)}, the circumcircle's diameter.`
    },
    insight:
      kind === 'right'
        ? 'Angle C is 90°: cos C = 0, so the cosine rule loses its last term and becomes Pythagoras, and AB is a diameter of the circle.'
        : kind === 'obtuse'
          ? `Angle ${largest} is obtuse, opposite the longest side: its cosine is negative, so the cosine rule adds instead of subtracting, and the circle's centre lies outside the triangle.`
          : 'All three angles are acute, so the centre of the circle lies inside the triangle. Every side divided by the sine of the angle opposite it gives the same number, the diameter 2R.'
  };
}

function ssaMode(values) {
  const { angleA, sideB: b, sideA: a } = values;
  const h = b * sinDeg(angleA);
  const { count, right, cs } = ssaCase(angleA, b, a);
  const verdict = count === 0 ? 'No triangle' : count === 2 ? 'Two triangles' : right ? 'One right-angled triangle' : 'One triangle';
  const reason =
    angleA >= 90
      ? a > b
        ? 'A is not acute, and a is longer than b: one triangle.'
        : 'A is not acute, so a must be the longest side; it is not, so there is no triangle.'
      : count === 0
        ? `a = ${show(a)} is shorter than the height h = b sin A = ${show(h)}: it cannot reach the base.`
        : right
          ? `a equals the height b sin A = ${show(h)}: it just touches the base, at a right angle.`
          : count === 2
            ? `h = ${show(h)} < a = ${show(a)} < b = ${show(b)}: a reaches the base on both sides of the foot of the height.`
            : `a = ${show(a)} is at least b = ${show(b)}: the second meeting point falls behind A, so only one triangle is left.`;
  return {
    numbers: { mode: 'ssa', count, right, h, cs },
    readouts: [
      { label: 'Height h = b sin A', value: show(h) },
      { label: 'Compare', value: `h = ${show(h)}, a = ${show(a)}, b = ${show(b)}` },
      { label: 'Result', value: verdict },
      { label: 'Possible c = AB', value: cs.length ? cs.slice(0, count).map((x) => show(x)).join(' or ') : 'none' }
    ],
    plot: {
      kind: 'trirules',
      ssa: { angle: angleA, adjacent: b, opposite: a, labels: { angle: `${angleA}°`, adjacent: `b = ${show(b)}`, opposite: `a = ${show(a)}`, height: angleA < 90 ? `h = ${show(h)}` : '' } },
      summary: `Angle A ${angleA}°, AC = ${show(b)}, BC = ${show(a)} swung about C: ${verdict.toLowerCase()}.`
    },
    insight: reason
  };
}

export const sineCosineExplorer = {
  id: 'sine-cosine-explorer',
  topicId: 'sine-cosine-rules',
  title: 'Move a corner: the sine and cosine rules hold',
  summary: 'Drag corner C and watch a/sin A, b/sin B and c/sin C stay equal to the circle’s diameter while the cosine rule and three area formulas agree. Then swing side a in the ambiguous case and see no, one or two triangles.',
  controls: [
    {
      id: 'mode',
      label: 'Show',
      type: 'choice',
      options: [
        { id: 'drag', label: 'Move corner C' },
        { id: 'ssa', label: 'Ambiguous case (SSA)' }
      ],
      default: 'drag'
    },
    { id: 'cx', label: 'C across', type: 'range', min: -3, max: 11, step: 0.5, default: 3, showWhen: { mode: 'drag' } },
    { id: 'cy', label: 'C up', type: 'range', min: 1, max: 9, step: 0.5, default: 5, showWhen: { mode: 'drag' } },
    { id: 'angleA', label: 'Angle A', type: 'range', min: 15, max: 150, step: 15, default: 30, unit: '°', showWhen: { mode: 'ssa' } },
    { id: 'sideB', label: 'Side b = AC', type: 'range', min: 4, max: 12, step: 1, default: 10, showWhen: { mode: 'ssa' } },
    { id: 'sideA', label: 'Side a = BC (it swings)', type: 'range', min: 1, max: 14, step: 0.5, default: 4, showWhen: { mode: 'ssa' } }
  ],
  compute(values) {
    return values.mode === 'ssa' ? ssaMode(values) : dragMode(values);
  },
  tasks: [
    {
      id: 'right-at-c',
      prompt: 'Move C until the angle at C is exactly 90°. What happens to the cosine rule?',
      check: (values, n) => n.mode === 'drag' && Math.abs(n.C - 90) < 1e-6,
      solution: { mode: 'drag', cx: 4, cy: 4 }
    },
    {
      id: 'diameter-ten',
      prompt: 'Place C so that a/sin A, b/sin B and c/sin C all equal 10.',
      check: (values, n) => n.mode === 'drag' && Math.abs(n.twoR - 10) < 1e-6,
      solution: { mode: 'drag', cx: 1, cy: 7 }
    },
    {
      id: 'two-triangles',
      prompt: 'In the ambiguous case, set the sides so that side a meets the base twice: two different triangles.',
      check: (values, n) => n.mode === 'ssa' && n.count === 2,
      solution: { mode: 'ssa', angleA: 30, sideB: 10, sideA: 6 }
    }
  ]
};

export const sineCosineRulesSims = [sineCosineExplorer];
