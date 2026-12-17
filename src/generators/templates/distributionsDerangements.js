/**
 * Distributions, derangements and grid counting (distributions-derangements).
 *
 * Answers come from the formulas in utils/combinatorics/distributions.js
 * (inclusion–exclusion, Stirling and partition recurrences, C(n, k) × D(n − k),
 * line pairs, C(m + n, m)). Every `verify` counts the same thing by brute
 * force instead: every assignment of objects to boxes, every set partition
 * (as a restricted growth string), every partition listed largest part first,
 * every share within its limits, every permutation, every pair of grid lines,
 * and every string of right and up steps.
 */

import { fmt } from '../core.js';
import {
  binom,
  boundedCompositions,
  derangements,
  distributionCount,
  exactlyFixed,
  factorial,
  partitionsAtMost,
  partitionsExact,
  paths,
  pathsThrough,
  rectangles,
  squares,
  stirling2,
  surjections
} from '../../utils/combinatorics/distributions.js';

const TOPIC = 'distributions-derangements';

/* ------------------------- brute-force counters ------------------------- */

/** Assignments of n different objects to k different boxes that leave no box empty. */
function bruteOnto(n, k) {
  let count = 0;
  const box = Array(n).fill(0);
  for (let code = 0; code < k ** n; code++) {
    let c = code;
    for (let i = 0; i < n; i++) {
      box[i] = c % k;
      c = Math.floor(c / k);
    }
    if (new Set(box).size === k) count += 1;
  }
  return count;
}

/** Set partitions of n objects into exactly k blocks, as restricted growth strings. */
function bruteSetPartitions(n, k) {
  let count = 0;
  const walk = (i, blocks) => {
    if (i === n) {
      if (blocks === k) count += 1;
      return;
    }
    for (let b = 0; b <= blocks && b < k; b++) walk(i + 1, Math.max(blocks, b + 1));
  };
  walk(0, 0);
  return count;
}

/** Partitions of n into exactly k positive parts, listed largest part first. */
function brutePartitions(n, k) {
  let count = 0;
  const walk = (left, parts, max) => {
    if (parts === 0) {
      if (left === 0) count += 1;
      return;
    }
    for (let p = Math.min(max, left); p >= 1; p--) walk(left - p, parts - 1, p);
  };
  walk(n, k, n);
  return count;
}

/** Shares of n identical objects among k different boxes, each from lo to hi, counted one by one. */
function bruteBounded(n, k, lo, hi) {
  let count = 0;
  const walk = (left, boxes) => {
    if (boxes === 0) {
      if (left === 0) count += 1;
      return;
    }
    for (let x = lo; x <= Math.min(hi, left); x++) walk(left - x, boxes - 1);
  };
  walk(n, k);
  return count;
}

/** Permutations of n items with exactly r in their own place. */
function bruteFixed(n, r) {
  let count = 0;
  const used = Array(n).fill(false);
  const walk = (i, fixed) => {
    if (i === n) {
      if (fixed === r) count += 1;
      return;
    }
    for (let v = 0; v < n; v++) {
      if (used[v]) continue;
      used[v] = true;
      walk(i + 1, fixed + (v === i ? 1 : 0));
      used[v] = false;
    }
  };
  walk(0, 0);
  return count;
}

/** Rectangles, squares, or rectangles that are not squares, by every pair of vertical and horizontal lines. */
function bruteRects(cols, rows, ask) {
  let count = 0;
  for (let x1 = 0; x1 <= cols; x1++)
    for (let x2 = x1 + 1; x2 <= cols; x2++)
      for (let y1 = 0; y1 <= rows; y1++)
        for (let y2 = y1 + 1; y2 <= rows; y2++) {
          const square = x2 - x1 === y2 - y1;
          if (ask === 'rect' || (ask === 'square') === square) count += 1;
        }
  return count;
}

