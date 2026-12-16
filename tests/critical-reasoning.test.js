/**
 * Critical reasoning: the argument-gap simulation, the curated argument
 * generators and the hand-written questions. The arguments are words, not
 * numbers, so these tests hold the structure that makes each keyed answer the
 * only one: every argument offers one statement of each role, the negation test
 * breaks only the assumption, every generated question shows exactly one option
 * of the asked role, and every hand-written question has one keyed option and
 * the explanation and steps that go with it.
 */

import { describe, it, expect } from 'vitest';

import { getSimulation } from '../src/simulations/index.js';
import { initialValues, run } from '../src/simulations/core.js';
import { ARGUMENTS } from '../src/simulations/reasoningArgument.js';
import { CR_SCENARIOS } from '../src/generators/templates/criticalReasoning.js';
import { getTemplate } from '../src/generators/index.js';
import { buildInstance } from '../src/generators/engine.js';
import { levelRepository, questionRepository } from '../src/repositories/contentRepository.js';

const ROLES = ['strengthen', 'weaken', 'assumption', 'restate', 'scope'];
const sim = getSimulation('argument-gap');
const result = (values) => run(sim, { ...initialValues(sim), ...values }).result;

describe('argument-gap simulation', () => {
  it('gives every argument one statement of each role', () => {
    for (const [id, arg] of Object.entries(ARGUMENTS)) {
      const roles = Object.values(arg.statements).map((s) => s.role).sort();
      expect(roles, id).toEqual([...ROLES].sort());
    }
  });

  it('breaks the argument on negation only for the assumption', () => {
    for (const argument of Object.keys(ARGUMENTS)) {
      for (const statement of ['a', 'b', 'c', 'd', 'e']) {
        const n = result({ argument, question: 'assumption', statement, negate: 'on' }).numbers;
        expect(n.collapses, `${argument} ${statement}`).toBe(n.role === 'assumption');
      }
    }
  });

  it('keys one best statement per question, and moves the meter the right way', () => {
    for (const argument of Object.keys(ARGUMENTS)) {
      for (const question of ['strengthen', 'weaken', 'assumption']) {
        const runs = ['a', 'b', 'c', 'd', 'e'].map((statement) => result({ argument, question, statement }).numbers);
        expect(runs.filter((n) => n.verdict === 'best').map((n) => n.role)).toEqual([question]);
        const best = runs.find((n) => n.verdict === 'best');
        if (question === 'strengthen') expect(Math.max(...runs.map((n) => n.effect))).toBe(best.effect);
        if (question === 'weaken') expect(Math.min(...runs.map((n) => n.effect))).toBe(best.effect);
      }
    }
  });

  it('is shown in the topic lesson', () => {
    const blocks = levelRepository.getById('critical-reasoning-level-0').lesson.blocks;
    expect(blocks.some((b) => b.type === 'simulation' && b.simulationId === 'argument-gap')).toBe(true);
  });
});

describe('curated argument generators', () => {
  it('writes five statements of distinct roles and text for every scenario', () => {
    for (const sc of CR_SCENARIOS) {
      const statements = sc.statements('Hosur', sc.range[0]);
      expect(statements.map((s) => s.role).sort(), sc.id).toEqual([...ROLES].sort());
      expect(new Set(statements.map((s) => s.text)).size).toBe(5);
      expect(sc.argument('Hosur', sc.range[0])).toMatch(/concludes that/);
    }
  });

  it('keys the statement of the asked role, with one option per role', () => {
    for (const ask of ['strengthen', 'weaken', 'assumption']) {
      const template = getTemplate(`cr-gen-${ask}`);
      const seen = new Set();
      for (let seed = 1; seed <= 200; seed++) {
        const { question } = buildInstance(template, seed);
        expect(question, `${ask} ${seed}`).toBeTruthy();
        const sc = CR_SCENARIOS.find((x) => x.id === question.parameters.scenario);
        const statements = sc.statements(question.parameters.town, question.parameters.pct);
        const roleOf = (text) => statements.find((s) => s.text === text).role;
        const keyed = question.options.find((o) => o.id === question.correctAnswer[0]).text;
        expect(roleOf(keyed)).toBe(ask);
        const roles = question.options.map((o) => roleOf(o.text));
        expect(new Set(roles).size).toBe(4);
        // A second option that also helps (or is also needed) would make two answers defensible.
        if (ask === 'strengthen') expect(roles).not.toContain('assumption');
        if (ask === 'assumption') expect(roles).not.toContain('strengthen');
        seen.add(sc.id);
      }
      expect(seen.size).toBe(CR_SCENARIOS.length);
    }
  });
});

describe('hand-written questions', () => {
  const questions = questionRepository.getByTopic('critical-reasoning');

  it('has at least 21, across easy, medium and complex', () => {
    expect(questions.length).toBeGreaterThanOrEqual(21);
    for (const d of ['easy', 'medium', 'complex']) expect(questions.filter((q) => q.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
  });

  it('gives each an argument, one keyed option, distinct options, steps and named traps', () => {
    for (const q of questions) {
      expect(q.type, q.id).toBe('single_choice');
      expect(q.context.split(/\s+/).length, `${q.id} argument length`).toBeGreaterThanOrEqual(40);
      expect(q.correctAnswer, q.id).toHaveLength(1);
      expect(new Set(q.options.map((o) => o.text)).size, q.id).toBe(q.options.length);
      expect(q.solutionSteps.length, q.id).toBeGreaterThanOrEqual(3);
      expect(q.commonMistakes.length, q.id).toBeGreaterThanOrEqual(1);
    }
  });
});
