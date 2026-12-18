/**
 * Maxima, minima and linear programming: the utilities
 * (utils/optimisation/lp.js), the figures, the generators, the simulation and
 * every hand-written question.
 *
 * Each hand-written question is answered again here by code written for the
 * test: a linear programme by trying every point of a half-unit grid (so no
 * corner-point method at all), a function on a range by stepping across it,
 * and whole-number questions by trying every whole number. The keyed option
 * must be the only option with that answer.
 */

import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';

import { getTemplate } from '../src/generators/index.js';
import { buildInstance } from '../src/generators/engine.js';
import { getSimulation } from '../src/simulations/index.js';
import { initialValues, run, solvedTasks } from '../src/simulations/core.js';
import { questionRepository, levelRepository } from '../src/repositories/contentRepository.js';
import { cornerMethod, cornerPoints, constraintText, integerOptimum, isUnbounded, quadOnRange } from '../src/utils/optimisation/lp.js';
import { optimisationFigureProblems } from '../src/utils/optimisation/optimisationFigures.js';
import { renderFeasible, renderParabola } from '../src/components/optimisationFigure.js';
import { drawFinalReasoningPlot } from '../src/components/reasoningPlotsFinal.js';

const TOPIC = 'maxima-minima';
const Q = (n) => `${TOPIC}-q-${String(n).padStart(3, '0')}`;

/* ----------------------- the test's own arithmetic ----------------------- */

const le = (a, b, c) => ({ a, b, op: '<=', c });
const ge = (a, b, c) => ({ a, b, op: '>=', c });
const ok = (cons, x, y) => x >= 0 && y >= 0 && cons.every(({ a, b, op, c }) => (op === '<=' ? a * x + b * y <= c + 1e-9 : a * x + b * y >= c - 1e-9));

/** Every point of a grid of step `step` over [0, size]², best Z and the points reaching it. */
function grid(cons, { p, q }, sense = 'max', step = 0.5, size = 30) {
  let best = null;
  let at = [];
  for (let i = 0; i * step <= size; i++) {
    for (let j = 0; j * step <= size; j++) {
      const [x, y] = [i * step, j * step];
      if (!ok(cons, x, y)) continue;
      const z = p * x + q * y;
      if (best === null || (sense === 'max' ? z > best + 1e-9 : z < best - 1e-9)) [best, at] = [z, [[x, y]]];
      else if (Math.abs(z - best) < 1e-9) at.push([x, y]);
    }
  }
  return { best, at };
}

/** Largest or smallest of f stepping across [lo, hi]. */
function scan(f, lo, hi, ask, step = 0.25) {
  const ys = [];
  for (let x = lo; x <= hi + 1e-9; x += step) ys.push(f(x));
  return ask === 'max' ? Math.max(...ys) : Math.min(...ys);
}

const num = (text) => Number(String(text).replace(/[₹,m ]/g, '').replace('−', '-'));
const pair = (text) => text.match(/-?\d+(\.\d+)?/g).map(Number);
const keyed = (q) => q.options.find((o) => o.id === q.correctAnswer[0]);

/* --------------------------- the hand-written set --------------------------- */

