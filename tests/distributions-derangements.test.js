/**
 * Distributions, derangements and grid counting: the formulas
 * (utils/combinatorics/distributions.js), the countgrid figure, the
 * generators, the two simulations and every hand-written question.
 *
 * Every answer is found again here by brute force written for the test:
 * every assignment of objects to boxes (sorted into the four cases by what can
 * be told apart), every share within its limits, every permutation, every pair
 * of grid lines and every string of right and up steps. The keyed option must
 * be the only option with that answer.
 */

import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';

import { getTemplate } from '../src/generators/index.js';
import { buildInstance } from '../src/generators/engine.js';
import { getSimulation } from '../src/simulations/index.js';
import { initialValues, run, solvedTasks } from '../src/simulations/core.js';
import { questionRepository, levelRepository } from '../src/repositories/contentRepository.js';
import {
  binom,
  boundedCompositions,
  derangements,
  distributionCount,
  exactlyFixed,
  pathsThrough,
  rectangles,
  rectanglesThroughCell,
  squares,
  stirling2,
  surjections
} from '../src/utils/combinatorics/distributions.js';
import { countGridProblems } from '../src/utils/combinatorics/countGrid.js';
import { renderCountGrid } from '../src/components/countGridFigure.js';
import { drawFinalReasoningPlot } from '../src/components/reasoningPlotsFinal.js';

const TOPIC = 'distributions-derangements';

/* ----------------------- the test's own brute force ----------------------- */

/** Every map of n objects to k boxes, as arrays of box numbers. */
function* assignments(n, k) {
  const a = Array(n).fill(0);
  for (let code = 0; code < k ** n; code++) {
    let c = code;
    for (let i = 0; i < n; i++) {
      a[i] = c % k;
      c = Math.floor(c / k);
    }
    yield a;
  }
}

/**
 * Objects into boxes, counted as the different outcomes someone could see:
 * identical objects hide which object is where (only the count per box is
 * seen), identical boxes hide which box is which (only the groups are seen).
 */
function bruteBoxes(n, k, objects, boxes, empty) {
  const seen = new Set();
  for (const a of assignments(n, k)) {
    if (!empty && new Set(a).size < k) continue;
    const groups = Array.from({ length: k }, (_, b) => a.map((box, i) => (box === b ? i : -1)).filter((i) => i >= 0));
    const view = groups.map((g) => (objects === 'identical' ? String(g.length) : g.join('.')));
    seen.add(boxes === 'identical' ? [...view].sort().join('|') : view.join('|'));
  }
  return seen.size;
}

/** Identical objects into identical boxes: every share among named boxes, sorted so that only the pile sizes remain. */
function brutePiles(n, k, empty) {
  const seen = new Set();
  const walk = (left, boxes, parts) => {
    if (boxes === 0) return void (left === 0 && seen.add([...parts].sort((x, y) => x - y).join('+')));
    for (let x = empty ? 0 : 1; x <= left; x++) walk(left - x, boxes - 1, [...parts, x]);
  };
  walk(n, k, []);
  return seen.size;
}

/** Shares of n identical objects among k named boxes, each from lo to hi. */
function bruteShares(n, k, lo, hi = n) {
  if (k === 0) return n === 0 ? 1 : 0;
  let count = 0;
  for (let x = lo; x <= Math.min(hi, n); x++) count += bruteShares(n - x, k - 1, lo, hi);
  return count;
}

/** Permutations of n, each reported by its number of fixed points. */
function fixedPointCounts(n) {
  const counts = Array(n + 1).fill(0);
  const used = Array(n).fill(false);
  const walk = (i, fixed) => {
    if (i === n) return void (counts[fixed] += 1);
    for (let v = 0; v < n; v++) {
      if (used[v]) continue;
      used[v] = true;
      walk(i + 1, fixed + (v === i));
      used[v] = false;
    }
  };
  walk(0, 0);
  return counts;
}

