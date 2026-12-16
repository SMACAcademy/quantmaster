/**
 * Selections and groupings (utils/reasoning/selection.js), its hand-written
 * questions, its generators and its simulation.
 *
 *   - Every condition is checked two ways (read directly, and through its
 *     if-then rules), and solutions are found two ways (building teams seat by
 *     seat, and running through every subset); the two are held to each other
 *     on many random puzzles.
 *   - Every hand-written question is re-solved by enumeration from its
 *     structured form (tests/fixtures/reasoningFinal/selections.js): the
 *     printed text must state exactly the conditions the solver was given, and
 *     exactly one option (or the one number) must be right: the keyed one.
 *   - Generated questions have one right option, every wrong team breaks a
 *     condition, and counts agree with the second enumeration.
 *   - The committee-picker simulation agrees with the solver.
 */

import { describe, it, expect } from 'vitest';

import { createRng } from '../src/generators/core.js';
import { getTemplate, templatesForTopic, QUESTION_SETS } from '../src/generators/index.js';
import { buildInstance } from '../src/generators/engine.js';
import { buildSet } from '../src/generators/sets.js';
import { getSimulation } from '../src/simulations/index.js';
import { initialValues, run } from '../src/simulations/core.js';
import { questionRepository, levelRepository } from '../src/repositories/contentRepository.js';
import {
  brokenBy,
  choose,
  conditionText,
  contrapositive,
  holds,
  holdsByRules,
  parseTeam,
  rulesOf,
  solutions,
  solutionsByCounting,
  teamText
} from '../src/utils/reasoning/selection.js';
import { makeSelection } from '../src/generators/templates/reasoningSelections.js';
import { sets } from './fixtures/reasoningFinal/selections.js';

const TOPIC = 'selections-groupings';
const sorted = (list) => list.map((s) => JSON.stringify(s)).sort();

/** Every phrase appears, each after the one before it. */
function inOrder(text, phrases) {
  let at = 0;
  for (const phrase of phrases) {
    const i = text.indexOf(phrase, at);
    if (i === -1) return phrase;
    at = i + phrase.length;
  }
  return null;
}

/* ------------------------------ the solver ------------------------------ */