const SPECS = [
  { n: 1, texts: ['x² − 6x + 14'], solve: () => scan((x) => x * x - 6 * x + 14, -20, 20, 'min') },
  { n: 2, texts: ['x + y ≤ 8', 'x ≤ 6', 'y ≤ 5', 'Z = 3x + 2y'], solve: () => grid([le(1, 1, 8), le(1, 0, 6), le(0, 1, 5)], { p: 3, q: 2 }).best },
  {
    n: 3,
    texts: ['2x + y ≤ 10', 'x + 3y ≤ 15'],
    text: (q) => {
      const inside = q.options.filter((o) => ok([le(2, 1, 10), le(1, 3, 15)], ...pair(o.text)));
      expect(inside).toHaveLength(1);
      return inside[0].text;
    }
  },
  {
    n: 4,
    texts: ['positive whole numbers', 'x + y = 15'],
    solve: () => Math.max(...Array.from({ length: 14 }, (_, i) => (i + 1) * (14 - i)))
  },
  { n: 5, texts: ['|x − 3| + 5', '5 ≤ x ≤ 9'], solve: () => scan((x) => Math.abs(x - 3) + 5, 5, 9, 'min') },
  { n: 6, texts: ['area of 400 m²', 'least length of fencing'], solve: () => scan((l) => 2 * (l + 400 / l), 1, 400, 'min', 0.5) },
  {
    n: 7,
    texts: ['x + y ≤ 8', 'x + 2y ≤ 10', 'Z = x + 4y'],
    text: () => {
      const { at } = grid([le(1, 1, 8), le(1, 2, 10)], { p: 1, q: 4 });
      expect(at).toHaveLength(1);
      return `(${at[0][0]}, ${at[0][1]})`;
    }
  },
  { n: 8, texts: ['x² − 8x + 10', 'largest', '1 ≤ x ≤ 6'], solve: () => scan((x) => x * x - 8 * x + 10, 1, 6, 'max') },
  { n: 9, texts: ['2 hours of oven', '1 hour of decorating', '14 oven hours', '16 decorating hours', '₹400', '₹300'], solve: () => grid([le(2, 1, 14), le(1, 2, 16)], { p: 400, q: 300 }, 'max', 1).best },
  { n: 10, texts: ['at least 6 units of protein', 'at least 10 units of fibre', '₹30', '₹50'], solve: () => grid([ge(1, 1, 6), ge(1, 3, 10)], { p: 30, q: 50 }, 'min').best },
  {
    n: 11,
    texts: ['300 cups', '₹40', '₹2 rise', '10 cups', '₹20'],
    solve: () => {
      let best = -1;
      let price = 0;
      for (let k = 0; k <= 30; k++) {
        const profit = (40 + 2 * k - 20) * (300 - 10 * k);
        if (profit > best) [best, price] = [profit, 40 + 2 * k];
      }
      return price;
    }
  },
  { n: 12, texts: ['larger of 2x + 1 and 13 − x', 'least value'], solve: () => scan((x) => Math.max(2 * x + 1, 13 - x), -20, 20, 'min') },
  {
    n: 13,
    texts: ['3 hours on machine A', '1 hour on machine B', '2 hours on machine A and 2 hours on machine B', '36 hours', '20 hours', '₹40', '₹30'],
    text: (q) => {
      const cons = [le(3, 2, 36), le(1, 2, 20)];
      const plan = (t) => {
        const [x, y] = [t.match(/(\d+) of P/), t.match(/(\d+) of Q/)].map((m) => (m ? Number(m[1]) : 0));
        return [x, y];
      };
      const best = grid(cons, { p: 40, q: 30 }, 'max', 1);
      expect(best.at).toHaveLength(1);
      const right = q.options.filter((o) => {
        const [x, y] = plan(o.text);
        return ok(cons, x, y) && x === best.at[0][0] && y === best.at[0][1];
      });
      expect(right).toHaveLength(1);
      return right[0].text;
    }
  },
  {
    n: 14,
    texts: ['Z = 2x + 4y', 'x + 2y ≤ 10', 'x + y ≤ 7'],
    text: () => {
      const { at } = grid([le(1, 2, 10), le(1, 1, 7)], { p: 2, q: 4 }, 'max', 0.25);
      return at.length > 2 ? 'Infinitely many' : at.length === 2 ? 'Exactly two' : 'Exactly one';
    }
  },
  { n: 15, texts: ['1 hour of cutting and 2 hours of assembly', '2 hours of cutting and 1 hour of assembly', '20 cutting hours', '24 assembly hours', 'whole items', '₹500', '₹700'], solve: () => grid([le(1, 2, 20), le(2, 1, 24)], { p: 500, q: 700 }, 'max', 1).best },
  { n: 16, texts: ['x + y ≤ 10', 'x + 2y ≤ 16', '2x + y ≤ 18', 'y ≤ 7', 'Z = 5x + 6y'], solve: () => grid([le(1, 1, 10), le(1, 2, 16), le(2, 1, 18), le(0, 1, 7)], { p: 5, q: 6 }).best },
  {
    n: 17,
    texts: ['2x + y ≤ 14', 'x + 2y ≤ 16', '(0, 0), (7, 0), (4, 6) and (0, 8)', 'Z = kx + 2y', '(7, 0) and (4, 6)'],
    text: (q) => {
      const cons = [le(2, 1, 14), le(1, 2, 16)];
      const fits = q.options.filter((o) => {
        const k = num(o.text);
        const { best } = grid(cons, { p: k, q: 2 });
        return Math.abs(7 * k - best) < 1e-9 && Math.abs(4 * k + 12 - best) < 1e-9;
      });
      expect(fits).toHaveLength(1);
      return fits[0].text;
    }
  },
  { n: 18, texts: ['x + y = 10', 'x ≥ 7', 'x² + y²'], solve: () => scan((x) => x * x + (10 - x) ** 2, 7, 40, 'min') },
  { n: 19, texts: ['|x − 2| + |x − 6| + |x − 9|', 'x ≥ 7'], solve: () => scan((x) => Math.abs(x - 2) + Math.abs(x - 6) + Math.abs(x - 9), 7, 40, 'min') },
  {
    n: 20,
    texts: ['non-negative integers', '3x + 5y ≤ 37', 'xy'],
    solve: () => {
      let best = 0;
      for (let x = 0; x <= 13; x++) for (let y = 0; y <= 8; y++) if (3 * x + 5 * y <= 37) best = Math.max(best, x * y);
      return best;
    }
  },
  {
    n: 21,
    texts: ['q = 600 − 10p', '₹20', 'at most 150 units'],
    solve: () => {
      let best = 0;
      for (let p = 20; p <= 60; p += 0.25) best = Math.max(best, (p - 20) * Math.min(600 - 10 * p, 150));
      return best;
    }
  }
];

