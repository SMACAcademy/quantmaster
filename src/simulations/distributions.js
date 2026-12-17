/**
 * Simulations for distributions-derangements: objects into boxes and letters
 * into wrong envelopes (distribution-explorer), and shortest routes on a
 * street grid (grid-routes).
 *
 * Boxes mode: n objects into k boxes; the objects and the boxes are each
 * different or identical, and empty boxes are allowed or not. The count for
 * the chosen case is shown with the counts for all four cases side by side,
 * and one arrangement of that case is drawn. Envelopes mode: n letters with
 * exactly r in the right envelopes, C(n, r) × D(n − r). Grid routes: shortest
 * routes across a cols × rows street grid, through a required crossing or
 * around a closed one. The maths comes from utils/combinatorics/distributions.js.
 */

import { show } from './core.js';
import { binom, derangements, distributionCount, exactlyFixed, factorial, paths, pathsAvoiding, pathsVia, stirling2 } from '../utils/combinatorics/distributions.js';

const LETTERS = 'abcdefgh';
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** b to the power e with a superscript: 3⁵. */
const pow = (b, e) => `${b}${String(e).replace(/\d/g, (d) => SUP[d])}`;
const caseName = (objects, boxes) => `${objects === 'distinct' ? 'Different' : 'Identical'} objects into ${boxes === 'distinct' ? 'different' : 'identical'} boxes`;

/** Box sizes for one arrangement of n objects in k boxes: as even as possible, the extra ones in the first boxes. */
function evenSizes(n, k, empty) {
  if (!empty && k > n) return null;
  // With empties allowed, leave the last box empty when there is room for a box to spare, to show that it may be.
  const used = empty && k > 1 && n >= 1 ? Math.min(k - 1, n) : Math.min(k, n);
  return Array.from({ length: k }, (_, i) => (i < used ? Math.floor(n / used) + (i < n % used ? 1 : 0) : 0));
}

function formulaText(n, k, objects, boxes, empty) {
  if (objects === 'distinct' && boxes === 'distinct') {
    if (empty) return `${pow(k, n)} = ${show(k ** n)}`;
    const terms = [];
    for (let i = 0; i <= k; i++) terms.push(`${i ? (i % 2 ? '− ' : '+ ') : ''}C(${k}, ${i})·${pow(k - i, n)}`);
    return `${terms.join(' ')} = ${show(distributionCount(n, k, objects, boxes, empty))}`;
  }
  if (objects === 'identical' && boxes === 'distinct') {
    return empty ? `C(${n + k - 1}, ${k - 1}) = ${show(binom(n + k - 1, k - 1))}` : `C(${n - 1}, ${k - 1}) = ${show(binom(n - 1, k - 1))}`;
  }
  if (objects === 'distinct') {
    if (!empty) return `S(${n}, ${k}) = ${show(stirling2(n, k))}`;
    const parts = Array.from({ length: k }, (_, j) => `S(${n}, ${j + 1})`);
    return `${parts.join(' + ')} = ${show(distributionCount(n, k, objects, boxes, empty))}`;
  }
  return empty ? `partitions of ${n} into at most ${k} parts = ${distributionCount(n, k, objects, boxes, empty)}` : `partitions of ${n} into ${k} parts = ${distributionCount(n, k, objects, boxes, empty)}`;
}