describe('selection solver', () => {
  const people = ['A', 'B', 'C', 'D', 'E', 'F'];
  const model = { kind: 'select', people, attrs: { job: ['x', 'x', 'y', 'y', 'z', 'z'] }, nouns: {}, size: 3, conditions: [] };

  it('counts teams with no conditions as nCk, both ways', () => {
    expect(solutions(model)).toHaveLength(choose(6, 3));
    expect(solutionsByCounting(model)).toHaveLength(20);
    expect(solutions({ ...model, size: null })).toHaveLength(64);
    expect(solutions({ ...model, size: { min: 2, max: 3 } })).toHaveLength(15 + 20);
  });

  it('reads every kind of condition the same way directly and through its rules', () => {
    const rng = createRng(11);
    const kinds = [
      () => ({ t: 'must', a: rng.int(0, 5) }),
      () => ({ t: 'not', a: rng.int(0, 5) }),
      () => ({ t: 'if', a: 0, b: 1, aIn: rng.chance(0.5), bIn: rng.chance(0.5) }),
      () => ({ t: 'apart', a: 2, b: 3 }),
      () => ({ t: 'together', a: 1, b: 4 }),
      () => ({ t: 'either', a: 0, b: 5 }),
      () => ({ t: 'oneOf', a: 3, b: 4 }),
      () => ({ t: 'atLeast', attr: 'job', value: 'x', k: rng.int(0, 2) }),
      () => ({ t: 'atMost', attr: 'job', value: 'y', k: rng.int(0, 2) }),
      () => ({ t: 'exactly', attr: 'job', value: 'z', k: rng.int(0, 2) })
    ];
    for (const team of solutions({ ...model, size: null })) {
      for (const make of kinds) {
        const c = make();
        expect(holdsByRules(model, team, c), JSON.stringify([team, c])).toBe(holds(model, team, c));
      }
    }
  });

  it('reads grouping conditions the same way directly and through their rules', () => {
    const g = { kind: 'group', people, attrs: { job: ['x', 'x', 'y', 'y', 'z', 'z'] }, nouns: {}, groups: [{ name: 'P', size: 2 }, { name: 'Q', size: 2 }, { name: 'R', size: 2 }], conditions: [] };
    const conds = [
      { t: 'in', a: 0, g: 1 },
      { t: 'notIn', a: 2, g: 0 },
      { t: 'same', a: 1, b: 4 },
      { t: 'diff', a: 3, b: 5 },
      { t: 'if', a: 0, g: 2, b: 1, h: 0 },
      { t: 'if', a: 2, g: 1, b: 3, h: 2, neg: true },
      { t: 'count', g: 'each', attr: 'job', value: 'x', op: '<=', k: 1 },
      { t: 'count', g: 1, attr: 'job', value: 'y', op: '>=', k: 1 },
      { t: 'count', g: 2, attr: 'job', value: 'z', op: '=', k: 0 }
    ];
    const all = solutions(g);
    expect(all).toHaveLength(90); // 6! / (2! 2! 2!)
    for (const at of all) for (const c of conds) expect(holdsByRules(g, at, c), JSON.stringify([at, c])).toBe(holds(g, at, c));
    for (let i = 0; i < conds.length; i++) {
      const m = { ...g, conditions: conds.slice(0, i + 1) };
      expect(sorted(solutions(m))).toEqual(sorted(solutionsByCounting(m)));
    }
  });

  it('finds the same teams both ways on random puzzles', () => {
    const rng = createRng(2024);
    let checked = 0;
    for (let trial = 0; trial < 300 && checked < 60; trial++) {
      const made = makeSelection(rng, { lo: 1, hi: 12 });
      if (!made) continue;
      checked++;
      expect(sorted(solutions(made.model))).toEqual(sorted(solutionsByCounting(made.model)));
    }
    expect(checked).toBe(60);
  });

  it('keeps a rule and its contrapositive equivalent, and not its converse', () => {
    const m = { kind: 'select', people: ['A', 'B'], attrs: {}, size: null, conditions: [] };
    const [rule] = rulesOf(m, { t: 'if', a: 0, b: 1 });
    expect(contrapositive(rule)).toEqual({ from: { a: 1, in: false }, to: { a: 0, in: false } });
    const asRule = (r) => ({ t: 'if', a: r.from.a, aIn: r.from.in, b: r.to.a, bIn: r.to.in });
    const allowed = (c) => solutions(m, [c]).map((t) => t.join());
    expect(allowed(asRule(contrapositive(rule)))).toEqual(allowed(asRule(rule)));
    expect(allowed({ t: 'if', a: 1, b: 0 })).not.toEqual(allowed(asRule(rule)));
  });

  it('words conditions in the standard phrasings', () => {
    const m = { kind: 'select', people: ['Anu', 'Bala'], attrs: { job: ['doctor', 'doctor'] }, nouns: { doctor: ['doctor', 'doctors'] }, size: null };
    expect(conditionText(m, { t: 'if', a: 0, b: 1, say: 'onlyIf' })).toBe('Anu can be chosen only if Bala is chosen.');
    expect(conditionText(m, { t: 'oneOf', a: 0, b: 1, say: 'unless' })).toBe('Anu must be chosen unless Bala is chosen.');
    expect(conditionText(m, { t: 'if', a: 0, aIn: false, b: 1, bIn: false })).toBe('If Anu is not chosen, Bala cannot be chosen.');
    expect(conditionText(m, { t: 'atMost', attr: 'job', value: 'doctor', k: 1 })).toBe('At most one doctor can be chosen.');
    expect(teamText(m, [1, 0])).toBe('Anu, Bala');
    expect(parseTeam(m, 'Bala, Anu')).toEqual([0, 1]);
  });
});