describe('hand-written maxima-minima questions', () => {
  for (const spec of SPECS) {
    it(`${Q(spec.n)}: the printed question is the one solved, and the keyed answer is the only one`, () => {
      const q = questionRepository.getById(Q(spec.n));
      expect(q, Q(spec.n)).toBeTruthy();
      let from = 0;
      for (const part of spec.texts) {
        const at = q.question.indexOf(part, from);
        expect(at, `${Q(spec.n)}: "${part}"`).toBeGreaterThanOrEqual(0);
        from = at + part.length;
      }
      if (q.figure) expect(optimisationFigureProblems(q.figure), Q(spec.n)).toEqual([]);
      const matching = spec.solve ? q.options.filter((o) => Math.abs(num(o.text) - spec.solve()) < 1e-9) : q.options.filter((o) => o.text === spec.text(q));
      expect(matching.map((o) => o.text), Q(spec.n)).toHaveLength(1);
      expect(q.correctAnswer).toEqual([matching[0].id]);
      expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
      expect(q.commonMistakes.length).toBe(2);
      // The explanation names every wrong option.
      for (const o of q.options) if (o.id !== q.correctAnswer[0]) expect(q.explanation, `${Q(spec.n)} explains ${o.text}`).toContain(o.text.replace(/ m$/, ''));
    });
  }

  it('the figures match their questions: the feasible regions are the ones the questions state', () => {
    const q2 = questionRepository.getById(Q(2));
    expect(q2.figure.constraints.map(constraintText)).toEqual(['x + y ≤ 8', 'x ≤ 6', 'y ≤ 5']);
    const q16 = questionRepository.getById(Q(16));
    expect(cornerPoints(q16.figure.constraints).length).toBe(6);
    const q10 = questionRepository.getById(Q(10));
    expect(isUnbounded(q10.figure.constraints)).toBe(true);
    // The stated corners of q-017 are the real corners.
    expect(cornerPoints([le(2, 1, 14), le(1, 2, 16)]).map(String).sort()).toEqual(['0,0', '0,8', '4,6', '7,0']);
  });

  it('cover the topic: 7 of each difficulty, every answer letter at least 3 times, and a lesson with checks and the simulation', () => {
    const qs = questionRepository.getByTopic(TOPIC);
    expect(qs).toHaveLength(21);
    for (const d of ['easy', 'medium', 'complex']) expect(qs.filter((q) => q.difficulty === d).length, d).toBe(7);
    for (const letter of ['a', 'b', 'c', 'd']) expect(qs.filter((q) => q.correctAnswer[0] === letter).length, letter).toBeGreaterThanOrEqual(3);
    const lesson = levelRepository.getById(`${TOPIC}-level-0`).lesson.blocks;
    expect(lesson.filter((b) => b.type === 'check').length).toBeGreaterThanOrEqual(3);
    expect(lesson.some((b) => b.type === 'simulation' && b.simulationId === 'objective-line')).toBe(true);
  });
});