/** Rectangles by pairs of lines, optionally only squares, only non-squares, or only those covering a cell. */
function bruteRects(cols, rows, keep = () => true) {
  let count = 0;
  for (let x1 = 0; x1 <= cols; x1++)
    for (let x2 = x1 + 1; x2 <= cols; x2++)
      for (let y1 = 0; y1 <= rows; y1++) for (let y2 = y1 + 1; y2 <= rows; y2++) if (keep({ x1, x2, y1, y2 })) count += 1;
  return count;
}

/** Every string of cols R's and rows U's, walked; `keep` sees the crossings visited. */
function bruteRoutes(cols, rows, keep) {
  let count = 0;
  const walk = (x, y, visited) => {
    const here = [...visited, `${x},${y}`];
    if (x === cols && y === rows) return void (keep(new Set(here)) && (count += 1));
    if (x < cols) walk(x + 1, y, here);
    if (y < rows) walk(x, y + 1, here);
  };
  walk(0, 0, []);
  return count;
}
const routesFromFigure = (figure, mode = 'all') => {
  const via = figure.points.filter((p) => p.mark === 'via').map((p) => `${p.x},${p.y}`);
  const closed = figure.points.filter((p) => p.mark === 'blocked').map((p) => `${p.x},${p.y}`);
  return bruteRoutes(figure.cols, figure.rows, (seen) => !closed.some((c) => seen.has(c)) && (mode === 'any' ? via.some((v) => seen.has(v)) : via.every((v) => seen.has(v))));
};

/* -------------------------- the hand-written set -------------------------- */

const q = (n) => `${TOPIC}-q-${String(n).padStart(3, '0')}`;
const fixedSum = (n, ks) => ks.reduce((s, k) => s + fixedPointCounts(n)[k], 0);

/** Each question: the words and numbers that must be in it, and its answer found by brute force. */
const SPECS = [
  { id: q(1), texts: ['6 different prize books', '3 students', 'including none'], solve: () => bruteBoxes(6, 3, 'distinct', 'distinct', true) },
  { id: q(2), texts: ['12 identical chocolates', '4 children', 'at least 2'], solve: () => bruteShares(12, 4, 2) },
  { id: q(3), texts: ['Four letters', 'no letter is in its own envelope'], solve: () => fixedPointCounts(4)[0] },
  { id: q(4), texts: ['4 × 3 grid', 'rectangles of any size'], solve: (x) => bruteRects(x.figure.cols, x.figure.rows) },
  { id: q(5), texts: ['street map', 'right or up', 'shortest routes'], solve: (x) => routesFromFigure(x.figure) },
  { id: q(6), texts: ['4 different toys', '2 identical bags', 'neither bag is empty'], solve: () => bruteBoxes(4, 2, 'distinct', 'identical', false) },
  { id: q(7), texts: ['squares of all sizes', '8 × 8 chessboard'], solve: () => bruteRects(8, 8, (r) => r.x2 - r.x1 === r.y2 - r.y1) },
  { id: q(8), texts: ['Five different tasks', 'three interns', 'at least one task'], solve: () => bruteBoxes(5, 3, 'distinct', 'distinct', false) },
  { id: q(9), texts: ['Six students', 'exactly two students get their own'], solve: () => fixedPointCounts(6)[2] },
  { id: q(10), texts: ['8 identical marbles', '3 identical boxes', 'no box is empty'], solve: () => bruteBoxes(8, 3, 'identical', 'identical', false) },
  { id: q(11), texts: ['8 × 8 chessboard', 'not squares'], solve: () => bruteRects(8, 8, (r) => r.x2 - r.x1 !== r.y2 - r.y1) },
  { id: q(12), texts: ['crossing X', '4 × 4 street grid', 'avoid X'], solve: (x) => routesFromFigure(x.figure) },
  { id: q(13), texts: ['10 identical sweets', '3 children', 'more than 4'], solve: () => bruteShares(10, 3, 0, 4) },
  { id: q(14), texts: ['Five different files', '3 identical folders', 'may be left empty'], solve: () => bruteBoxes(5, 3, 'distinct', 'identical', true) },
  { id: q(15), texts: ['6 × 4 street grid', 'through P', 'X is closed'], solve: (x) => routesFromFigure(x.figure) },
  {
    id: q(16),
    texts: ['5 × 4 grid', 'column 2', 'row 2', 'contain the shaded square'],
    solve: (x) => {
      const cell = x.figure.rects.find((r) => r.tone === 'shade');
      return bruteRects(x.figure.cols, x.figure.rows, (r) => r.x1 <= cell.x && r.x2 >= cell.x + 1 && r.y1 <= cell.y && r.y2 >= cell.y + 1);
    }
  },
  { id: q(17), texts: ['Seven guests', 'at least four'], solve: () => fixedSum(7, [4, 5, 6, 7]) },
  {
    id: q(18),
    texts: ['Six different books', 'three students', 'at least one book', 'Anu gets exactly two'],
    solve: () => {
      let count = 0;
      for (const a of assignments(6, 3)) if (new Set(a).size === 3 && a.filter((b) => b === 0).length === 2) count += 1;
      return count;
    }
  },
  { id: q(19), texts: ['15 identical marbles', '4 boys', 'at least 2 and at most 5'], solve: () => bruteShares(15, 4, 2, 5) },
  { id: q(20), texts: ['Six people', 'three teams', 'no names', 'at least one person'], solve: () => bruteBoxes(6, 3, 'distinct', 'identical', false) },
  { id: q(21), texts: ['5 × 5 street grid', 'at least one of', 'P and Q'], solve: (x) => routesFromFigure(x.figure, 'any') }
];

