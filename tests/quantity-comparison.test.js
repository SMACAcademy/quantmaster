/**
 * Quantity I vs Quantity II (topic quantity-comparison).
 *
 * Every hand-written question is answered again from its structured form in
 * tests/fixtures/quantityComparison.js: the printed quantities must be exactly
 * the wording built from the spec, every possible value is worked out exactly
 * and again a second way, and the keyed answer must be the relation that holds
 * over every pair. The generators and the simulation are held to the same
 * rules.
 */

import { describe, it, expect } from 'vitest';

import { SETS } from './fixtures/quantityComparison.js';
import {
  QTY_OPTIONS,
  QUANTITY_KINDS,
  compareSpecs,
  compareSpecsByCheck,
  quantityCheck,
  quantityText,
  quantityValues,
  quantityWork,
  rat,
  relation,
  relationFromBounds,
  toNumber
} from '../src/utils/quantityComparison.js';
import { QTY_OPTIONS as BANK_QTY_OPTIONS } from '../src/generators/templates/bankTypes.js';
import { QTC_FAMILIES, quantityComparisonTemplates } from '../src/generators/templates/quantityComparison.js';
import { createRng } from '../src/generators/core.js';
import { buildInstance } from '../src/generators/engine.js';
import { levelRepository, questionRepository } from '../src/repositories/contentRepository.js';
import { getSimulation } from '../src/simulations/index.js';
import { keepsStoredOrder } from '../src/services/optionOrder.js';
import { initialValues, run } from '../src/simulations/core.js';

const TOPIC = 'quantity-comparison';
const keyed = (q) => q.options.find((o) => o.id === q.correctAnswer[0]).text;
const isLessonCheck = (q) => (q.tags || []).includes('lesson-check');
const asNumbers = (spec) => quantityValues(spec).map(toNumber);

describe('the five answers', () => {
  it('are word for word the ones the bank-type generators use', () => {
    expect(QTY_OPTIONS).toEqual(BANK_QTY_OPTIONS);
  });

  it('come out the same from every pair and from the extremes alone', () => {
    const sets = [[1], [2], [3], [1, 3], [2, 4], [-3, 3], [1, 2, 3], [0, 5]];
    for (const a of sets) {
      for (const b of sets) {
        const exact = relation(a.map((v) => rat(v)), b.map((v) => rat(v)));
        expect(relationFromBounds(a, b), `${a} vs ${b}`).toBe(exact);
      }
    }
    expect(relation([rat(3), rat(4)], [rat(3)])).toBe(QTY_OPTIONS[2]);
    expect(relation([rat(-7), rat(7)], [rat(7)])).toBe(QTY_OPTIONS[3]);
    expect(relation([rat(2)], [rat(2)])).toBe(QTY_OPTIONS[4]);
    expect(relation([rat(11), rat(19)], [rat(15)])).toBe(QTY_OPTIONS[4]);
  });

  it('treat equal fractions as equal, exactly', () => {
    // 35% of 640 and 64% of 350 are both 224; 1/3 is not 0.333333.
    expect(compareSpecs({ kind: 'percentOf', p: 35, of: 640 }, { kind: 'percentOf', p: 64, of: 350 })).toBe(QTY_OPTIONS[4]);
    expect(compareSpecs({ kind: 'number', n: 1, d: 3 }, { kind: 'number', value: 0.333333 })).toBe(QTY_OPTIONS[0]);
  });
});

