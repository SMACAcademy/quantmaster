/**
 * Quartiles, percentiles, box plots, the normal curve, scatter plots and
 * rescaling (quartiles-percentiles).
 *
 * Answers come from utils/stats/quartiles.js. Each `verify` takes another
 * route: quartiles by the two interpolating spreadsheet methods (the data is
 * built with ties beside every quartile position, so every method must
 * agree), counting below a candidate in a list of scores, the area under the
 * curve by Simpson's rule, a correlation by the computing formula instead of
 * deviations, a box plot rebuilt from a data set that has those five numbers,
 * and a rescaled data set recomputed value by value.
 */

import { fmt } from '../core.js';
import {
  boxSummary,
  describeCorrelation,
  normalDensity,
  pearson,
  percentBelow,
  quartiles,
  rulePercent,
  transformMeasures
} from '../../utils/stats/quartiles.js';

const TOPIC = 'quartiles-percentiles';
const list = (values) => values.map((v) => fmt(v)).join(', ');
const pct = (v) => `${fmt(v)}%`;

/**
 * n sorted whole numbers (n a multiple of 4) with equal values on both sides of
 * each quartile position, so every quartile method gives the same Q1 and Q3.
 */
function tiedData(rng, n, start = rng.int(5, 30)) {
  const k = n / 4;
  const s = [start];
  for (let i = 1; i < n; i++) s.push(s[i - 1] + rng.int(1, 6));
  s[k] = s[k - 1];
  s[3 * k] = s[3 * k - 1];
  return s;
}

const iqrBy = (values, method) => {
  const q = quartiles(values, method);
  return q.q3 - q.q1;
};

/** Area under the standard normal curve from a to b (∞ taken as 8), by Simpson's rule. */
function simpson(a, b) {
  const lo = Math.max(a, -8);
  const hi = Math.min(b, 8);
  const n = 400;
  const h = (hi - lo) / n;
  let total = normalDensity(lo) + normalDensity(hi);
  for (let i = 1; i < n; i++) total += (i % 2 ? 4 : 2) * normalDensity(lo + i * h);
  return ((total * h) / 3) * 100;
}

/** Correlation by the computing formula (sums of products), not by deviations from the means. */
function rBySums(points) {
  const n = points.length;
  let sx = 0;
  let sy = 0;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (const [x, y] of points) {
    sx += x;
    sy += y;
    sxy += x * y;
    sxx += x * x;
    syy += y * y;
  }
  return (n * sxy - sx * sy) / Math.sqrt((n * sxx - sx * sx) * (n * syy - sy * sy));
}

/** The z range of a normal-curve question, open ends as ±Infinity. */
const ends = ({ a, b }) => [a ?? -Infinity, b ?? Infinity];

const NAMES = ['Asha', 'Ravi', 'Meena', 'Kiran', 'Farhan', 'Divya', 'Joseph', 'Lakshmi', 'Arjun', 'Neha'];
const SUBJECTS = [
  ['Physics', 'Chemistry'],
  ['History', 'Geography'],
  ['English', 'Economics'],
  ['Biology', 'Mathematics']
];

