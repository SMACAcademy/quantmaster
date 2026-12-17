/**
 * Matrices and determinants: the utilities (utils/matrices.js), the matrix
 * figure, the generators, the simulation and every hand-written question.
 *
 * Everything is re-solved here with the test's own arithmetic: fractions as
 * [numerator, denominator] pairs, determinants by summing signed products over
 * all permutations (the Leibniz formula, not cofactor expansion), inverses by
 * Gauss–Jordan elimination, powers by repeated multiplication. Each
 * hand-written question (tests/fixtures/matricesDeterminants.js) must have
 * exactly one option matching that answer, and it must be the keyed one.
 */

import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';

import { getTemplate } from '../src/generators/index.js';
import { buildInstance } from '../src/generators/engine.js';
import { getSimulation } from '../src/simulations/index.js';
import { initialValues, run, solvedTasks } from '../src/simulations/core.js';
import { questionRepository, levelRepository } from '../src/repositories/contentRepository.js';
import {
  adjugate,
  cramer,
  det,
  detByElimination,
  inverse,
  matText,
  matrixFigureProblems,
  mulM,
  parseMat,
  powM,
  trace,
  transpose
} from '../src/utils/matrices.js';
import { renderMatrix } from '../src/components/matrixFigure.js';
import { drawFinalReasoningPlot } from '../src/components/reasoningPlotsFinal.js';
import { questions as FIXTURE } from './fixtures/matricesDeterminants.js';

const TOPIC = 'matrices-determinants';

/* ----------------------- the test's own arithmetic ----------------------- */

const g = (a, b) => (b ? g(b, a % b) : Math.abs(a) || 1);
const Q = (n, d = 1) => {
  const k = g(n, d) * Math.sign(d);
  return [n / k + 0, d / k];
};
/** Numbers, [n, d] pairs and the utilities' { n, d } fractions, all as pairs. */
const q = (x) => (Array.isArray(x) ? x : typeof x === 'object' ? [x.n, x.d] : Q(x));
const add = (a, b) => Q(q(a)[0] * q(b)[1] + q(b)[0] * q(a)[1], q(a)[1] * q(b)[1]);
const sub = (a, b) => add(a, mul(-1, b));
const mul = (a, b) => Q(q(a)[0] * q(b)[0], q(a)[1] * q(b)[1]);
const div = (a, b) => Q(q(a)[0] * q(b)[1], q(a)[1] * q(b)[0]);
const same = (a, b) => q(a)[0] === q(b)[0] && q(a)[1] === q(b)[1];
const text = (x) => {
  const [n, d] = q(x);
  return `${n < 0 ? '−' : ''}${Math.abs(n)}${d === 1 ? '' : `/${d}`}`;
};
const parse = (t) => {
  const [n, d = '1'] = String(t).replace(/−/g, '-').split('/');
  return Q(Number(n), Number(d));
};
const mtext = (m) => `[${m.map((row) => row.map(text).join(', ')).join('; ')}]`;
const mparse = (t) => t.replace(/^\[|\]$/g, '').split(';').map((row) => row.split(',').map(parse));

