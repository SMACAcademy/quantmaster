/**
 * Simulation: the box-plot builder and the normal curve (quartiles-percentiles).
 *
 * Box-plot mode: eleven values (nine fixed, the smallest and the largest on
 * sliders) and an optional twelfth point. The dot plot and the box plot
 * underneath redraw as the values move: Q1, the median and Q3 by the median
 * of halves, the 1.5 × IQR fences, and any value beyond them flagged as an
 * outlier. Normal mode: a z slider shades the middle, the upper tail or the
 * lower tail of a bell curve, with the area by the 68–95–99.7 rule (at whole
 * z) and exactly. The maths comes from utils/stats/quartiles.js.
 */

import { show } from './core.js';
import { boxSummary, median, normalDensity, normalPercent, rulePercent } from '../utils/stats/quartiles.js';

/** Nine fixed values each; the smallest and largest values come from sliders. */
export const BOX_DATA = {
  marks: { label: 'Quiz marks', middle: [14, 17, 19, 22, 24, 25, 27, 30, 33] },
  commute: { label: 'Commute (minutes)', middle: [16, 18, 18, 21, 23, 26, 26, 28, 31] }
};

const AXIS = { min: 0, max: 60, step: 10, minor: 5 };
const LOW_DEFAULT = 10;
const HIGH_DEFAULT = 36;

const list = (values) => (values.length ? values.map((v) => show(v)).join(', ') : 'none');

function shadeRange(shade, z) {
  if (shade === 'within') return [-Math.abs(z), Math.abs(z)];
  if (shade === 'above') return [z, Infinity];
  return [-Infinity, z];
}

function boxMode(values) {
  const set = BOX_DATA[values.data];
  const base = [values.low, ...set.middle, values.high];
  const data = values.extra === 'on' ? [...base, values.point] : base;
  const box = boxSummary(data);
  const without = boxSummary(base);
  const highIsOutlier = box.outliers.includes(values.high);
  const sorted = [...data].sort((a, b) => a - b);
  return {
    numbers: {
      mode: 'box',
      n: box.n,
      q1: box.q1,
      median: box.median,
      q3: box.q3,
      iqr: box.iqr,
      outliers: box.outliers,
      highIsOutlier,
      medianWithout: median(base),
      iqrWithout: without.iqr
    },
    readouts: [
      { label: 'Values (sorted)', value: sorted.map((v) => show(v)).join(', ') },
      { label: 'Five-number summary', value: `${show(box.min)}, ${show(box.q1, 2)}, ${show(box.median, 2)}, ${show(box.q3, 2)}, ${show(box.max)}` },
      { label: 'IQR = Q3 − Q1', value: `${show(box.q3, 2)} − ${show(box.q1, 2)} = ${show(box.iqr, 2)}` },
      { label: 'Fences (1.5 × IQR)', value: `${show(box.lowerFence, 2)} and ${show(box.upperFence, 2)}` },
      { label: 'Outliers', value: list(box.outliers) },
      { label: 'Range', value: show(box.range) }
    ],
    plot: {
      kind: 'boxdots',
      axis: { ...AXIS, label: set.label },
      values: data,
      box: { min: box.whiskerLow, q1: box.q1, median: box.median, q3: box.q3, max: box.whiskerHigh, outliers: box.outliers },
      fences: { lower: box.lowerFence, upper: box.upperFence },
      summary: `${box.n} values. Q1 ${show(box.q1, 2)}, median ${show(box.median, 2)}, Q3 ${show(box.q3, 2)}, IQR ${show(box.iqr, 2)}. Outliers: ${list(box.outliers)}.`
    },
    insight: box.outliers.length
      ? `${list(box.outliers)} ${box.outliers.length === 1 ? 'lies' : 'lie'} beyond a fence, 1.5 × IQR past the box, so the whisker stops at the last value inside and the outlier gets its own ring.`
      : values.extra === 'on'
        ? `With ${box.n} values (an even count) the halves have ${box.n / 2} values each, and the median is the mean of the two middle values.`
        : `With ${box.n} values (an odd count) the median, ${show(box.median)}, is left out and each half has ${(box.n - 1) / 2} values: Q1 and Q3 are their middles.`
  };
}

