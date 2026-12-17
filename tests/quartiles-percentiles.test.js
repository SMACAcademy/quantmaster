/**
 * Quartiles, percentiles, box plots and distributions: the utilities
 * (utils/stats/quartiles.js), the figures, the generators, the simulation and
 * every hand-written question.
 *
 * Each hand-written question (tests/fixtures/quartilesPercentiles.js) is
 * answered again here by code written for the test (quartiles from the sorted
 * halves, the rule from its cumulative table, correlation from sums), and the
 * keyed option must be the only option with that answer.
 */

import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';

import { getTemplate } from '../src/generators/index.js';
import { buildInstance } from '../src/generators/engine.js';
import { getSimulation } from '../src/simulations/index.js';
import { initialValues, run, solvedTasks } from '../src/simulations/core.js';
import { questionRepository, levelRepository } from '../src/repositories/contentRepository.js';
import { keepsStoredOrder } from '../src/services/optionOrder.js';
import {
  QUARTILE_METHODS,
  boxSummary,
  describeCorrelation,
  normalPercent,
  pearson,
  quartileMethodsAgree,
  quartiles,
  rulePercent,
  transformMeasures
} from '../src/utils/stats/quartiles.js';
import { statsFigureProblems } from '../src/utils/stats/statsFigures.js';
import { renderBoxplot, renderNormal, renderScatter } from '../src/components/statsFigure.js';
import { drawFinalReasoningPlot } from '../src/components/reasoningPlotsFinal.js';
import { questions as FIXTURE } from './fixtures/quartilesPercentiles.js';

const TOPIC = 'quartiles-percentiles';

/* ----------------------- the test's own arithmetic ----------------------- */

const sorted = (v) => [...v].sort((a, b) => a - b);
const mid = (s) => (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2);
/** Median of halves: the lower floor(n/2) and the upper floor(n/2) values. */
function hinges(values) {
  const s = sorted(values);
  const h = Math.floor(s.length / 2);
  return { q1: mid(s.slice(0, h)), med: mid(s), q3: mid(s.slice(s.length - h)) };
}
function outliersOf(values) {
  const { q1, q3 } = hinges(values);
  const iqr = q3 - q1;
  return sorted(values).filter((v) => v < q1 - 1.5 * iqr || v > q3 + 1.5 * iqr);
}
/** The 68–95–99.7 rule as a cumulative table: percent below each whole z. */
const BELOW = { '-Infinity': 0, '-3': 0.15, '-2': 2.5, '-1': 16, 0: 50, 1: 84, 2: 97.5, 3: 99.85, Infinity: 100 };
const rule = (za, zb) => Number((BELOW[String(zb)] - BELOW[String(za)]).toFixed(6));
function rBySums(points) {
  const n = points.length;
  let sx = 0, sy = 0, sxy = 0, sxx = 0, syy = 0;
  for (const [x, y] of points) {
    sx += x;
    sy += y;
    sxy += x * y;
    sxx += x * x;
    syy += y * y;
  }
  return (n * sxy - sx * sy) / Math.sqrt((n * sxx - sx * sx) * (n * syy - sy * sy));
}
const words = (r) => (Math.abs(r) < 0.2 ? 'No clear correlation' : `${Math.abs(r) >= 0.8 ? 'Strong' : Math.abs(r) >= 0.5 ? 'Moderate' : 'Weak'} ${r > 0 ? 'positive' : 'negative'} correlation`);

const num = (text) => Number(String(text).replace(/[,%]/g, ''));
const keyedText = (q) => q.options.find((o) => o.id === q.correctAnswer[0]).text;

function inOrder(text, parts) {
  let from = 0;
  for (const part of parts) {
    const at = text.indexOf(part, from);
    if (at < 0) return part;
    from = at + part.length;
  }
  return null;
}