/** Shortest right/up routes from (0, 0) to (cols, rows), walked step by step, that meet every point of `via` and none of `avoid`. */
export function bruteRoutes(cols, rows, via = [], avoid = []) {
  let count = 0;
  const hit = (list, x, y) => list.some((p) => p.x === x && p.y === y);
  const walk = (x, y, met) => {
    if (hit(avoid, x, y)) return;
    const nowMet = met + (hit(via, x, y) ? 1 : 0);
    if (x === cols && y === rows) {
      if (nowMet === via.length) count += 1;
      return;
    }
    if (x < cols) walk(x + 1, y, nowMet);
    if (y < rows) walk(x, y + 1, nowMet);
  };
  walk(0, 0, 0);
  return count;
}

/* ------------------------------- wording ------------------------------- */

const ONTO_CONTEXTS = [
  { objects: 'different tasks', boxes: 'interns', each: 'every intern gets at least one task' },
  { objects: 'different gifts', boxes: 'children', each: 'every child gets at least one gift' },
  { objects: 'different files', boxes: 'reviewers', each: 'each reviewer gets at least one file' },
  { objects: 'different balls', boxes: 'boxes of different colours', each: 'no box is empty' }
];
const GROUP_CONTEXTS = [
  { people: 'people', groups: 'teams', note: 'The teams have no names' },
  { people: 'students', groups: 'study groups', note: 'The groups are not numbered or named' },
  { people: 'different toys', groups: 'identical bags', note: 'The bags look exactly alike' }
];
const ENVELOPE_CONTEXTS = [
  { item: 'letters', place: 'their own addressed envelopes', verb: 'put into the envelopes at random, one in each', right: 'in the right envelope' },
  { item: 'guests', place: 'their own hats', verb: 'handed back hats at random, one each', right: 'given their own hat' },
  { item: 'students', place: 'their own notebooks', verb: 'given back notebooks at random, one each', right: 'given their own notebook' }
];
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** b to the power e, written with a superscript: 3⁵. */
const pow = (b, e) => `${b}${String(e).replace(/\d/g, (d) => SUP[d])}`;
const BOXES = [['identical boxes', 'box'], ['identical bags', 'bag'], ['identical jars', 'jar']];