function boxesMode(values) {
  const { n, k, objects, boxes } = values;
  const empty = values.empty === 'yes';
  const count = distributionCount(n, k, objects, boxes, empty);
  const sizes = evenSizes(n, k, empty);
  let next = 0;
  const label = (i) => (boxes === 'distinct' ? `Box ${i + 1}` : '');
  const drawn = (sizes || Array(k).fill(0)).map((size, i) => ({
    label: label(i),
    items: Array.from({ length: size }, () => ({ label: objects === 'distinct' ? LETTERS[next++] : '' }))
  }));
  const all = ['distinct', 'identical'].flatMap((o) => ['distinct', 'identical'].map((b) => ({ o, b, count: distributionCount(n, k, o, b, empty) })));
  return {
    numbers: { mode: 'boxes', n, k, objects, boxes, empty, count, all: all.map((c) => c.count) },
    readouts: [
      { label: 'This case', value: `${caseName(objects, boxes)}, ${empty ? 'empty boxes allowed' : 'no box empty'}` },
      { label: 'Ways', value: show(count) },
      { label: 'How', value: formulaText(n, k, objects, boxes, empty) },
      ...all.map((c) => ({ label: caseName(c.o, c.b), value: show(c.count) }))
    ],
    plot: {
      kind: 'ballboxes',
      identicalItems: objects === 'identical',
      identicalBoxes: boxes === 'identical',
      boxes: drawn,
      note: sizes ? (count > 1 ? `One of the ${show(count)} ways.` : count === 1 ? 'The only way.' : '') : `No way: ${k} boxes cannot all be filled with ${n} object${n === 1 ? '' : 's'}.`,
      summary: sizes ? `${n} ${objects} objects in ${k} ${boxes} boxes, ${empty ? 'empties allowed' : 'none empty'}: ${show(count)} ways. One of them has box sizes ${sizes.join(', ')}.` : `${n} objects cannot fill ${k} boxes with none empty: 0 ways.`
    },
    insight:
      !sizes
        ? 'With more boxes than objects, some box must stay empty, so the count is 0.'
        : objects === 'distinct' && boxes === 'distinct'
          ? empty
            ? `Each object picks one of ${k} boxes on its own, so the count is ${pow(k, n)}.`
            : 'Inclusion–exclusion removes the ways that miss a box, adds back those that miss two, and so on.'
          : objects === 'distinct'
            ? `Unnamed boxes: each split of the objects is counted once, not ${factorial(k)} times as with named boxes.`
            : boxes === 'distinct'
              ? 'Stars and bars: the objects in a row with dividers between the boxes.'
              : 'Only the pile sizes matter: list the partitions of n, largest part first.'
  };
}

function envelopesMode(values) {
  const n = values.n;
  const right = Math.min(values.right, n);
  const ways = exactlyFixed(n, right);
  const wrong = n - right;
  // One arrangement: the first `right` letters in place, the others shifted one envelope along (a derangement when wrong ≥ 2).
  const contents = Array.from({ length: n }, (_, i) => (i < right || wrong < 2 ? i : right + ((i - right + 1) % wrong)));
  const possible = wrong !== 1;
  return {
    numbers: { mode: 'envelopes', n, right, ways, derangements: derangements(n), wrong },
    readouts: [
      { label: 'All arrangements', value: `${n}! = ${show(factorial(n))}` },
      { label: 'Every letter wrong, D(n)', value: `D(${n}) = ${show(derangements(n))}` },
      { label: `Exactly ${right} right`, value: `C(${n}, ${right}) × D(${wrong}) = ${show(binom(n, right))} × ${show(derangements(wrong))} = ${show(ways)}` },
      { label: 'Share with none right', value: `${show((100 * derangements(n)) / factorial(n), 1)}% (close to 1/e = 36.8%)` }
    ],
    plot: {
      kind: 'ballboxes',
      identicalItems: false,
      identicalBoxes: false,
      boxes: possible
        ? contents.map((letter, i) => ({ label: `Env. ${LETTERS[i].toUpperCase()}`, items: [{ label: LETTERS[letter], mark: letter === i ? 'right' : 'wrong' }] }))
        : Array.from({ length: n }, (_, i) => ({ label: `Env. ${LETTERS[i].toUpperCase()}`, items: [] })),
      note: possible ? `Letter a belongs in envelope A, and so on. ${ways > 1 ? `One of the ${show(ways)} ways.` : 'The only way.'}` : `No way: if ${n - 1} letters are right, the last one is right too.`,
      summary: possible ? `${n} letters, exactly ${right} in the right envelope: ${show(ways)} ways.` : `${n} letters cannot have exactly ${right} right: 0 ways.`
    },
    insight: !possible
      ? 'Exactly n − 1 right is impossible: the one letter left has only its own envelope to go to.'
      : right === 0
        ? `D(${n}) is the whole number nearest to ${n}! ÷ e: about 37% of arrangements put every letter wrong.`
        : `Choose the ${right} right letter${right === 1 ? '' : 's'}, then the other ${wrong} must all be wrong: a derangement of ${wrong}.`
  };
}