const num = (text) => Number(String(text).replace(/,/g, ''));

function inOrder(text, parts) {
  let from = 0;
  for (const part of parts) {
    const at = text.indexOf(part, from);
    if (at < 0) return part;
    from = at + part.length;
  }
  return null;
}

describe('hand-written distributions-derangements questions', () => {
  for (const spec of SPECS) {
    it(`${spec.id}: the printed question is the one solved, and the keyed answer is the only one`, () => {
      const x = questionRepository.getById(spec.id);
      expect(x, spec.id).toBeTruthy();
      expect(inOrder(x.question, spec.texts), spec.id).toBeNull();
      if (x.figure) expect(countGridProblems(x.figure), spec.id).toEqual([]);
      const answer = spec.solve(x);
      const matching = x.options.filter((o) => num(o.text) === answer);
      expect(matching.map((o) => o.text), spec.id).toHaveLength(1);
      expect(x.correctAnswer, spec.id).toEqual([matching[0].id]);
      expect(new Set(x.options.map((o) => o.text)).size).toBe(x.options.length);
      // Every wrong option is named in the explanation, and two mistakes are listed.
      for (const o of x.options) expect(x.explanation, `${spec.id} explains ${o.text}`).toContain(o.text);
      expect(x.commonMistakes.length, spec.id).toBe(2);
    });
  }

  it('cover the topic: 7 of each difficulty, every answer letter at least 3 times, and a lesson with checks and both simulations', () => {
    const qs = questionRepository.getByTopic(TOPIC);
    expect(qs).toHaveLength(SPECS.length);
    for (const d of ['easy', 'medium', 'complex']) expect(qs.filter((x) => x.difficulty === d).length, d).toBe(7);
    for (const letter of ['a', 'b', 'c', 'd']) expect(qs.filter((x) => x.correctAnswer[0] === letter).length, letter).toBeGreaterThanOrEqual(3);
    const lesson = levelRepository.getById(`${TOPIC}-level-0`).lesson.blocks;
    expect(lesson.filter((b) => b.type === 'check').length).toBeGreaterThanOrEqual(3);
    for (const id of ['distribution-explorer', 'grid-routes']) expect(lesson.some((b) => b.type === 'simulation' && b.simulationId === id), id).toBe(true);
  });

  it('the lesson figures say what they draw', () => {
    const blocks = levelRepository.getById(`${TOPIC}-level-0`).lesson.blocks.filter((b) => b.type === 'figure');
    const [rect, route] = blocks;
    expect(rectangles(rect.figure.cols, rect.figure.rows)).toBe(150);
    expect(bruteRects(5, 4)).toBe(150);
    expect(bruteRects(5, 4, (r) => r.x2 - r.x1 === r.y2 - r.y1)).toBe(40);
    expect(routesFromFigure({ ...route.figure, points: route.figure.points.filter((p) => p.mark !== 'blocked') })).toBe(35);
    expect(routesFromFigure(route.figure)).toBe(17);
    expect(route.body).toContain('17');
  });
});