function normalMode(values) {
  const [a, b] = shadeRange(values.shade, values.z);
  const exact = normalPercent(a, b);
  const whole = Number.isInteger(values.z) && (a !== b);
  const rule = whole ? rulePercent(a, b) : null;
  const curve = [];
  for (let i = 0; i <= 140; i++) {
    const z = -3.5 + i * 0.05;
    curve.push([Number(z.toFixed(2)), normalDensity(z)]);
  }
  const lo = Math.max(a, -3.5);
  const hi = Math.min(b, 3.5);
  const shadePts = curve.filter(([z]) => z >= lo - 1e-9 && z <= hi + 1e-9);
  const where =
    values.shade === 'within' ? `between z = −${show(Math.abs(values.z), 1)} and z = ${show(Math.abs(values.z), 1)}` : values.shade === 'above' ? `above z = ${show(values.z, 1)}` : `below z = ${show(values.z, 1)}`;
  const ruleText = rule === null ? (a === b ? '0%' : 'The rule gives whole z only') : `${show(rule, 2)}%`;
  return {
    numbers: { mode: 'normal', shade: values.shade, z: values.z, exact, rule },
    readouts: [
      { label: 'Shaded', value: where },
      { label: '68–95–99.7 rule', value: ruleText },
      { label: 'Exact area', value: `${show(exact, 2)}%` },
      { label: 'A score at this z', value: `mean ${values.z < 0 ? '−' : '+'} ${show(Math.abs(values.z), 1)} × SD` }
    ],
    plot: {
      kind: 'xy',
      x: { min: -3.5, max: 3.5, label: 'z-score (standard deviations from the mean)' },
      y: { min: 0, max: 0.45, label: 'How common' },
      series: [
        { id: 'curve', points: curve, tone: 'data' },
        ...(shadePts.length > 1
          ? [
              { id: 'shade', points: shadePts, tone: 'data' },
              { id: 'base', points: [[shadePts[0][0], 0], [shadePts[shadePts.length - 1][0], 0]], tone: 'data' }
            ]
          : [])
      ],
      fills: shadePts.length > 1 ? [{ from: 'shade', to: 'base', tone: 'data' }] : [],
      guides: [-3, -2, -1, 1, 2, 3].map((g) => ({ axis: 'x', value: g })),
      summary: `Bell curve with the area ${where} shaded: ${show(exact, 2)}% exactly${rule === null ? '' : `, ${show(rule, 2)}% by the rule`}.`
    },
    insight:
      values.shade === 'within'
        ? 'Within 1, 2 and 3 standard deviations of the mean lie about 68%, 95% and 99.7% of the values.'
        : 'One tail is half of what lies outside the middle: above z = 1 is (100 − 68) ÷ 2 = 16%, above z = 2 is 2.5%.'
  };
}

export const boxPlotBuilder = {
  id: 'box-plot-builder',
  topicId: 'quartiles-percentiles',
  title: 'Build a box plot, then shade the bell curve',
  summary: 'Drag the smallest and largest values, or add a point, and watch Q1, the median, Q3, the fences and the outlier flags move. Then switch to the normal curve and shade the 68–95–99.7 areas with a z slider.',
  controls: [
    {
      id: 'mode',
      label: 'Show',
      type: 'choice',
      options: [
        { id: 'box', label: 'Box plot' },
        { id: 'normal', label: 'Normal curve' }
      ],
      default: 'box'
    },
    {
      id: 'data',
      label: 'Data',
      type: 'choice',
      options: Object.entries(BOX_DATA).map(([id, set]) => ({ id, label: set.label })),
      default: 'marks',
      showWhen: { mode: 'box' }
    },
    { id: 'low', label: 'Smallest value', type: 'range', min: 0, max: 14, step: 1, default: LOW_DEFAULT, showWhen: { mode: 'box' } },
    { id: 'high', label: 'Largest value', type: 'range', min: 33, max: 60, step: 1, default: HIGH_DEFAULT, showWhen: { mode: 'box' } },
    {
      id: 'extra',
      label: 'Add a point',
      type: 'choice',
      options: [
        { id: 'off', label: 'No' },
        { id: 'on', label: 'Yes' }
      ],
      default: 'off',
      showWhen: { mode: 'box' }
    },
    { id: 'point', label: 'New point', type: 'range', min: 0, max: 60, step: 1, default: 30, showWhen: { mode: 'box', extra: 'on' } },
    {
      id: 'shade',
      label: 'Shade',
      type: 'choice',
      options: [
        { id: 'within', label: 'Within ±z' },
        { id: 'above', label: 'Above z' },
        { id: 'below', label: 'Below z' }
      ],
      default: 'within',
      showWhen: { mode: 'normal' }
    },
    { id: 'z', label: 'z', type: 'range', min: -3, max: 3, step: 0.5, default: 1, showWhen: { mode: 'normal' } }
  ],
  compute(values) {
    return values.mode === 'normal' ? normalMode(values) : boxMode(values);
  },
  tasks: [
    {
      id: 'outlier',
      prompt: 'Drag the largest value until the box plot flags it as an outlier.',
      check: (values, n) => n.mode === 'box' && n.highIsOutlier,
      solution: { mode: 'box', high: 50 }
    },
    {
      id: 'same-median',
      prompt: 'Add a twelfth point that leaves the median exactly where it was.',
      check: (values, n) => n.mode === 'box' && values.extra === 'on' && n.median === n.medianWithout,
      solution: { mode: 'box', data: 'marks', low: LOW_DEFAULT, high: HIGH_DEFAULT, extra: 'on', point: 24 }
    },
    {
      id: 'top-tail',
      prompt: 'On the normal curve, shade the top 2.5% of values.',
      check: (values, n) => n.mode === 'normal' && n.rule === 2.5 && values.shade === 'above',
      solution: { mode: 'normal', shade: 'above', z: 2 }
    }
  ]
};

export const quartilesPercentilesSims = [boxPlotBuilder];
