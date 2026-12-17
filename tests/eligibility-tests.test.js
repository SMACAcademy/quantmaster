/**
 * Eligibility tests (decision making): utils/reasoning/eligibility.js, the
 * hand-written questions, the generators and the simulation.
 *
 *   - Ages and experience in completed years on the stated date; boundary words.
 *   - Two independent deciders (three-valued logic, and every completion of
 *     the missing facts decided on its own) agree on a thousand random
 *     candidates.
 *   - Every hand-written question is re-decided from its structured form
 *     (tests/fixtures/eligibility.js): the block is printed word for word, the
 *     description states every given fact and leaves out every missing one, the
 *     five options are the standard five in their fixed order, and the keyed
 *     option is the one both deciders reach. Every wrong option is named in
 *     the explanation.
 *   - Generated questions are re-decided the same way.
 *   - The eligibility-checker simulation agrees with the decider.
 */

import { describe, it, expect } from 'vitest';

import { createRng } from '../src/generators/core.js';
import { generateSet, getTemplate, templatesForTopic } from '../src/generators/index.js';
import { buildInstance } from '../src/generators/engine.js';
import { getSimulation } from '../src/simulations/index.js';
import { initialValues, run } from '../src/simulations/core.js';
import { questionRepository, levelRepository } from '../src/repositories/contentRepository.js';
import { keepsStoredOrder } from '../src/services/optionOrder.js';
import {
  OUTCOMES,
  addDays,
  addYears,
  completedYears,
  dateText,
  decide,
  decideByCases,
  decideFromStatuses,
  outcomeTexts,
  policyContext,
  testStatus
} from '../src/utils/reasoning/eligibility.js';
import { makeCandidate, policyFor, SPECS } from '../src/generators/templates/eligibility.js';
import { POLICIES, QUESTIONS } from './fixtures/eligibility.js';

const TOPIC = 'eligibility-tests';
const keyedText = (q) => q.options.find((o) => o.id === q.correctAnswer[0]).text;

/* ------------------------------ dates and boundaries ------------------------------ */

describe('ages and experience on a date', () => {
  it('counts completed years, taking one off when the birthday has not come', () => {
    expect(completedYears('1993-10-02', '2024-10-01')).toBe(30);
    expect(completedYears('1993-10-01', '2024-10-01')).toBe(31);
    expect(completedYears('1998-08-02', '2024-08-01')).toBe(25);
    expect(completedYears('2003-07-01', '2025-07-01')).toBe(22);
    expect(completedYears('2000-02-29', '2024-02-28')).toBe(23);
    expect(completedYears('2000-02-29', '2024-02-29')).toBe(24);
    expect(addYears('2024-02-29', -1)).toBe('2023-02-28');
    expect(addDays('2024-12-31', 1)).toBe('2025-01-01');
    expect(dateText('2024-10-01')).toBe('1 October 2024');
  });

  it('reads at least / not more than as inclusive, more than / below as strict', () => {
    const asOn = '2025-07-01';
    expect(testStatus({ kind: 'num', field: 'x', min: 50 }, { x: 50 }, asOn)).toBe(true);
    expect(testStatus({ kind: 'num', field: 'x', min: 50, minStrict: true }, { x: 50 }, asOn)).toBe(false);
    expect(testStatus({ kind: 'num', field: 'x', max: 6 }, { x: 6 }, asOn)).toBe(true);
    expect(testStatus({ kind: 'num', field: 'x', max: 6, maxStrict: true }, { x: 6 }, asOn)).toBe(false);
    expect(testStatus({ kind: 'age', min: 22, max: 28 }, { dob: '2003-07-01' }, asOn)).toBe(true);
    expect(testStatus({ kind: 'age', min: 22, max: 28 }, { dob: '2003-07-02' }, asOn)).toBe(false);
    expect(testStatus({ kind: 'age', max: 28 }, { dob: '1996-07-02' }, asOn)).toBe(true);
    expect(testStatus({ kind: 'age', max: 28 }, { dob: '1996-07-01' }, asOn)).toBe(false);
    expect(testStatus({ kind: 'since', field: 'j', min: 1 }, { j: '2024-07-01' }, asOn)).toBe(true);
    expect(testStatus({ kind: 'since', field: 'j', min: 1 }, { j: '2024-07-02' }, asOn)).toBe(false);
    expect(testStatus({ kind: 'flag', field: 'f' }, {}, asOn)).toBeNull();
  });
});