/* ------------------------------ the formulas ------------------------------ */

describe('distribution formulas agree with brute force', () => {
  it('all four cases, with and without empty boxes', () => {
    for (let n = 1; n <= 6; n++)
      for (let k = 1; k <= 4; k++)
        for (const objects of ['distinct', 'identical'])
          for (const boxes of ['distinct', 'identical'])
            for (const empty of [true, false]) expect(distributionCount(n, k, objects, boxes, empty), `${n} ${k} ${objects} ${boxes} ${empty}`).toBe(bruteBoxes(n, k, objects, boxes, empty));
    // The two brute-force routes to identical-into-identical agree.
    for (let n = 1; n <= 7; n++) for (let k = 1; k <= 4; k++) for (const empty of [true, false]) expect(brutePiles(n, k, empty)).toBe(bruteBoxes(n, k, 'identical', 'identical', empty));
  });

  it('onto counts, Stirling numbers, caps and derangements', () => {
    expect([1, 2, 3, 4, 5, 6, 7].map(derangements)).toEqual([0, 1, 2, 9, 44, 265, 1854]);
    for (let n = 1; n <= 7; n++) {
      expect(Math.abs(derangements(n) - Math.round(fixedPointCounts(n)[0]))).toBe(0);
      expect(derangements(n)).toBe(Math.round([1, 2, 3, 4, 5, 6, 7].slice(0, n).reduce((f, i) => f * i, 1) / Math.E));
      for (let r = 0; r <= n; r++) expect(exactlyFixed(n, r), `${n} ${r}`).toBe(fixedPointCounts(n)[r]);
    }
    expect(surjections(5, 3)).toBe(150);
    expect(stirling2(6, 3)).toBe(90);
    for (let n = 0; n <= 12; n++)
      for (let k = 1; k <= 4; k++)
        for (const [lo, hi] of [[0, Infinity], [1, Infinity], [0, 3], [1, 4], [2, 5]]) expect(boundedCompositions(n, k, lo, hi), `${n} ${k} ${lo} ${hi}`).toBe(bruteShares(n, k, lo, hi === Infinity ? n : hi));
  });

  it('rectangles, squares, rectangles through a cell, and routes through and around points', () => {
    for (let c = 1; c <= 6; c++)
      for (let r = 1; r <= 5; r++) {
        expect(rectangles(c, r)).toBe(bruteRects(c, r));
        expect(squares(c, r)).toBe(bruteRects(c, r, (x) => x.x2 - x.x1 === x.y2 - x.y1));
        // Column cc from the left and row rr from the top is the cell with lower-left corner (cc − 1, r − rr).
        for (let cc = 1; cc <= c; cc++) for (let rr = 1; rr <= r; rr++) expect(rectanglesThroughCell(c, r, cc, rr)).toBe(bruteRects(c, r, (x) => x.x1 <= cc - 1 && x.x2 >= cc && x.y1 <= r - rr && x.y2 >= r - rr + 1));
      }
    for (let c = 1; c <= 5; c++)
      for (let r = 1; r <= 4; r++)
        for (let px = 0; px <= c; px++)
          for (let py = 0; py <= r; py++) {
            const p = { x: px, y: py };
            const key = `${px},${py}`;
            expect(pathsThrough(c, r, [p], [])).toBe(bruteRoutes(c, r, (s) => s.has(key)));
            expect(pathsThrough(c, r, [], [p])).toBe(bruteRoutes(c, r, (s) => !s.has(key)));
          }
    expect(binom(9, 2) ** 2).toBe(1296);
  });
});

/* ------------------------------ the figure ------------------------------ */