/** One shortest route that meets the condition: along the bottom and up the side, or up first, or through P. */
function sampleRoute(cols, rows, special, p) {
  const leg = (x1, y1, x2, y2, upFirst) => {
    const out = [];
    let x = x1;
    let y = y1;
    if (upFirst) while (y < y2) out.push([x, ++y]);
    while (x < x2) out.push([++x, y]);
    while (y < y2) out.push([x, ++y]);
    return out;
  };
  if (special === 'via') return [[0, 0], ...leg(0, 0, p.x, p.y, false), ...leg(p.x, p.y, cols, rows, true)];
  for (const upFirst of [false, true]) {
    const route = [[0, 0], ...leg(0, 0, cols, rows, upFirst)];
    if (special !== 'blocked' || !route.some(([x, y]) => x === p.x && y === p.y)) return route;
  }
  return null;
}

function pathsMode(values) {
  const { cols, rows, special } = values;
  const p = { x: Math.min(values.px, cols), y: Math.min(values.py, rows) };
  const total = paths(0, 0, cols, rows);
  const through = pathsVia(cols, rows, p);
  const avoiding = pathsAvoiding(cols, rows, p);
  const answer = special === 'via' ? through : special === 'blocked' ? avoiding : total;
  const atCorner = (p.x === 0 && p.y === 0) || (p.x === cols && p.y === rows);
  const route = answer > 0 ? sampleRoute(cols, rows, special, p) : null;
  const points = [
    { x: 0, y: 0, label: 'A', mark: 'start' },
    { x: cols, y: rows, label: 'B', mark: 'end' },
    ...(special !== 'none' && !atCorner ? [{ x: p.x, y: p.y, label: special === 'via' ? 'P' : 'X', mark: special }] : [])
  ];
  const name = special === 'via' ? 'P' : 'X';
  return {
    numbers: { mode: 'paths', cols, rows, special, total, through, avoiding, answer },
    readouts: [
      { label: 'All shortest routes', value: `C(${cols + rows}, ${rows}) = ${show(total)}` },
      ...(special === 'none'
        ? []
        : [
            { label: `Through ${name} (${p.x}, ${p.y})`, value: `${show(paths(0, 0, p.x, p.y))} × ${show(paths(p.x, p.y, cols, rows))} = ${show(through)}` },
            { label: `Avoiding ${name}`, value: `${show(total)} − ${show(through)} = ${show(avoiding)}` }
          ]),
      { label: 'Answer', value: show(answer) }
    ],
    plot: {
      kind: 'gridwalk',
      cols,
      rows,
      path: route || [],
      points,
      summary: `A ${cols} by ${rows} street grid from A to B${special === 'none' ? '' : `, ${special === 'via' ? 'through' : 'avoiding'} ${name} at (${p.x}, ${p.y})`}: ${show(answer)} shortest routes.${route ? ' One is drawn.' : ''}`
    },
    insight:
      special === 'via'
        ? `Every route through ${name} is a route to it followed by a route from it, so the counts multiply.`
        : special === 'blocked'
          ? `Closing ${name} removes all ${show(through)} routes through it, not just one.`
          : `Every shortest route is ${cols} right steps and ${rows} up steps in some order: choose where the ${rows} up steps go.`
  };
}