function permutations(n) {
  if (n === 1) return [[0]];
  return permutations(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)]));
}
/** det A = Σ over permutations σ of sign(σ) × a₁σ₁ × a₂σ₂ × … */
function leibniz(m) {
  let total = Q(0);
  for (const p of permutations(m.length)) {
    let inversions = 0;
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) inversions++;
    const term = p.reduce((acc, col, row) => mul(acc, m[row][col]), Q(inversions % 2 ? -1 : 1));
    total = add(total, term);
  }
  return total;
}
const times = (a, b) => a.map((row) => b[0].map((_, j) => row.reduce((s, x, k) => add(s, mul(x, b[k][j])), Q(0))));
const plus = (a, b) => a.map((row, i) => row.map((x, j) => add(x, b[i][j])));
const scale = (k, a) => a.map((row) => row.map((x) => mul(k, x)));
const tr = (a) => a[0].map((_, j) => a.map((row) => row[j]));
const eye = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => Q(i === j ? 1 : 0)));
const sameM = (a, b) => a.length === b.length && a.every((row, i) => row.length === b[i].length && row.every((x, j) => same(x, b[i][j])));
function gaussJordan(m) {
  const n = m.length;
  const a = m.map((row, i) => [...row.map(q), ...eye(n)[i]]);
  for (let c = 0; c < n; c++) {
    const p = a.findIndex((row, r) => r >= c && row[c][0] !== 0);
    if (p < 0) return null;
    [a[c], a[p]] = [a[p], a[c]];
    const piv = a[c][c];
    a[c] = a[c].map((x) => div(x, piv));
    for (let r = 0; r < n; r++) if (r !== c) a[r] = a[r].map((x, j) => sub(x, mul(a[r][c], a[c][j])));
  }
  return a.map((row) => row.slice(n));
}
/** An actual n × n matrix with determinant d, not triangular: P · diag(d, 1, …) · R with det P = det R = 1. */
function withDet(n, d) {
  const P = n === 2 ? [[1, 0], [2, 1]] : [[1, 0, 0], [2, 1, 0], [-1, 3, 1]];
  const R = n === 2 ? [[1, -3], [0, 1]] : [[1, 2, -1], [0, 1, 4], [0, 0, 1]];
  const D = eye(n).map((row, i) => row.map((x) => (i === 0 ? mul(x, d) : x)));
  return times(times(P, D), R);
}
const power = (a, n) => Array.from({ length: n }).reduce((acc) => times(acc, a), eye(a.length));
/** The figure's matrix with a label (or the only one). */
const fig = (question, label) => (label ? question.figure.items.find((i) => i.label === label) : question.figure.items[0]).rows;
const keyedText = (question) => question.options.find((o) => o.id === question.correctAnswer[0]).text;

function inOrder(haystack, parts) {
  let from = 0;
  for (const part of parts) {
    const at = haystack.indexOf(part, from);
    if (at < 0) return part;
    from = at + part.length;
  }
  return null;
}
/** The k values named in an option ("k = 6 or k = −2"), as a sorted list. */
const kValues = (t) => [...t.matchAll(/k = (−?\d+)/g)].map((m) => Number(m[1].replace('−', '-'))).sort((a, b) => a - b);

/** The answer to a fixture question: option text, or a test each option must pass or fail. */
function solve(spec, question) {
  switch (spec.kind) {
    case 'order':
      return spec.a[1] === spec.b[0] ? `${spec.a[0]} × ${spec.b[1]}` : 'AB is not defined';
    case 'combo':
      return mtext(plus(scale(spec.coef[0], fig(question, 'A').map((r) => r.map(q))), scale(spec.coef[1], fig(question, 'B').map((r) => r.map(q)))));
    case 'det':
      return text(leibniz(fig(question)));
    case 'symmetricX':
      return (t) => Math.abs(spec.e12(parse(t)[0] / parse(t)[1]) - spec.e21(parse(t)[0] / parse(t)[1])) < 1e-9;
    case 'product':
      return mtext(times(fig(question, 'A'), fig(question, 'B')));
    case 'trace':
      return text(fig(question).reduce((s, row, i) => add(s, row[i]), Q(0)));
    case 'inverse': {
      const a = fig(question, 'A');
      return (t) => sameM(times(a, mparse(t)), eye(a.length)) && sameM(times(mparse(t), a), eye(a.length));
    }
    case 'detScale':
      return text(leibniz(scale(spec.k, tr(withDet(spec.n, spec.d)))));
    case 'singularK': {
      const ks = [];
      for (let k = -50; k <= 50; k++) if (same(leibniz(spec.entries(k)), 0)) ks.push(k);
      return (t) => kValues(t).join() === ks.join();
    }
    case 'cramer2': {
      const D = leibniz(spec.rows);
      const Dx = leibniz(spec.rows.map((row, i) => [spec.rhs[i], row[1]]));
      const Dy = leibniz(spec.rows.map((row, i) => [row[0], spec.rhs[i]]));
      return `D = ${text(D)}, Dx = ${text(Dx)}, Dy = ${text(Dy)}`;
    }
    case 'power':
      return mtext(power(fig(question, 'A'), spec.n));
    case 'adjDet': {
      const a = withDet(spec.n, spec.d);
      const cof = a.map((row, i) => row.map((_, j) => mul((i + j) % 2 ? -1 : 1, leibniz(a.filter((_, r) => r !== i).map((rw) => rw.filter((_, c) => c !== j))))));
      expect(sameM(times(a, tr(cof)), scale(spec.d, eye(spec.n)))).toBe(true);
      return text(leibniz(tr(cof)));
    }
    case 'skewSum': {
      const m = fig(question);
      let total = Q(0);
      m.forEach((row, i) =>
        row.forEach((x, j) => {
          if (typeof x !== 'string') return;
          const mirror = m[j][i];
          expect(typeof mirror === 'number' || i === j, `${spec.id} ${x}`).toBe(true);
          total = add(total, i === j ? 0 : -mirror);
        })
      );
      expect(m.flat().filter((x) => typeof x === 'string').sort()).toEqual(spec.letters);
      return text(total);
    }
    case 'detExpr': {
      const a = withDet(3, spec.dA);
      const b = withDet(3, spec.dB);
      return text(leibniz(times(scale(2, tr(a)), gaussJordan(b))));
    }
    case 'cramerDet':
      return text(leibniz(spec.rows.map((row, i) => row.map((x, j) => (j === spec.col ? spec.rhs[i] : x)))));
    case 'infinite': {
      const ks = [];
      for (let k = -50; k <= 50; k++) {
        const [r1, r2] = spec.eqs(k);
        // The same line: every 2 × 2 minor of the two rows (coefficients and constant) is zero.
        if ([[0, 1], [0, 2], [1, 2]].every(([i, j]) => r1[i] * r2[j] - r1[j] * r2[i] === 0)) ks.push(k);
      }
      return (t) => kValues(t).join() === ks.join() && /only/.test(t) === (ks.length === 1);
    }
    case 'onePlusPower':
      return mtext(power(plus(eye(2), fig(question, 'A').map((r) => r.map(q))), spec.n));
    case 'inverseEntry':
      return text(gaussJordan(fig(question, 'A'))[spec.at[0]][spec.at[1]]);
    case 'rowOps': {
      const [r1, r2, r3] = withDet(3, spec.d);
      return text(leibniz([r2, r1.map((x) => mul(3, x)), r3.map((x, j) => sub(x, mul(2, r1[j])))]));
    }
    case 'symPart': {
      const a = fig(question, 'A').map((r) => r.map(q));
      return (t) => {
        const p = mparse(t);
        const rest = plus(a, scale(-1, p));
        return sameM(p, tr(p)) && sameM(tr(rest), scale(-1, rest));
      };
    }
    default:
      throw new Error(`unknown kind ${spec.kind}`);
  }
}