/** The answer to a fixture question, as a number or as the exact option text. */
function solve(spec, q) {
  switch (spec.kind) {
    case 'listIqr': {
      const h = hinges(spec.data);
      return h.q3 - h.q1;
    }
    case 'listQ1':
      return hinges(spec.data).q1;
    case 'rankBelow':
      return ((spec.total - spec.above - 1) / spec.total) * 100;
    case 'boxIqr':
      return q.figure.plots[0].q3 - q.figure.plots[0].q1;
    case 'ruleRange':
      return rule((spec.lo - spec.mean) / spec.sd, (spec.hi - spec.mean) / spec.sd);
    case 'ruleCount':
      return (rule((spec.lo - spec.mean) / spec.sd, (spec.hi - spec.mean) / spec.sd) / 100) * spec.total;
    case 'scatterWords':
      return words(rBySums(q.figure.points));
    case 'shiftIqr':
      return Math.abs(spec.k) * (spec.q3 - spec.q1);
    case 'outliers': {
      const out = outliersOf(spec.data).join();
      const hits = Object.entries(spec.sets).filter(([, set]) => sorted(set).join() === out);
      expect(hits, spec.id).toHaveLength(1);
      return hits[0][0];
    }
    case 'rankFromPercentile': {
      // Candidate scores 1..total: the one with p% below has score below + 1; rank counts those not below.
      const below = (spec.p / 100) * spec.total;
      const scores = Array.from({ length: spec.total }, (_, i) => i + 1);
      return scores.filter((s) => s >= below + 1).length;
    }
    case 'boxClaims': {
      const [a, b] = q.figure.plots;
      const right = Object.entries(spec.claims).filter(([, claim]) => claim(a, b));
      expect(right, spec.id).toHaveLength(1);
      return right[0][0];
    }
    case 'zPick': {
      const z = Object.fromEntries(Object.entries(spec.subjects).map(([name, s]) => [name, (s.x - s.mu) / s.sd]));
      const [best, other] = Object.keys(z).sort((m, n) => z[n] - z[m]);
      expect(z[best]).toBeGreaterThan(z[other]);
      const right = Object.entries(spec.picks).filter(([, pick]) => pick === best);
      expect(right, spec.id).toHaveLength(1);
      return right[0][0];
    }
    case 'panelClosest': {
      const dist = q.figure.panels.map((p) => [p.label, Math.abs(rBySums(p.points) - spec.target)]).sort((m, n) => m[1] - n[1]);
      expect(dist[1][1] - dist[0][1], 'a clear winner').toBeGreaterThan(0.4);
      return dist[0][0];
    }
    case 'transformTriple':
      return `${spec.k * spec.median + spec.c}, ${Math.abs(spec.k) * spec.iqr} and ${Math.abs(spec.k) * spec.sd}`;
    case 'missingX': {
      const fits = [];
      for (let x = spec.range[0] + 0.5; x < spec.range[1]; x += 0.5) {
        const h = hinges([...spec.known, x]);
        if (h.q3 - h.q1 === spec.iqr) fits.push(x);
      }
      expect(fits, spec.id).toHaveLength(1);
      return fits[0];
    }
    case 'between': {
      const scores = Array.from({ length: spec.total }, (_, i) => i);
      // A candidate with p% below has score p% × total (the number below them).
      const a = (spec.pA / 100) * spec.total;
      const b = (spec.pB / 100) * spec.total;
      return scores.filter((s) => s > Math.min(a, b) && s < Math.max(a, b)).length;
    }
    case 'leastOutlier': {
      for (let x = spec.above + 1; x < 1000; x++) if (outliersOf([...spec.data, x]).includes(x)) return x;
      throw new Error('no outlier');
    }
    case 'zOrder':
      return [...spec.people].sort((m, n) => (n[1] - n[2]) / n[3] - (m[1] - m[2]) / m[3]).map((p) => p[0]).join(', ');
    case 'residualDiff': {
      const res = ([x, y]) => y - (spec.intercept + spec.slope * x);
      return res(spec.second) - res(spec.first);
    }
    case 'qcTransform': {
      const a = Math.abs(spec.k * spec.q3 + spec.c - (spec.k * spec.q1 + spec.c));
      return a > spec.quantityB ? 'Quantity A is greater' : a < spec.quantityB ? 'Quantity B is greater' : 'The two quantities are equal';
    }
    default:
      throw new Error(`unknown kind ${spec.kind}`);
  }
}