/* ------------------------------ the deciders ------------------------------ */

describe('deciding a case', () => {
  const policy = POLICIES.bankPO;
  const good = { dob: '1996-03-03', grad: 66, bexp: 3, test: 52, iv: 47 };

  it('follows the bank-paper rules', () => {
    expect(decide(policy, good).outcome).toBe('selected');
    expect(decide(policy, { ...good, grad: 58, pg: 70 }).outcome).toBe('refer0');
    expect(decide(policy, { ...good, grad: 58, pg: 60 }).outcome).toBe('not');
    expect(decide(policy, { ...good, grad: 58 }).outcome).toBe('inadequate'); // exception cannot be checked
    expect(decide(policy, { ...good, test: 42, iv: 63 }).outcome).toBe('refer1');
    // Two failures: not selected, even with both exceptions met.
    expect(decide(policy, { ...good, grad: 58, pg: 70, test: 42, iv: 63 }).outcome).toBe('not');
    // A definite failure with no exception decides the case although a fact is missing.
    const { bexp, ...noExp } = good;
    expect(bexp).toBe(3);
    expect(decide(policy, { ...noExp, dob: '1990-01-01' }).outcome).toBe('not');
    expect(decide(policy, noExp).outcome).toBe('inadequate');
    // An exception's fact that is missing does not matter when its condition is met.
    expect(decide(policy, { ...good }).outcome).toBe('selected');
  });

  it('agrees with the case-by-case decider on a thousand random candidates', () => {
    const rng = createRng(20261217);
    const seen = new Set();
    for (let i = 0; i < 600; i++) {
      const spec = rng.pick(Object.values(SPECS));
      const p = policyFor(rng, spec);
      const facts = makeCandidate(rng, p, rng.pick(OUTCOMES));
      if (!facts) continue;
      // Knock out a random fact too, so missing data is tested everywhere.
      const keys = Object.keys(facts);
      const variants = [facts, Object.fromEntries(keys.filter((k) => k !== rng.pick(keys)).map((k) => [k, facts[k]]))];
      for (const f of variants) {
        const a = decide(p, f).outcome;
        expect(decideByCases(p, f), JSON.stringify({ p, f })).toBe(a);
        seen.add(a);
      }
    }
    expect([...seen].sort()).toEqual([...OUTCOMES].sort());
  });

  it('decides from ticked statuses the same way', () => {
    const vals = [true, false, null];
    for (const a of vals) for (const b of vals) for (const c of vals) for (const x of vals) for (const y of vals) {
      const p = { asOn: '2024-01-01', authorities: ['A', 'B'], conditions: [{ id: 'p', test: {} }, { id: 'q', test: {} }, { id: 'r', test: {} }], exceptions: [{ replaces: 'p', refer: 0 }, { replaces: 'q', refer: 1 }] };
      const d = decideFromStatuses(p, [a, b, c], [x, y]).outcome;
      const failed = [a, b, c].filter((s) => s === false).length;
      const unknown = [a, b, c].filter((s) => s === null).length;
      let expected;
      if (failed >= 2) expected = 'not';
      else if (failed === 0) expected = unknown ? 'inadequate' : 'selected';
      else if (c === false) expected = 'not';
      else {
        const ex = a === false ? x : y;
        expected = ex === false ? 'not' : ex === null || unknown ? 'inadequate' : a === false ? 'refer0' : 'refer1';
      }
      expect(d, JSON.stringify([a, b, c, x, y])).toBe(expected);
    }
  });
});

/* ------------------------------ hand-written questions ------------------------------ */

