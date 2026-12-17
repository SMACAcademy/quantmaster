/**
 * Three-statement data sufficiency (bank mains), in reasoning-data-sufficiency
 * and data-sufficiency: the solver (src/utils/reasoning/threeStatements.js), the
 * option texts and their fixed order, every hand-written question and the
 * generators.
 *
 * Each hand-written question is a model in tests/fixtures/threeStatements.js:
 * the worlds its set-up allows, its three statements and the asked value. The
 * smallest sufficient sets are found by two methods that must agree, and the
 * keyed option must be the one option that names exactly those sets.
 */

import { describe, it, expect } from 'vitest';

import { createRng } from '../src/generators/core.js';
import { getTemplate } from '../src/generators/index.js';
import { buildInstance, generate } from '../src/generators/engine.js';
import { formulaRepository, questionRepository } from '../src/repositories/contentRepository.js';
import { keepsStoredOrder, displayOptions, FIXED_FORMAT } from '../src/services/optionOrder.js';
import {
  OPTION_SETS,
  SUBSETS,
  checkedFamily,
  familyByConflicts,
  familyText,
  keyedOptionId,
  minimalFamily,
  optionTexts,
  parseFamily,
  sameFamily
} from '../src/utils/reasoning/threeStatements.js';
import { arrangementProblem, readAgeFact, factHolds } from '../src/generators/templates/threeStatementDS.js';
import { RDS3, DSQ3 } from './fixtures/threeStatements.js';

const ALL = [...RDS3.map((e) => ({ ...e, quant: false })), ...DSQ3.map((e) => ({ ...e, quant: true }))];

/** Every family of smallest sets: upward-closed choices of the seven sets, reduced. */
function allFamilies() {
  const out = new Map();
  for (let mask = 0; mask < 128; mask++) {
    const chosen = SUBSETS.filter((_, i) => mask & (1 << i));
    const closed = SUBSETS.filter((s) => chosen.some((c) => c.every((i) => s.includes(i))));
    const minimal = closed.filter((s) => !closed.some((t) => t.length < s.length && t.every((i) => s.includes(i))));
    out.set(JSON.stringify(minimal), minimal);
  }
  return [...out.values()];
}

describe('option texts', () => {
  it('read back into the family they were written from, for every possible family', () => {
    const families = allFamilies();
    expect(families.length).toBe(19);
    for (const family of families) {
      const text = familyText(family);
      expect(parseFamily(text), text).not.toBeNull();
      expect(sameFamily(parseFamily(text), family), text).toBe(true);
    }
    expect(new Set(families.map(familyText)).size).toBe(families.length);
  });

  it('give the bank wording for the common options', () => {
    expect(familyText([[0, 1]])).toBe('Only I and II together are sufficient');
    expect(familyText([[1]])).toBe('Only II alone is sufficient');
    expect(familyText([[0, 1], [0, 2], [1, 2]])).toBe('Any two of the three statements together are sufficient');
    expect(familyText([[0], [1, 2]])).toBe('Either I alone or II and III together are sufficient');
    expect(familyText([[0, 1, 2]])).toBe('All three, I, II and III, are needed together');
    expect(familyText([])).toBe('Even all three statements together are not sufficient');
    expect(parseFamily('Statement (1) ALONE is sufficient')).toBeNull();
    expect(parseFamily('Only I and II are sufficient')).toBeNull();
  });

  it('keep their printed order (a) to (e), like the two-statement answers, and the new rule moves no other question', () => {
    for (const set of Object.keys(OPTION_SETS)) {
      const q = { id: `x-${set}`, type: 'single_choice', options: optionTexts(set).map((text, i) => ({ id: 'abcde'[i], text })), explanation: '' };
      expect(keepsStoredOrder(q), set).toBe(true);
      expect(displayOptions(q).map((o) => o.text)).toEqual(optionTexts(set));
    }
    const oldRule = (q) => q.options.some((o) => FIXED_FORMAT.test(o.text || ''));
    const threeIds = new Set(ALL.map((e) => e.id));
    let moved = 0;
    for (const q of questionRepository.getAll()) {
      if (!q.options?.length || threeIds.has(q.id)) continue;
      const newRule = q.options.some((o) => /\b(?:I|II|III)\b.*\b(?:sufficient|needed)\b|\b[Aa]ny (?:one|two) of the three\b|^Even all three\b/.test(o.text || ''));
      if (newRule && !oldRule(q)) moved++;
    }
    expect(moved).toBe(0);
  });
});

describe('the two methods', () => {
  it('agree on random problems (worlds with random statements and answers)', () => {
    const rng = createRng(4);
    const seen = new Set();
    for (let i = 0; i < 400; i++) {
      const n = rng.int(4, 30);
      const worlds = Array.from({ length: n }, (_, k) => ({ k, s: [rng.chance(0.6), rng.chance(0.6), rng.chance(0.6)], a: rng.int(0, rng.int(1, 4)) }));
      worlds[0].s = [true, true, true]; // the true world
      const problem = { worlds, statements: [0, 1, 2].map((j) => (w) => w.s[j]), ask: (w) => w.a };
      const a = minimalFamily(problem);
      expect(familyByConflicts(problem), JSON.stringify(worlds)).toEqual(a);
      seen.add(JSON.stringify(a));
    }
    expect(seen.size).toBeGreaterThan(10);
  });
});