/* ------------------------------ utilities ------------------------------ */

describe('matrix utilities', () => {
  const random = (seed) => {
    let s = seed;
    return () => {
      s = (s * 1103515245 + 12345) % 2147483648;
      return (s % 13) - 6;
    };
  };

  it('agree with the permutation formula and with row reduction on many random matrices', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const r = random(seed);
      const n = 1 + (seed % 4);
      const m = Array.from({ length: n }, () => Array.from({ length: n }, r));
      const want = leibniz(m);
      expect(same(det(m), want), JSON.stringify(m)).toBe(true);
      expect(same(detByElimination(m), want), JSON.stringify(m)).toBe(true);
      const inv = inverse(m);
      if (want[0] === 0) expect(inv).toBeNull();
      else {
        expect(sameM(inv, gaussJordan(m))).toBe(true);
        expect(sameM(mulM(m, adjugate(m)), scale(want, eye(n)))).toBe(true);
      }
      expect(same(det(transpose(m)), want)).toBe(true);
    }
  });

  it('multiply, take powers and traces, and solve by Cramer\'s rule', () => {
    expect(mulM([[2, 1], [0, 3]], [[1, -1], [4, 2]])).toEqual([[6, 0], [12, 6]]);
    expect(mulM([[1, 2, 3]], [[1, 2]])).toBeNull();
    expect(powM([[1, 3], [0, 1]], 10)).toEqual([[1, 30], [0, 1]]);
    expect(trace([[3, 7, -1], [2, -5, 4], [0, 6, 8]])).toBe(6);
    expect(cramer([[2, 3], [5, -1]], [7, 9])).toEqual({ D: -17, Ds: [-34, -17], solution: [2, 1] });
    expect(cramer([[1, 2], [2, 4]], [3, 6]).solution).toBeNull();
  });

  it('write and read the text notation', () => {
    expect(matText([[3, -7], [8, 8]])).toBe('[3, −7; 8, 8]');
    expect(matText(inverse([[2, 1], [1, 3]]))).toBe('[3/5, −1/5; −1/5, 2/5]');
    expect(parseMat('[3/5, −1/5; −1/5, 2/5]')).toEqual(inverse([[2, 1], [1, 3]]));
    expect(mtext(mparse('[1, −3; −1, 4]'))).toBe('[1, −3; −1, 4]');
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
  }
  setAttribute(k, v) {
    this.attrs[k] = v;
  }
  appendChild(child) {
    this.children.push(child);
    return child;
  }
}
const all = (node, tag) => [...(node.tagName === tag ? [node] : []), ...node.children.flatMap((ch) => (ch instanceof FakeNode ? all(ch, tag) : []))];