describe('hand-written questions', () => {
  for (const entry of QUESTIONS) {
    it(`${entry.id}: prints the block and the candidate, and only the keyed course of action is right`, () => {
      const q = questionRepository.getById(entry.id);
      const policy = POLICIES[entry.policy];
      expect(q, entry.id).toBeTruthy();
      expect(q.context).toBe(policyContext(policy));
      expect(q.question).toBe(entry.text);
      // The five standard courses of action, in their printed order, kept in that order.
      expect(q.options.map((o) => o.text)).toEqual(outcomeTexts(policy.authorities));
      expect(keepsStoredOrder(q)).toBe(true);
      // Both deciders reach the keyed outcome.
      expect(decide(policy, entry.facts).outcome).toBe(entry.outcome);
      expect(decideByCases(policy, entry.facts)).toBe(entry.outcome);
      expect(keyedText(q)).toBe(outcomeTexts(policy.authorities)[OUTCOMES.indexOf(entry.outcome)]);
      // Every given fact is in the description; every missing one is not mentioned.
      for (const [field, spec] of Object.entries(policy.fields)) {
        const v = entry.facts[field];
        if (v === undefined) {
          if (spec.word) expect(entry.text.toLowerCase(), `${entry.id} mentions missing ${field}`).not.toContain(spec.word.toLowerCase());
        } else {
          if (typeof v !== 'boolean') expect(entry.text, `${entry.id} ${field}`).toContain(spec.show(v));
          if (spec.word) expect(entry.text.toLowerCase(), `${entry.id} ${field}`).toContain(spec.word.toLowerCase());
        }
      }
      for (const field of Object.keys(entry.facts)) expect(Object.keys(policy.fields), `${entry.id} ${field}`).toContain(field);
      // At most five worked steps (the content sheet has five step columns).
      expect(q.solutionSteps.length).toBeLessThanOrEqual(5);
      // The explanation says why each wrong option is wrong.
      for (const o of q.options) if (o.id !== q.correctAnswer[0]) expect(q.explanation).toContain(`"${o.text}" is wrong`);
    });
  }

  it('has 21 questions, seven per difficulty, each answer letter keyed at least three times', () => {
    const qs = questionRepository.getByTopic(TOPIC);
    expect(qs).toHaveLength(21);
    expect(qs.map((q) => q.id).sort()).toEqual(QUESTIONS.map((q) => q.id).sort());
    for (const d of ['easy', 'medium', 'complex']) expect(qs.filter((q) => q.difficulty === d)).toHaveLength(7);
    for (const letter of ['a', 'b', 'c', 'd', 'e']) expect(qs.filter((q) => q.correctAnswer[0] === letter).length, letter).toBeGreaterThanOrEqual(3);
    for (const n of [2, 3, 4]) expect(levelRepository.getById(`${TOPIC}-level-${n}`).questionIds).toHaveLength(7);
  });

  it('prints three question sets on one block each (4, 5 and 5 candidates)', () => {
    const contexts = new Map();
    for (const q of questionRepository.getByTopic(TOPIC)) contexts.set(q.context, [...(contexts.get(q.context) || []), q.id]);
    const sizes = [...contexts.values()].map((ids) => ids.length).sort();
    expect(sizes).toEqual([1, 1, 1, 1, 1, 1, 1, 4, 5, 5]);
  });

  it('covers every trap: a boundary, an age one day short, an exception, two failures and missing data', () => {
    const reasons = QUESTIONS.map((q) => decide(POLICIES[q.policy], q.facts).reason);
    for (const r of ['all-met', 'exception-met', 'exception-failed', 'two-failed', 'failed-no-exception', 'condition-unknown', 'exception-unknown', 'other-unknown']) expect(reasons, r).toContain(r);
  });

  it('teaches with the simulation and three checks in the lesson', () => {
    const blocks = levelRepository.getById(`${TOPIC}-level-0`).lesson.blocks;
    expect(blocks.some((b) => b.type === 'simulation' && b.simulationId === 'eligibility-checker')).toBe(true);
    expect(blocks.filter((b) => b.type === 'check')).toHaveLength(3);
  });
});

/* ------------------------------ generators ------------------------------ */