class FakeNode {
  constructor(tag) {
    this.tagName = tag;
    this.attrs = {};
    this.children = [];
    this.textContent = '';
    this.style = { setProperty: (k, v) => (this.style[k] = v) };
    this.classList = { add: (...names) => (this.attrs.class = [this.attrs.class, ...names].filter(Boolean).join(' ')) };
    this.dataset = {};
  }
  setAttribute(k, v) {
    this.attrs[k] = v;
  }
  appendChild(child) {
    this.children.push(child);
    return child;
  }
  append(...children) {
    this.children.push(...children);
  }
}
const all = (node, tag) => [...(node.tagName === tag ? [node] : []), ...node.children.flatMap((ch) => (ch instanceof FakeNode ? all(ch, tag) : []))];
const byClass = (node, cls) => [...(String(node.attrs?.class || '').split(' ').includes(cls) ? [node] : []), ...node.children.flatMap((ch) => (ch instanceof FakeNode ? byClass(ch, cls) : []))];

function allFigures() {
  const out = questionRepository.getByTopic(TOPIC).filter((x) => x.figure).map((x) => [x.id, x.figure]);
  for (const block of levelRepository.getById(`${TOPIC}-level-0`).lesson.blocks) if (block.type === 'figure') out.push([block.title, block.figure]);
  for (const id of ['dd-gen-grid', 'dd-gen-route']) for (let seed = 1; seed <= 40; seed++) {
    const { question } = buildInstance(getTemplate(id), seed);
    if (question) out.push([question.id, question.figure]);
  }
  return out;
}

describe('countgrid figures', () => {
  beforeAll(() => {
    vi.stubGlobal('Node', FakeNode);
    vi.stubGlobal('document', { createElementNS: (ns, tag) => new FakeNode(tag), createElement: (tag) => new FakeNode(tag), createTextNode: (text) => ({ text }) });
  });
  afterAll(() => vi.unstubAllGlobals());

  it('are valid and draw everything inside their own frame', () => {
    const figures = allFigures();
    expect(figures.length).toBeGreaterThan(40);
    for (const [where, figure] of figures) {
      expect(countGridProblems(figure), where).toEqual([]);
      const svg = renderCountGrid(figure);
      const [, , w, h] = svg.attrs.viewBox.split(' ').map(Number);
      for (const node of [...all(svg, 'circle'), ...all(svg, 'text'), ...all(svg, 'line'), ...all(svg, 'rect')]) {
        for (const key of ['x', 'cx', 'x1', 'x2']) if (key in node.attrs) expect(Number(node.attrs[key]), `${where} ${node.tagName}.${key}`).toBeGreaterThanOrEqual(0);
        for (const key of ['x', 'cx', 'x1', 'x2']) if (key in node.attrs) expect(Number(node.attrs[key]), `${where} ${node.tagName}.${key}`).toBeLessThanOrEqual(w);
        for (const key of ['y', 'cy', 'y1', 'y2']) if (key in node.attrs) expect(Number(node.attrs[key]), `${where} ${node.tagName}.${key}`).toBeGreaterThanOrEqual(0);
        for (const key of ['y', 'cy', 'y1', 'y2']) if (key in node.attrs) expect(Number(node.attrs[key]), `${where} ${node.tagName}.${key}`).toBeLessThanOrEqual(h);
      }
      // Every line of the grid, every labelled point, and every highlighted rectangle is drawn.
      const lines = [...byClass(svg, 'cg-line'), ...byClass(svg, 'cg-street')];
      expect(lines, where).toHaveLength(figure.cols + figure.rows + 2);
      expect(byClass(svg, 'cg-label').map((t) => t.textContent), where).toEqual((figure.points || []).map((p) => p.label));
      expect(byClass(svg, 'cg-outline').length + byClass(svg, 'cg-shade').length, where).toBe((figure.rects || []).length);
      if (figure.checker) expect(byClass(svg, 'cg-dark'), where).toHaveLength(Math.ceil((figure.cols * figure.rows) / 2)); // bottom-left dark
    }
  });

  it('flag broken figures', () => {
    expect(countGridProblems({ type: 'countgrid', cols: 12, rows: 3 })[0]).toMatch(/from 1 to 10/);
    expect(countGridProblems({ type: 'countgrid', cols: 4, rows: 3, rects: [{ x: 2, y: 0, w: 3, h: 1 }] })[0]).toMatch(/inside the grid/);
    expect(countGridProblems({ type: 'countgrid', cols: 4, rows: 3, style: 'streets', path: [[0, 0], [1, 1]] })[0]).toMatch(/one unit right or up/);
    expect(countGridProblems({ type: 'countgrid', cols: 4, rows: 3, style: 'streets', path: [[0, 0], [1, 0], [2, 0]], points: [{ x: 1, y: 0, label: 'X', mark: 'blocked' }] })[0]).toMatch(/blocked/);
    expect(countGridProblems({ type: 'countgrid', cols: 4, rows: 3, points: [{ x: 5, y: 0, label: 'A', mark: 'start' }] })[0]).toMatch(/inside the grid/);
  });

  it('draw the two simulation pictures', () => {
    const explorer = getSimulation('distribution-explorer');
    const boxes = run(explorer, { ...initialValues(explorer), n: 7, k: 3 }).result.plot;
    const fig = drawFinalReasoningPlot(boxes);
    expect(byClass(fig, 'dd-box')).toHaveLength(3);
    expect(byClass(fig, 'dd-item')).toHaveLength(7);
    const env = run(explorer, { ...initialValues(explorer), mode: 'envelopes', n: 6, right: 2 }).result.plot;
    const envFig = drawFinalReasoningPlot(env);
    expect(byClass(envFig, 'is-right')).toHaveLength(2);
    expect(byClass(envFig, 'is-wrong')).toHaveLength(4);
    const routes = getSimulation('grid-routes');
    const walk = run(routes, { ...initialValues(routes), special: 'blocked', px: 2, py: 0 }).result.plot;
    const svg = all(drawFinalReasoningPlot(walk), 'svg')[0];
    expect(byClass(svg, 'cg-path')).toHaveLength(1);
    expect(byClass(svg, 'cg-blocked')).toHaveLength(2);
  });
});