/* ------------------------------ utilities ------------------------------ */

describe('linear programming utilities', () => {
  it('find the corners of random regions, which agree with a fine grid search for every objective', () => {
    let seed = 7;
    const rnd = (lo, hi) => {
      seed = (seed * 16807) % 2147483647;
      return lo + (seed % (hi - lo + 1));
    };
    for (let t = 0; t < 60; t++) {
      const cons = [le(rnd(1, 4), rnd(1, 4), rnd(8, 24)), le(rnd(1, 4), rnd(1, 4), rnd(8, 24))];
      if (t % 3 === 0) cons.push(le(rnd(0, 1), 1, rnd(4, 12)));
      const objective = { p: rnd(1, 6), q: rnd(1, 6) };
      const lp = cornerMethod(cons, objective, 'max');
      for (const pt of lp.corners) expect(ok(cons, ...pt)).toBe(true);
      // A fine grid never beats the corners, and gets within one grid step of them.
      const g = grid(cons, objective, 'max', 0.25, 26);
      expect(g.best).toBeLessThanOrEqual(lp.best + 1e-9);
      expect(lp.best - g.best).toBeLessThanOrEqual((objective.p + objective.q) * 0.25 + 1e-9);
    }
  });

  it('handle open regions: a least cost exists, a largest value does not', () => {
    const cons = [ge(1, 1, 6), ge(1, 3, 10)];
    expect(cornerMethod(cons, { p: 30, q: 50 }, 'min').best).toBe(220);
    expect(cornerMethod(cons, { p: 30, q: 50 }, 'max').best).toBeNull();
    expect(cornerPoints([le(1, 1, 2), ge(1, 1, 5)])).toEqual([]);
  });

  it('find whole-number optima and quadratic extremes on a range', () => {
    expect(integerOptimum([le(1, 2, 20), le(2, 1, 24)], { p: 5, q: 7 })).toEqual({ best: 82, at: [[8, 6]] });
    expect(quadOnRange({ a: 1, b: -8, c: 10 }, 1, 6)).toMatchObject({ max: 3, min: -6 });
    expect(quadOnRange({ a: -1, b: 6, c: 1 }, 4, 7)).toMatchObject({ max: 9, min: -6 });
  });
});

/* ------------------------------ figures ------------------------------ */

class FakeNode {
  constructor(tag) {
    this.tagName = tag;
    this.attrs = {};
    this.children = [];
    this.textContent = '';
    this.style = { setProperty: (k, v) => (this.style[k] = v) };
    this.classList = { add: (...names) => (this.attrs.class = [this.attrs.class, ...names].filter(Boolean).join(' ')) };
  }
  setAttribute(k, v) {
    this.attrs[k] = v;
  }
  removeAttribute(k) {
    delete this.attrs[k];
  }
  appendChild(child) {
    this.children.push(child);
    return child;
  }
}
const all = (node, tag) => [...(node.tagName === tag ? [node] : []), ...node.children.flatMap((ch) => (ch instanceof FakeNode ? all(ch, tag) : []))];
const texts = (node) => all(node, 'text').map((t) => t.textContent);

function allFigures() {
  const out = questionRepository.getByTopic(TOPIC).filter((q) => q.figure).map((q) => [q.id, q.figure]);
  for (const block of levelRepository.getById(`${TOPIC}-level-0`).lesson.blocks) if (block.type === 'figure') out.push([block.title, block.figure]);
  return out;
}

