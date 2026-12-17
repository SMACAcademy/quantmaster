/**
 * Number matrices and missing numbers in figures (utils/reasoning/numberFigures.js):
 * the rule catalogue, the solver and its uniqueness rule, the figure, every
 * hand-written question solved again from what it prints, the generators and
 * the simulation.
 *
 * A question is sound only if exactly one rule of the catalogue, in exactly
 * one reading of the figure (rows, columns, figures, opposite sectors, ...),
 * fits every complete unit; that rule gives exactly one value for "?"; and
 * exactly one option is that value.
 */

import { describe, it, expect, vi, afterAll, beforeAll } from 'vitest';

import { getTemplate } from '../src/generators/index.js';
import { buildInstance } from '../src/generators/engine.js';
import { getSimulation } from '../src/simulations/index.js';
import { initialValues, run } from '../src/simulations/core.js';
import { questionRepository, levelRepository } from '../src/repositories/contentRepository.js';
import {
  MISSING,
  RULES,
  RULE_BY_ID,
  applyRule,
  digitSum,
  figureCells,
  fitRule,
  holds,
  numberFigureProblems,
  readingsOf,
  reverseDigits,
  ruleText,
  ruleWork,
  solveNumberFigure,
  valuesFor
} from '../src/utils/reasoning/numberFigures.js';
import { renderNumberFigure } from '../src/components/numberFigure.js';
import { questions as FIXTURE } from './fixtures/numberFigures.js';

const TOPIC = 'number-figures';

/* ------------------------------ the catalogue ------------------------------ */

describe('rule catalogue', () => {
  it('has unique ids and rules of two to five numbers, each with a "same total" rule', () => {
    expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length);
    for (const arity of [2, 3, 4, 5]) {
      const list = RULES.filter((r) => r.arity === arity);
      expect(list.length, `arity ${arity}`).toBeGreaterThanOrEqual(12);
      expect(list.some((r) => r.param === 'total')).toBe(true);
    }
    expect(RULES.length).toBeGreaterThan(100);
  });

  it('holds no two rules that always agree (fixed rules differ on some small numbers)', () => {
    const probes = [];
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (const c of [1, 2, 3, 5]) for (const d of [1, 4, 7]) probes.push([a + 9, b + 9, c + 9, d + 9], [a, b, c, d]);
    const fixed = RULES.filter((r) => !r.param);
    for (const r of fixed) {
      for (const s of fixed) {
        if (r === s || r.arity !== s.arity) continue;
        const differ = probes.some((p) => {
          const x = p.slice(0, r.arity - 1);
          return applyRule(r, x) !== applyRule(s, x);
        });
        expect(differ, `${r.id} vs ${s.id}`).toBe(true);
      }
    }
  });

  it('works the exam rules as written', () => {
    expect(applyRule(RULE_BY_ID.get('3:prodk'), [4, 5], -1)).toBe(19);
    expect(applyRule(RULE_BY_ID.get('3:sumsq'), [2, 3])).toBe(13);
    expect(applyRule(RULE_BY_ID.get('4:spm:012'), [2, 3, 4])).toBe(20);
    expect(applyRule(RULE_BY_ID.get('4:pms:012'), [4, 3, 5])).toBe(7);
    expect(applyRule(RULE_BY_ID.get('3:digits'), [23, 41])).toBe(10);
    expect(applyRule(RULE_BY_ID.get('3:digits'), [3, 41])).toBeNull();
    expect(applyRule(RULE_BY_ID.get('2:cubek'), [5], -1)).toBe(124);
    expect(applyRule(RULE_BY_ID.get('4:pq:012'), [5, 3, 2])).toBeNull();
    expect(digitSum(4071)).toBe(12);
    expect(reverseDigits(47)).toBe(74);
    expect(reverseDigits(40)).toBeNull();
  });

  it('keeps fixed numbers that would turn one rule into another out of its family', () => {
    // "product + 0" is the product rule, "a × 1" is no rule at all.
    expect(fitRule(RULE_BY_ID.get('3:prodk'), [[2, 3, 6], [4, 5, 20]])).toBeNull();
    expect(fitRule(RULE_BY_ID.get('3:prod'), [[2, 3, 6], [4, 5, 20]])).toEqual({ k: null });
    expect(fitRule(RULE_BY_ID.get('2:mul'), [[3, 3], [5, 5]])).toBeNull();
    expect(fitRule(RULE_BY_ID.get('total3'), [[8, 5, 7], [6, 9, 5]])).toEqual({ k: 20 });
  });

  it('writes a rule and its working in words', () => {
    const rule = RULE_BY_ID.get('4:pms:012');
    expect(ruleText(rule, ['top', 'bottom right', 'bottom left', 'centre'])).toBe('centre = top × bottom right − bottom left');
    expect(ruleWork(rule, [5, 7, 9, 26])).toBe('5 × 7 − 9 = 26');
    expect(ruleWork(RULE_BY_ID.get('3:prodk'), [4, 5, 19], -1)).toBe('4 × 5 − 1 = 19');
    expect(ruleWork(RULE_BY_ID.get('3:summ'), [3, 4, 14], 2)).toBe('(3 + 4) × 2 = 14');
    expect(ruleWork(RULE_BY_ID.get('3:digits'), [23, 41, 10])).toBe('2 + 3 + 4 + 1 = 10');
    expect(ruleText(RULE_BY_ID.get('total3'), [], 20, 'row')).toBe('the numbers in each row add up to 20');
  });
});