describe('generators', () => {
  const templates = templatesForTopic(TOPIC);

  it('has the single-candidate templates and a five-candidate set', () => {
    expect(templates.map((t) => t.id)).toEqual([
      'elg-gen-basic',
      'elg-gen-candidate',
      'set-elg-decision.candidate-1',
      'set-elg-decision.candidate-2',
      'set-elg-decision.candidate-3',
      'set-elg-decision.candidate-4',
      'set-elg-decision.candidate-5'
    ]);
  });

  for (const id of ['elg-gen-basic', 'elg-gen-candidate', 'set-elg-decision.candidate-3']) {
    it(`${id}: every question is re-decided case by case, in the fixed option order, and reaches all five outcomes`, () => {
      const template = getTemplate(id);
      const seen = new Set();
      for (let seed = 1; seed <= 300; seed++) {
        const { question } = buildInstance(template, seed);
        if (!question) continue;
        const params = template.params(createRng(seed), { seed });
        const { policy, facts } = params;
        expect(question.options.map((o) => o.text)).toEqual(outcomeTexts(policy.authorities));
        expect(question.context).toBe(policyContext(policy));
        const outcome = decideByCases(policy, facts);
        expect(keyedText(question)).toBe(outcomeTexts(policy.authorities)[OUTCOMES.indexOf(outcome)]);
        if (facts.dob) expect(question.question).toContain(dateText(facts.dob));
        if (facts.grad !== undefined) expect(question.question).toContain(`${facts.grad}%`);
        if (facts.joined) expect(question.question).toContain(dateText(facts.joined));
        for (const o of question.options) if (o.id !== question.correctAnswer[0]) expect(question.explanation).toContain(`"${o.text}" is wrong`);
        expect(question.solutionSteps.length).toBeLessThanOrEqual(5);
        seen.add(outcome);
      }
      expect([...seen].sort()).toEqual([...OUTCOMES].sort());
    });
  }

  it('builds a set: five candidates with different names on one block', () => {
    for (const seed of [3, 99, 4242]) {
      const qs = generateSet('set-elg-decision', { seed });
      expect(qs).toHaveLength(5);
      expect(new Set(qs.map((q) => q.context)).size).toBe(1);
      expect(new Set(qs.map((q) => q.question.split(' ').slice(0, 2).join(' '))).size).toBe(5);
      expect(new Set(qs.map((q) => q.setId)).size).toBe(1);
      expect(new Set(qs.map((q) => keyedText(q))).size).toBeGreaterThanOrEqual(3);
    }
  });
});

/* ------------------------------ simulation ------------------------------ */

describe('eligibility-checker simulation', () => {
  const sim = getSimulation('eligibility-checker');
  const compute = (values) => run(sim, { ...initialValues(sim), ...values }).result;

  it('starts with every condition met: selected', () => {
    expect(compute({}).numbers.outcome).toBe('selected');
  });

  it('refers, rejects and finds data inadequate as the rules say', () => {
    expect(compute({ c0: 'not' }).numbers.outcome).toBe('refer0');
    expect(compute({ c3: 'not' }).numbers.outcome).toBe('refer1');
    expect(compute({ c0: 'not', e0: 'not' }).numbers.outcome).toBe('not');
    expect(compute({ c0: 'not', e0: 'unknown' }).numbers.outcome).toBe('inadequate');
    expect(compute({ c0: 'not', c2: 'unknown' }).numbers.outcome).toBe('inadequate');
    expect(compute({ c1: 'not', c2: 'unknown' }).numbers.outcome).toBe('not');
    expect(compute({ c0: 'not', c3: 'not' }).numbers.outcome).toBe('not');
    expect(compute({ c4: 'unknown', e0: 'unknown', e1: 'unknown' }).numbers.outcome).toBe('inadequate');
    // A missing exception does not matter when its condition is met.
    expect(compute({ e0: 'unknown', e1: 'unknown' }).numbers.outcome).toBe('selected');
  });

  it('highlights the decision among the five courses of action', () => {
    const plot = compute({ c3: 'not' }).plot;
    expect(plot.outcomes.filter((o) => o.chosen)).toHaveLength(1);
    expect(plot.outcomes.findIndex((o) => o.chosen)).toBe(3);
    expect(plot.exceptions.map((e) => e.used)).toEqual([false, true]);
  });
});
