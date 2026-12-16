/**
 * Figure series, analogy and odd one out (utils/reasoning/figures.js), its
 * figure, generators, simulation and every hand-written question.
 *
 * Equality of figures is by the points drawn, so the symmetry checks below
 * are about pictures; each hand-written question (tests/fixtures/figureSeries.js)
 * is rebuilt from its spec, solved again from its pictures alone, and every
 * wrong option is checked to be the answer with its named mistake.
 */

import { describe, it, expect, vi, afterAll, beforeAll } from 'vitest';

import { getTemplate } from '../src/generators/index.js';
import { buildInstance } from '../src/generators/engine.js';
import { getSimulation } from '../src/simulations/index.js';
import { initialValues, run } from '../src/simulations/core.js';
import { questionRepository, levelRepository } from '../src/repositories/contentRepository.js';
import { keepsStoredOrder } from '../src/services/optionOrder.js';
import {
  AROUND,
  SHAPE_NAMES,
  applyEdits,
  applyTransform,
  buildQuestionFigure,
  cellKey,
  cellProblems,
  compactCell,
  describeElement,
  describeFigure,
  elementPrims,
  figuresFigureProblems,
  move,
  norm,
  reflectCell,
  rotateCell,
  sameCell,
  sameElement,
  seriesCell,
  shownTurn,
  solveAnalogy,
  solveFigure,
  solveOdd,
  solveSeries,
  transformsBetween,
  turn
} from '../src/utils/reasoning/figures.js';
import { renderFigures } from '../src/components/figuresFigure.js';
import { questions as FIXTURE } from './fixtures/figureSeries.js';

const c = (...parts) => ({ parts: parts.map(norm) });

/* ------------------------------ the model ------------------------------ */