/* ------------------------------ the solver ------------------------------ */

describe('solver', () => {
  it('reads a grid along the rows and down the columns, a circle across and around, a row of figures within and across', () => {
    expect(readingsOf({ layout: 'grid', grid: [[1, 2, 3], [4, 5, 6], [7, 8, MISSING]] }).map((r) => r.id)).toEqual(['rows', 'cols']);
    expect(readingsOf({ layout: 'circle', sectors: [1, 2, 3, 4, 5, 6, 7, MISSING] }).map((r) => r.id)).toEqual(['opposite', 'around']);
    const row = { layout: 'row', figures: [1, 2, 3].map((i) => ({ shape: 'triangle', corners: [i, i + 1, i + 2], centre: i === 3 ? MISSING : 9 })) };
    expect(readingsOf(row).map((r) => r.id)).toEqual(['figures', 'across']);
    // A single figure has only one unit, so it cannot settle anything.
    expect(readingsOf({ layout: 'triangle', corners: [1, 2, 3], centre: MISSING })).toEqual([]);
  });

  it('accepts a matrix only one rule explains', () => {
    const r = solveNumberFigure({ layout: 'grid', grid: [[4, 5, 19], [6, 3, 17], [7, 2, MISSING]] }, [13, 14, 9, 15]);
    expect(r.unique).toBe(true);
    expect(r.answer).toBe(13);
    expect(r.fits.map((f) => [f.reading.id, f.rule.id, f.k])).toEqual([['rows', '3:prodk', -1]]);
    expect(r.matches).toEqual([true, false, false, false]);
  });

  it('rejects a matrix two rules explain with different answers', () => {
    // 3, 4, 11 and 5, 2, 9 fit "2 × second + first" (gives 12) and "first × second − 1" (gives 17).
    const r = solveNumberFigure({ layout: 'grid', grid: [[3, 4, 11], [5, 2, 9], [6, 3, MISSING]] }, [17, 12, 18, 20]);
    expect(r.unique).toBe(false);
    expect(r.fits.length).toBe(2);
    expect(new Set(r.fits.map((f) => f.values[0]))).toEqual(new Set([12, 17]));
  });

  it('rejects a figure when a column or a second reading also fits', () => {
    // Rows add up, but the columns (5, 7, 12) and (8, 4, 12) add up too, to the same total.
    const r = solveNumberFigure({ layout: 'grid', grid: [[5, 8, 6], [7, 4, 9], [12, 12, MISSING]] });
    expect(r.unique).toBe(false);
  });

  it('rejects options when none, or two, are the answer', () => {
    const fig = { layout: 'circle', sectors: [3, 5, 6, 4, 9, 25, 36, MISSING] };
    expect(solveNumberFigure(fig, [16, 8, 12, 49]).unique).toBe(true);
    expect(solveNumberFigure(fig, [15, 8, 12, 49]).unique).toBe(false);
    expect(solveNumberFigure(fig, [16, 16, 12, 49]).unique).toBe(false);
  });

  it('works a rule backwards when the "?" is not the result', () => {
    const fig = { layout: 'row', figures: [{ shape: 'triangle', corners: [2, 3, 4], centre: 20 }, { shape: 'triangle', corners: [5, 1, 3], centre: 18 }, { shape: 'triangle', corners: [4, MISSING, 2], centre: 16 }] };
    const r = solveNumberFigure(fig);
    expect(r.unique).toBe(true);
    expect(r.answer).toBe(4);
    expect(valuesFor(RULE_BY_ID.get('3:diffsq:01'), null, [MISSING, 3, 16])).toEqual([5]);
    // (x − 4)² = 9 has two whole answers, 1 and 7.
    expect(valuesFor(RULE_BY_ID.get('3:sqdiff'), null, [MISSING, 4, 9])).toEqual([1, 7]);
  });

  it('needs exactly one "?", and reports figures that cannot be drawn', () => {
    expect(solveNumberFigure({ layout: 'grid', grid: [[1, 2, 3], [2, 3, 5], [3, 4, 7]] }).reason).toMatch(/exactly one/);
    expect(numberFigureProblems({ layout: 'blob' })).toEqual(['layout must be one of grid, circle, triangle, square, row']);
    expect(numberFigureProblems({ layout: 'grid', grid: [[1, 2], [3]] })).toEqual(['every row of a grid needs the same number of cells']);
    expect(numberFigureProblems({ layout: 'circle', sectors: [1, 2] })).toEqual(['a circle needs 3 to 8 sectors']);
    expect(numberFigureProblems({ layout: 'grid', grid: [[1, '?'], ['?', 2.5]] })).toEqual(['row 2, column 2: "2.5" is not a whole number or "?"', 'a figure can have at most one "?"']);
    expect(numberFigureProblems({ layout: 'row', figures: [{ shape: 'triangle', corners: [1, 2, 3], centre: 4 }, { shape: 'square', corners: [1, 2, 3, 4], centre: 5 }] })).toContain('the figures in a row must be the same shape');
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
const all = (node, tag) => [...(node.tagName === tag ? [node] : []), ...node.children.flatMap((c) => (c instanceof FakeNode ? all(c, tag) : []))];
const texts = (svg) => all(svg, 'text').map((t) => t.textContent);

describe('number figure', () => {
  beforeAll(() => {
    vi.stubGlobal('Node', FakeNode);
    vi.stubGlobal('document', { createElementNS: (ns, tag) => new FakeNode(tag), createElement: (tag) => new FakeNode(tag), createTextNode: (text) => ({ text }) });
  });
  afterAll(() => vi.unstubAllGlobals());

  it('draws a matrix cell by cell, the "?" marked', () => {
    const svg = renderNumberFigure({ type: 'numberfigure', layout: 'grid', grid: [[4, 6, 24], [7, 3, 21], [5, 8, MISSING]] });
    expect(all(svg, 'rect')).toHaveLength(10);
    expect(texts(svg)).toEqual(['4', '6', '24', '7', '3', '21', '5', '8', '?']);
    expect(all(svg, 'text').filter((t) => t.attrs.class.includes('nf-missing'))).toHaveLength(1);
  });

  it('draws a circle with one line per sector and a number in each, plus the middle', () => {
    const svg = renderNumberFigure({ type: 'numberfigure', layout: 'circle', sectors: [3, 5, 6, 4, 9, 25, 36, MISSING] });
    expect(all(svg, 'line')).toHaveLength(8);
    expect(texts(svg)).toEqual(['3', '5', '6', '4', '9', '25', '36', '?']);
    const withMiddle = renderNumberFigure({ type: 'numberfigure', layout: 'row', figures: [{ shape: 'circle', sectors: [1, 2, 3, 4], centre: 5 }, { shape: 'circle', sectors: [2, 3, 4, 5], centre: MISSING }] });
    expect(all(withMiddle, 'circle')).toHaveLength(4);
    expect(texts(withMiddle)).toEqual(['1', '2', '3', '4', '5', 'Figure 1', '2', '3', '4', '5', '?', 'Figure 2']);
  });

  it('keeps every number of a sector inside its own sector', () => {
    for (const n of [4, 6, 8]) {
      const svg = renderNumberFigure({ type: 'numberfigure', layout: 'circle', sectors: Array.from({ length: n }, (_, i) => i + 10) });
      const [c] = all(svg, 'circle');
      const cx = Number(c.attrs.cx);
      const cy = Number(c.attrs.cy);
      all(svg, 'text').forEach((t, i) => {
        // Angle clockwise from 12 o'clock, in sectors.
        const angle = (Math.atan2(Number(t.attrs.x) - cx, cy - Number(t.attrs.y)) / (2 * Math.PI) + 1) % 1;
        expect(Math.floor(angle * n), `${n} sectors, number ${i + 1}`).toBe(i);
      });
    }
  });

  it('draws triangles and squares with their corners and middle, captioned', () => {
    const svg = renderNumberFigure({ type: 'numberfigure', layout: 'row', figures: [{ shape: 'square', corners: [2, 4, 3, 5], centre: 14 }, { shape: 'square', corners: [6, 1, 4, 7], centre: MISSING }] });
    expect(all(svg, 'path')).toHaveLength(2);
    expect(texts(svg)).toEqual(['2', '4', '3', '5', '14', 'Figure 1', '6', '1', '4', '7', '?', 'Figure 2']);
    expect(renderNumberFigure({ type: 'numberfigure', layout: 'triangle', corners: [1, 2] })).toBeNull();
  });
});

/* ------------------------------ hand-written questions ------------------------------ */

const keyedText = (q) => q.options.find((o) => o.id === q.correctAnswer[0]).text;

describe('hand-written number-figures questions', () => {
  for (const spec of FIXTURE) {
    it(`${spec.id}: one rule fits, it gives the keyed option and no other`, () => {
      const q = questionRepository.getById(spec.id);
      expect(q, spec.id).toBeTruthy();
      const { type, caption, ariaSummary, ...printed } = q.figure;
      expect(type).toBe('numberfigure');
      expect(printed, spec.id).toEqual(spec.figure);
      expect(numberFigureProblems(q.figure)).toEqual([]);
      expect(caption && ariaSummary).toBeTruthy();

      const options = q.options.map((o) => Number(o.text));
      const solved = solveNumberFigure(q.figure, options);
      expect(solved.reason, spec.id).toBeNull();
      expect(solved.unique).toBe(true);
      expect(solved.fits.map((f) => `${f.reading.id} ${f.rule.id}`)).toEqual([spec.rule]);
      expect(Number(keyedText(q))).toBe(solved.answer);
      expect(solved.answer).toBe(spec.answer);

      // Every wrong option is one of the named mistakes, explained, and breaks the rule.
      const { reading, rule, k } = solved.fits[0];
      const open = reading.units.find((u) => u.values.includes(MISSING)).values;
      for (const o of q.options.filter((o) => o.id !== q.correctAnswer[0])) {
        const v = Number(o.text);
        expect(spec.wrongs.map((w) => w.value), spec.id).toContain(v);
        expect(q.explanation).toContain(`Option ${v} `);
        expect(holds(rule, k, open.map((x) => (x === MISSING ? v : x))), `${spec.id} option ${v}`).toBe(false);
      }
      // The working printed is the working of the rule found.
      for (const unit of reading.units.filter((u) => !u.values.includes(MISSING))) expect(q.explanation).toContain(ruleWork(rule, unit.values, k));
    });
  }

  it('checks every question of the topic, 7 of each difficulty, each answer letter used at least 3 times', () => {
    const qs = questionRepository.getByTopic(TOPIC);
    expect(qs.map((q) => q.id).sort()).toEqual(FIXTURE.map((s) => s.id).sort());
    for (const d of ['easy', 'medium', 'complex']) expect(qs.filter((q) => q.difficulty === d).length, d).toBe(7);
    for (const letter of ['a', 'b', 'c', 'd']) expect(qs.filter((q) => q.correctAnswer[0] === letter).length, letter).toBeGreaterThanOrEqual(3);
    const layouts = new Set(qs.map((q) => (q.figure.layout === 'row' ? q.figure.figures[0].shape : q.figure.layout)));
    expect([...layouts].sort()).toEqual(['circle', 'grid', 'square', 'triangle']);
    const lesson = levelRepository.getById(`${TOPIC}-level-0`).lesson.blocks;
    expect(lesson.filter((b) => b.type === 'check').length).toBeGreaterThanOrEqual(2);
    expect(lesson.some((b) => b.type === 'simulation' && b.simulationId === 'number-figure-builder')).toBe(true);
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

/** The printed question solved from scratch: exactly one rule, exactly one option. */
function soundlyKeyed(q) {
  expect(numberFigureProblems(q.figure)).toEqual([]);
  expect(figureCells(q.figure).filter((c) => c.value === MISSING)).toHaveLength(1);
  const solved = solveNumberFigure(q.figure, q.options.map((o) => Number(o.text)));
  expect(solved.reason, q.id).toBeNull();
  expect(Number(keyedText(q))).toBe(solved.answer);
  return solved;
}

describe('number-figures generators', () => {
  it('circle: opposite sectors, one rule, one option', () => {
    each('nf-gen-circle', 60, (q) => {
      const solved = soundlyKeyed(q);
      expect(solved.fits[0].reading.id).toBe('opposite');
      expect([6, 8]).toContain(q.figure.sectors.length);
    });
  });

  it('matrix: read along the rows, one rule, one option', () => {
    each('nf-gen-grid', 60, (q) => {
      const solved = soundlyKeyed(q);
      expect(solved.fits[0].reading.id).toBe('rows');
      expect(q.figure.grid[2][q.figure.grid[2].length - 1]).toBe(MISSING);
    });
  });

  it('triangles: centre from the corners, one rule, one option', () => {
    each('nf-gen-triangles', 60, (q) => {
      const solved = soundlyKeyed(q);
      expect(solved.fits[0].reading.id).toBe('figures');
      expect(q.figure.figures.every((f) => f.shape === 'triangle')).toBe(true);
    });
  });

  it('squares and circles: centre from four numbers, sometimes worked backwards from a corner', () => {
    let corners = 0;
    each('nf-gen-squares', 40, (q) => {
      const solved = soundlyKeyed(q);
      expect(solved.fits[0].reading.id).toBe('figures');
      if (q.figure.figures[2].centre !== MISSING) corners += 1;
    });
    expect(corners).toBeGreaterThan(0);
  });
});

/* ------------------------------ simulation ------------------------------ */

describe('number-figure-builder simulation', () => {
  const sim = getSimulation('number-figure-builder');
  const result = (values) => run(sim, { ...initialValues(sim), ...values }).result;
  const RULE_CHOICES = sim.controls.find((c) => c.id === 'rule').options.map((o) => o.id);

  it('fills one row more at each step and hides the last number at step 4', () => {
    for (const layout of ['grid', 'triangles']) {
      for (const step of [1, 2, 3]) {
        const r = result({ layout, step });
        expect(r.numbers.filled).toBe(step);
        expect(r.plot.lines).toHaveLength(step);
        expect(figureCells(r.plot.figure).some((c) => c.value === MISSING)).toBe(false);
      }
      const puzzle = result({ layout, step: 4 });
      expect(figureCells(puzzle.plot.figure).filter((c) => c.value === MISSING)).toHaveLength(1);
      expect(puzzle.plot.lines[2].text).toMatch(/= \?$/);
    }
  });

  it('builds every row by its rule, and the rule it was built with always fits the puzzle', () => {
    for (const layout of ['grid', 'triangles']) {
      for (const rule of RULE_CHOICES) {
        const r = result({ layout, rule, step: 4, tryRule: rule });
        expect(r.numbers.tryFitsAll, `${layout} ${rule}`).toBe(true);
        expect(r.numbers.fits).toBeGreaterThanOrEqual(1);
        for (const cell of figureCells(r.plot.figure)) expect(cell.value === MISSING || cell.value >= 0).toBe(true);
      }
    }
  });

  it('shows a rule that fits the first row only, and counts rival rules', () => {
    const r = result({ layout: 'grid', rule: 'sum', step: 4, tryRule: 'product' });
    expect(r.numbers.tryFitsFirst).toBe(true);
    expect(r.numbers.tryFitsAll).toBe(false);
    expect(r.plot.lines.map((l) => l.ok)).toEqual([true, false, null]);
    expect(result({ layout: 'grid', rule: 'product', step: 4 }).numbers.unique).toBe(true);
  });
});