/* ------------------------------ generators ------------------------------ */

function each(templateId, seeds, check) {
  const template = getTemplate(templateId);
  let built = 0;
  for (let seed = 1; built < seeds && seed < seeds * 6; seed++) {
    const { question } = buildInstance(template, seed);
    if (!question) continue;
    built += 1;
    check(question, question.parameters);
  }
  expect(built, templateId).toBe(seeds);
}
function onlyKeyed(x, answer) {
  if (x.type === 'numerical_input') return expect(x.answer.value).toBe(answer);
  const match = x.options.filter((o) => num(o.text) === answer);
  expect(match.map((o) => o.id)).toEqual(x.correctAnswer);
}

describe('distributions-derangements generators, re-solved by brute force', () => {
  it('dd-gen-onto: assignments that use every box', () => {
    each('dd-gen-onto', 60, (x, p) => onlyKeyed(x, bruteBoxes(p.n, p.k, 'distinct', 'distinct', false)));
  });
  it('dd-gen-stirling: splits into unnamed non-empty groups', () => {
    each('dd-gen-stirling', 60, (x, p) => onlyKeyed(x, bruteBoxes(p.n, p.k, 'distinct', 'identical', false)));
  });
  it('dd-gen-partition: identical into identical, with or without empties', () => {
    each('dd-gen-partition', 60, (x, p) => onlyKeyed(x, brutePiles(p.n, p.k, p.empty)));
  });
  it('dd-gen-capped: shares within both limits, and the cap always matters', () => {
    each('dd-gen-capped', 60, (x, p) => {
      expect(bruteShares(p.n, p.k, p.lo, p.hi)).toBeLessThan(bruteShares(p.n, p.k, p.lo));
      expect(bruteShares(p.n, p.k, p.lo, p.hi)).toBeGreaterThan(0);
      onlyKeyed(x, bruteShares(p.n, p.k, p.lo, p.hi));
    });
  });
  it('dd-gen-derange: permutations with exactly r fixed points', () => {
    each('dd-gen-derange', 60, (x, p) => onlyKeyed(x, fixedPointCounts(p.n)[p.r]));
  });
  it('dd-gen-grid: line pairs, squares or not', () => {
    each('dd-gen-grid', 60, (x, p) => {
      const keep = p.ask === 'rect' ? () => true : p.ask === 'square' ? (r) => r.x2 - r.x1 === r.y2 - r.y1 : (r) => r.x2 - r.x1 !== r.y2 - r.y1;
      expect([x.figure.cols, x.figure.rows]).toEqual([p.cols, p.rows]);
      onlyKeyed(x, bruteRects(p.cols, p.rows, keep));
    });
  });
  it('dd-gen-route: routes walked on the figure that is printed', () => {
    each('dd-gen-route', 60, (x, p) => {
      expect(countGridProblems(x.figure)).toEqual([]);
      onlyKeyed(x, routesFromFigure(x.figure));
      if (p.kind === 'viaAvoid') expect(routesFromFigure(x.figure)).toBeLessThan(routesFromFigure({ ...x.figure, points: x.figure.points.filter((pt) => pt.mark !== 'blocked') }));
    });
  });
});