/* ------------------------------ utilities ------------------------------ */

describe('quartile utilities', () => {
  it('find quartiles by the median of halves, leaving the median out for an odd count', () => {
    expect(quartiles([3, 5, 7, 8, 9, 12, 14])).toEqual({ q1: 5, q3: 12 });
    expect(quartiles([3, 5, 7, 8, 9, 12, 14], 'halves-inclusive')).toEqual({ q1: 6, q3: 10.5 });
    expect(quartiles([1, 2, 3, 4, 5, 6, 7, 8])).toEqual({ q1: 2.5, q3: 6.5 });
    expect(quartiles([1, 2, 3, 4, 5, 6, 7, 8], 'linear')).toEqual({ q1: 2.75, q3: 6.25 });
    expect(quartiles([1, 2, 3, 4, 5, 6, 7, 8], 'n-plus-1')).toEqual({ q1: 2.25, q3: 6.75 });
  });

  it('agree with the test’s own halves on many random lists, and the two halves methods agree when n is a multiple of 4', () => {
    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let t = 0; t < 400; t++) {
      const n = 4 + Math.floor(rand() * 13);
      const data = Array.from({ length: n }, () => Math.floor(rand() * 50));
      const h = hinges(data);
      const b = boxSummary(data);
      expect([b.q1, b.median, b.q3]).toEqual([h.q1, h.med, h.q3]);
      expect(b.outliers).toEqual(outliersOf(data));
      if (n % 4 === 0) expect(quartiles(data, 'halves-inclusive')).toEqual(quartiles(data));
    }
  });

  it('give the 68–95–99.7 bands, close to the true normal areas', () => {
    const zs = [-Infinity, -3, -2, -1, 0, 1, 2, 3, Infinity];
    for (const a of zs) {
      for (const b of zs) {
        if (!(a < b) || (a === -Infinity && b === Infinity)) continue;
        expect(rulePercent(a, b), `${a}..${b}`).toBeCloseTo(rule(a, b), 9);
        expect(Math.abs(normalPercent(a, b) - rule(a, b)), `${a}..${b}`).toBeLessThan(0.5);
      }
    }
    expect(rulePercent(-1, 1)).toBe(68);
    expect(rulePercent(-2, 2)).toBe(95);
    expect(rulePercent(-3, 3)).toBe(99.7);
    expect(() => rulePercent(0.5, 1)).toThrow();
  });

  it('describe correlations and rescale measures', () => {
    expect(describeCorrelation(0.95)).toBe('Strong positive correlation');
    expect(describeCorrelation(-0.35)).toBe('Weak negative correlation');
    expect(describeCorrelation(0.6)).toBe('Moderate positive correlation');
    expect(describeCorrelation(0.1)).toBe('No clear correlation');
    expect(pearson([[1, 2], [2, 4], [3, 6]])).toBeCloseTo(1, 12);
    expect(transformMeasures({ median: 40, iqr: 12, sd: 5, q1: 34, q3: 46 }, -2, 50)).toEqual({ median: -30, q1: -42, q3: -18, iqr: 24, sd: 10 });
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
  appendChild(child) {
    this.children.push(child);
    return child;
  }
}
const all = (node, tag) => [...(node.tagName === tag ? [node] : []), ...node.children.flatMap((ch) => (ch instanceof FakeNode ? all(ch, tag) : []))];

function allFigures() {
  const out = questionRepository.getByTopic(TOPIC).filter((q) => q.figure).map((q) => [q.id, q.figure]);
  for (const block of levelRepository.getById(`${TOPIC}-level-0`).lesson.blocks) if (block.type === 'figure') out.push([block.title, block.figure]);
  return out;
}

describe('statistics figures', () => {
  beforeAll(() => {
    vi.stubGlobal('Node', FakeNode);
    vi.stubGlobal('document', { createElementNS: (ns, tag) => new FakeNode(tag), createElement: (tag) => new FakeNode(tag), createTextNode: (text) => ({ text }) });
  });
  afterAll(() => vi.unstubAllGlobals());

  it('are valid and draw inside their own frame', () => {
    const draw = { boxplot: renderBoxplot, scatter: renderScatter, normal: renderNormal };
    const figures = allFigures();
    expect(figures.length).toBeGreaterThanOrEqual(6);
    for (const [where, figure] of figures) {
      expect(statsFigureProblems(figure), where).toEqual([]);
      const svg = draw[figure.type](figure);
      const [, , w, h] = svg.attrs.viewBox.split(' ').map(Number);
      for (const node of [...all(svg, 'circle'), ...all(svg, 'text'), ...all(svg, 'line'), ...all(svg, 'rect')]) {
        for (const key of ['x', 'cx', 'x1', 'x2']) if (key in node.attrs) expect(Number(node.attrs[key]), `${where} ${node.tagName}.${key}`).toBeGreaterThanOrEqual(0);
        for (const key of ['x', 'cx', 'x1', 'x2']) if (key in node.attrs) expect(Number(node.attrs[key]), `${where} ${node.tagName}.${key}`).toBeLessThanOrEqual(w);
        for (const key of ['y', 'cy', 'y1', 'y2']) if (key in node.attrs) expect(Number(node.attrs[key]), `${where} ${node.tagName}.${key}`).toBeGreaterThanOrEqual(0);
        for (const key of ['y', 'cy', 'y1', 'y2']) if (key in node.attrs) expect(Number(node.attrs[key]), `${where} ${node.tagName}.${key}`).toBeLessThanOrEqual(h);
      }
      if (figure.type === 'boxplot') {
        expect(all(svg, 'rect').filter((r) => r.attrs.class === 'stat-box'), where).toHaveLength(figure.plots.length);
        expect(all(svg, 'circle'), where).toHaveLength(figure.plots.reduce((s, p) => s + (p.outliers || []).length, 0));
      }
      if (figure.type === 'scatter') {
        const points = figure.panels ? figure.panels.flatMap((p) => p.points) : figure.points;
        expect(all(svg, 'circle').filter((c) => c.attrs.class === 'stat-point'), where).toHaveLength(points.length);
      }
      if (figure.type === 'normal') expect(all(svg, 'path').filter((p) => p.attrs.class === 'stat-shade'), where).toHaveLength((figure.shade || []).length);
    }
  });

  it('flag broken figures', () => {
    expect(statsFigureProblems({ type: 'boxplot', axis: { min: 0, max: 50, step: 10 }, plots: [{ min: 5, q1: 20, median: 15, q3: 30, max: 40 }] })[0]).toMatch(/q1 ≤ median/);
    expect(statsFigureProblems({ type: 'boxplot', axis: { min: 0, max: 50, step: 10 }, plots: [{ min: 5, q1: 10, median: 15, q3: 30, max: 40, outliers: [35] }] })[0]).toMatch(/beyond the whiskers/);
    expect(statsFigureProblems({ type: 'scatter', x: { min: 0, max: 10, step: 2, label: 'x' }, y: { min: 0, max: 10, step: 2, label: 'y' }, points: [[1, 1], [2, 2], [30, 3]] })[0]).toMatch(/outside/);
    expect(statsFigureProblems({ type: 'normal', shade: [{ from: 2, to: 1 }] })[0]).toMatch(/from < to/);
  });

  it('draw the box-plot builder picture with every dot and both labels', () => {
    const sim = getSimulation('box-plot-builder');
    const { plot } = run(sim, { ...initialValues(sim), high: 55 }).result;
    const fig = drawFinalReasoningPlot(plot);
    const svg = all(fig, 'svg')[0];
    expect(all(svg, 'circle').filter((c) => String(c.attrs.class).startsWith('stat-dot'))).toHaveLength(plot.values.length);
    expect(all(svg, 'circle').filter((c) => c.attrs.class === 'stat-dot stat-dot--out')).toHaveLength(1);
    expect(all(svg, 'circle').filter((c) => c.attrs.class === 'stat-outlier')).toHaveLength(1);
  });
});

/* ------------------------- hand-written questions ------------------------- */

describe('hand-written quartiles-percentiles questions', () => {
  for (const spec of FIXTURE) {
    it(`${spec.id}: the printed question is the one solved, and the keyed answer is the only one`, () => {
      const q = questionRepository.getById(spec.id);
      expect(q, spec.id).toBeTruthy();
      expect(inOrder(`${q.context || ''}\n${q.question}\n${(q.table?.rows || []).flat().join('\n')}`, spec.texts), spec.id).toBeNull();
      if (spec.data) expect(spec.agree ? quartileMethodsAgree(spec.data) : true, `${spec.id}: every quartile method agrees`).toBe(true);
      if (q.figure) expect(statsFigureProblems(q.figure), spec.id).toEqual([]);
      const answer = solve(spec, q);
      const matching = typeof answer === 'number' ? q.options.filter((o) => Math.abs(num(o.text) - answer) < 1e-9) : q.options.filter((o) => o.text === answer);
      expect(matching.map((o) => o.text), spec.id).toHaveLength(1);
      expect(q.correctAnswer, spec.id).toEqual([matching[0].id]);
      expect(new Set(q.options.map((o) => o.text)).size).toBe(q.options.length);
      // Two named mistakes (the spreadsheet's two columns); the explanation goes through every wrong option.
      expect(q.commonMistakes.length, spec.id).toBe(2);
      expect(q.explanation.length, spec.id).toBeGreaterThan(150);
    });
  }

  it('keep picture options and quantity comparisons in their printed order', () => {
    for (const id of ['quartiles-percentiles-q-013', 'quartiles-percentiles-q-021']) expect(keepsStoredOrder(questionRepository.getById(id)), id).toBe(true);
  });

  it('agree with the topic’s own utilities', () => {
    const byId = Object.fromEntries(FIXTURE.map((s) => [s.id, s]));
    expect(boxSummary(byId['quartiles-percentiles-q-001'].data).iqr).toBe(12);
    expect(boxSummary(byId['quartiles-percentiles-q-008'].data).outliers).toEqual([31]);
    for (const m of QUARTILE_METHODS) expect(quartiles(byId['quartiles-percentiles-q-002'].data, m).q1, m).toBe(18);
    expect(rulePercent(-1, 2)).toBe(81.5);
    const scatter = questionRepository.getById('quartiles-percentiles-q-006').figure.points;
    expect(describeCorrelation(pearson(scatter))).toBe(words(rBySums(scatter)));
  });

  it('cover the topic: 7 of each difficulty, every answer letter at least 3 times, and a lesson with checks and the simulation', () => {
    const qs = questionRepository.getByTopic(TOPIC);
    expect(qs.map((q) => q.id).filter((id) => !FIXTURE.some((s) => s.id === id))).toEqual([]);
    for (const d of ['easy', 'medium', 'complex']) expect(qs.filter((q) => q.difficulty === d).length, d).toBe(7);
    for (const letter of ['a', 'b', 'c', 'd']) expect(qs.filter((q) => q.correctAnswer[0] === letter).length, letter).toBeGreaterThanOrEqual(3);
    const lesson = levelRepository.getById(`${TOPIC}-level-0`).lesson.blocks;
    expect(lesson.filter((b) => b.type === 'check').length).toBeGreaterThanOrEqual(3);
    expect(lesson.some((b) => b.type === 'simulation' && b.simulationId === 'box-plot-builder')).toBe(true);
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
/** The keyed option is the only option equal to `answer`. */
function onlyKeyed(q, answer) {
  const match = typeof answer === 'number' ? q.options.filter((o) => Math.abs(num(o.text) - answer) < 1e-9) : q.options.filter((o) => o.text === answer);
  expect(match.map((o) => o.id)).toEqual(q.correctAnswer);
}

describe('quartiles-percentiles generators', () => {
  it('qp-gen-iqr: lists on which every quartile method agrees', () => {
    each('qp-gen-iqr', 80, (q, p) => {
      expect(quartileMethodsAgree(p.shown)).toBe(true);
      const h = hinges(p.shown);
      expect(q.answer.value).toBe(h.q3 - h.q1);
      expect(q.question).toContain(p.shown.join(', '));
    });
  });

  it('qp-gen-percentile-rank: the percent strictly below', () => {
    each('qp-gen-percentile-rank', 80, (q, p) => onlyKeyed(q, ((p.total - p.above - 1) / p.total) * 100));
  });

  it('qp-gen-zscore: the subject with the larger z, where raw marks above the mean mislead', () => {
    each('qp-gen-zscore', 80, (q, p) => {
      const z1 = (p.x1 - p.mean1) / p.sd1;
      const z2 = (p.x2 - p.mean2) / p.sd2;
      expect(z1).not.toBe(z2);
      expect((p.x1 - p.mean1 - (p.x2 - p.mean2)) * (z1 - z2)).toBeLessThanOrEqual(0);
      onlyKeyed(q, z1 > z2 ? p.subjects[0] : p.subjects[1]);
    });
  });

  it('qp-gen-normal-percent: the rule’s bands, every option at least a point apart', () => {
    each('qp-gen-normal-percent', 80, (q, p) => {
      const answer = rule(p.a ?? -Infinity, p.b ?? Infinity);
      onlyKeyed(q, answer);
      for (const o of q.options) if (o.id !== q.correctAnswer[0]) expect(Math.abs(num(o.text) - answer)).toBeGreaterThanOrEqual(1);
    });
  });

  it('qp-gen-boxplot: a valid figure, read the right way', () => {
    each('qp-gen-boxplot', 80, (q, p) => {
      expect(statsFigureProblems(q.figure)).toEqual([]);
      const b = q.figure.plots[0];
      onlyKeyed(q, p.ask === 'iqr' ? b.q3 - b.q1 : p.ask === 'range' ? b.max - b.min : b.max - b.median);
    });
  });

  it('qp-gen-scatter: words that match the correlation, well inside its band', () => {
    each('qp-gen-scatter', 80, (q, p) => {
      expect(statsFigureProblems(q.figure)).toEqual([]);
      const r = rBySums(p.points);
      for (const edge of [0.2, 0.5, 0.8]) expect(Math.abs(Math.abs(r) - edge)).toBeGreaterThan(0.04);
      onlyKeyed(q, words(r));
    });
  });

  it('qp-gen-transform: recomputed from the rescaled data', () => {
    each('qp-gen-transform', 80, (q, p) => {
      const moved = p.data.map((v) => p.k * v + p.c);
      const h = hinges(moved);
      const want = { median: h.med, iqr: h.q3 - h.q1, range: Math.max(...moved) - Math.min(...moved), q1: h.q1 }[p.ask];
      onlyKeyed(q, want);
    });
  });
});

/* ------------------------------ simulation ------------------------------ */

describe('box-plot-builder simulation', () => {
  const sim = getSimulation('box-plot-builder');
  const result = (values) => run(sim, { ...initialValues(sim), ...values }).result;

  it('matches the test’s own quartiles and outliers for every slider setting', () => {
    for (const data of ['marks', 'commute']) {
      for (let low = 0; low <= 14; low += 2) {
        for (let high = 33; high <= 60; high += 3) {
          for (const extra of ['off', 'on']) {
            const r = result({ data, low, high, extra, point: 41 });
            const values = r.plot.values;
            const h = hinges(values);
            expect([r.numbers.q1, r.numbers.median, r.numbers.q3]).toEqual([h.q1, h.med, h.q3]);
            expect(r.numbers.outliers).toEqual(outliersOf(values));
            expect(values).toHaveLength(extra === 'on' ? 12 : 11);
          }
        }
      }
    }
  });

  it('shades the rule’s areas on the normal curve', () => {
    expect(result({ mode: 'normal', shade: 'within', z: 1 }).numbers.rule).toBe(68);
    expect(result({ mode: 'normal', shade: 'within', z: -2 }).numbers.rule).toBe(95);
    expect(result({ mode: 'normal', shade: 'above', z: 2 }).numbers.rule).toBe(2.5);
    expect(result({ mode: 'normal', shade: 'below', z: -1 }).numbers.rule).toBe(16);
    expect(result({ mode: 'normal', shade: 'above', z: 1.5 }).numbers.rule).toBeNull();
    expect(result({ mode: 'normal', shade: 'above', z: 1.5 }).numbers.exact).toBeCloseTo(6.68, 2);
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