describe('figure model', () => {
  it('compares figures by what is drawn, so invisible turns are no change', () => {
    expect(sameElement({ shape: 'square' }, { shape: 'square', rot: 90 })).toBe(true);
    expect(sameElement({ shape: 'square' }, { shape: 'square', rot: 45 })).toBe(false);
    expect(sameElement({ shape: 'circle' }, { shape: 'circle', rot: 135 })).toBe(true);
    expect(sameElement({ shape: 'circle', fill: 'half' }, { shape: 'circle', fill: 'half', rot: 90 })).toBe(false);
    expect(sameElement({ shape: 'line' }, { shape: 'line', rot: 180 })).toBe(true);
    expect(sameElement({ shape: 'arrow' }, { shape: 'arrow', rot: 180 })).toBe(false);
    expect(sameElement({ shape: 'cross' }, { shape: 'cross', rot: 90 })).toBe(true);
    expect(shownTurn({ shape: 'square', rot: 135 })).toBe(45);
    // A flag's mirror image is no turn of it; an arrow's mirror image is the arrow.
    for (let k = 0; k < 8; k++) expect(sameElement(reflectCell(c({ shape: 'flag' }), 'v').parts[0], { shape: 'flag', rot: 45 * k })).toBe(false);
    expect(sameCell(reflectCell(c({ shape: 'arrow' }), 'v'), c({ shape: 'arrow' }))).toBe(true);
  });

  it('turns and mirrors whole cells the way the pictures do', () => {
    const fig = c({ shape: 'flag', rot: 45 }, { shape: 'dot', pos: 'ne', size: 's' }, { shape: 'triangle', pos: 'w', size: 's', fill: 'full' });
    expect(sameCell(rotateCell(fig, 8), fig)).toBe(true);
    expect(sameCell(rotateCell(rotateCell(fig, 2), -2), fig)).toBe(true);
    for (const axis of ['v', 'h', 'd', 'a']) expect(sameCell(reflectCell(reflectCell(fig, axis), axis), fig), axis).toBe(true);
    // Two mirrors at right angles make a half turn.
    expect(sameCell(reflectCell(reflectCell(fig, 'v'), 'h'), rotateCell(fig, 4))).toBe(true);
    // Mirroring a cell moves every drawn point to its mirror image: check against the points themselves.
    const pts = (cell) => cell.parts.flatMap((p) => elementPrims(p).flatMap((q) => q.pts)).map(([x, y]) => `${Math.round(x * 1000)},${Math.round(y * 1000)}`).sort();
    const mirror = { v: ([x, y]) => [1 - x, y], h: ([x, y]) => [x, 1 - y], d: ([x, y]) => [y, x], a: ([x, y]) => [1 - y, 1 - x] };
    for (const [axis, f] of Object.entries(mirror)) {
      const expected = fig.parts.flatMap((p) => elementPrims(p).flatMap((q) => q.pts)).map(f).map(([x, y]) => `${Math.round(x * 1000)},${Math.round(y * 1000)}`).sort();
      expect(pts(reflectCell(fig, axis)), axis).toEqual(expected);
    }
    // A quarter turn clockwise about the centre: (x, y) → (1 − y, x).
    const quarter = fig.parts.flatMap((p) => elementPrims(p).flatMap((q) => q.pts)).map(([x, y]) => `${Math.round((1 - y) * 1000)},${Math.round(x * 1000)}`).sort();
    expect(pts(rotateCell(fig, 2))).toEqual(quarter);
  });

  it('moves round the eight places and turns in 45° steps', () => {
    expect(move({ shape: 'dot', pos: 'nw' }, 2).pos).toBe('ne');
    expect(move({ shape: 'dot', pos: 'n' }, -1).pos).toBe('nw');
    expect(move({ shape: 'dot', pos: 'c' }, 3).pos).toBe('c');
    expect(turn({ shape: 'arrow', rot: 315 }, 2).rot).toBe(45);
    expect(AROUND).toHaveLength(8);
  });

  it('finds the change between two figures and refuses to guess when a figure hides it', () => {
    const a = c({ shape: 'flag' }, { shape: 'dot', pos: 'n', size: 's' });
    const b = applyTransform(a, { rotate: 2 });
    expect(transformsBetween(a, b).some((T) => T.rotate === 2 && !T.reflect && !T.turn)).toBe(true);
    // A symmetric first pair cannot tell a turn from a mirror, so a flag in figure 3 has two answers.
    const sym = c({ shape: 'arrow' }, { shape: 'dot', pos: 'n', size: 's' });
    expect(solveAnalogy(sym, applyTransform(sym, { rotate: 2 }), c({ shape: 'flag', rot: 45 })).predictions.length).toBeGreaterThan(1);
    expect(solveAnalogy(a, b, c({ shape: 'flag', rot: 45 })).predictions).toEqual([cellKey(c({ shape: 'flag', rot: 135 }))]);
  });

  it('solves series from the pictures, and sees ambiguity', () => {
    const start = [{ shape: 'arrow' }, { shape: 'dot', pos: 'n', size: 's' }];
    const cells = [0, 1, 2, 3].map((i) => seriesCell(start, [{ turn: 1 }, { move: 3 }], i));
    expect(solveSeries([...cells, { missing: true }]).predictions).toEqual([cellKey(seriesCell(start, [{ turn: 1 }, { move: 3 }], 4))]);
    // Two figures cannot show a rule for the shading.
    const two = [c({ shape: 'circle' }), c({ shape: 'circle', fill: 'full' }), { missing: true }];
    expect(solveSeries(two).predictions).toEqual([]);
  });

  it('finds the odd one out only when one property picks it', () => {
    const base = c({ shape: 'flag' }, { shape: 'dot', pos: 'ne', size: 's' });
    const four = [base, rotateCell(base, 2), rotateCell(reflectCell(base, 'v'), 4), rotateCell(base, 6)];
    expect(solveOdd(four).answers).toEqual([2]);
    expect(solveOdd([base, base, rotateCell(base, 2), rotateCell(base, 4)]).answers).toEqual([]);
  });

  it('describes elements in words for screen readers', () => {
    expect(describeElement({ shape: 'arrow', rot: 135 })).toBe('an arrow pointing down-right');
    expect(describeElement({ shape: 'square', rot: 45, fill: 'full' })).toBe('a black diamond');
    expect(describeElement({ shape: 'circle', fill: 'half', rot: 90 })).toBe('a circle, its top half black');
    expect(describeElement({ shape: 'dot', size: 's', count: 3 })).toBe('three small dots in a row');
    expect(describeElement({ shape: 'flag', rot: 90 })).toBe('a flag with its pole pointing right and the flag flying down');
    expect(describeElement({ shape: 'flag', flip: true })).toBe('a flag with its pole pointing up and the flag flying left');
  });

  it('reports bad cells and figures', () => {
    expect(cellProblems(c({ shape: 'pentagon', rot: 90 }))).toEqual(['a pentagon may only turn in steps of 180°']);
    expect(cellProblems({ parts: [{ shape: 'arrow', fill: 'full' }] })).toEqual(['the shape "arrow" cannot be filled']);
    expect(cellProblems({ parts: [{ shape: 'blob' }] })).toEqual(['unknown shape "blob"']);
    expect(cellProblems(c({ shape: 'circle', size: 'l' }, { shape: 'dot', pos: 'n', size: 's' }))).toEqual(['parts at "c" and "n" overlap']);
    expect(cellProblems(c({ shape: 'square', size: 'l', fill: 'full' }, { shape: 'circle', size: 's' }))).toEqual(['two parts overlap at "c"']);
    expect(cellProblems(c({ shape: 'square', size: 'l' }, { shape: 'circle', size: 's' }))).toEqual([]);
    expect(cellProblems({ parts: [{ shape: 'star', pos: 'ne', size: 'l' }] })).toEqual(['a part reaches outside its cell']);
    const twins = { type: 'figures', layout: 'odd', choices: ['(a)', '(b)', '(c)', '(d)'].map((label) => ({ label, parts: [{ shape: 'square' }] })) };
    expect(figuresFigureProblems(twins)).toEqual(['two answer figures look the same']);
    expect(figuresFigureProblems({ layout: 'blob' })[0]).toMatch(/layout must be/);
    // Every shape can be drawn alone in the centre.
    for (const shape of SHAPE_NAMES) expect(cellProblems(c({ shape })), shape).toEqual([]);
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

describe('figures figure', () => {
  beforeAll(() => {
    vi.stubGlobal('Node', FakeNode);
    vi.stubGlobal('document', { createElementNS: (ns, tag) => new FakeNode(tag), createElement: (tag) => new FakeNode(tag), createTextNode: (text) => ({ text }) });
  });
  afterAll(() => vi.unstubAllGlobals());

  it('draws every layout with its cells, the "?" and the labelled answer figures', () => {
    for (const spec of FIXTURE) {
      const q = questionRepository.getById(spec.id);
      const svg = renderFigures(q.figure);
      expect(svg, spec.id).not.toBeNull();
      const texts = all(svg, 'text').map((t) => t.textContent);
      for (const choice of q.figure.choices) expect(texts, spec.id).toContain(choice.label);
      if (q.figure.layout !== 'odd') expect(texts.filter((t) => t === '?'), spec.id).toHaveLength(1);
      const [, , w, h] = svg.attrs.viewBox.split(' ').map(Number);
      for (const path of all(svg, 'path')) {
        const nums = path.attrs.d.match(/-?\d+(\.\d+)?/g).map(Number);
        for (let i = 0; i < nums.length; i += 2) {
          expect(nums[i], spec.id).toBeGreaterThanOrEqual(0);
          expect(nums[i], spec.id).toBeLessThanOrEqual(w);
          expect(nums[i + 1], spec.id).toBeLessThanOrEqual(h);
        }
      }
    }
  });

  it('refuses a figure with problems', () => {
    expect(renderFigures({ type: 'figures', layout: 'series', cells: [], choices: [] })).toBeNull();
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

describe('hand-written figure-series questions', () => {
  for (const spec of FIXTURE) {
    it(`${spec.id}: the stored figure is the spec's, the solver finds one answer and it is the keyed one`, () => {
      const q = questionRepository.getById(spec.id);
      expect(q, spec.id).toBeTruthy();
      expect(inOrder(q.question, spec.texts), spec.id).toBeNull();
      const { figure, answer, answerLabel } = buildQuestionFigure(spec);
      expect(strip(q.figure)).toEqual(figure);
      expect(q.figure.ariaSummary).toBe(describeFigure(q.figure));
      expect(figuresFigureProblems(q.figure)).toEqual([]);
      // Options are the labels (a) to (d), shown in that order, named in the explanation.
      expect(q.options.map((o) => o.text)).toEqual(q.figure.choices.map((ch) => ch.label));
      expect(keepsStoredOrder(q)).toBe(true);
      expect(q.explanation).toContain(`option ${answerLabel}`);
      const solved = solveFigure(q.figure);
      expect(solved.matches, spec.id).toEqual([answerLabel]);
      if (spec.kind !== 'odd') expect(solved.predictions, spec.id).toHaveLength(1);
      expect(keyed(q)).toBe(answerLabel);
      // Every wrong option is the answer (or a problem figure) with its one named mistake.
      if (spec.options) {
        spec.options.forEach((o, i) => {
          const shown = q.figure.choices[i];
          if (o.answer) return expect(sameCell(shown, answer)).toBe(true);
          expect(o.why, `${spec.id} ${shown.label}`).toBeTruthy();
          const from = o.copy !== undefined ? q.figure.cells[o.copy] : compactCell(answer);
          expect(cellKey(shown)).toBe(cellKey(applyEdits({ parts: from.parts.map(norm) }, o.edits || [])));
          expect(cellKey(shown)).not.toBe(cellKey(answer));
          expect(q.solutionSteps.at(-1), `${spec.id} names ${shown.label}`).toContain(`${shown.label} ${o.why}`);
        });
      }
    });
  }

  it('checks every hand-written question of the topic, 7 of each difficulty, answers spread over (a) to (d)', () => {
    const qs = questionRepository.getByTopic('figure-series');
    expect(qs.map((q) => q.id).filter((id) => !FIXTURE.some((s) => s.id === id))).toEqual([]);
    for (const d of ['easy', 'medium', 'complex']) expect(qs.filter((q) => q.difficulty === d).length, d).toBeGreaterThanOrEqual(7);
    const counts = {};
    for (const q of qs) counts[keyed(q)] = (counts[keyed(q)] || 0) + 1;
    for (const label of ['(a)', '(b)', '(c)', '(d)']) expect(counts[label], label).toBeGreaterThanOrEqual(3);
    const lesson = levelRepository.getById('figure-series-level-0').lesson.blocks;
    expect(lesson.filter((b) => b.type === 'check').length).toBeGreaterThanOrEqual(1);
    expect(lesson.some((b) => b.type === 'simulation' && b.simulationId === 'figure-stepper')).toBe(true);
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

describe('figure-series generators', () => {
  for (const id of ['fs-gen-series', 'fs-gen-series-hard', 'fs-gen-analogy', 'fs-gen-odd']) {
    it(`${id}: four labelled answer figures, exactly one of them what the pictures predict`, () => {
      each(id, 40, (q) => {
        expect(q.options.map((o) => o.text)).toEqual(['(a)', '(b)', '(c)', '(d)']);
        expect(figuresFigureProblems(q.figure)).toEqual([]);
        expect(q.figure.ariaSummary).toBe(describeFigure(q.figure));
        expect(solveFigure(q.figure).matches).toEqual([keyed(q)]);
        expect(q.explanation).toContain(`option ${keyed(q)}`);
      });
    });
  }
});

/* ------------------------------ simulation ------------------------------ */

describe('figure-stepper simulation', () => {
  const sim = getSimulation('figure-stepper');
  const result = (values) => run(sim, { ...initialValues(sim), ...values }).result;

  it('draws the series from its rules, the next figure last', () => {
    const r = result({ shape: 'arrow', turn: '45cw', move: '1cw', shown: 4 });
    expect(r.plot.cells).toHaveLength(5);
    expect(r.plot.highlight).toBe(4);
    expect(r.numbers.shapeAt5).toBe(180);
    expect(r.numbers.dotAt5).toBe('s');
    expect(r.numbers.returnsAt).toBe(8);
  });

  it('knows when a turn cannot be seen', () => {
    expect(result({ shape: 'square', turn: '90cw' }).numbers.turnHidden).toBe(true);
    expect(result({ shape: 'square', turn: '45cw' }).numbers.turnHidden).toBe(false);
    expect(result({ shape: 'half', turn: '90cw' }).numbers.turnVisible).toBe(true);
  });
});