/* ------------------------------ hand-written questions ------------------------------ */

describe('hand-written selections-groupings questions', () => {
  const keyedText = (q) => q.options.find((o) => o.id === q.correctAnswer[0]).text;

  for (const set of sets) {
    it(`${set.id}: states the conditions the solver was given, and only the keyed answer is right`, () => {
      const q = questionRepository.getById(set.id);
      expect(q, set.id).toBeTruthy();
      const printed = set.printedModel || set.model;
      const conditionTexts = set.printed ?? printed.conditions.map((c) => conditionText(printed, c));
      const full = `${q.context || ''}\n${q.question}`;
      expect(inOrder(full, [...(set.intro || []), ...conditionTexts, ...(set.ask || [])]), `${set.id}: phrase missing or out of order`).toBeNull();
      if (set.given) expect(full).toContain(`"${conditionText(set.model, set.given)}"`);

      const sols = solutions(set.model, set.extra || []);
      expect(sorted(sols), `${set.id}: the two enumerations disagree`).toEqual(sorted(solutionsByCounting(set.model, set.extra || [])));
      if (set.count) {
        expect(q.type).toBe('numerical_input');
        expect(q.answer.value, set.id).toBe(sols.length);
        return;
      }
      expect(q.type).toBe('single_choice');
      const right = q.options.filter((o) => set.claim(o.text, { model: set.model, sols }));
      expect(right.map((o) => o.text), `${set.id}: options that are right`).toEqual([keyedText(q)]);
      if (set.noneBefore) {
        const before = solutions(set.printedModel);
        expect(q.options.filter((o) => set.claim(o.text, { model: set.printedModel, sols: before })), `${set.id}: an option was already possible`).toEqual([]);
      }
    });
  }

  it('checks every hand-written question of the topic, 21 or more across easy, medium and complex', () => {
    const qs = questionRepository.getByTopic(TOPIC);
    expect(qs.length).toBeGreaterThanOrEqual(21);
    const checked = new Set(sets.map((s) => s.id));
    expect(qs.map((q) => q.id).filter((id) => !checked.has(id))).toEqual([]);
    for (const d of ['easy', 'medium', 'complex']) expect(qs.filter((q) => q.difficulty === d).length, d).toBeGreaterThanOrEqual(5);
  });

  it('prints the three puzzles as question sets', () => {
    const qs = questionRepository.getByTopic(TOPIC);
    const contexts = new Map();
    for (const q of qs) if (q.context && q.context.length >= 120) contexts.set(q.context, (contexts.get(q.context) || 0) + 1);
    expect([...contexts.values()].filter((n) => n >= 4).sort()).toEqual([4, 5, 5]);
  });

  it('embeds the simulation first in the lesson', () => {
    const lesson = levelRepository.getById(`${TOPIC}-level-0`).lesson;
    expect(lesson.blocks.find((b) => b.type === 'simulation')?.simulationId).toBe('committee-picker');
  });
});

/* ------------------------------ generated questions ------------------------------ */