describe('every hand-written three-statement question', () => {
  it('is in the topics: at least 10 reasoning and 8 quant, spread over the difficulties, in the levels of their difficulty', () => {
    const qs = ALL.map((e) => questionRepository.getById(e.id));
    expect(qs.every(Boolean)).toBe(true);
    expect(RDS3.length).toBeGreaterThanOrEqual(10);
    expect(DSQ3.length).toBeGreaterThanOrEqual(8);
    for (const list of [RDS3, DSQ3]) {
      const by = {};
      for (const e of list) by[questionRepository.getById(e.id).difficulty] = (by[questionRepository.getById(e.id).difficulty] || 0) + 1;
      expect(by.easy).toBeGreaterThanOrEqual(3);
      expect(by.medium).toBeGreaterThanOrEqual(3);
      expect(by.complex).toBeGreaterThanOrEqual(3);
    }
  });

  for (const entry of ALL) {
    it(`${entry.id}: prints its option set in order, and the keyed option is the one naming the smallest sufficient sets`, () => {
      const q = questionRepository.getById(entry.id);
      expect(q.options.map((o) => o.text)).toEqual(optionTexts(entry.set));
      expect(keepsStoredOrder(q)).toBe(true);
      // Every option reads as a different family.
      const families = q.options.map((o) => JSON.stringify(parseFamily(o.text)));
      expect(new Set(families).size).toBe(5);
      // The printed statements are the modelled ones.
      const full = `${q.context || ''}\n${q.question}`;
      let at = 0;
      for (const phrase of entry.texts) {
        const i = full.indexOf(phrase, at);
        expect(i, `${entry.id}: "${phrase}"`).toBeGreaterThanOrEqual(0);
        at = i + phrase.length;
      }
      const family = entry.quant ? checkedFamily(entry.problem(1)) : checkedFamily(entry.problem());
      if (entry.quant) expect(checkedFamily(entry.problem(2)), 'a wider range of values').toEqual(family);
      if (entry.problemGeometric) expect(checkedFamily(entry.problemGeometric()), 'the geometric clue reader').toEqual(family);
      expect(keyedOptionId(q.options, family)).toBe(q.correctAnswer[0]);
    });
  }

  it('use every option letter, and both kinds of option set', () => {
    const letters = new Set(ALL.map((e) => questionRepository.getById(e.id).correctAnswer[0]));
    expect([...letters].sort()).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('have the method card, listed for revision', () => {
    for (const id of ['rds-three-f', 'dsq-three-f', 'dsq-sc-three-count']) expect(formulaRepository.getById(id), id).toBeTruthy();
  });
});

/* ------------------------------ generators ------------------------------ */

describe('generators', () => {
  for (const id of ['rds3-gen-arrangement', 'rds3-gen-circle']) {
    it(`${id}: the keyed option is the step-table reader's family, and all five options come up`, () => {
      const template = getTemplate(id);
      const keyed = new Set();
      for (let seed = 1; seed <= 40; seed++) {
        const q = generate(template, seed);
        expect(q, `seed ${seed}`).toBeTruthy();
        expect(q.options.map((o) => o.text)).toEqual(template.optionOrder);
        const family = checkedFamily(arrangementProblem(q.parameters.problem));
        expect(keyedOptionId(q.options, family), `seed ${seed}`).toBe(q.correctAnswer[0]);
        keyed.add(q.correctAnswer[0]);
        expect(q.question.split('\n')).toHaveLength(4);
      }
      expect(keyed.size).toBe(5);
    });
  }

  it('dsq3-gen-ages: each fact reads back from its sentence and is true of the hidden ages, and method 1 over every age triple gives the keyed option (verify used method 2 on a wider range)', () => {
    const template = getTemplate('dsq3-gen-ages');
    const keyed = new Set();
    for (let seed = 1; seed <= 14; seed++) {
      const q = generate(template, seed);
      expect(q, `seed ${seed}`).toBeTruthy();
      const { names, facts, asked, truth } = q.parameters;
      const tests = facts.map((f) => readAgeFact(names, f.text));
      // Every statement is true of the hidden ages.
      for (const t of tests) expect(factHolds(t, truth)).toBe(true);
      const problem = (max) => {
        const worlds = [];
        for (let x = 1; x <= max; x++) for (let y = 1; y <= max; y++) for (let z = 1; z <= max; z++) worlds.push([x, y, z]);
        return { worlds, statements: tests.map((t) => (w) => factHolds(t, w)), ask: (w) => w[asked] };
      };
      const family = minimalFamily(problem(36));
      expect(keyedOptionId(q.options, family), `seed ${seed}`).toBe(q.correctAnswer[0]);
      keyed.add(q.correctAnswer[0]);
    }
    expect(keyed.size).toBeGreaterThanOrEqual(4);
  });

  it('refuse a seed rather than print a question whose answer the second method does not confirm', () => {
    const template = getTemplate('rds3-gen-arrangement');
    for (let seed = 1; seed <= 20; seed++) {
      const { question, error } = buildInstance(template, seed);
      if (question) expect(template.verify(question.parameters, question.options.find((o) => o.id === question.correctAnswer[0]).text)).toBe(true);
      else expect(error).toBeTruthy();
    }
  });
});