export const distributionsDerangementsTemplates = [
  {
    id: 'dd-gen-onto',
    version: 1,
    topicId: TOPIC,
    conceptId: 'dd-onto',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['dd-onto-f'],
    estimatedSeconds: 75,
    params(rng) {
      const k = rng.int(3, 4);
      const n = rng.int(k + 1, 7);
      return { n, k, ctx: rng.int(0, ONTO_CONTEXTS.length - 1) };
    },
    answer: ({ n, k }) => surjections(n, k),
    distractors: ({ n, k }) => [
      { value: k ** n, why: 'allowed an empty box' },
      { value: stirling2(n, k), why: 'treated the boxes as identical' },
      { value: k ** n - k * (k - 1) ** n, why: 'stopped after the first subtraction' },
      { value: binom(n, k) * factorial(k) * k ** (n - k), why: 'one each first, then the rest freely' },
      { value: binom(n - 1, k - 1), why: 'treated the objects as identical' }
    ],
    verify: ({ n, k }, value) => bruteOnto(n, k) === value,
    render({ n, k, ctx }, { fmt: f }) {
      const c = ONTO_CONTEXTS[ctx];
      const terms = [];
      for (let i = 0; i < k; i++) terms.push(`${i ? (i % 2 ? '− ' : '+ ') : ''}C(${k}, ${i}) × ${pow(k - i, n)}`);
      return {
        question: `${n} ${c.objects} are shared among ${k} ${c.boxes} so that ${c.each}. In how many ways can this be done?`,
        explanation: `All ways: ${pow(k, n)} = ${fmt(k ** n)}. Remove the ways that miss a chosen one of the ${k} (${k} × ${pow(k - 1, n)}), add back those that miss two (${binom(k, 2)} × ${pow(k - 2, n)}), and so on: ${terms.join(' ')} = ${f(surjections(n, k))}. The objects and the ${c.boxes} are all different, so this is not S(${n}, ${k}) = ${fmt(stirling2(n, k))}, which ignores the names.`,
        solutionSteps: [`All ways: ${pow(k, n)} = ${fmt(k ** n)}.`, `Inclusion–exclusion: ${terms.join(' ')}.`, `= ${f(surjections(n, k))}.`],
        method: 'Onto count: inclusion–exclusion on the boxes left empty.',
        hints: [`Start from all ${pow(k, n)} ways and remove those that leave someone out.`, `Subtracting ${k} × ${pow(k - 1, n)} removes the "two left out" cases twice; add them back.`],
        commonMistakes: [`${fmt(k ** n)}: forgetting that every one of the ${k} must get something.`, 'Giving one to each first and placing the rest freely, which counts the same share several times.']
      };
    }
  },
  {
    id: 'dd-gen-stirling',
    version: 1,
    topicId: TOPIC,
    conceptId: 'dd-onto',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['dd-stirling-f', 'dd-four-f'],
    estimatedSeconds: 75,
    params(rng) {
      const n = rng.int(4, 7);
      const k = rng.int(2, Math.min(4, n - 1));
      return { n, k, ctx: rng.int(0, GROUP_CONTEXTS.length - 1) };
    },
    answer: ({ n, k }) => stirling2(n, k),
    distractors: ({ n, k }) => [
      { value: surjections(n, k), why: 'named the groups' },
      { value: partitionsExact(n, k), why: 'treated the people as identical' },
      { value: binom(n - 1, k - 1), why: 'stars and bars' },
      { value: distributionCount(n, k, 'distinct', 'identical', true), why: 'allowed empty groups' },
      { value: k ** n, why: 'named groups, empties allowed' }
    ],
    verify: ({ n, k }, value) => bruteSetPartitions(n, k) === value,
    render({ n, k, ctx }, { fmt: f }) {
      const c = GROUP_CONTEXTS[ctx];
      return {
        question: `In how many ways can ${n} ${c.people} be split into ${k} ${c.groups}, each with at least one? ${c.note}.`,
        explanation: `With unnamed groups only the split matters: this is the Stirling number S(${n}, ${k}). Named groups would give the onto count ${fmt(surjections(n, k))}, and each split appears there once for every way of naming the groups, ${k}! = ${factorial(k)} times: ${fmt(surjections(n, k))} ÷ ${factorial(k)} = ${f(stirling2(n, k))}.`,
        solutionSteps: [`Named groups, none empty: ${fmt(surjections(n, k))}.`, `The groups have no names: divide by ${k}! = ${factorial(k)}.`, `S(${n}, ${k}) = ${f(stirling2(n, k))}.`],
        method: 'Different objects into identical non-empty boxes: S(n, k) = onto count ÷ k!.',
        hints: ['Would swapping two groups give a different answer? If not, the groups are identical.', `Count as if the groups were named, then divide by ${k}!.`],
        commonMistakes: [`${fmt(surjections(n, k))}: counting named groups.`, `${fmt(partitionsExact(n, k))}: counting only the group sizes, as if the ${c.people} were identical.`]
      };
    }
  },
  {
    id: 'dd-gen-partition',
    version: 1,
    topicId: TOPIC,
    conceptId: 'dd-partitions',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['dd-partition-f', 'dd-four-f'],
    estimatedSeconds: 70,
    params(rng) {
      const k = rng.int(2, 4);
      const n = rng.int(k + 3, k === 2 ? 14 : 11);
      return { n, k, empty: rng.chance(0.35), item: rng.pick(['identical marbles', 'identical coins', 'identical sweets']), box: rng.int(0, BOXES.length - 1) };
    },
    answer: ({ n, k, empty }) => (empty ? partitionsAtMost(n, k) : partitionsExact(n, k)),
    distractors: ({ n, k, empty }) => [
      { value: empty ? binom(n + k - 1, k - 1) : binom(n - 1, k - 1), why: 'stars and bars: treated the boxes as different' },
      { value: empty ? partitionsExact(n, k) : partitionsAtMost(n, k), why: empty ? 'forgot the empty boxes' : 'allowed empty boxes' },
      { value: empty ? binom(n - 1, k - 1) : binom(n + k - 1, k - 1), why: 'the other stars-and-bars count' },
      { value: stirling2(n, k), why: 'treated the objects as different' }
    ],
    verify({ n, k, empty }, value) {
      let total = 0;
      for (let j = empty ? 1 : k; j <= k; j++) total += brutePartitions(n, j);
      return total === value;
    },
    render({ n, k, empty, item, box }, { fmt: f }) {
      const exact = partitionsExact(n, k);
      const [boxes, one] = BOXES[box];
      return {
        question: `In how many ways can ${n} ${item} be put into ${k} ${boxes}${empty ? `, if a ${one} may be left empty` : ` so that no ${one} is empty`}?`,
        explanation: `Neither the objects nor the boxes can be told apart, so only the pile sizes matter: count the ways to write ${n} as a sum of ${empty ? `at most ${k}` : k} positive parts, largest part first. ${empty ? `With exactly 1, 2, … ${k} non-empty boxes: ${Array.from({ length: k }, (_, j) => fmt(partitionsExact(n, j + 1))).join(' + ')} = ${f(partitionsAtMost(n, k))}.` : `There are ${f(exact)}.`} Stars and bars would count ${fmt(empty ? binom(n + k - 1, k - 1) : binom(n - 1, k - 1))}, because it treats the boxes as different.`,
        solutionSteps: [`Identical into identical: partitions of ${n}.`, empty ? `Into 1 to ${k} parts: ${Array.from({ length: k }, (_, j) => fmt(partitionsExact(n, j + 1))).join(' + ')}.` : `Into exactly ${k} parts, listed largest first.`, `Total ${f(empty ? partitionsAtMost(n, k) : exact)}.`],
        method: 'List the partitions with the largest part first, so none is written twice.',
        hints: ['Can you tell the boxes apart? If not, 5 + 2 + 1 and 1 + 5 + 2 are the same way.', `Write ${n} as a sum of ${empty ? `up to ${k}` : k} parts, largest first.`],
        commonMistakes: ['Using stars and bars, which counts the order of the piles.', empty ? 'Forgetting the ways that leave a box empty.' : 'Counting ways that leave a box empty.']
      };
    }
  },
  {
    id: 'dd-gen-capped',
    version: 1,
    topicId: TOPIC,
    conceptId: 'dd-limits',
    difficulty: 'complex',
    type: 'single_choice',
    formulaIds: ['dd-cap-f', 'dd-four-f'],
    estimatedSeconds: 110,
    params(rng) {
      const k = rng.int(3, 4);
      const lo = rng.int(0, 2);
      const hi = lo + rng.int(2, 5);
      // The cap must bite (n > k·lo + (hi − lo)) and leave some way (n < k·hi).
      const n = rng.int(k * lo + hi - lo + 1, k * hi - 1);
      return { n, k, lo, hi, who: rng.pick(['children', 'students', 'boxes']) };
    },
    answer: ({ n, k, lo, hi }) => boundedCompositions(n, k, lo, hi),
    distractors: ({ n, k, lo, hi }) => {
      const rest = n - k * lo;
      const w = hi - lo + 1;
      return [
        { value: boundedCompositions(n, k, lo), why: 'ignored the cap' },
        { value: binom(rest + k - 1, k - 1) - k * binom(rest - w + k - 1, k - 1), why: 'subtracted without adding back' },
        { value: binom(rest + k - 1, k - 1) - binom(rest - w + k - 1, k - 1), why: 'capped one box only' },
        { value: boundedCompositions(n, k, 0, hi), why: 'ignored the minimum' },
        { value: binom(n + k - 1, k - 1), why: 'ignored both limits' },
        { value: binom(rest - 1, k - 1), why: 'at least one more each' }
      ];
    },
    verify: ({ n, k, lo, hi }, value) => bruteBounded(n, k, lo, hi) === value,
    render({ n, k, lo, hi, who }, { fmt: f }) {
      const rest = n - k * lo;
      const w = hi - lo + 1;
      const terms = [];
      for (let i = 0; i <= k && rest - i * w >= 0; i++) terms.push(`${i ? (i % 2 ? '− ' : '+ ') : ''}C(${k}, ${i}) × C(${rest - i * w + k - 1}, ${k - 1})`);
      const object = who === 'boxes' ? 'balls' : 'sweets';
      return {
        question: `${n} identical ${object} are shared among ${k} ${who}, ${lo ? `each getting at least ${lo} and at most ${hi}` : `each getting at most ${hi} (${who === 'boxes' ? 'a box' : 'one'} may get none)`}. In how many ways can this be done?`,
        explanation: `${lo ? `Give each ${lo} first: ${rest} are left, and each can take 0 to ${hi - lo} more. ` : ''}Without the cap there are C(${rest + k - 1}, ${k - 1}) = ${fmt(binom(rest + k - 1, k - 1))} ways. To force one over the cap, give it ${w} ${lo ? 'more ' : ''}first; inclusion–exclusion over the ${who} that go over gives ${terms.join(' ')} = ${f(boundedCompositions(n, k, lo, hi))}.`,
        solutionSteps: [lo ? `Hand out the minimum: ${rest} left, at most ${hi - lo} more each.` : `${rest} to share, at most ${hi} each.`, `No cap: C(${rest + k - 1}, ${k - 1}) = ${fmt(binom(rest + k - 1, k - 1))}.`, `Inclusion–exclusion: ${terms.join(' ')} = ${f(boundedCompositions(n, k, lo, hi))}.`],
        method: 'Minimum first, then subtract the shares that break the cap, adding back double counts.',
        hints: [lo ? `Give each the minimum ${lo} first.` : 'Count with no cap first.', `A share breaks the cap when one gets ${w} or more${lo ? ' extra' : ''}: give that one ${w} first and share the rest.`],
        commonMistakes: ['Subtracting the over-cap cases without adding back the cases where two go over.', 'Handling the minimum or the cap but not both.']
      };
    }
  },
  {
    id: 'dd-gen-derange',
    version: 1,
    topicId: TOPIC,
    conceptId: 'dd-derangements',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['dd-exactly-f', 'dd-derange-f'],
    estimatedSeconds: 60,
    params(rng) {
      const n = rng.int(4, 7);
      const r = rng.int(0, n - 2);
      return { n, r, ctx: rng.int(0, ENVELOPE_CONTEXTS.length - 1) };
    },
    answer: ({ n, r }) => exactlyFixed(n, r),
    distractors: ({ n, r }) => [
      { value: binom(n, r) * factorial(n - r), why: 'arranged the others freely' },
      { value: derangements(n - r), why: 'forgot to choose which are right' },
      { value: binom(n, r) * derangements(n - r) * factorial(r), why: 'ordered the right ones' },
      { value: factorial(n) - 1, why: 'removed only the all-right case' },
      { value: factorial(n) - derangements(n), why: 'counted at least one right' },
      { value: factorial(n - 1), why: 'only the circular passes' }
    ],
    verify: ({ n, r }, value) => bruteFixed(n, r) === value,
    render({ n, r, ctx }, { fmt: f }) {
      const c = ENVELOPE_CONTEXTS[ctx];
      const ask = r === 0 ? `none of the ${c.item} is ${c.right}` : `exactly ${r} of the ${c.item} ${r === 1 ? 'is' : 'are'} ${c.right}`;
      const intro =
        ctx === 0 ? `${n} letters are written to ${n} different people and their envelopes addressed. The letters are ${c.verb}.` : `${n} ${c.item} are ${c.verb}.`;
      return {
        question: `${intro} In how many ways can it happen that ${ask}?`,
        explanation:
          r === 0
            ? `This is the derangement number D(${n}) = ${n}!(1 − 1/1! + 1/2! − … ${n % 2 ? '−' : '+'} 1/${n}!) = ${f(derangements(n))}. ${n}! − 1 = ${fmt(factorial(n) - 1)} removes only the arrangement with everything right.`
            : `Choose the ${r} that are right: C(${n}, ${r}) = ${fmt(binom(n, r))}. Every one of the other ${n - r} must be wrong: D(${n - r}) = ${fmt(derangements(n - r))}. ${fmt(binom(n, r))} × ${fmt(derangements(n - r))} = ${f(exactlyFixed(n, r))}. Arranging the other ${n - r} freely (× ${n - r}! = ${fmt(factorial(n - r))}) would let some of them be right too.`,
        solutionSteps:
          r === 0
            ? [`Nothing in its own place: a derangement of ${n}.`, `D(n) = (n − 1)(D(n − 1) + D(n − 2)): ${Array.from({ length: n }, (_, i) => fmt(derangements(i + 1))).join(', ')}.`, `D(${n}) = ${f(derangements(n))}.`]
            : [`Choose the ${r} right: C(${n}, ${r}) = ${fmt(binom(n, r))}.`, `Derange the other ${n - r}: D(${n - r}) = ${fmt(derangements(n - r))}.`, `Multiply: ${f(exactlyFixed(n, r))}.`],
        method: 'Exactly r right: C(n, r) × D(n − r).',
        hints: [r === 0 ? 'Nothing may be in its own place: this is a derangement.' : `Choose which ${r} are right first.`, `D(1) to D(7): 0, 1, 2, 9, 44, 265, 1854.`],
        commonMistakes: ['Arranging the others freely, which lets more of them be right.', `Using ${n}! − 1, which removes only the arrangement with everything right.`]
      };
    }
  },
  {
    id: 'dd-gen-grid',
    version: 1,
    topicId: TOPIC,
    conceptId: 'dd-grids',
    difficulty: 'easy',
    type: 'numerical_input',
    formulaIds: ['dd-rect-f', 'dd-squares-f'],
    estimatedSeconds: 50,
    params(rng) {
      const cols = rng.int(3, 8);
      const rows = rng.int(2, cols);
      return { cols, rows, ask: rng.pick(['rect', 'rect', 'square', 'notsquare']) };
    },
    answer: ({ cols, rows, ask }) => (ask === 'rect' ? rectangles(cols, rows) : ask === 'square' ? squares(cols, rows) : rectangles(cols, rows) - squares(cols, rows)),
    verify: ({ cols, rows, ask }, value) => bruteRects(cols, rows, ask) === value,
    render({ cols, rows, ask }) {
      const what = { rect: 'rectangles (squares included)', square: 'squares of all sizes', notsquare: 'rectangles that are not squares' }[ask];
      const sizes = Array.from({ length: rows }, (_, i) => (cols - i) * (rows - i));
      const sq = squares(cols, rows);
      const rect = rectangles(cols, rows);
      return {
        question: `How many ${what} can be traced along the lines of a ${cols} × ${rows} grid of unit squares, like the one shown?`,
        figure: { type: 'countgrid', cols, rows, checker: cols === rows && cols === 8, caption: `A ${cols} × ${rows} grid`, ariaSummary: `A grid of unit squares, ${cols} across and ${rows} down.` },
        explanation: `A ${cols} × ${rows} grid has ${cols + 1} vertical and ${rows + 1} horizontal lines. Rectangles: C(${cols + 1}, 2) × C(${rows + 1}, 2) = ${binom(cols + 1, 2)} × ${binom(rows + 1, 2)} = ${fmt(rect)}. Squares, size by size: ${sizes.join(' + ')} = ${fmt(sq)}.${ask === 'notsquare' ? ` Not squares: ${fmt(rect)} − ${fmt(sq)} = ${fmt(rect - sq)}.` : ''}`,
        solutionSteps: [
          `Lines: ${cols + 1} vertical, ${rows + 1} horizontal.`,
          ask === 'square' ? `Squares of side s: (${cols + 1} − s)(${rows + 1} − s): ${sizes.join(' + ')}.` : `Rectangles: ${binom(cols + 1, 2)} × ${binom(rows + 1, 2)} = ${fmt(rect)}.`,
          ask === 'rect' ? `${fmt(rect)} rectangles.` : ask === 'square' ? `${fmt(sq)} squares.` : `${fmt(rect)} − ${fmt(sq)} = ${fmt(rect - sq)}.`
        ],
        method: ask === 'square' ? 'Count each size of square, then add.' : 'Two vertical and two horizontal lines make one rectangle.',
        hints: [ask === 'square' ? 'How many squares of side 1, of side 2, … fit?' : 'A rectangle is fixed by two vertical lines and two horizontal lines.', `There are ${cols + 1} vertical and ${rows + 1} horizontal lines.`],
        commonMistakes: [`Choosing from the ${cols} columns and ${rows} rows of squares instead of the lines.`, ask === 'notsquare' ? 'Subtracting only the unit squares.' : 'Counting only the unit squares, or forgetting the larger sizes.']
      };
    }
  },
  {
    id: 'dd-gen-route',
    version: 1,
    topicId: TOPIC,
    conceptId: 'dd-paths',
    difficulty: 'complex',
    type: 'single_choice',
    formulaIds: ['dd-via-f', 'dd-path-f'],
    estimatedSeconds: 100,
    params(rng) {
      const cols = rng.int(3, 6);
      const rows = rng.int(3, 5);
      const kind = rng.pick(['avoid', 'via', 'viaAvoid']);
      const inner = () => ({ x: rng.int(1, cols - 1), y: rng.int(1, rows - 1) });
      const first = inner();
      if (kind !== 'viaAvoid') return { cols, rows, kind, via: kind === 'via' ? [first] : [], avoid: kind === 'avoid' ? [first] : [] };
      const second = inner();
      // The closed crossing comes after P on some routes, so the condition bites.
      if (second.x < first.x || second.y < first.y || (second.x === first.x && second.y === first.y)) return null;
      return { cols, rows, kind, via: [first], avoid: [second] };
    },
    answer: ({ cols, rows, via, avoid }) => pathsThrough(cols, rows, via, avoid),
    distractors: ({ cols, rows, kind, via, avoid }) => {
      const total = paths(0, 0, cols, rows);
      const through = (p) => paths(0, 0, p.x, p.y) * paths(p.x, p.y, cols, rows);
      if (kind === 'avoid') return [{ value: total, why: 'ignored the closure' }, { value: through(avoid[0]), why: 'routes through X' }, { value: total - 1, why: 'subtracted one' }, { value: paths(0, 0, avoid[0].x, avoid[0].y) + paths(avoid[0].x, avoid[0].y, cols, rows), why: 'added the legs' }];
      if (kind === 'via') return [{ value: total, why: 'ignored P' }, { value: total - through(via[0]), why: 'routes avoiding P' }, { value: paths(0, 0, via[0].x, via[0].y) + paths(via[0].x, via[0].y, cols, rows), why: 'added the legs' }, { value: paths(0, 0, via[0].x, via[0].y), why: 'only the first leg' }];
      const [p] = via;
      const [x] = avoid;
      const both = paths(0, 0, p.x, p.y) * paths(p.x, p.y, x.x, x.y) * paths(x.x, x.y, cols, rows);
      return [{ value: through(p), why: 'ignored X' }, { value: both, why: 'through both' }, { value: total - through(x), why: 'avoided X but dropped P' }, { value: through(p) - 1, why: 'subtracted one' }];
    },
    verify: ({ cols, rows, via, avoid }, value) => bruteRoutes(cols, rows, via, avoid) === value,
    render({ cols, rows, kind, via, avoid }, { fmt: f }) {
      const total = paths(0, 0, cols, rows);
      const points = [{ x: 0, y: 0, label: 'A', mark: 'start' }, { x: cols, y: rows, label: 'B', mark: 'end' }, ...via.map((p) => ({ ...p, label: 'P', mark: 'via' })), ...avoid.map((p) => ({ ...p, label: 'X', mark: 'blocked' }))];
      const where = (p, name) => `${name}, ${p.x} block${p.x === 1 ? '' : 's'} right and ${p.y} up from A`;
      const figure = {
        type: 'countgrid',
        style: 'streets',
        cols,
        rows,
        points,
        caption: `A ${cols} × ${rows} street grid`,
        ariaSummary: `Streets ${cols} blocks wide and ${rows} tall, A at the bottom left and B at the top right.${via.length ? ` ${where(via[0], 'P')}, must be passed.` : ''}${avoid.length ? ` ${where(avoid[0], 'X')}, is closed.` : ''}`
      };
      const ask = kind === 'avoid' ? 'avoid the closed crossing X' : kind === 'via' ? 'pass through P' : 'pass through P but avoid the closed crossing X';
      const leg = (a, b) => `C(${b.x - a.x + b.y - a.y}, ${b.x - a.x}) = ${fmt(paths(a.x, a.y, b.x, b.y))}`;
      const A = { x: 0, y: 0 };
      const B = { x: cols, y: rows };
      let steps;
      let explanation;
      if (kind === 'avoid') {
        const [x] = avoid;
        const t = paths(0, 0, x.x, x.y) * paths(x.x, x.y, cols, rows);
        steps = [`All routes: C(${cols + rows}, ${rows}) = ${fmt(total)}.`, `Through X: ${leg(A, x)} × ${leg(x, B)} = ${fmt(t)}.`, `Avoiding X: ${fmt(total)} − ${fmt(t)} = ${f(total - t)}.`];
        explanation = `All shortest routes: ${fmt(total)}. A route through X is a route A → X (${fmt(paths(0, 0, x.x, x.y))}) followed by X → B (${fmt(paths(x.x, x.y, cols, rows))}), so ${fmt(t)} use X; every one of them is lost, leaving ${f(total - t)}.`;
      } else if (kind === 'via') {
        const [p] = via;
        steps = [`A → P: ${leg(A, p)}.`, `P → B: ${leg(p, B)}.`, `Multiply: ${f(pathsThrough(cols, rows, via, []))}.`];
        explanation = `Every route through P is a route to P followed by a route from P, so the counts multiply: ${fmt(paths(0, 0, p.x, p.y))} × ${fmt(paths(p.x, p.y, cols, rows))} = ${f(pathsThrough(cols, rows, via, []))}, out of ${fmt(total)} routes in all.`;
      } else {
        const [p] = via;
        const [x] = avoid;
        const pb = paths(p.x, p.y, cols, rows);
        const pxb = paths(p.x, p.y, x.x, x.y) * paths(x.x, x.y, cols, rows);
        steps = [`A → P: ${leg(A, p)}.`, `P → B: ${fmt(pb)}, of which ${fmt(pxb)} pass X; ${fmt(pb - pxb)} avoid it.`, `${fmt(paths(0, 0, p.x, p.y))} × ${fmt(pb - pxb)} = ${f(paths(0, 0, p.x, p.y) * (pb - pxb))}.`];
        explanation = `Split each route at P. A → P: ${fmt(paths(0, 0, p.x, p.y))}. X lies after P, so only the second part can meet it: P → B has ${fmt(pb)} routes, and ${fmt(paths(p.x, p.y, x.x, x.y))} × ${fmt(paths(x.x, x.y, cols, rows))} = ${fmt(pxb)} of them pass X, leaving ${fmt(pb - pxb)}. Total ${fmt(paths(0, 0, p.x, p.y))} × ${fmt(pb - pxb)} = ${f(paths(0, 0, p.x, p.y) * (pb - pxb))}.`;
      }
      return {
        question: `On the ${cols} × ${rows} street grid shown, how many shortest routes from A to B ${ask}?`,
        figure,
        explanation,
        solutionSteps: steps,
        method: kind === 'via' ? 'Routes to the point times routes from it.' : 'All routes minus the routes through the closed crossing.',
        hints: ['A shortest route is a string of right and up steps.', kind === 'via' ? 'Count A → P and P → B separately, then multiply.' : 'Count the routes that use X and subtract them.'],
        commonMistakes: ['Subtracting 1 for a closed crossing instead of every route through it.', 'Adding the two legs of a route through a point instead of multiplying them.']
      };
    }
  }
];