function allFigures() {
  const out = questionRepository.getByTopic(TOPIC).filter((x) => x.figure).map((x) => [x.id, x.figure]);
  for (const block of levelRepository.getById(`${TOPIC}-level-0`).lesson.blocks) if (block.type === 'figure') out.push([block.title, block.figure]);
  for (const id of ['mx-gen-det2', 'mx-gen-det3', 'mx-gen-product', 'mx-gen-singular-k', 'mx-gen-power']) {
    for (let seed = 1; seed <= 20; seed++) {
      const { question } = buildInstance(getTemplate(id), seed);
      if (question) out.push([`${id} ${seed}`, question.figure]);
    }
  }
  return out;
}

describe('matrix figures', () => {
  beforeAll(() => {
    vi.stubGlobal('Node', FakeNode);
    vi.stubGlobal('document', { createElementNS: (ns, tag) => new FakeNode(tag), createElement: (tag) => new FakeNode(tag), createTextNode: (t) => ({ text: t }) });
  });
  afterAll(() => vi.unstubAllGlobals());

  it('are valid, draw every entry inside their own frame, and use brackets or bars', () => {
    const figures = allFigures();
    expect(figures.length).toBeGreaterThanOrEqual(60);
    for (const [where, figure] of figures) {
      expect(matrixFigureProblems(figure), where).toEqual([]);
      const svg = renderMatrix(figure);
      const [, , w, h] = svg.attrs.viewBox.split(' ').map(Number);
      const entries = all(svg, 'text').filter((t) => t.attrs.class === 'mx-entry');
      expect(entries.map((t) => t.textContent), where).toEqual(
        figure.items.flatMap((item) => item.rows[0].flatMap((_, j) => item.rows.map((row) => String(row[j]).replace('-', '−'))))
      );
      for (const node of [...all(svg, 'text'), ...all(svg, 'line')]) {
        for (const key of ['x', 'x1', 'x2']) if (key in node.attrs) expect(Number(node.attrs[key]), `${where} ${key}`).toBeGreaterThanOrEqual(0);
        for (const key of ['x', 'x1', 'x2']) if (key in node.attrs) expect(Number(node.attrs[key]), `${where} ${key}`).toBeLessThanOrEqual(w);
        for (const key of ['y', 'y1', 'y2']) if (key in node.attrs) expect(Number(node.attrs[key]), `${where} ${key}`).toBeGreaterThanOrEqual(0);
        for (const key of ['y', 'y1', 'y2']) if (key in node.attrs) expect(Number(node.attrs[key]), `${where} ${key}`).toBeLessThanOrEqual(h);
      }
      const bars = figure.items.filter((i) => i.det).length;
      expect(all(svg, 'line').filter((l) => l.attrs.class === 'mx-bracket'), where).toHaveLength(2 * bars);
      expect(all(svg, 'path').filter((p) => p.attrs.class === 'mx-bracket'), where).toHaveLength(2 * (figure.items.length - bars));
    }
  });

  it('flag broken figures', () => {
    expect(matrixFigureProblems({ type: 'matrix', items: [] })[0]).toMatch(/one to four/);
    expect(matrixFigureProblems({ type: 'matrix', items: [{ rows: [[1, 2], [3]] }] })[0]).toMatch(/same length/);
    expect(matrixFigureProblems({ type: 'matrix', items: [{ rows: [[1, 2, 3], [4, 5, 6]], det: true }] })[0]).toMatch(/square/);
    expect(matrixFigureProblems({ type: 'matrix', items: [{ rows: [[1.5]] }] })[0]).toMatch(/whole number/);
    expect(matrixFigureProblems({ type: 'matrix', items: [{ rows: [['x - 1']] }] })[0]).toMatch(/minus/);
  });

  it('draw the simulation picture with the matrix and its determinant', () => {
    const sim = getSimulation('matrix-transform');
    const { plot } = run(sim, { ...initialValues(sim), a: 1, b: 3, c: 3, d: 3 }).result;
    const svg = all(drawFinalReasoningPlot(plot), 'svg')[0];
    expect(all(svg, 'polygon').map((p) => p.attrs.class)).toEqual(['mxp-square', 'mxp-shape mxp-shape--flipped']);
    expect(all(svg, 'text').some((t) => t.textContent === 'det A = −6')).toBe(true);
  });
});