describe('generated selections-groupings questions', () => {
  const each = (id, seeds, fn) => {
    const template = getTemplate(id);
    let made = 0;
    for (let seed = 1; seed <= seeds; seed++) {
      const { question } = buildInstance(template, seed);
      if (!question) continue;
      made++;
      fn(question, question.parameters);
    }
    expect(made, id).toBeGreaterThan(seeds * 0.2);
  };
  const keyed = (q) => q.options.find((o) => o.id === q.correctAnswer[0]).text;

  it('registers the templates and the set', () => {
    expect(templatesForTopic(TOPIC).map((t) => t.id)).toEqual(
      expect.arrayContaining(['sg-gen-team', 'sg-gen-count', 'sg-gen-if', 'sg-gen-groups', 'set-sg-committee.team', 'set-sg-committee.count', 'set-sg-committee.if-chosen', 'set-sg-committee.forced'])
    );
    expect(QUESTION_SETS.map((s) => s.id)).toContain('set-sg-committee');
  });

  it('offer one valid team; every other option breaks exactly the condition named', () => {
    each('sg-gen-team', 60, (q, p) => {
      const valid = q.options.filter((o) => {
        const team = parseTeam(p.model, o.text);
        return solutionsByCounting(p.model).some((s) => s.join() === team.join());
      });
      expect(valid.map((o) => o.text)).toEqual([keyed(q)]);
      for (const w of p.wrong) expect(brokenBy(p.model, w.team)).toEqual([w.broken]);
      expect(q.context).toContain(conditionText(p.model, p.model.conditions[0]));
    });
  });

  it('count every valid team, and need every printed condition', () => {
    each('sg-gen-count', 60, (q, p) => {
      expect(q.answer.value).toBe(solutionsByCounting(p.model).length);
      for (let i = 0; i < p.model.conditions.length; i++) {
        expect(solutions({ ...p.model, conditions: p.model.conditions.filter((_, j) => j !== i) }).length).toBeGreaterThan(q.answer.value);
      }
    });
  });

  it('name the one person forced in by the given choice', () => {
    each('sg-gen-if', 60, (q, p) => {
      const sols = solutionsByCounting(p.model, [{ t: 'must', a: p.x }]);
      const forced = q.options.filter((o) => sols.every((s) => s.includes(p.model.people.indexOf(o.text))));
      expect(forced.map((o) => o.text)).toEqual([keyed(q)]);
    });
  });

  it('split six people one way only, and name the right partners', () => {
    each('sg-gen-groups', 40, (q, p) => {
      const sols = solutionsByCounting(p.model);
      expect(sols).toHaveLength(1);
      const mates = p.model.people.filter((_, i) => i !== p.x && sols[0][i] === sols[0][p.x]);
      expect(keyed(q)).toBe(`${mates[0]} and ${mates[1]}`);
    });
  });

  it('build whole committee sets that share one puzzle', () => {
    const set = QUESTION_SETS.find((s) => s.id === 'set-sg-committee');
    for (const seed of [1, 50, 999]) {
      const qs = buildSet(set, seed);
      expect(qs).toHaveLength(4);
      expect(new Set(qs.map((q) => q.context)).size).toBe(1);
      expect(new Set(qs.map((q) => q.setId)).size).toBe(1);
      const forced = qs[3];
      const p = forced.parameters;
      const sols = solutionsByCounting(p.model);
      const right = forced.options.filter((o) => sols.every((s) => s.includes(p.model.people.indexOf(o.text)) === (p.mode === 'always')));
      expect(right.map((o) => o.text)).toEqual([keyed(forced)]);
    }
  });
});

/* ------------------------------ simulation ------------------------------ */

describe('committee-picker simulation', () => {
  const sim = getSimulation('committee-picker');
  const KEYS = ['anu', 'bhanu', 'charu', 'dinesh', 'elan', 'fazil', 'gita'];

  it('marks a pick valid exactly when it is one of the solver’s teams, and counts them', () => {
    for (const list of ['first', 'second']) {
      let validPicks = 0;
      for (let mask = 0; mask < 128; mask++) {
        const values = { ...initialValues(sim), conditions: list, ...Object.fromEntries(KEYS.map((k, p) => [k, mask & (1 << p) ? 'in' : 'out'])) };
        const { result } = run(sim, values);
        if (result.numbers.valid) validPicks++;
        expect(result.plot.conditions.filter((c) => !c.ok).length).toBe(result.numbers.broken.length);
      }
      const { result } = run(sim, { ...initialValues(sim), conditions: list });
      expect(validPicks).toBe(result.numbers.total);
    }
  });

  it('starts from a committee that breaks two conditions, with 11 and 4 valid committees', () => {
    const start = run(sim, initialValues(sim)).result;
    expect(start.numbers.broken).toEqual([0, 1]);
    expect(start.numbers.total).toBe(11);
    expect(run(sim, { ...initialValues(sim), conditions: 'second' }).result.numbers.total).toBe(4);
  });
});