describe('the hand-written questions', () => {
  // The checks inside the second lesson are not five-answer tables; they are recomputed further down.
  const questions = questionRepository.getByTopic(TOPIC).filter((q) => !isLessonCheck(q));

  it('are all checked here, at least 21 of them, across easy, medium and complex', () => {
    expect(questions.length).toBeGreaterThanOrEqual(21);
    const checked = new Set(SETS.map((s) => s.id));
    expect(questions.map((q) => q.id).filter((id) => !checked.has(id))).toEqual([]);
    for (const difficulty of ['easy', 'medium', 'complex']) expect(questions.filter((q) => q.difficulty === difficulty).length, difficulty).toBeGreaterThanOrEqual(6);
  });

  it('key every one of the five answers, and include quantities with several values', () => {
    expect(new Set(questions.map(keyed))).toEqual(new Set(QTY_OPTIONS));
    expect(SETS.filter((s) => quantityValues(s.one).length > 1 || quantityValues(s.two).length > 1).length).toBeGreaterThanOrEqual(8);
  });

  for (const set of SETS) {
    it(`${set.id}: prints the quantities solved, and the keyed answer holds for every pair`, () => {
      const q = questionRepository.getById(set.id);
      expect(q, set.id).toBeTruthy();
      expect(q.table.headers).toEqual(['Quantity I', 'Quantity II']);
      expect(q.table.rows).toEqual([[quantityText(set.one), quantityText(set.two)]]);
      expect(q.options.map((o) => o.text)).toEqual(QTY_OPTIONS);
      // The values, exactly and a second way.
      expect(quantityCheck(set.one)).toEqual(asNumbers(set.one).map((v) => Math.round(v * 1e9) / 1e9));
      expect(quantityCheck(set.two)).toEqual(asNumbers(set.two).map((v) => Math.round(v * 1e9) / 1e9));
      const answer = compareSpecs(set.one, set.two);
      expect(compareSpecsByCheck(set.one, set.two)).toBe(answer);
      expect(keyed(q)).toBe(answer);
      // The working shown is the working of these quantities.
      expect(q.solutionSteps[0]).toBe(`Quantity I: ${quantityWork(set.one)}`);
      expect(q.solutionSteps[1]).toBe(`Quantity II: ${quantityWork(set.two)}`);
      // The five answers are a standard format: shown in this order, never shuffled.
      expect(keepsStoredOrder(q)).toBe(true);
    });
  }
});

describe('the checks in the second lesson', () => {
  const checks = questionRepository.getByTopic(TOPIC).filter(isLessonCheck);
  const about = (pattern) => checks.find((q) => pattern.test(q.question));
  const numbersIn = (q, pattern) => q.question.match(pattern).slice(1).map(Number);

  it('are the two recomputed here, each with four options', () => {
    expect(checks.length).toBe(2);
    expect(about(/present age/)).toBeTruthy();
    expect(about(/litres of water/)).toBeTruthy();
    for (const q of checks) expect(q.options.length, q.id).toBe(4);
  });

  it('keys the age that the two ratios give, with the other ages as wrong options', () => {
    const q = about(/present age/);
    const [a, b, c, e, k] = numbersIn(q, /ratio (\d+) : (\d+) now, and will be in the ratio (\d+) : (\d+) after (\d+) years/);
    const spec = { kind: 'ageNow', a, b, k, c, e };
    const [age] = asNumbers(spec);
    expect(quantityCheck(spec)).toEqual([age]);
    expect(keyed(q)).toBe(`${age} years`);
    // B's age now, one part of the ratio, and A's age later.
    expect(new Set(q.options.map((o) => o.text))).toEqual(new Set([age, (age / a) * b, age / a, age + k].map((n) => `${n} years`)));
  });

  it('keys the water to add and its relation, with the named slips as wrong options', () => {
    const q = about(/litres of water/);
    const [L, p, target, two] = numbersIn(q, /to add to (\d+) litres .* that is (\d+)% milk, to make it (\d+)% milk\. Quantity II is (\d+) litres/);
    const spec = { kind: 'mixtureWater', L, p, q: target };
    const [water] = asNumbers(spec);
    expect(quantityCheck(spec)).toEqual([water]);
    const says = (n) => `Quantity I is ${n}, so ${relation([rat(n)], [rat(two)])}`;
    expect(keyed(q)).toBe(says(water));
    // The change in per cent on the old total, the new total, and all the water in it.
    const total = L + water;
    const slips = [(L * (p - target)) / 100, total, (total * (100 - target)) / 100];
    expect(new Set(q.options.map((o) => o.text))).toEqual(new Set([water, ...slips].map(says)));
  });
});

describe('the quantity kinds', () => {
  it('each appear in a hand-written question or a generator family, and agree with their second route', () => {
    const used = new Set(SETS.flatMap((s) => [s.one.kind, s.two.kind]));
    for (const kind of QUANTITY_KINDS) expect(used.has(kind) || kind in QTC_FAMILIES, kind).toBe(true);
    const rng = createRng(7);
    for (const [family, { draw }] of Object.entries(QTC_FAMILIES)) {
      for (let i = 0; i < 40; i++) {
        const spec = draw(rng);
        const exact = asNumbers(spec);
        const check = quantityCheck(spec);
        expect(check.length, `${family} ${JSON.stringify(spec)}`).toBe(exact.length);
        check.forEach((v, k) => expect(Math.abs(v - exact[k]), `${family} ${JSON.stringify(spec)}`).toBeLessThan(1e-6));
      }
    }
  });

  it('aim at a value exactly when they can', () => {
    const rng = createRng(11);
    for (const [family, { aim }] of Object.entries(QTC_FAMILIES)) {
      let hits = 0;
      for (const target of [6, 12, 18, 24, 30, 40, 48, 60, 72, 120, 154, 240, 616]) {
        const spec = aim(rng, target);
        if (!spec) continue;
        hits++;
        expect(asNumbers(spec), `${family} → ${target}`).toEqual([target]);
      }
      if (!['ci', 'probBoth', 'probSame'].includes(family)) expect(hits, family).toBeGreaterThan(0);
    }
  });
});