/* ------------------------- hand-written questions ------------------------- */

describe('hand-written matrices-determinants questions', () => {
  for (const spec of FIXTURE) {
    it(`${spec.id}: the printed question is the one solved, and the keyed answer is the only one`, () => {
      const question = questionRepository.getById(spec.id);
      expect(question, spec.id).toBeTruthy();
      expect(inOrder(question.question, spec.texts), spec.id).toBeNull();
      if (question.figure) expect(matrixFigureProblems(question.figure), spec.id).toEqual([]);
      const answer = solve(spec, question);
      const matching = question.options.filter((o) => (typeof answer === 'function' ? answer(o.text) : o.text === answer));
      expect(matching.map((o) => o.text), `${spec.id}: ${typeof answer === 'string' ? answer : ''}`).toHaveLength(1);
      expect(question.correctAnswer, spec.id).toEqual([matching[0].id]);
      expect(new Set(question.options.map((o) => o.text)).size).toBe(question.options.length);
      expect(question.commonMistakes.length, spec.id).toBe(2);
      expect(question.explanation.length, spec.id).toBeGreaterThan(150);
      // The explanation names every wrong number or matrix option.
      for (const o of question.options) if (o.id !== question.correctAnswer[0] && /^[[\d−]/.test(o.text)) expect(question.explanation, `${spec.id}: ${o.text}`).toContain(o.text);
    });
  }

  it('agree with the topic’s own utilities', () => {
    const byId = (n) => questionRepository.getById(`${TOPIC}-q-${String(n).padStart(3, '0')}`);
    expect(det(fig(byId(8)))).toBe(17);
    expect(matText(inverse(fig(byId(7), 'A')))).toBe(keyedText(byId(7)));
    expect(matText(powM(fig(byId(12), 'A'), 10))).toBe(keyedText(byId(12)));
    expect(String(inverse(fig(byId(19), 'A'))[0][2])).toBe(keyedText(byId(19)));
    expect(cramer([[1, 1, 1], [1, -1, 2], [2, 1, -1]], [6, 5, 1]).solution).toEqual([1, 2, 3]);
  });

  it('cover the topic: 7 of each difficulty, every answer letter at least 3 times, and a lesson with checks and the simulation', () => {
    const qs = questionRepository.getByTopic(TOPIC);
    expect(qs.map((x) => x.id).filter((id) => !FIXTURE.some((s) => s.id === id))).toEqual([]);
    expect(qs).toHaveLength(21);
    for (const d of ['easy', 'medium', 'complex']) expect(qs.filter((x) => x.difficulty === d).length, d).toBe(7);
    for (const letter of ['a', 'b', 'c', 'd']) expect(qs.filter((x) => x.correctAnswer[0] === letter).length, letter).toBeGreaterThanOrEqual(3);
    for (const x of qs) expect(x.fixedOptionOrder, x.id).toBeUndefined();
    const lesson = levelRepository.getById(`${TOPIC}-level-0`).lesson.blocks;
    expect(lesson.filter((b) => b.type === 'check').length).toBeGreaterThanOrEqual(3);
    expect(lesson.some((b) => b.type === 'simulation' && b.simulationId === 'matrix-transform')).toBe(true);
  });
});

/* ------------------------------ generators ------------------------------ */

function each(templateId, seeds, check) {
  const template = getTemplate(templateId);
  let built = 0;
  for (let seed = 1; built < seeds && seed < seeds * 8; seed++) {
    const { question } = buildInstance(template, seed);
    if (!question) continue;
    built += 1;
    check(question, question.parameters);
  }
  expect(built, templateId).toBe(seeds);
}
/** The keyed option is the only one passing `test` (or equal to `answer`), and the options differ. */
function onlyKeyed(question, answer) {
  const match = question.options.filter((o) => (typeof answer === 'function' ? answer(o.text) : o.text === answer));
  expect(match.map((o) => o.id), JSON.stringify(question.options)).toEqual(question.correctAnswer);
  expect(new Set(question.options.map((o) => o.text)).size).toBe(4);
}

describe('matrices-determinants generators', () => {
  it('mx-gen-det2 and mx-gen-det3: the figure\'s determinant', () => {
    for (const id of ['mx-gen-det2', 'mx-gen-det3']) {
      each(id, 80, (question) => {
        expect(question.figure.items[0].det).toBe(true);
        expect(same(question.answer.value, leibniz(fig(question)))).toBe(true);
      });
    }
  });

  it('mx-gen-product: AB, not BA or entry by entry', () => {
    each('mx-gen-product', 80, (question) => onlyKeyed(question, mtext(times(fig(question, 'A'), fig(question, 'B')))));
  });

  it('mx-gen-inverse: the only option that multiplies back to I', () => {
    each('mx-gen-inverse', 60, (question) => {
      const a = fig(question, 'A');
      onlyKeyed(question, (t) => sameM(times(a, mparse(t)), eye(2)));
      expect(keyedText(question)).toBe(mtext(gaussJordan(a)));
    });
  });

  it('mx-gen-singular-k: det is zero at k and only there', () => {
    each('mx-gen-singular-k', 60, (question) => {
      const at = (k) => fig(question).map((row) => row.map((x) => (x === 'k' ? k : x)));
      expect(same(leibniz(at(question.answer.value)), 0)).toBe(true);
      // det is linear in k, so a second zero would make it zero everywhere.
      expect(same(leibniz(at(question.answer.value + 1)), 0)).toBe(false);
    });
  });

  it('mx-gen-cramer: the printed system, solved again', () => {
    each('mx-gen-cramer', 80, (question, p) => {
      const D = leibniz(p.m);
      const Dj = leibniz(p.m.map((row, i) => row.map((x, j) => (j === p.which ? p.v[i] : x))));
      expect(same(question.answer.value, p.ask === 'det' ? Dj : div(Dj, D))).toBe(true);
      for (const c of p.v) expect(question.question).toContain(`= ${text(c)}`);
    });
  });

  it('mx-gen-power: repeated multiplication', () => {
    each('mx-gen-power', 80, (question, p) => onlyKeyed(question, mtext(power(fig(question, 'A'), p.n))));
  });

  it('mx-gen-det-props: the rule agrees with actual matrices', () => {
    each('mx-gen-det-props', 80, (question, p) => {
      const a = withDet(p.n, p.dA);
      const b = withDet(p.n, p.dB);
      const cof = (m) => tr(m.map((row, i) => row.map((_, j) => mul((i + j) % 2 ? -1 : 1, leibniz(m.filter((_, r) => r !== i).map((rw) => rw.filter((_, c) => c !== j)))))));
      const expr = { kAT: () => scale(p.s, tr(a)), kAB: () => times(scale(p.s, a), b), adj: () => cof(a), kAinv: () => scale(p.s, gaussJordan(a)), ABinv: () => times(a, gaussJordan(b)) }[p.kind]();
      onlyKeyed(question, text(leibniz(expr)));
    });
  });
});

/* ------------------------------ simulation ------------------------------ */

describe('matrix-transform simulation', () => {
  const sim = getSimulation('matrix-transform');
  const result = (values) => run(sim, { ...initialValues(sim), ...values }).result;

  it('matches the permutation formula and Gauss–Jordan for every slider setting', () => {
    for (let a = -4; a <= 4; a++) {
      for (let b = -4; b <= 4; b += 2) {
        for (let c = -4; c <= 4; c += 2) {
          for (let d = -4; d <= 4; d++) {
            const r = result({ a, b, c, d });
            const m = [[a, b], [c, d]];
            expect(same(r.numbers.det, leibniz(m))).toBe(true);
            const inv = gaussJordan(m);
            expect(r.readouts.at(-1).value).toBe(inv ? mtext(inv) : 'None: det A = 0, so A is singular');
            const scalarI = b === 0 && c === 0 && a === d && Math.abs(a) === 1;
            expect(r.numbers.ownInverse).toBe(sameM(times(m, m), eye(2)) && !scalarI);
          }
        }
      }
    }
  });

  it('solves each task only with its own solution', () => {
    const start = initialValues(sim);
    expect(solvedTasks(sim, start, result({}).numbers)).toEqual([]);
    for (const task of sim.tasks) {
      const values = { ...start, ...task.solution };
      expect(solvedTasks(sim, values, result(values).numbers), task.id).toEqual([task.id]);
    }
  });
});
