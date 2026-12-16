/**
 * Statement reasoning (assumptions, conclusions, courses of action, cause and
 * effect, arguments): the simulation's verdicts follow from its tests, the
 * generator bank is well formed and reaches every verdict, and the authored
 * questions use the standard answer formats.
 */

import { describe, it, expect } from 'vitest';

import { CAUSE_PAIRS, RELATIONS, STATEMENT_FAMILIES, causeRelation, itemPasses, pairAnswer, statementTests } from '../src/simulations/statementReasoning.js';
import { STATEMENT_BANK, statementTemplates } from '../src/generators/templates/statementReasoning.js';
import { generate } from '../src/generators/engine.js';
import { questionRepository } from '../src/repositories/contentRepository.js';
import { run, initialValues } from '../src/simulations/core.js';

const compute = (values) => run(statementTests, { ...initialValues(statementTests), ...values }).result;

describe('the statement-tests simulation', () => {
  it('gives every I/II family passing and failing candidates, and fails only real tests', () => {
    for (const [id, family] of Object.entries(STATEMENT_FAMILIES)) {
      expect(family.items, id).toHaveLength(5);
      expect(family.tests, id).toHaveLength(3);
      const passing = family.items.filter(itemPasses).length;
      expect(passing, id).toBeGreaterThanOrEqual(2);
      expect(passing, id).toBeLessThanOrEqual(3);
      for (const item of family.items) {
        for (const [test, why] of Object.entries(item.fails)) {
          expect(Number(test), `${id}: ${item.text}`).toBeLessThan(family.tests.length);
          expect(why.length).toBeGreaterThan(10);
        }
      }
    }
  });

  it('builds the answer from the two separate verdicts', () => {
    expect(pairAnswer(true, true)).toBe('both');
    expect(pairAnswer(true, false)).toBe('only-i');
    expect(pairAnswer(false, true)).toBe('only-ii');
    expect(pairAnswer(false, false)).toBe('neither');
    for (const family of Object.keys(STATEMENT_FAMILIES)) {
      for (let a = 1; a <= 5; a++) {
        for (let b = 1; b <= 5; b++) {
          const { numbers } = compute({ family, one: String(a), two: String(b) });
          const items = STATEMENT_FAMILIES[family].items;
          expect(numbers.answer).toBe(pairAnswer(itemPasses(items[a - 1]), itemPasses(items[b - 1])));
          expect(numbers.same).toBe(a === b);
        }
      }
    }
    expect(compute({}).readouts.at(-1).value).toBe('Only I is implicit');
  });

  it('shows each of the four cause-and-effect relations once', () => {
    const relations = Object.values(CAUSE_PAIRS).map(causeRelation);
    expect(new Set(relations)).toEqual(new Set(Object.keys(RELATIONS)));
    for (const pair of Object.keys(CAUSE_PAIRS)) {
      const { numbers, readouts } = compute({ family: 'cause', pair });
      expect(readouts.at(-1).value).toBe(RELATIONS[numbers.relation]);
    }
  });
});

describe('the statement generator bank', () => {
  it('lists distinct items, each failure naming a real test', () => {
    for (const family of ['action', 'assumption', 'argument']) {
      for (const entry of STATEMENT_BANK[family]) {
        const texts = [...entry.follow, ...entry.fail].map((item) => item.text);
        expect(new Set(texts).size, entry.statement).toBe(texts.length);
        expect(entry.follow.length).toBeGreaterThanOrEqual(2);
        expect(entry.fail.length).toBeGreaterThanOrEqual(2);
        for (const item of entry.fail) expect(Object.keys(STATEMENT_BANK.tests[family]), item.text).toContain(item.test);
      }
    }
  });

  it('reaches every verdict except "Either", and puts I and II as printed', () => {
    for (const template of statementTemplates) {
      const answers = new Set();
      for (let seed = 1; seed <= 200; seed++) {
        const question = generate(template, seed);
        const answer = question.options.find((o) => o.id === question.correctAnswer[0]).text;
        answers.add(answer);
        expect(answer).not.toMatch(/^Either/);
        const [, itemI, itemII] = question.context.match(/\nI\. (.+)\nII\. (.+)$/);
        expect(question.explanation).toContain('I ');
        expect(itemI).not.toBe(itemII);
      }
      expect(answers.size, template.id).toBe(4);
    }
  });
});

describe('the authored questions', () => {
  const questions = questionRepository.getAll().filter((q) => q.topicId === 'statement-reasoning');

  it('has at least 21, across easy, medium and complex, and every family', () => {
    expect(questions.length).toBeGreaterThanOrEqual(21);
    for (const difficulty of ['easy', 'medium', 'complex']) expect(questions.filter((q) => q.difficulty === difficulty).length, difficulty).toBeGreaterThanOrEqual(6);
    expect(new Set(questions.map((q) => q.conceptId)).size).toBe(5);
  });

  it('uses every two-item verdict somewhere, and never keys "Either" outside conclusions', () => {
    const keyed = questions.map((q) => ({ q, text: q.options.find((o) => o.id === q.correctAnswer[0]).text }));
    for (const start of ['Only', 'Either', 'Neither', 'Both']) expect(keyed.some(({ text }) => text.startsWith(start)), start).toBe(true);
    for (const { q, text } of keyed) if (text.startsWith('Either')) expect(q.conceptId).toBe('str-conclusion');
  });
});