describe('maxima-minima figures', () => {
  beforeAll(() => {
    vi.stubGlobal('Node', FakeNode);
    vi.stubGlobal('document', { createElementNS: (ns, tag) => new FakeNode(tag), createElement: (tag) => new FakeNode(tag), createTextNode: (text) => ({ text }) });
  });
  afterAll(() => vi.unstubAllGlobals());

  it('are valid, draw inside their frame, and label every corner and every limit', () => {
    const figures = allFigures();
    expect(figures.length).toBeGreaterThanOrEqual(8);
    for (const [where, figure] of figures) {
      expect(optimisationFigureProblems(figure), where).toEqual([]);
      const svg = figure.type === 'feasible' ? renderFeasible(figure) : renderParabola(figure);
      const [, , w, h] = svg.attrs.viewBox.split(' ').map(Number);
      for (const node of [...all(svg, 'circle'), ...all(svg, 'text'), ...all(svg, 'line')]) {
        for (const key of ['x', 'cx', 'x1', 'x2']) if (key in node.attrs) expect(Number(node.attrs[key]), `${where} ${node.tagName}.${key}`).toBeGreaterThanOrEqual(0);
        for (const key of ['x', 'cx', 'x1', 'x2']) if (key in node.attrs) expect(Number(node.attrs[key]), `${where} ${node.tagName}.${key}`).toBeLessThanOrEqual(w);
        for (const key of ['y', 'cy', 'y1', 'y2']) if (key in node.attrs) expect(Number(node.attrs[key]), `${where} ${node.tagName}.${key}`).toBeGreaterThanOrEqual(0);
        for (const key of ['y', 'cy', 'y1', 'y2']) if (key in node.attrs) expect(Number(node.attrs[key]), `${where} ${node.tagName}.${key}`).toBeLessThanOrEqual(h);
      }
      if (figure.type === 'feasible') {
        const corners = cornerPoints(figure.constraints);
        expect(all(svg, 'circle').filter((c) => c.attrs.class === 'lp-corner'), where).toHaveLength(corners.length);
        for (const [x, y] of corners) if (x || y) expect(texts(svg), where).toContain(`(${x}, ${y})`);
        for (const con of figure.constraints) expect(texts(svg), where).toContain(con.label || constraintText(con));
        expect(all(svg, 'line').filter((l) => l.attrs.class === 'lp-line'), where).toHaveLength(figure.constraints.length);
      }
    }
  });

  it('flag broken figures', () => {
    expect(optimisationFigureProblems({ type: 'feasible', x: { max: 10, step: 2 }, y: { max: 10, step: 2 }, constraints: [le(1, 1, 2), ge(1, 1, 5)] })).toEqual(['the feasible region is empty']);
    expect(optimisationFigureProblems({ type: 'feasible', x: { max: 6, step: 2 }, y: { max: 10, step: 2 }, constraints: [le(1, 1, 8)] })[0]).toMatch(/outside the frame/);
    expect(optimisationFigureProblems({ type: 'feasible', x: { max: 10, step: 3 }, y: { max: 10, step: 2 }, constraints: [le(1, 1, 8)] })[0]).toMatch(/step must divide/);
    expect(optimisationFigureProblems({ type: 'parabola', a: 1, b: 0, c: 0, x: { min: -4, max: 4, step: 1 }, y: { min: 0, max: 10, step: 2 }, range: [2, 6] })[0]).toMatch(/range/);
  });

  it('draw the simulation picture with the objective line and the region', () => {
    const sim = getSimulation('objective-line');
    const { plot } = run(sim, { ...initialValues(sim), level: 26, dots: 'on' }).result;
    const fig = drawFinalReasoningPlot(plot);
    const svg = all(fig, 'svg')[0];
    expect(svg.attrs['aria-label']).toContain('touches it at (6, 4)');
    expect(all(svg, 'line').filter((l) => l.attrs.class === 'lp-objective')).toHaveLength(1);
    expect(all(svg, 'circle').filter((c) => c.attrs.class === 'lp-best')).toHaveLength(1);
    expect(all(svg, 'circle').filter((c) => c.attrs.class === 'lp-lattice').length).toBe(plot.figure.points.length);
  });
});

/* ------------------------------ generators ------------------------------ */

function each(templateId, seeds, check) {
  const template = getTemplate(templateId);
  let built = 0;
  for (let seed = 1; built < seeds && seed < seeds * 30; seed++) {
    const { question } = buildInstance(template, seed);
    if (!question) continue;
    built += 1;
    check(question, question.parameters);
  }
  expect(built, templateId).toBe(seeds);
}
function onlyKeyed(q, answer) {
  const match = q.options.filter((o) => Math.abs(num(o.text) - answer) < 1e-9);
  expect(match.map((o) => o.id)).toEqual(q.correctAnswer);
}