/* ------------------------------ simulations ------------------------------ */

describe('distribution-explorer and grid-routes simulations', () => {
  const explorer = getSimulation('distribution-explorer');
  const routes = getSimulation('grid-routes');
  const result = (sim, values) => run(sim, { ...initialValues(sim), ...values }).result;

  it('give the brute-force count in every case and setting', () => {
    for (let n = 1; n <= 6; n++)
      for (let k = 1; k <= 4; k++)
        for (const objects of ['distinct', 'identical'])
          for (const boxes of ['distinct', 'identical'])
            for (const empty of ['yes', 'no']) {
              const r = result(explorer, { n, k, objects, boxes, empty });
              expect(r.numbers.count, `${n} ${k} ${objects} ${boxes} ${empty}`).toBe(bruteBoxes(n, k, objects, boxes, empty === 'yes'));
              const drawn = r.plot.boxes.flatMap((b) => b.items);
              expect(drawn.length, 'the arrangement drawn holds every object, or none when there is no way').toBe(r.numbers.count ? n : 0);
              if (empty === 'no' && r.numbers.count) expect(r.plot.boxes.every((b) => b.items.length > 0)).toBe(true);
            }
    for (let n = 1; n <= 7; n++)
      for (let right = 0; right <= n; right++) {
        const r = result(explorer, { mode: 'envelopes', n, right });
        expect(r.numbers.ways).toBe(fixedPointCounts(n)[right]);
        const items = r.plot.boxes.flatMap((b) => b.items);
        if (r.numbers.ways) expect(items.filter((i) => i.mark === 'right')).toHaveLength(right);
      }
  });

  it('count routes by walking them, and draw a route that obeys the crossing', () => {
    for (let cols = 1; cols <= 5; cols++)
      for (let rows = 1; rows <= 4; rows++)
        for (const special of ['none', 'blocked', 'via'])
          for (let px = 0; px <= cols; px++)
            for (let py = 0; py <= rows; py++) {
              const r = result(routes, { cols, rows, special, px, py });
              const key = `${px},${py}`;
              const want = bruteRoutes(cols, rows, (s) => (special === 'none' ? true : special === 'via' ? s.has(key) : !s.has(key)));
              expect(r.numbers.answer).toBe(want);
              const path = r.plot.path;
              if (want) {
                expect(countGridProblems({ type: 'countgrid', cols, rows, style: 'streets', path, points: r.plot.points })).toEqual([]);
                expect(path[0]).toEqual([0, 0]);
                expect(path[path.length - 1]).toEqual([cols, rows]);
                if (special === 'via') expect(path.some(([x, y]) => x === px && y === py)).toBe(true);
                if (special === 'blocked') expect(path.some(([x, y]) => x === px && y === py)).toBe(false);
              } else expect(path).toEqual([]);
            }
  });

  it('solve each task only with its own solution', () => {
    for (const sim of [explorer, routes]) {
      const start = initialValues(sim);
      expect(solvedTasks(sim, start, result(sim, {}).numbers)).toEqual([]);
      for (const task of sim.tasks) {
        const values = { ...start, ...task.solution };
        expect(solvedTasks(sim, values, result(sim, values).numbers), task.id).toContain(task.id);
      }
    }
  });
});
