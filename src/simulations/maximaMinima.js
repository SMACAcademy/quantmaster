/**
 * Simulation: slide the objective line across a feasible region (maxima-minima).
 *
 * Two small production plans, each a feasible region in the first quadrant.
 * Sliders set the profit on each product (Z = p·x + q·y) and the value of Z;
 * the dashed line p·x + q·y = Z moves across the region, and the readouts say
 * whether it cuts the region, only touches it at its last point, or has left
 * it. The corner values come from the corner-point method in
 * utils/optimisation/lp.js; whole-number points can be dotted in.
 */

import { cornerMethod, constraintText, latticePoints, pointText } from '../utils/optimisation/lp.js';

export const LP_SCENES = {
  farm: {
    label: 'Farm: wheat and mustard',
    x: 'Acres of wheat (x)',
    y: 'Acres of mustard (y)',
    constraints: [
      { a: 2, b: 1, op: '<=', c: 16 },
      { a: 1, b: 1, op: '<=', c: 10 },
      { a: 1, b: 3, op: '<=', c: 24 }
    ],
    limits: 'Water 2x + y ≤ 16, land x + y ≤ 10, labour x + 3y ≤ 24.',
    axis: { max: 10, step: 2 }
  },
  workshop: {
    label: 'Workshop: chairs and tables',
    x: 'Chairs (x)',
    y: 'Tables (y)',
    constraints: [
      { a: 1, b: 1, op: '<=', c: 10 },
      { a: 1, b: 3, op: '<=', c: 18 }
    ],
    limits: 'Cutting x + y ≤ 10 hours, polishing x + 3y ≤ 18 hours.',
    axis: { max: 12, step: 2 }
  }
};

export const objectiveLine = {
  id: 'objective-line',
  topicId: 'maxima-minima',
  title: 'Slide the profit line across the region',
  summary: 'Set the profit on each product, then slide the line Z = px + qy across the feasible region. The last corner it touches is the best plan; change the profits and watch the best corner move.',
  controls: [
    {
      id: 'scene',
      label: 'Plan',
      type: 'choice',
      options: Object.entries(LP_SCENES).map(([id, s]) => ({ id, label: s.label })),
      default: 'farm'
    },
    { id: 'p', label: 'Profit on x (p)', type: 'range', min: 1, max: 10, step: 1, default: 3 },
    { id: 'q', label: 'Profit on y (q)', type: 'range', min: 1, max: 10, step: 1, default: 2 },
    { id: 'level', label: 'Value of Z (slides the line)', type: 'range', min: 1, max: 100, step: 1, default: 10 },
    {
      id: 'dots',
      label: 'Whole-number points',
      type: 'choice',
      options: [
        { id: 'off', label: 'Hide' },
        { id: 'on', label: 'Show' }
      ],
      default: 'off'
    }
  ],
  compute(values) {
    const scene = LP_SCENES[values.scene];
    const { p, q, level } = values;
    const lp = cornerMethod(scene.constraints, { p, q }, 'max');
    const status = level > lp.best ? 'outside' : level === lp.best ? 'touches' : 'cuts';
    const bestText = lp.bestCorners.map(pointText).join(' and ');
    const table = lp.corners.map((pt, i) => `${pointText(pt)} → ${lp.values[i]}`).join(', ');
    const statusText = {
      cuts: 'Cuts through the region: a better plan lies further out.',
      touches: `Touches the region only at ${bestText}: the best plan.`,
      outside: 'Has left the region: no plan earns this much.'
    }[status];
    return {
      numbers: { best: lp.best, bestCorners: lp.bestCorners, corners: lp.corners, values: lp.values, ties: lp.bestCorners.length, status, level },
      readouts: [
        { label: 'Limits', value: scene.limits },
        { label: `Z = ${p}x + ${q}y at the corners`, value: table },
        { label: `The line Z = ${level}`, value: statusText },
        { label: 'Best corner', value: `${bestText}, Z = ${lp.best}` }
      ],
      plot: {
        kind: 'feasible',
        figure: {
          type: 'feasible',
          x: { ...scene.axis, label: scene.x },
          y: { ...scene.axis, label: scene.y },
          constraints: scene.constraints,
          objective: { p, q, value: level, label: `Z = ${level}` },
          highlight: status === 'touches' && lp.bestCorners.length === 1 ? lp.bestCorners[0] : undefined,
          points: values.dots === 'on' ? latticePoints(scene.constraints, scene.axis.max) : undefined
        },
        summary: `Feasible region with corners ${lp.corners.map(pointText).join(', ')} bounded by ${scene.constraints.map(constraintText).join(', ')}. The dashed line ${p}x + ${q}y = ${level} ${status === 'cuts' ? 'cuts through it' : status === 'touches' ? `touches it at ${bestText}` : 'misses it'}.`
      },
      insight:
        lp.bestCorners.length > 1
          ? `The profit line is parallel to an edge, so ${bestText} tie at Z = ${lp.best}, and so does every point of the edge between them.`
          : status === 'touches'
            ? `As Z grows the line moves outward, parallel to itself; the last point of the region it touches is the corner ${bestText}.`
            : 'Lines with the same profit ratio are parallel. Slide Z up until the line is about to leave the region.'
    };
  },
  tasks: [
    {
      id: 'last-touch',
      prompt: 'With profits 3 and 2 on the farm, slide Z until the line just touches the region at one corner.',
      check: (values, n) => values.scene === 'farm' && values.p === 3 && values.q === 2 && n.status === 'touches',
      solution: { scene: 'farm', p: 3, q: 2, level: 26 }
    },
    {
      id: 'move-best',
      prompt: 'On the farm, change the two profits so that the best corner is (3, 7).',
      check: (values, n) => values.scene === 'farm' && n.ties === 1 && n.bestCorners[0][0] === 3 && n.bestCorners[0][1] === 7,
      solution: { scene: 'farm', p: 1, q: 2 }
    },
    {
      id: 'tie',
      prompt: 'Make two corners tie for the best, so that a whole edge of the region is optimal.',
      check: (values, n) => n.ties >= 2,
      solution: { scene: 'farm', p: 1, q: 1 }
    }
  ]
};

export const maximaMinimaSims = [objectiveLine];