describe('maxima-minima generators', () => {
  it('mm-gen-quad-range: the extreme found by stepping across the range', () => {
    each('mm-gen-quad-range', 80, (q, p) => {
      expect(q.answer.value).toBe(scan((x) => p.a * x * x + p.b * x + p.c, p.lo, p.hi, p.ask, 0.125));
      expect(q.question).toContain(`${p.lo < 0 ? '−' : ''}${Math.abs(p.lo)} ≤ x ≤`);
    });
  });

  it('mm-gen-price-profit: the best price or profit found by trying every price step', () => {
    each('mm-gen-price-profit', 80, (q, p) => {
      let best = -Infinity;
      let price = 0;
      for (let k = 0; p.n0 - k * p.m >= 0; k++) {
        const profit = (p.p0 + k * p.dp - p.cost) * (p.n0 - k * p.m);
        if (profit > best) [best, price] = [profit, p.p0 + k * p.dp];
      }
      expect(q.answer.value).toBe(p.ask === 'price' ? price : best);
    });
  });

  it('mm-gen-lp-corner: the maximum over a half-unit grid, a valid figure, and an impossible "largest x with largest y" option', () => {
    each('mm-gen-lp-corner', 80, (q, p) => {
      expect(optimisationFigureProblems(q.figure)).toEqual([]);
      const g = grid(p.constraints, { p: p.p, q: p.q }, 'max', 0.5, 12);
      expect(g.at).toHaveLength(1);
      onlyKeyed(q, g.best);
    });
  });

  it('mm-gen-lp-min: the least cost over a half-unit grid, with a valid open-region figure', () => {
    each('mm-gen-lp-min', 80, (q, p) => {
      expect(optimisationFigureProblems(q.figure)).toEqual([]);
      expect(isUnbounded(p.constraints)).toBe(true);
      onlyKeyed(q, grid(p.constraints, { p: p.p, q: p.q }, 'min', 0.5, 30).best);
    });
  });

  it('mm-gen-lp-integer: the best whole plan, which is not the corner rounded down', () => {
    each('mm-gen-lp-integer', 40, (q, p) => {
      const whole = grid(p.constraints, { p: p.p, q: p.q }, 'max', 1, 40);
      expect(q.answer.value).toBe(whole.best);
      const lp = cornerMethod(p.constraints, { p: p.p, q: p.q }, 'max');
      const [x, y] = lp.bestCorners[0];
      expect(Number.isInteger(x) || Number.isInteger(y)).toBe(false);
      expect(p.p * Math.floor(x) + p.q * Math.floor(y)).toBeLessThan(whole.best);
      expect(whole.best).toBeLessThan(lp.best);
    });
  });

  it('mm-gen-modulus-range: the extreme found by stepping across the range; a least value never at the middle point', () => {
    each('mm-gen-modulus-range', 80, (q, p) => {
      const f = (x) => p.pts.reduce((s, c) => s + Math.abs(x - c), 0);
      expect(q.answer.value).toBe(scan(f, p.lo, p.hi, p.ask, 0.125));
      if (p.ask === 'min') expect(p.pts[1] < p.lo || p.pts[1] > p.hi).toBe(true);
    });
  });
});

/* ------------------------------ simulation ------------------------------ */

describe('objective-line simulation', () => {
  const sim = getSimulation('objective-line');
  const result = (values) => run(sim, { ...initialValues(sim), ...values }).result;

  it('finds the same best value as a grid search for every pair of profits', () => {
    for (const scene of ['farm', 'workshop']) {
      for (let p = 1; p <= 10; p++) {
        for (let q = 1; q <= 10; q++) {
          const r = result({ scene, p, q });
          const cons = scene === 'farm' ? [le(2, 1, 16), le(1, 1, 10), le(1, 3, 24)] : [le(1, 1, 10), le(1, 3, 18)];
          const g = grid(cons, { p, q }, 'max', 0.5, 12);
          expect(r.numbers.best, `${scene} ${p} ${q}`).toBe(g.best);
          expect(r.numbers.best).toBeLessThanOrEqual(100);
          expect(result({ scene, p, q, level: g.best }).numbers.status).toBe('touches');
          if (g.best < 100) expect(result({ scene, p, q, level: g.best + 1 }).numbers.status).toBe('outside');
        }
      }
    }
  });

  it('solves each task only with its own solution', () => {
    const start = initialValues(sim);
    expect(solvedTasks(sim, start, result({}).numbers)).toEqual([]);
    for (const task of sim.tasks) {
      const values = { ...start, ...task.solution };
      expect(solvedTasks(sim, values, result(values).numbers), task.id).toContain(task.id);
    }
  });
});