export const distributionExplorer = {
  id: 'distribution-explorer',
  topicId: 'distributions-derangements',
  title: 'Objects into boxes, letters into envelopes',
  summary: 'Put objects into boxes and switch the objects and the boxes between different and identical to see all four counts side by side. Then put letters into envelopes with exactly some of them right.',
  controls: [
    {
      id: 'mode',
      label: 'Show',
      type: 'choice',
      options: [
        { id: 'boxes', label: 'Objects into boxes' },
        { id: 'envelopes', label: 'Letters and envelopes' }
      ],
      default: 'boxes'
    },
    { id: 'objects', label: 'Objects', type: 'choice', options: [{ id: 'distinct', label: 'Different' }, { id: 'identical', label: 'Identical' }], default: 'distinct', showWhen: { mode: 'boxes' } },
    { id: 'boxes', label: 'Boxes', type: 'choice', options: [{ id: 'distinct', label: 'Different' }, { id: 'identical', label: 'Identical' }], default: 'distinct', showWhen: { mode: 'boxes' } },
    { id: 'empty', label: 'Empty boxes', type: 'choice', options: [{ id: 'yes', label: 'Allowed' }, { id: 'no', label: 'Not allowed' }], default: 'yes', showWhen: { mode: 'boxes' } },
    { id: 'n', label: 'Objects or letters', type: 'range', min: 1, max: 8, step: 1, default: 5 },
    { id: 'k', label: 'Boxes', type: 'range', min: 1, max: 5, step: 1, default: 3, showWhen: { mode: 'boxes' } },
    { id: 'right', label: 'Letters in the right envelope', type: 'range', min: 0, max: 8, step: 1, default: 0, showWhen: { mode: 'envelopes' } }
  ],
  compute(values) {
    return values.mode === 'envelopes' ? envelopesMode(values) : boxesMode(values);
  },
  tasks: [
    {
      id: 'twenty-five',
      prompt: 'Five objects go into three boxes with no box empty. Find the case that gives exactly 25 ways.',
      check: (values, n) => n.mode === 'boxes' && n.n === 5 && n.k === 3 && !n.empty && n.count === 25,
      solution: { mode: 'boxes', objects: 'distinct', boxes: 'identical', empty: 'no', n: 5, k: 3 }
    },
    {
      id: 'five-forty',
      prompt: 'Six different objects go into different boxes with none empty. Find the number of boxes that gives 540 ways.',
      check: (values, n) => n.mode === 'boxes' && n.n === 6 && n.objects === 'distinct' && n.boxes === 'distinct' && !n.empty && n.count === 540,
      solution: { mode: 'boxes', objects: 'distinct', boxes: 'distinct', empty: 'no', n: 6, k: 3 }
    },
    {
      id: 'forty-four',
      prompt: 'Find the number of letters for which exactly 44 arrangements put every letter in a wrong envelope.',
      check: (values, n) => n.mode === 'envelopes' && n.right === 0 && n.ways === 44,
      solution: { mode: 'envelopes', n: 5, right: 0 }
    }
  ]
};

export const gridRoutes = {
  id: 'grid-routes',
  topicId: 'distributions-derangements',
  title: 'Shortest routes on a street grid',
  summary: 'Change the size of a street grid and count the shortest routes from corner to corner. Then close a crossing, or make one compulsory, move it around, and watch the count split into routes through it and routes around it.',
  controls: [
    { id: 'cols', label: 'Blocks across', type: 'range', min: 1, max: 8, step: 1, default: 5 },
    { id: 'rows', label: 'Blocks up', type: 'range', min: 1, max: 6, step: 1, default: 3 },
    {
      id: 'special',
      label: 'Special crossing',
      type: 'choice',
      options: [
        { id: 'none', label: 'None' },
        { id: 'blocked', label: 'Closed (X)' },
        { id: 'via', label: 'Required (P)' }
      ],
      default: 'none'
    },
    { id: 'px', label: 'Crossing: blocks right of A', type: 'range', min: 0, max: 8, step: 1, default: 2, showWhen: { special: ['blocked', 'via'] } },
    { id: 'py', label: 'Crossing: blocks above A', type: 'range', min: 0, max: 6, step: 1, default: 1, showWhen: { special: ['blocked', 'via'] } }
  ],
  compute: pathsMode,
  tasks: [
    {
      id: 'one-two-six',
      prompt: 'Size the grid so that there are exactly 126 shortest routes from A to B.',
      check: (values, n) => n.special === 'none' && n.total === 126,
      solution: { cols: 5, rows: 4, special: 'none' }
    },
    {
      id: 'thirty-four',
      prompt: 'On a 4 × 4 grid (70 routes), close one crossing so that exactly 34 routes remain.',
      check: (values, n) => n.cols === 4 && n.rows === 4 && n.special === 'blocked' && n.avoiding === 34,
      solution: { cols: 4, rows: 4, special: 'blocked', px: 2, py: 2 }
    },
    {
      id: 'eighteen',
      prompt: 'On a 4 × 3 grid (35 routes), place a required crossing that 18 of the routes pass through.',
      check: (values, n) => n.cols === 4 && n.rows === 3 && n.special === 'via' && n.through === 18,
      solution: { cols: 4, rows: 3, special: 'via', px: 2, py: 1 }
    }
  ]
};

export const distributionsSims = [distributionExplorer, gridRoutes];
