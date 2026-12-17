/**
 * Counting figures and embedded figures (utils/reasoning/lineFigures.js), its
 * figure, generators, simulation and every hand-written question.
 *
 * The engine is held to results known by hand (fans, grids, the square with
 * its diagonals, the star); then every hand-written question
 * (tests/fixtures/countingFigures.js) is counted again from its stored lines,
 * and every generated one too, by enumeration rather than by formula.
 */

import { describe, it, expect, vi, afterAll, beforeAll } from 'vitest';

import { getTemplate } from '../src/generators/index.js';
import { buildInstance } from '../src/generators/engine.js';
import { getSimulation } from '../src/simulations/index.js';
import { initialValues, run } from '../src/simulations/core.js';
import { questionRepository, levelRepository } from '../src/repositories/contentRepository.js';
import { keepsStoredOrder } from '../src/services/optionOrder.js';
import {
  analyse,
  countEdges,
  countLines,
  countRegions,
  countShapes,
  drawingKey,
  embeddedMatches,
  fanFigure,
  fanTriangles,
  gridFigure,
  gridRectangles,
  gridSquares,
  lineFigureProblems,
  occurrences,
  place,
  polygon
} from '../src/utils/reasoning/lineFigures.js';
import { renderLineFigure } from '../src/components/lineFigure.js';
import { optionValue, questions as FIXTURE } from './fixtures/countingFigures.js';

const SQUARE = polygon([0, 0], [8, 0], [8, 8], [0, 8]);
const DIAGONALS = [[0, 0, 8, 8], [8, 0, 0, 8]];
const MIDLINES = [[4, 0, 4, 8], [0, 4, 8, 4]];
const DIAMOND = polygon([4, 0], [8, 4], [4, 8], [0, 4]);
const PENT = [0, 1, 2, 3, 4].map((k) => [12 + 10 * Math.sin((2 * Math.PI * k) / 5), 11 - 10 * Math.cos((2 * Math.PI * k) / 5)]);
const STAR = [0, 1, 2, 3, 4].map((k) => [...PENT[k], ...PENT[(k + 2) % 5]]);

/* ------------------------------ the engine ------------------------------ */

