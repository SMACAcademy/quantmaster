/**
 * Quantity I vs Quantity II on one scale (topic quantity-comparison): Quantity I
 * is a quadratic with two roots you set, Quantity II one value or the two
 * values ±k. The bank answer follows from where the values sit: entirely
 * apart (> or <), touching at one end (≥ or ≤), or overlapping (cannot be
 * established).
 */

import { QTY_OPTIONS, listText, quadraticText, rat, relation } from '../utils/quantityComparison.js';

const SHORT = {
  [QTY_OPTIONS[0]]: 'I > II',
  [QTY_OPTIONS[1]]: 'I < II',
  [QTY_OPTIONS[2]]: 'I ≥ II',
  [QTY_OPTIONS[3]]: 'I ≤ II'
};
const sign = (v) => String(v).replace('-', '−');

export const quantityLines = {
  id: 'quantity-lines',
  topicId: 'quantity-comparison',
  title: 'Every value of Quantity I against every value of Quantity II',
  summary: 'Quantity I is a quadratic whose two roots you set; Quantity II is one number, or the two values of y² = k². Both sit on one scale, and the answer follows from how the two sets of values lie: apart, touching at one end, or overlapping.',
  controls: [
    { id: 'p', label: 'Quantity I: first root of the quadratic', type: 'range', min: -10, max: 10, step: 1, default: 3 },
    { id: 'q', label: 'Quantity I: second root', type: 'range', min: -10, max: 10, step: 1, default: 4 },
    {
      id: 'kind',
      label: 'Quantity II',
      type: 'choice',
      options: [
        { id: 'value', label: 'One value: y = k' },
        { id: 'pm', label: 'Two values: y² = k²' }
      ],
      default: 'value'
    },
    { id: 'k', label: 'Quantity II: k', type: 'range', min: -10, max: 10, step: 1, default: -2 }
  ],
  compute({ p, q, kind, k }) {
    const ones = [...new Set([p, q])].sort((a, b) => a - b);
    const twos = kind === 'pm' ? [...new Set([-Math.abs(k), Math.abs(k)])].sort((a, b) => a - b) : [k];
    const answer = relation(ones.map((v) => rat(v)), twos.map((v) => rat(v)));
    const single = ones.length === 1 && twos.length === 1;
    const equal = answer === QTY_OPTIONS[4] && single;
    const badge = SHORT[answer] || (equal ? 'I = II' : 'Cannot be established');
    const [lo1, hi1, lo2, hi2] = [ones[0], ones.at(-1), twos[0], twos.at(-1)];

    const equationI = quadraticText(1, -(p + q), p * q, 'x');
    const equationII = kind === 'pm' ? `y² = ${k * k}` : `y = ${sign(k)}`;
    const valuesText = (vs) => listText(vs.map((v) => rat(v)));

    let insight;
    if (answer === QTY_OPTIONS[0]) insight = `Even the smallest value of Quantity I (${sign(lo1)}) is above the largest value of Quantity II (${sign(hi2)}), so I > II for every pair.`;
    else if (answer === QTY_OPTIONS[1]) insight = `Even the largest value of Quantity I (${sign(hi1)}) is below the smallest value of Quantity II (${sign(lo2)}), so I < II for every pair.`;
    else if (answer === QTY_OPTIONS[2]) insight = `The smallest value of Quantity I equals the largest of Quantity II (${sign(lo1)}): the two can be equal, but I is never below II. So I ≥ II.`;
    else if (answer === QTY_OPTIONS[3]) insight = `The largest value of Quantity I equals the smallest of Quantity II (${sign(hi1)}): the two can be equal, but I is never above II. So I ≤ II.`;
    else if (equal) insight = `Each quantity has the one value ${sign(lo1)}: I = II for certain.`;
    else insight = 'The values overlap: one pair has Quantity I above Quantity II and another has it below (or equal). No single relation holds, so the relation cannot be established.';

    const span = (vs, tone) => (vs.length > 1 ? [{ from: vs[0], to: vs.at(-1), tone }] : []);
    const point = (value, tone) => ({ value, label: sign(value), shape: 'dot', tone });
    return {
      numbers: { ones, twos, answer, badge, equal },
      readouts: [
        { label: 'Quantity I', value: `x, where ${equationI} → ${valuesText(ones)}` },
        { label: 'Quantity II', value: `y, where ${equationII} → ${valuesText(twos)}` },
        { label: 'Smallest I against largest II', value: `${sign(lo1)} against ${sign(hi2)}` },
        { label: 'Largest I against smallest II', value: `${sign(hi1)} against ${sign(lo2)}` },
        { label: 'Answer', value: answer }
      ],
      plot: {
        kind: 'numberlines',
        min: -12,
        max: 12,
        step: 1,
        labelStep: 2,
        badge,
        guides: [{ value: 0 }],
        rows: [
          { label: 'I', tone: 'arithmetic', bands: span(ones, 'arithmetic'), points: ones.map((v) => point(v, 'arithmetic')) },
          { label: 'II', tone: 'combinatorics', bands: span(twos, 'combinatorics'), points: twos.map((v) => point(v, 'combinatorics')) }
        ],
        summary: `Quantity I = ${valuesText(ones)}; Quantity II = ${valuesText(twos)}. ${badge}.`
      },
      insight
    };
  },
  tasks: [
    {
      id: 'touch',
      prompt: 'Keep the roots 3 and 4 and set Quantity II so that the answer is Quantity I ≥ Quantity II.',
      check: (values, n) => n.answer === QTY_OPTIONS[2],
      solution: { k: 3 }
    },
    {
      id: 'between',
      prompt: 'Put Quantity II strictly between the two roots of Quantity I, so that no relation can be established.',
      check: (values, n) => n.answer === QTY_OPTIONS[4] && !n.equal,
      solution: { p: -2, q: 4, k: 1 }
    },
    {
      id: 'plus-minus',
      prompt: 'Switch Quantity II to y² = k² (two values) and still make Quantity I > Quantity II.',
      check: (values, n) => values.kind === 'pm' && n.answer === QTY_OPTIONS[0],
      solution: { kind: 'pm', k: 2 }
    },
    {
      id: 'equal',
      prompt: 'Make the two quantities certainly equal: one value each, the same number.',
      check: (values, n) => n.equal,
      solution: { p: 5, q: 5, k: 5 }
    }
  ]
};

export const quantityComparisonSims = [quantityLines];
