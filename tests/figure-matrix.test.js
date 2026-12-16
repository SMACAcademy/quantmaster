/**
 * Figure matrices and pattern completion (utils/reasoning/figures.js): the
 * matrix and pattern solvers, the drawn figure, generators, the
 * matrix-builder simulation and every hand-written question.
 *
 * Each hand-written question (tests/fixtures/figureMatrix.js) is rebuilt from
 * its spec, solved again from its pictures alone, and every wrong option is
 * checked to be the answer (or a quarter or cell) with its named mistake.
 */

import { describe, it, expect, vi, afterAll, beforeAll } from 'vitest';

import { getTemplate } from '../src/generators/index.js';
import { buildInstance } from '../src/generators/engine.js';
import { getSimulation } from '../src/simulations/index.js';
import { initialValues, run } from '../src/simulations/core.js';
import { questionRepository, levelRepository } from '../src/repositories/contentRepository.js';
import { keepsStoredOrder } from '../src/services/optionOrder.js';
import {
  MISSING,
  applyEdits,
  buildPattern,
  buildQuestionFigure,
  cellKey,
  compactCell,
  describeFigure,
  figuresFigureProblems,
  norm,
  overlay,
  reflectCell,
  rotateCell,
  sameCell,
  solveFigure,
  solveMatrix,
  solvePattern,
  union
} from '../src/utils/reasoning/figures.js';
import { renderFigures } from '../src/components/figuresFigure.js';
import { questions as FIXTURE } from './fixtures/figureMatrix.js';

const c = (...parts) => ({ parts: parts.map(norm) });
const dot = (pos) => ({ shape: 'dot', pos, size: 's' });
const sq = (pos) => ({ shape: 'square', pos, size: 's' });

/* ------------------------------ the solvers ------------------------------ */