describe('line figure engine', () => {
  it('finds corners and crossings, and joins points along one drawn line only', () => {
    const an = analyse([...SQUARE, ...DIAGONALS]);
    expect(an.points).toHaveLength(5);
    expect(an.groups).toHaveLength(6);
    // Two touching collinear pieces are one line; a gap makes two.
    expect(countLines([[0, 0, 2, 0], [2, 0, 5, 0]])).toBe(1);
    expect(countLines([[0, 0, 2, 0], [3, 0, 5, 0]])).toBe(2);
    expect(countLines([[0, 0, 4, 0], [1, 0, 3, 0]])).toBe(1);
    // Collinear points do not make a triangle.
    expect(countShapes([[0, 0, 4, 0], [0, 0, 2, 2], [2, 2, 4, 0]], 'triangles').total).toBe(1);
    expect(countShapes([[0, 0, 4, 0], [0, 0, 2, 0]], 'triangles').total).toBe(0);
    // A triangle needs all three sides drawn.
    expect(countShapes([[0, 0, 4, 0], [0, 0, 0, 3]], 'triangles').total).toBe(0);
  });

  it('agrees with the fan formula (m + 1)(k + 1)(k + 2)/2', () => {
    for (const [feet, across] of [[[12], []], [[8, 16], []], [[6, 12, 18], []], [[4, 9, 14, 19], []], [[6, 12, 18], [6]], [[8, 16], [4, 8]], [[5, 10, 14, 19], [4, 8]]]) {
      expect(countShapes(fanFigure(feet, across), 'triangles').total, `${feet} ${across}`).toBe(fanTriangles(feet.length, across.length));
    }
  });

  it('agrees with the grid formulas for squares and rectangles', () => {
    for (let m = 1; m <= 4; m++) {
      for (let n = m; n <= 5; n++) {
        expect(countShapes(gridFigure(m, n, 2), 'rectangles').total, `${m}x${n}`).toBe(gridRectangles(m, n));
        expect(countShapes(gridFigure(m, n, 2), 'squares').total, `${m}x${n}`).toBe(gridSquares(m, n));
      }
    }
    expect(gridSquares(4, 4)).toBe(30);
    expect(gridRectangles(3, 4)).toBe(60);
  });

  it('gets the classic figures right, sizes included', () => {
    const tri = (lines) => countShapes(lines, 'triangles');
    expect(tri([...SQUARE, ...DIAGONALS]).bySize).toEqual({ 1: 4, 2: 4 });
    expect(tri([...SQUARE, ...DIAGONALS, ...MIDLINES]).total).toBe(16);
    expect(tri([...SQUARE, ...DIAGONALS, ...MIDLINES, ...DIAMOND]).total).toBe(44);
    expect(countShapes([...SQUARE, ...DIAGONALS, ...MIDLINES, ...DIAMOND], 'squares').total).toBe(10);
    expect(tri(STAR).total).toBe(10);
    expect(tri([...STAR, ...polygon(...PENT)]).total).toBe(35);
    expect(countRegions([...STAR, ...polygon(...PENT)])).toBe(11);
    expect(countRegions(gridFigure(3, 4))).toBe(12);
    // A tilted square counts as a square.
    expect(countShapes(DIAMOND, 'squares').total).toBe(1);
    // Shapes are listed smallest first, and the sizes add up.
    const { shapes, bySize, total } = tri([...SQUARE, ...DIAGONALS, ...MIDLINES]);
    expect(shapes.map((s) => s.pieces)).toEqual([...shapes.map((s) => s.pieces)].sort((a, b) => a - b));
    expect(Object.values(bySize).reduce((a, b) => a + b, 0)).toBe(total);
  });

  it('counts lines whole, and the pieces between crossings separately', () => {
    expect(countLines([...SQUARE, ...DIAGONALS])).toBe(6);
    expect(countEdges([...SQUARE, ...DIAGONALS])).toBe(8);
  });

  it('finds an embedded figure only the same way up and the same size', () => {
    const t = polygon([0, 0], [0, 3], [3, 3]);
    const host = [...polygon([0, 0], [6, 0], [6, 6], [0, 6]), [0, 3, 6, 3], [3, 3, 3, 6], [3, 3, 6, 6]];
    expect(occurrences(t, host)).toEqual([[3, 3]]);
    // (The half-turned triangle is there too, in the top-right corner of the same quarter.)
    expect(occurrences(place(t, { turn: 2 }), host)).toEqual([[3, 3]]);
    for (const T of [{ turn: 1 }, { turn: 3 }, { reflect: 'v' }, { scale: 2 }]) {
      expect(occurrences(place(t, T), host), JSON.stringify(T)).toEqual([]);
    }
    // A mirror image hides only where the mirror image is drawn.
    expect(occurrences(place(t, { reflect: 'v' }), [...polygon([0, 0], [6, 0], [6, 6], [0, 6]), ...place(t, { reflect: 'v', x: 1, y: 1 })])).toHaveLength(1);
    expect(drawingKey([[0, 0, 2, 0], [2, 0, 4, 0]])).toBe(drawingKey([[4, 0, 0, 0]]));
  });

  it('reports bad figures', () => {
    expect(lineFigureProblems({ layout: 'blob' })[0]).toMatch(/layout/);
    expect(lineFigureProblems({ layout: 'count', lines: [[0, 0, 0, 0], [0, 0, 1, 1]] })).toContain('the figure: a line has no length');
    expect(lineFigureProblems({ layout: 'count', lines: [[0, 0, 30, 0], [0, 0, 1, 1]] })[0]).toMatch(/coordinates/);
    expect(lineFigureProblems({ layout: 'count', lines: SQUARE, labels: { A: [1, 1] } })[0]).toMatch(/not at a corner/);
    const t = polygon([0, 0], [0, 3], [3, 3]);
    const frame = polygon([0, 0], [6, 0], [6, 6], [0, 6]);
    const twice = { layout: 'embedded', target: { lines: t }, choices: ['(a)', '(b)', '(c)', '(d)'].map((label, i) => ({ label, lines: [...frame, ...place(t, { x: i, y: 1 })] })) };
    expect(lineFigureProblems(twice)).toContain('the target figure must hide in exactly one answer figure, not 4');
    const same = { ...twice, choices: twice.choices.map((c) => ({ ...c, lines: frame })) };
    expect(lineFigureProblems(same)).toContain('two answer figures look the same');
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

describe('linefigure figure', () => {
  beforeAll(() => {
    vi.stubGlobal('Node', FakeNode);
    vi.stubGlobal('document', { createElementNS: (ns, tag) => new FakeNode(tag), createElement: (tag) => new FakeNode(tag), createTextNode: (text) => ({ text }) });
  });
  afterAll(() => vi.unstubAllGlobals());

  it('draws every hand-written figure inside its box, labels and answer figures included', () => {
    for (const spec of FIXTURE) {
      const q = questionRepository.getById(spec.id);
      const svg = renderLineFigure(q.figure);
      expect(svg, spec.id).not.toBeNull();
      const texts = all(svg, 'text').map((t) => t.textContent);
      if (q.figure.layout === 'embedded') expect(texts).toEqual(['(X)', '(a)', '(b)', '(c)', '(d)']);
      else expect(texts.sort()).toEqual(Object.keys(q.figure.labels || {}).sort());
      const [, , w, h] = svg.attrs.viewBox.split(' ').map(Number);
      for (const text of all(svg, 'text')) {
        expect(Number(text.attrs.x), spec.id).toBeGreaterThan(0);
        expect(Number(text.attrs.x), spec.id).toBeLessThan(w);
        expect(Number(text.attrs.y), spec.id).toBeGreaterThan(0);
        expect(Number(text.attrs.y), spec.id).toBeLessThan(h);
      }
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

  it('draws all embedded figures to one scale', () => {
    const q = questionRepository.getById('counting-figures-q-006');
    const svg = renderLineFigure(q.figure);
    const paths = all(svg, 'path').map((p) => p.attrs.d.match(/-?\d+(\.\d+)?/g).map(Number));
    // Figure (X) is half as wide as an answer frame, drawn to the same scale.
    const width = (nums) => Math.max(...nums.filter((_, i) => i % 2 === 0)) - Math.min(...nums.filter((_, i) => i % 2 === 0));
    expect(width(paths[0]) * 2).toBeCloseTo(width(paths[1]), 0);
  });

  it('refuses a figure with problems', () => {
    expect(renderLineFigure({ type: 'linefigure', layout: 'count', lines: [] })).toBeNull();
  });
});

/* ------------------------------ hand-written questions ------------------------------ */

const keyed = (q) => q.options.find((o) => o.id === q.correctAnswer[0]).text;
const strip = ({ caption, ariaSummary, ...rest }) => rest;

describe('hand-written counting-figures questions', () => {
  for (const spec of FIXTURE) {
    it(`${spec.id}: the stored figure is the spec's, and the engine finds the keyed answer and no other`, () => {
      const q = questionRepository.getById(spec.id);
      expect(q, spec.id).toBeTruthy();
      expect(lineFigureProblems(q.figure)).toEqual([]);
      expect(q.figure.ariaSummary.length).toBeGreaterThan(40);
      if (spec.kind === 'count') {
        expect(strip(q.figure)).toEqual({ type: 'linefigure', layout: 'count', lines: spec.lines, ...(spec.labels ? { labels: spec.labels } : {}) });
        // The answer, counted again from the stored lines alone.
        const total = spec.what === 'lines' ? countLines(q.figure.lines) : countShapes(q.figure.lines, spec.what).total;
        expect(keyed(q)).toBe(String(total));
        expect(q.question.toLowerCase()).toContain(spec.what === 'lines' ? 'straight lines' : spec.what);
        // Four different numbers; each wrong one is its named mistake, explained.
        const texts = q.options.map((o) => o.text);
        expect(new Set(texts).size).toBe(4);
        expect(texts.filter((t) => t === String(total))).toHaveLength(1);
        spec.options.forEach((o, i) => {
          expect(texts[i]).toBe(String(optionValue(spec, o)));
          if (!o.answer) expect(q.solutionSteps.at(-1), `${spec.id} ${texts[i]}`).toContain(`${texts[i]} ${o.why}`);
        });
        expect(q.explanation).toContain(String(total));
      } else {
        expect(strip(q.figure)).toEqual({ type: 'linefigure', layout: 'embedded', target: { lines: spec.target }, choices: spec.choices.map((c, i) => ({ label: `(${'abcd'[i]})`, lines: c.lines })) });
        const answer = `(${'abcd'[spec.choices.findIndex((c) => c.answer)]})`;
        expect(embeddedMatches(q.figure)).toEqual([answer]);
        expect(keyed(q)).toBe(answer);
        expect(q.options.map((o) => o.text)).toEqual(['(a)', '(b)', '(c)', '(d)']);
        expect(keepsStoredOrder(q)).toBe(true);
        expect(q.explanation).toContain(`option ${answer}`);
        spec.choices.forEach((c, i) => {
          if (c.answer) return;
          const label = `(${'abcd'[i]})`;
          expect(occurrences(q.figure.target.lines, c.lines), label).toEqual([]);
          // The decoy really hides the changed figure it is said to.
          if (c.has) expect(occurrences(place(spec.target, c.has), c.lines).length, `${spec.id} ${label}`).toBeGreaterThan(0);
          expect(q.solutionSteps.at(-1)).toContain(`${label} ${c.why}`);
        });
      }
    });
  }

  it('checks every hand-written question of the topic, 7 of each difficulty, answers spread over (a) to (d)', () => {
    const qs = questionRepository.getByTopic('counting-figures');
    expect(qs.map((q) => q.id).filter((id) => !FIXTURE.some((s) => s.id === id))).toEqual([]);
    for (const d of ['easy', 'medium', 'complex']) expect(qs.filter((q) => q.difficulty === d).length, d).toBeGreaterThanOrEqual(7);
    const counts = {};
    for (const q of qs) counts[q.correctAnswer[0]] = (counts[q.correctAnswer[0]] || 0) + 1;
    for (const id of ['a', 'b', 'c', 'd']) expect(counts[id], id).toBeGreaterThanOrEqual(3);
    for (const what of ['triangles', 'squares', 'rectangles', 'lines']) expect(FIXTURE.some((s) => s.what === what), what).toBe(true);
    expect(FIXTURE.filter((s) => s.kind === 'embedded').length).toBeGreaterThanOrEqual(6);
    const lesson = levelRepository.getById('counting-figures-level-0').lesson.blocks;
    expect(lesson.filter((b) => b.type === 'check').length).toBeGreaterThanOrEqual(1);
    expect(lesson.some((b) => b.type === 'simulation' && b.simulationId === 'counting-steps')).toBe(true);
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

describe('counting-figures generators', () => {
  for (const id of ['cf-gen-fan', 'cf-gen-fan-cross', 'cf-gen-grid']) {
    it(`${id}: the keyed number is the count by enumeration, and the only option that is`, () => {
      each(id, 40, (q) => {
        expect(lineFigureProblems(q.figure)).toEqual([]);
        const kind = /rectangles/.test(q.question) ? 'rectangles' : /squares/.test(q.question) ? 'squares' : 'triangles';
        const total = countShapes(q.figure.lines, kind).total;
        expect(keyed(q)).toBe(String(total));
        expect(q.options.filter((o) => o.text === String(total))).toHaveLength(1);
        const values = q.options.map((o) => Number(o.text));
        expect(values).toEqual([...values].sort((a, b) => a - b));
        expect(values.every((v) => v > 0)).toBe(true);
        expect(q.explanation).toContain(`= ${total}`);
      });
    });
  }

  it('cf-gen-embedded: the target hides in the keyed figure only, and each decoy hides its changed copy', () => {
    each('cf-gen-embedded', 40, (q) => {
      expect(q.options.map((o) => o.text)).toEqual(['(a)', '(b)', '(c)', '(d)']);
      expect(lineFigureProblems(q.figure)).toEqual([]);
      expect(embeddedMatches(q.figure)).toEqual([keyed(q)]);
      expect(q.explanation).toContain(`option ${keyed(q)}`);
      q.parameters.hidden.forEach((hidden, i) => {
        if (!hidden) return expect(q.figure.choices[i].label).toBe(keyed(q));
        expect(drawingKey(hidden)).not.toBe(drawingKey(q.figure.target.lines));
        expect(occurrences(hidden, q.figure.choices[i].lines).length).toBeGreaterThan(0);
      });
    });
  });
});

/* ------------------------------ simulation ------------------------------ */

describe('counting-steps simulation', () => {
  const sim = getSimulation('counting-steps');
  const result = (values) => run(sim, { ...initialValues(sim), ...values }).result;

  it('steps through the shapes smallest first, keeping the count by size', () => {
    const first = result({ figure: 'sq-diag', kind: 'triangles', step: 1 });
    expect(first.numbers.total).toBe(8);
    expect(first.numbers.pieces).toBe(1);
    expect(first.plot.shape).toHaveLength(3);
    expect(result({ figure: 'sq-diag', kind: 'triangles', step: 5 }).numbers).toMatchObject({ pieces: 2, firstOfSize: true });
    // Past the last shape, the last one stays lit.
    expect(result({ figure: 'sq-diag', kind: 'triangles', step: 60 }).numbers.shown).toBe(8);
  });

  it('matches the formulas and the classic totals', () => {
    expect(result({ figure: 'fan-3-cross', kind: 'triangles' }).numbers.total).toBe(fanTriangles(3, 1));
    expect(result({ figure: 'grid-3x3', kind: 'squares' }).numbers.total).toBe(14);
    expect(result({ figure: 'grid-2x3', kind: 'rectangles' }).numbers.total).toBe(18);
    expect(result({ figure: 'sq-full', kind: 'triangles' }).numbers.total).toBe(44);
    expect(result({ figure: 'star', kind: 'triangles' }).numbers.total).toBe(35);
    const none = result({ figure: 'star', kind: 'squares' });
    expect(none.numbers.total).toBe(0);
    expect(none.plot.shape).toBeNull();
  });
});