describe('the generators', () => {
  for (const template of quantityComparisonTemplates) {
    it(`${template.id}: prints the quantities it solved, and every answer it can give comes up`, () => {
      const seen = new Set();
      for (let seed = 1; seed <= 150; seed++) {
        const { question: q } = buildInstance(template, seed);
        if (!q) continue;
        const p = template.params(createRng(seed));
        expect(q.table.rows).toEqual([[quantityText(p.one), quantityText(p.two)]]);
        expect(q.options.map((o) => o.text)).toEqual(QTY_OPTIONS);
        expect(keyed(q)).toBe(compareSpecs(p.one, p.two));
        seen.add(keyed(q));
      }
      const reachable = template.id === 'qtc-gen-many-values' ? QTY_OPTIONS : [QTY_OPTIONS[0], QTY_OPTIONS[1], QTY_OPTIONS[4]];
      expect(seen).toEqual(new Set(reachable));
    });
  }

  it('draw on many families of quantity', () => {
    const kinds = new Set();
    for (const template of quantityComparisonTemplates) {
      for (let seed = 1; seed <= 150; seed++) {
        const p = template.params(createRng(seed));
        if (p) [p.one.kind, p.two.kind].forEach((k) => kinds.add(k));
      }
    }
    expect(kinds.size).toBeGreaterThanOrEqual(14);
  });
});

describe('quantity-lines (simulation)', () => {
  const sim = getSimulation('quantity-lines');
  const result = (values) => run(sim, { ...initialValues(sim), ...values }).result;

  it('belongs to the topic and opens its first lesson', () => {
    expect(sim.topicId).toBe(TOPIC);
    const blocks = levelRepository.getById(`${TOPIC}-level-0`).lesson.blocks;
    expect(blocks.find((b) => b.type === 'simulation')?.simulationId).toBe('quantity-lines');
  });

  it('gives the relation over every pair, for every setting', () => {
    for (let p = -10; p <= 10; p += 2) {
      for (let q = -9; q <= 10; q += 3) {
        for (const kind of ['value', 'pm']) {
          for (let k = -10; k <= 10; k++) {
            const n = result({ p, q, kind, k }).numbers;
            const twos = kind === 'pm' ? [-Math.abs(k), Math.abs(k)] : [k];
            expect(n.answer, JSON.stringify({ p, q, kind, k })).toBe(relationFromBounds([p, q], twos));
          }
        }
      }
    }
  });

  it('starts at I > II and reads out both sets of values', () => {
    const r = result({});
    expect(r.numbers.answer).toBe(QTY_OPTIONS[0]);
    expect(r.readouts[0].value).toBe('x, where x² − 7x + 12 = 0 → 3 or 4');
    expect(result({ kind: 'pm', k: 4 }).readouts[1].value).toBe('y, where y² = 16 → −4 or 4');
    expect(result({ p: 5, q: 5, k: 5 }).plot.badge).toBe('I = II');
    expect(result({ p: -2, q: 4, k: 1 }).plot.badge).toBe('Cannot be established');
  });
});

describe('the topic', () => {
  it('has the standard ladder, with a timer on the mixed level', () => {
    const levels = levelRepository.getByTopic ? levelRepository.getByTopic(TOPIC) : levelRepository.getAll().filter((l) => l.topicId === TOPIC);
    expect(levels.map((l) => l.type)).toEqual(['concept', 'formula_revision', 'concept', 'easy_practice', 'medium_practice', 'complex_practice', 'mixed_practice']);
    expect(levels.at(-1).timerSecondsPerQuestion).toBe(45);
    for (const level of levels.filter((l) => l.type === 'concept')) expect(level.lesson.blocks.filter((b) => b.type === 'check').length, level.id).toBe(2);
  });
});