describe('matrix and pattern solvers', () => {
  it('superimposes: common parts cancel in an overlay and stay once in a union', () => {
    const a = c(dot('n'), sq('e'));
    const b = c(sq('e'), dot('s'));
    expect(sameCell(overlay(a, b), c(dot('n'), dot('s')))).toBe(true);
    expect(sameCell(union(a, b), c(dot('n'), sq('e'), dot('s')))).toBe(true);
  });

  it('finds distribution of three, and only one figure for the gap', () => {
    const shapes = ['circle', 'square', 'triangle'];
    const grid = [];
    for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) grid.push(c({ shape: shapes[(k + r) % 3] }));
    const cells = grid.map((g, i) => (i === 8 ? MISSING : g));
    const { predictions, byFamily } = solveMatrix(cells, 3);
    expect(predictions).toEqual([cellKey(grid[8])]);
    expect(byFamily.distribution).toEqual([cellKey(grid[8])]);
  });

  it('finds one change along the rows, and a 2 × 2 matrix as an analogy', () => {
    const rows = [c({ shape: 'arrow' }), c({ shape: 'flag' })].map((first) => [first, rotateCell(first, 2), rotateCell(first, 4)]);
    const cells = rows.flat().map((g, i) => (i === 5 ? MISSING : g));
    expect(solveMatrix([...cells, ...[0, 1, 2].map((k) => rotateCell(c({ shape: 'semicircle' }), 2 * k))], 3).predictions).toEqual([cellKey(rows[1][2])]);
    const two = [c({ shape: 'flag' }), rotateCell(c({ shape: 'flag' }), 2), c({ shape: 'arrow', rot: 45 }), MISSING];
    expect(solveMatrix(two, 2).predictions).toEqual([cellKey(rotateCell(c({ shape: 'arrow', rot: 45 }), 2))]);
  });

  it('completes mirrored and turned patterns, and gives up when the quarters disagree', () => {
    const tl = c({ shape: 'flag', pos: 'se', size: 's' }, dot('n'));
    const lr = buildPattern('mirrorLeftRight', { tl, bl: c(sq('ne')) });
    expect(sameCell(lr[1], reflectCell(tl, 'v'))).toBe(true);
    expect(solvePattern([lr[0], MISSING, lr[2], lr[3]]).predictions).toEqual([cellKey(lr[1])]);
    const qt = buildPattern('quarterTurn', { tl });
    expect(sameCell(qt[1], rotateCell(tl, 2))).toBe(true);
    expect(solvePattern([qt[0], qt[1], qt[2], MISSING]).predictions).toEqual([cellKey(qt[3])]);
    // Quarters that follow no symmetry predict nothing.
    expect(solvePattern([tl, c(sq('n')), c(dot('e')), MISSING]).predictions).toEqual([]);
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

describe('matrix and pattern figures', () => {
  beforeAll(() => {
    vi.stubGlobal('Node', FakeNode);
    vi.stubGlobal('document', { createElementNS: (ns, tag) => new FakeNode(tag), createElement: (tag) => new FakeNode(tag), createTextNode: (text) => ({ text }) });
  });
  afterAll(() => vi.unstubAllGlobals());

  it('draws every matrix and pattern with one "?" and the labelled answer figures', () => {
    for (const spec of FIXTURE) {
      const q = questionRepository.getById(spec.id);
      const svg = renderFigures(q.figure);
      expect(svg, spec.id).not.toBeNull();
      const texts = all(svg, 'text').map((t) => t.textContent);
      for (const choice of q.figure.choices) expect(texts, spec.id).toContain(choice.label);
      expect(texts.filter((t) => t === '?'), spec.id).toHaveLength(1);
    }
  });
});

/* ------------------------------ hand-written questions ------------------------------ */

function inOrder(text, phrases) {
  let at = 0;
  for (const phrase of phrases) {
    const i = text.toLowerCase().indexOf(phrase.toLowerCase(), at);
    if (i === -1) return phrase;
    at = i + phrase.length;
  }
  return null;
}
const keyed = (q) => q.options.find((o) => o.id === q.correctAnswer[0]).text;
const strip = ({ caption, ariaSummary, ...rest }) => rest;

describe('hand-written figure-matrix questions', () => {
  for (const spec of FIXTURE) {
    it(`${spec.id}: the stored figure is the spec's, the solver finds one answer and it is the keyed one`, () => {
      const q = questionRepository.getById(spec.id);
      expect(q, spec.id).toBeTruthy();
      expect(inOrder(q.question, spec.texts), spec.id).toBeNull();
      const { figure, answer, answerLabel } = buildQuestionFigure(spec);
      expect(strip(q.figure)).toEqual(figure);
      expect(q.figure.ariaSummary).toBe(describeFigure(q.figure));
      expect(figuresFigureProblems(q.figure)).toEqual([]);
      expect(q.options.map((o) => o.text)).toEqual(q.figure.choices.map((ch) => ch.label));
      expect(keepsStoredOrder(q)).toBe(true);
      expect(q.explanation).toContain(`option ${answerLabel}`);
      const solved = solveFigure(q.figure);
      expect(solved.predictions, spec.id).toHaveLength(1);
      expect(solved.matches, spec.id).toEqual([answerLabel]);
      expect(keyed(q)).toBe(answerLabel);
      // A pattern's copies come from the whole pattern (the hidden quarter included).
      const whole = spec.kind === 'pattern' ? buildPattern(spec.symmetry, Object.fromEntries(Object.entries(spec.quads).map(([k, els]) => [k, c(...els)]))) : null;
      spec.options.forEach((o, i) => {
        const shown = q.figure.choices[i];
        if (o.answer) return expect(sameCell(shown, answer)).toBe(true);
        expect(o.why, `${spec.id} ${shown.label}`).toBeTruthy();
        const from = o.copy === undefined ? compactCell(answer) : whole ? whole[o.copy] : q.figure.cells[o.copy];
        expect(cellKey(shown)).toBe(cellKey(applyEdits({ parts: from.parts.map(norm) }, o.edits || [])));
        expect(cellKey(shown)).not.toBe(cellKey(answer));
        expect(q.solutionSteps.at(-1), `${spec.id} names ${shown.label}`).toContain(`${shown.label} ${o.why}`);
      });
    });
  }

  it('covers the topic: 7 of each difficulty, matrices and patterns, a 2 × 2 matrix, answers spread over (a) to (d)', () => {
    const qs = questionRepository.getByTopic('figure-matrix');
    expect(qs.map((q) => q.id).filter((id) => !FIXTURE.some((s) => s.id === id))).toEqual([]);
    for (const d of ['easy', 'medium', 'complex']) expect(qs.filter((q) => q.difficulty === d).length, d).toBeGreaterThanOrEqual(7);
    const counts = {};
    for (const q of qs) counts[keyed(q)] = (counts[keyed(q)] || 0) + 1;
    for (const label of ['(a)', '(b)', '(c)', '(d)']) expect(counts[label], label).toBeGreaterThanOrEqual(3);
    expect(qs.some((q) => q.figure.layout === 'matrix' && q.figure.cols === 2)).toBe(true);
    for (const rule of ['latin', 'rows', 'cols', 'xor', 'union']) expect(FIXTURE.some((s) => s.rule === rule), rule).toBe(true);
    expect(new Set(FIXTURE.filter((s) => s.kind === 'pattern').map((s) => s.symmetry)).size).toBeGreaterThanOrEqual(4);
    const lesson = levelRepository.getById('figure-matrix-level-0').lesson.blocks;
    expect(lesson.filter((b) => b.type === 'check').length).toBeGreaterThanOrEqual(1);
    expect(lesson.some((b) => b.type === 'simulation' && b.simulationId === 'matrix-builder')).toBe(true);
  });
});

/* ------------------------------ generators ------------------------------ */

function each(templateId, seeds, check) {
  const template = getTemplate(templateId);
  let built = 0;
  for (let seed = 1; built < seeds && seed < seeds * 4; seed++) {
    const { question } = buildInstance(template, seed);
    if (!question) continue;
    built += 1;
    check(question);
  }
  expect(built, templateId).toBe(seeds);
}

describe('figure-matrix generators', () => {
  for (const id of ['fm-gen-latin', 'fm-gen-pattern', 'fm-gen-rows', 'fm-gen-overlay']) {
    it(`${id}: four labelled answer figures, exactly one of them what the pictures predict`, () => {
      each(id, 25, (q) => {
        expect(q.options.map((o) => o.text)).toEqual(['(a)', '(b)', '(c)', '(d)']);
        expect(figuresFigureProblems(q.figure)).toEqual([]);
        expect(q.figure.ariaSummary).toBe(describeFigure(q.figure));
        const solved = solveFigure(q.figure);
        expect(solved.predictions).toHaveLength(1);
        expect(solved.matches).toEqual([keyed(q)]);
        expect(q.explanation).toContain(`option ${keyed(q)}`);
      });
    });
  }
});

/* ------------------------------ simulation ------------------------------ */

describe('matrix-builder simulation', () => {
  const sim = getSimulation('matrix-builder');
  const result = (values) => run(sim, { ...initialValues(sim), ...values }).result;

  it('builds the matrix from its rules and marks exactly one candidate right', () => {
    const r = result({ shape: 'three', fill: 'cols', dots: 'same', hidden: 9 });
    expect(r.plot.cells).toHaveLength(9);
    expect(r.plot.hidden).toBe(8);
    expect(r.plot.candidates.filter((k) => k.right)).toHaveLength(1);
    const right = r.plot.candidates.find((k) => k.right);
    expect(sameCell(right.cell, r.plot.cells[8])).toBe(true);
    // The pictures alone give the same answer.
    const cells = r.plot.cells.map((g, i) => (i === 8 ? MISSING : g));
    expect(solveMatrix(cells, 3).predictions).toEqual([cellKey(right.cell)]);
    for (const k of r.plot.candidates.filter((x) => !x.right)) expect(k.reason).toMatch(/^is wrong: /);
    expect(new Set(r.plot.candidates.map((k) => cellKey(k.cell))).size).toBe(4);
  });

  it('counts different figures and knows the rules', () => {
    expect(result({ shape: 'same', fill: 'same', dots: 'same' }).numbers.distinct).toBe(1);
    expect(result({ shape: 'rows', fill: 'cols', dots: 'same' }).numbers.distinct).toBe(9);
    expect(result({ shape: 'three', fill: 'three', hidden: 5 }).numbers.threes).toBe(2);
  });
});