export const quartilesPercentilesTemplates = [
  {
    id: 'qp-gen-iqr',
    version: 1,
    topicId: TOPIC,
    conceptId: 'qp-quartiles',
    difficulty: 'easy',
    type: 'numerical_input',
    formulaIds: ['qp-quartile-f', 'qp-iqr-f'],
    estimatedSeconds: 50,
    params(rng) {
      const n = rng.pick([8, 8, 12]);
      const sorted = tiedData(rng, n);
      return { n, sorted, shown: rng.shuffle(sorted), context: rng.pick(['goals scored by a team in its matches', 'books borrowed from a library each day', 'minutes late for each bus', 'runs scored in each over']) };
    },
    answer: ({ sorted }) => boxSummary(sorted).iqr,
    verify: ({ shown }, value) => iqrBy(shown, 'linear') === value && iqrBy(shown, 'n-plus-1') === value && iqrBy(shown, 'halves-inclusive') === value,
    render({ n, sorted, shown, context }) {
      const half = n / 2;
      const { q1, q3, iqr } = boxSummary(sorted);
      return {
        question: `These ${n} values are the ${context}: ${list(shown)}. What is the interquartile range?`,
        explanation: `Sorted: ${list(sorted)}. The lower half is the first ${half} values, ${list(sorted.slice(0, half))}, with median Q1 = ${fmt(q1)}; the upper half ${list(sorted.slice(half))} has median Q3 = ${fmt(q3)}. IQR = ${fmt(q3)} − ${fmt(q1)} = ${fmt(iqr)}.`,
        solutionSteps: [`Sort: ${list(sorted)}.`, `Q1 = median of the lower ${half} = ${fmt(q1)}.`, `Q3 = median of the upper ${half} = ${fmt(q3)}.`, `IQR = ${fmt(iqr)}.`],
        method: 'Sort, split into halves, take the median of each half, subtract.',
        hints: ['Sort the values first.', `With ${n} values each half has ${half}. Q1 and Q3 are the medians of the halves.`],
        commonMistakes: ['Giving the range (largest − smallest) instead of Q3 − Q1.', 'Finding the quartiles before sorting.']
      };
    }
  },
  {
    id: 'qp-gen-percentile-rank',
    version: 1,
    topicId: TOPIC,
    conceptId: 'qp-percentiles',
    difficulty: 'easy',
    type: 'single_choice',
    formulaIds: ['qp-percentile-f'],
    answerDecimals: 1,
    formatValue: (v) => fmt(v, 1),
    estimatedSeconds: 40,
    params(rng) {
      const total = rng.pick([20, 25, 40, 50, 80, 200, 400, 500]);
      const above = rng.int(1, Math.floor(total / 2));
      const below = total - above - 1;
      if (((below * 1000) / total) % 1 !== 0) return null;
      return { total, above, name: rng.pick(NAMES) };
    },
    answer: ({ total, above }) => ((total - above - 1) / total) * 100,
    distractors: ({ total, above }) => [
      { value: ((total - above) / total) * 100, why: 'counted the student among those below' },
      { value: (above / total) * 100, why: 'the percentage above' },
      { value: total - above - 1, why: 'the number below, not a percentage' },
      { value: ((above + 1) / total) * 100, why: 'the percentage at or above' }
    ],
    verify({ total, above }, value) {
      // Scores 1 to total; the student is the one with exactly `above` scores higher.
      const scores = Array.from({ length: total }, (_, i) => i + 1);
      const mine = total - above;
      return Math.abs(percentBelow(scores, mine) - value) < 1e-9;
    },
    render({ total, above, name }, { fmt: f }) {
      const below = total - above - 1;
      return {
        question: `In a group of ${total} with no tied scores, exactly ${above} scored higher than ${name}. ${name}'s percentile rank is the percentage of the group who scored below. What is it?`,
        explanation: `Below ${name}: ${total} − ${above} − 1 = ${below} (everyone except those above and ${name}). ${below} ÷ ${total} × 100 = ${f(((total - above - 1) / total) * 100)}.`,
        solutionSteps: [`Below = ${total} − ${above} − 1 = ${below}.`, `Percentile rank = ${below} ÷ ${total} × 100 = ${f((below / total) * 100)}.`],
        method: 'Count those strictly below, divide by the total, times 100.',
        hints: [`How many scored below ${name}? Leave ${name} out.`, `${below} are below. What percent of ${total} is that?`],
        commonMistakes: [`Counting ${name} among those below.`, 'Giving the percentage above instead of below.', 'Giving the count instead of a percentage.']
      };
    }
  },
  {
    id: 'qp-gen-zscore',
    version: 1,
    topicId: TOPIC,
    conceptId: 'qp-normal',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['qp-z-f'],
    formatValue: (v) => v,
    estimatedSeconds: 60,
    params(rng) {
      const sds = [4, 5, 6, 8, 10, 12, 15, 20];
      const zs = [0.5, 1, 1.5, 2, 2.5];
      // The better z-score gets the smaller (or equal) gap above the mean, so comparing raw marks misleads.
      let found = null;
      for (let attempt = 0; attempt < 30 && !found; attempt++) {
        const zHi = rng.pick(zs.slice(1));
        const zLo = rng.pick(zs.filter((z) => z < zHi));
        const sdHi = rng.pick(sds);
        const sdLo = rng.pick(sds);
        const dHi = zHi * sdHi;
        const dLo = zLo * sdLo;
        if (Number.isInteger(dHi) && Number.isInteger(dLo) && dHi <= dLo) found = { zHi, zLo, sdHi, sdLo };
      }
      if (!found) return null;
      const firstBetter = rng.chance(0.5);
      const [z1, sd1, z2, sd2] = firstBetter ? [found.zHi, found.sdHi, found.zLo, found.sdLo] : [found.zLo, found.sdLo, found.zHi, found.sdHi];
      const d1 = z1 * sd1;
      const d2 = z2 * sd2;
      const mean1 = rng.int(40, 75);
      const mean2 = rng.int(40, 75);
      return { subjects: rng.pick(SUBJECTS), name: rng.pick(NAMES), mean1, sd1, x1: mean1 + d1, mean2, sd2, x2: mean2 + d2 };
    },
    answer: ({ subjects, mean1, sd1, x1, mean2, sd2, x2 }) => ((x1 - mean1) / sd1 > (x2 - mean2) / sd2 ? subjects[0] : subjects[1]),
    distractors: ({ subjects, mean1, sd1, x1, mean2, sd2, x2 }) => {
      const better = (x1 - mean1) / sd1 > (x2 - mean2) / sd2 ? 0 : 1;
      return [
        { value: subjects[1 - better], why: 'compared marks above the mean, or the scores themselves' },
        { value: 'Equally well in both', why: 'thought the same kind of score means the same standing' },
        { value: 'It cannot be decided without the number of students', why: 'thought class size matters' }
      ];
    },
    verify: ({ subjects, mean1, sd1, x1, mean2, sd2, x2 }, value) => {
      // Cross-multiplied: (x1 − m1) × sd2 against (x2 − m2) × sd1.
      const left = (x1 - mean1) * sd2;
      const right = (x2 - mean2) * sd1;
      return left !== right && value === (left > right ? subjects[0] : subjects[1]);
    },
    render({ subjects, name, mean1, sd1, x1, mean2, sd2, x2 }) {
      const z1 = (x1 - mean1) / sd1;
      const z2 = (x2 - mean2) / sd2;
      return {
        question: `${name} scored ${x1} in ${subjects[0]}, where the class mean was ${mean1} and the standard deviation ${sd1}, and ${x2} in ${subjects[1]}, where the mean was ${mean2} and the standard deviation ${sd2}. Relative to the class, in which subject did ${name} do better?`,
        explanation: `Compare z-scores. ${subjects[0]}: (${x1} − ${mean1}) ÷ ${sd1} = ${fmt(z1)}. ${subjects[1]}: (${x2} − ${mean2}) ÷ ${sd2} = ${fmt(z2)}. The larger z is in ${z1 > z2 ? subjects[0] : subjects[1]}. Marks above the mean (${x1 - mean1} and ${x2 - mean2}) mislead because the spreads differ.`,
        solutionSteps: [`${subjects[0]}: z = ${x1 - mean1} ÷ ${sd1} = ${fmt(z1)}.`, `${subjects[1]}: z = ${x2 - mean2} ÷ ${sd2} = ${fmt(z2)}.`, `Better: ${z1 > z2 ? subjects[0] : subjects[1]}.`],
        method: 'Turn each score into a z-score and compare.',
        hints: ['How many standard deviations above the mean is each score?', 'z = (score − mean) ÷ SD.'],
        commonMistakes: ['Comparing marks above the mean without dividing by the SD.', 'Comparing the raw scores.']
      };
    }
  },
  {
    id: 'qp-gen-normal-percent',
    version: 1,
    topicId: TOPIC,
    conceptId: 'qp-normal',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['qp-empirical-f', 'qp-z-f'],
    answerDecimals: 2,
    formatValue: pct,
    estimatedSeconds: 60,
    params(rng) {
      const mean = rng.pick([50, 60, 100, 160, 200, 500, 1000, 1200]);
      const sd = rng.pick(mean >= 500 ? [50, 100, 150, 200] : mean >= 100 ? [5, 8, 10, 15, 20] : [4, 5, 6, 8, 10]);
      const shape = rng.pick(['between', 'between', 'above', 'below']);
      // z of the two ends; null is an open end (a tail).
      let a = null;
      let b = null;
      if (shape === 'between') {
        a = rng.int(-3, 2);
        b = rng.int(a + 1, 3);
        if (a === -b) return null; // ±k is the plain rule; ask uneven ranges.
      } else if (shape === 'above') a = rng.int(-2, 2);
      else b = rng.int(-2, 2);
      if (shape !== 'between' && (a === 0 || b === 0)) return null; // half the curve is too easy
      return { mean, sd, a, b, context: rng.pick(['the weights of packets (in grams)', 'the scores on an aptitude test', 'the heights of plants (in cm)', 'the times taken to finish a task (in seconds)']) };
    },
    answer: (p) => rulePercent(...ends(p)),
    distractors: (p) => {
      const [a, b] = ends(p);
      const right = rulePercent(a, b);
      const k = Math.max(Math.abs(Number.isFinite(a) ? a : 0), Math.abs(Number.isFinite(b) ? b : 0), 1);
      const options = [
        { value: rulePercent(-k, k), why: `used the whole ±${k} SD band` },
        { value: 100 - right, why: 'gave the part outside the range' },
        { value: Number.isFinite(a) && Number.isFinite(b) && a < 0 && b > 0 ? rulePercent(0, b) : null, why: 'counted only one side of the mean' },
        { value: Number.isFinite(a) && Number.isFinite(b) && a < 0 && b > 0 ? rulePercent(a, 0) : null, why: 'counted only one side of the mean' },
        { value: !Number.isFinite(b) && a > 0 ? (100 - rulePercent(-a, a)) : null, why: 'took both tails instead of one' },
        { value: !Number.isFinite(a) && b < 0 ? (100 - rulePercent(b, -b)) : null, why: 'took both tails instead of one' },
        { value: right + 13.5 <= 100 ? right + 13.5 : right - 13.5, why: 'added one band too many' }
      ];
      return options.filter((o) => o.value === null || Math.abs(o.value - right) >= 1);
    },
    // The rule rounds the bands, so it is within half a percent of the true area.
    verify: (p, value) => Math.abs(simpson(...ends(p)) - value) < 0.5,
    render(p, { fmt: f }) {
      const { mean, sd, context } = p;
      const [a, b] = ends(p);
      const val = (z) => fmt(mean + z * sd);
      const range = Number.isFinite(a) && Number.isFinite(b) ? `between ${val(a)} and ${val(b)}` : Number.isFinite(a) ? `above ${val(a)}` : `below ${val(b)}`;
      const zText = Number.isFinite(a) && Number.isFinite(b) ? `z from ${fmt(a)} to ${fmt(b)}` : Number.isFinite(a) ? `z above ${fmt(a)}` : `z below ${fmt(b)}`;
      const answer = rulePercent(a, b);
      return {
        question: `${context.charAt(0).toUpperCase()}${context.slice(1)} are approximately normal with mean ${fmt(mean)} and standard deviation ${fmt(sd)}. By the 68–95–99.7 rule, about what percent are ${range}?`,
        explanation: `In z-scores the range is ${zText}. Add the bands of the rule (34%, 13.5%, 2.35% and 0.15% on each side of the mean): ${f(answer)}.`,
        solutionSteps: [`z = (value − ${fmt(mean)}) ÷ ${fmt(sd)}: ${zText}.`, 'Bands each side: 0–1 SD 34%, 1–2 SD 13.5%, 2–3 SD 2.35%, beyond 3 SD 0.15%.', `Total ${f(answer)}.`],
        method: 'Convert the ends to z-scores, split at the mean, and add the bands.',
        hints: [`How many SDs from ${fmt(mean)} is each end?`, 'Add the 34%, 13.5%, 2.35% and 0.15% bands that lie in the range.'],
        commonMistakes: ['Using the symmetric 68% or 95% when the range is not symmetric.', 'Taking both tails when only one is asked for.']
      };
    }
  },
  {
    id: 'qp-gen-boxplot',
    version: 1,
    topicId: TOPIC,
    conceptId: 'qp-boxplots',
    difficulty: 'easy',
    type: 'single_choice',
    formulaIds: ['qp-five-f', 'qp-iqr-f'],
    formatValue: (v) => fmt(v),
    estimatedSeconds: 35,
    params(rng) {
      const five = [rng.int(2, 8) * 5];
      for (let i = 0; i < 4; i++) five.push(five[i] + rng.int(1, 5) * 5);
      const [min, q1, median, q3, max] = five;
      const iqr = q3 - q1;
      if (min < q1 - 1.5 * iqr || max > q3 + 1.5 * iqr) return null;
      const axisMin = Math.floor((min - 5) / 10) * 10;
      const axisMax = Math.ceil((max + 5) / 10) * 10;
      if ((axisMax - axisMin) / 10 > 14) return null;
      return { min, q1, median, q3, max, axisMin, axisMax, ask: rng.pick(['iqr', 'range', 'upper']), label: rng.pick(['Marks', 'Minutes', 'Daily visitors', 'Weight (kg)']) };
    },
    answer: ({ min, q1, q3, max, median, ask }) => (ask === 'iqr' ? q3 - q1 : ask === 'range' ? max - min : max - median),
    distractors: ({ min, q1, median, q3, max }) => [
      { value: q3 - q1, why: 'the IQR' },
      { value: max - min, why: 'the range' },
      { value: q3 - median, why: 'only the right part of the box' },
      { value: median - q1, why: 'only the left part of the box' },
      { value: max - q3, why: 'the upper whisker' },
      { value: median, why: 'the median' }
    ],
    verify({ min, q1, median, q3, max, ask }, value) {
      // A 12-value data set with exactly this summary, recomputed by an interpolating method.
      const data = [min, (min + q1) / 2, q1, q1, (q1 + median) / 2, median, median, (median + q3) / 2, q3, q3, (q3 + max) / 2, max];
      const box = boxSummary(data);
      const lin = quartiles(data, 'linear');
      if (box.outliers.length || lin.q1 !== q1 || lin.q3 !== q3 || box.median !== median) return false;
      const want = ask === 'iqr' ? lin.q3 - lin.q1 : ask === 'range' ? box.max - box.min : box.max - box.median;
      return want === value;
    },
    render({ min, q1, median, q3, max, axisMin, axisMax, ask, label }) {
      const what = { iqr: 'the interquartile range', range: 'the range', upper: 'the difference between the largest value and the median' }[ask];
      const working = ask === 'iqr' ? `Q3 − Q1 = ${q3} − ${q1} = ${q3 - q1}` : ask === 'range' ? `max − min = ${max} − ${min} = ${max - min}` : `max − median = ${max} − ${median} = ${max - median}`;
      return {
        question: `The box plot shows a set of data. What is ${what}?`,
        figure: {
          type: 'boxplot',
          axis: { min: axisMin, max: axisMax, step: 10, minor: 5, label },
          plots: [{ min, q1, median, q3, max }],
          caption: 'Box plot',
          ariaSummary: `A box plot: whiskers from ${min} to ${max}, box from ${q1} to ${q3}, median at ${median}.`
        },
        explanation: `Read the five numbers: minimum ${min}, Q1 ${q1}, median ${median}, Q3 ${q3}, maximum ${max}. ${working}.`,
        solutionSteps: [`Whiskers: ${min} and ${max}. Box: ${q1} to ${q3}. Median: ${median}.`, working + '.'],
        method: 'The box is Q1 to Q3 with the median inside; the whiskers reach the minimum and maximum.',
        hints: ['Read the ends of the whiskers, the edges of the box and the line inside it.', ask === 'iqr' ? 'The IQR is the length of the box.' : ask === 'range' ? 'The range runs whisker end to whisker end.' : 'Start at the median line and go to the right whisker end.'],
        commonMistakes: ['Reading the IQR from the whiskers instead of the box.', 'Confusing the median line with the middle of the box.']
      };
    }
  },
  {
    id: 'qp-gen-scatter',
    version: 1,
    topicId: TOPIC,
    conceptId: 'qp-scatter',
    difficulty: 'easy',
    type: 'single_choice',
    formulaIds: ['qp-scatter-f'],
    formatValue: (v) => v,
    estimatedSeconds: 30,
    params(rng) {
      const kind = rng.pick(['strong+', 'strong-', 'weak+', 'weak-', 'none']);
      const sign = kind.endsWith('-') ? -1 : 1;
      const slope = kind === 'none' ? 0 : kind.startsWith('strong') ? 6 : 2;
      const noise = kind.startsWith('strong') ? 6 : 22;
      const points = [];
      for (let x = 1; x <= 10; x++) {
        const y = 50 + sign * slope * (x - 5.5) + rng.int(-noise, noise);
        if (y < 2 || y > 98) return null;
        points.push([x, y]);
      }
      const r = pearson(points);
      const a = Math.abs(r);
      const clear = kind.startsWith('strong') ? a >= 0.85 : kind === 'none' ? a <= 0.12 : a >= 0.25 && a <= 0.45;
      if (!clear || (kind !== 'none' && Math.sign(r) !== sign)) return null;
      return { points, pair: rng.pick([['Score on test 1', 'Score on test 2'], ['Week of the season', 'Points scored'], ['Practice sessions', 'Rating'], ['Day of the trial', 'Reading']]) };
    },
    answer: ({ points }) => describeCorrelation(pearson(points)),
    distractors: ({ points }) =>
      ['Strong positive correlation', 'Strong negative correlation', 'Weak positive correlation', 'Weak negative correlation', 'No clear correlation']
        .filter((t) => t !== describeCorrelation(pearson(points)))
        .map((value) => ({ value, why: 'misread the direction or the spread' })),
    verify: ({ points }, value) => describeCorrelation(rBySums(points)) === value,
    render({ points, pair }) {
      const r = pearson(points);
      const word = describeCorrelation(r);
      const direction = Math.abs(r) < 0.2 ? 'the points show no upward or downward trend' : r > 0 ? 'the points rise from left to right' : 'the points fall from left to right';
      const spread = Math.abs(r) < 0.2 ? '' : Math.abs(r) >= 0.8 ? ', and they lie close to a straight line' : ', but they are widely scattered about any line';
      return {
        question: 'Which best describes the relationship shown in the scatter plot?',
        figure: {
          type: 'scatter',
          x: { min: 0, max: 10, step: 2, label: pair[0] },
          y: { min: 0, max: 100, step: 20, label: pair[1] },
          points,
          caption: 'Scatter plot',
          ariaSummary: `Ten points: ${points.map(([x, y]) => `(${x}, ${y})`).join(', ')}.`
        },
        explanation: `Here ${direction}${spread}: ${word.toLowerCase()} (r ≈ ${fmt(r, 2)}).`,
        solutionSteps: [`Direction: ${direction}.`, `Strength: ${Math.abs(r) >= 0.8 ? 'tight about a line → strong' : Math.abs(r) < 0.2 ? 'no trend' : 'loose about the trend → weak'}.`],
        method: 'The direction gives the sign; how tightly the points hug a line gives the strength.',
        hints: ['As you move right, do the points tend to go up, down or neither?', 'Are they close to a straight line or widely spread around it?'],
        commonMistakes: ['Reading a loose cloud as a strong correlation.', 'Reading the direction backwards.']
      };
    }
  },
  {
    id: 'qp-gen-transform',
    version: 1,
    topicId: TOPIC,
    conceptId: 'qp-transform',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['qp-transform-f'],
    answerDecimals: 2,
    formatValue: (v) => fmt(v, 2),
    estimatedSeconds: 50,
    params(rng) {
      const data = tiedData(rng, 8, rng.int(10, 40));
      const k = rng.pick([2, 3, 4, 5, 0.5]);
      const c = rng.pick([-10, -5, 5, 10, 15, 20, 25]);
      if (data.some((v) => k * v + c <= 0)) return null;
      return { data, k, c, ask: rng.pick(['median', 'iqr', 'range', 'q1']) };
    },
    answer: ({ data, k, c, ask }) => {
      const b = boxSummary(data);
      return transformMeasures({ median: b.median, q1: b.q1, q3: b.q3, iqr: b.iqr, range: b.range }, k, c)[ask];
    },
    distractors: ({ data, k, c, ask }) => {
      const b = boxSummary(data);
      const old = ask === 'median' ? b.median : ask === 'iqr' ? b.iqr : ask === 'range' ? b.range : b.q1;
      const spread = ask === 'iqr' || ask === 'range';
      return [
        { value: k * old + c, why: 'applied the whole change to a spread' },
        { value: k * old, why: 'forgot the added constant' },
        { value: old + c, why: 'forgot the multiplier' },
        { value: old, why: 'thought nothing changes' },
        { value: (old + c) * k, why: 'added before multiplying' }
      ];
    },
    verify({ data, k, c, ask }, value) {
      const moved = boxSummary(data.map((v) => k * v + c));
      const want = ask === 'median' ? moved.median : ask === 'iqr' ? moved.iqr : ask === 'range' ? moved.range : moved.q1;
      return Math.abs(want - value) < 1e-9;
    },
    render({ data, k, c, ask }, { fmt: f }) {
      const b = boxSummary(data);
      const name = { median: 'median', iqr: 'interquartile range', range: 'range', q1: 'first quartile' }[ask];
      const old = ask === 'median' ? b.median : ask === 'iqr' ? b.iqr : ask === 'range' ? b.range : b.q1;
      const spread = ask === 'iqr' || ask === 'range';
      const change = `${k === 0.5 ? 'halved' : `multiplied by ${k}`} and then ${c > 0 ? `${c} is added` : `${-c} is subtracted`}`;
      const result = transformMeasures({ median: b.median, q1: b.q1, q3: b.q3, iqr: b.iqr, range: b.range }, k, c)[ask];
      return {
        question: `A data set has median ${fmt(b.median)}, first quartile ${fmt(b.q1)}, third quartile ${fmt(b.q3)} and range ${fmt(b.range)}. Every value is ${change}. What is the new ${name}?`,
        explanation: spread
          ? `A spread is multiplied by the multiplier and is not affected by a constant added to every value: ${fmt(k)} × ${fmt(old)} = ${f(result)}.`
          : `The ${name} goes through the same change as every value: ${fmt(k)} × ${fmt(old)} ${c > 0 ? '+' : '−'} ${Math.abs(c)} = ${f(result)}.`,
        solutionSteps: [spread ? `Old ${name}: ${fmt(old)}.` : `Old ${name}: ${fmt(old)}.`, spread ? `New = ${fmt(k)} × ${fmt(old)} = ${f(result)} (the ${c > 0 ? '+' : '−'}${Math.abs(c)} cancels).` : `New = ${fmt(k)} × ${fmt(old)} ${c > 0 ? '+' : '−'} ${Math.abs(c)} = ${f(result)}.`],
        method: 'Centres take the whole change; spreads take only the multiplier.',
        hints: [spread ? 'Does adding the same number to every value change how far apart they are?' : 'Every value, and so the ' + name + ', is multiplied first and then shifted.', `Old ${name} = ${fmt(old)}.`],
        commonMistakes: ['Adding the constant to a spread.', 'Forgetting the constant when the measure is a centre.']
      };
    }
  }
];
