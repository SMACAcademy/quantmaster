/**
 * New-pattern coding (coding-decoding): sentence codes with "Cannot be
 * determined", conditional letter tables and word rules
 * (src/utils/reasoning/newPatternCoding.js), every hand-written question
 * (tests/fixtures/newPatternCoding.js), the generators and the generated set.
 */

import { describe, it, expect } from 'vitest';

import { createRng } from '../src/generators/core.js';
import { getTemplate, QUESTION_SETS } from '../src/generators/index.js';
import { generate } from '../src/generators/engine.js';
import { buildSet } from '../src/generators/sets.js';
import { questionRepository, formulaRepository } from '../src/repositories/contentRepository.js';
import { markAuthoredSets } from '../src/utils/questionSets.js';
import { solveSentences } from '../src/utils/reasoning/coding.js';
import {
  CONDITION_KINDS,
  codesByElimination,
  conditionFor,
  conditionalCode,
  conditionalCodeByEnds,
  possibleCodes,
  rulesFitting,
  wordRuleCode,
  wordRuleFamily
} from '../src/utils/reasoning/newPatternCoding.js';
import { CONDITIONS, NEW_CODING, SET_IDS, TABLE } from './fixtures/newPatternCoding.js';

const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

describe('sentence codes', () => {
  it('settle a word exactly when every assignment agrees, and elimination finds the same codes', () => {
    const rng = createRng(12);
    let open = 0;
    let settled = 0;
    for (let i = 0; i < 300; i++) {
      const words = ['a', 'b', 'c', 'd', 'e', 'f'];
      const codeOf = Object.fromEntries(words.map((w, k) => [w, `c${k}`]));
      const sentences = Array.from({ length: rng.int(2, 4) }, () => {
        const ws = rng.shuffle(words).slice(0, rng.int(2, 4));
        return { words: ws, codes: rng.shuffle(ws.map((w) => codeOf[w])) };
      });
      if (new Set(sentences.flatMap((s) => s.words)).size !== words.length) continue;
      for (const w of words) {
        const codes = possibleCodes(sentences, w);
        expect(codes).toContain(codeOf[w]);
        // Elimination never wrongly settles a word, and agrees whenever it settles one.
        const elim = codesByElimination(sentences, w);
        for (const c of codes) expect(elim).toContain(c);
        if (elim.length === 1) expect(codes).toEqual(elim);
        if (codes.length === 1) settled++;
        else open++;
      }
    }
    expect(settled).toBeGreaterThan(100);
    expect(open).toBeGreaterThan(100);
  });

  it('calls two words that always appear together inseparable', () => {
    const sentences = [
      { words: ['red', 'rose', 'pick'], codes: ['la', 'ke', 'mi'] },
      { words: ['red', 'rose', 'is'], codes: ['ke', 'fu', 'la'] }
    ];
    expect(possibleCodes(sentences, 'red')).toEqual(['ke', 'la']);
    expect(possibleCodes(sentences, 'pick')).toEqual(['mi']);
  });
});

describe('conditional coding', () => {
  it('has conditions that never overlap: the end letters fix at most one', () => {
    const all = Object.keys(CONDITION_KINDS).map((when) => ({ when, action: { t: 'swap' } }));
    for (const a of ALPHA) for (const b of ALPHA) expect(() => conditionFor(`${a}X${b}`, all)).not.toThrow();
  });

  it('codes the same by condition kind and from the end letters directly, on random tables and groups', () => {
    const rng = createRng(31);
    const actions = [{ t: 'swap' }, { t: 'both', sym: '©' }, { t: 'ends', syms: ['£', '¥'] }, { t: 'lastAsFirst' }];
    for (let i = 0; i < 500; i++) {
      const letters = rng.shuffle([...ALPHA]).slice(0, 10);
      const table = Object.fromEntries(letters.map((l, k) => [l, '0123456789'[k]]));
      const conditions = rng.shuffle(Object.keys(CONDITION_KINDS)).slice(0, rng.int(1, 4)).map((when) => ({ when, action: rng.pick(actions) }));
      const group = rng.shuffle(letters).slice(0, rng.int(3, 6)).join('');
      expect(conditionalCodeByEnds(group, table, conditions)).toBe(conditionalCode(group, table, conditions));
    }
  });

  it('works the textbook cases', () => {
    expect(conditionalCode('ADMKT', TABLE, CONDITIONS)).toBe('439@7');
    expect(conditionalCode('GTEPR', TABLE, CONDITIONS)).toBe('©4%2©');
    expect(conditionalCode('BMOKA', TABLE, CONDITIONS)).toBe('#9&@#');
    expect(conditionalCode('URGDE', TABLE, CONDITIONS)).toBe('*$53%');
  });
});

describe('word rules', () => {
  it('code the textbook example and find the one rule behind enough examples', () => {
    expect(wordRuleCode('plan', { first: 1, count: 'length', last: -1, order: 'fcl' })).toBe('q4m');
    expect(wordRuleFamily()).toHaveLength(8 * 8 * 3 * 3);
    expect(rulesFitting([{ words: ['plan'], codes: ['q4m'] }, { words: ['desk'], codes: ['e4j'] }])).toEqual([{ first: 1, count: 'length', last: -1, order: 'fcl' }]);
    // One short example fits several rules ('n' − 1 and the opposite of 'n' are both 'm').
    expect(rulesFitting([{ words: ['plan'], codes: ['q4m'] }]).length).toBeGreaterThan(1);
  });

  it('match a sentence whose codes are jumbled', () => {
    const rule = { first: -1, count: 'length', last: 1, order: 'lcf' };
    const words = ['bright', 'future', 'ahead'];
    const sentence = { words, codes: [...words.map((w) => wordRuleCode(w, rule))].reverse() };
    expect(rulesFitting([sentence]).some((r) => JSON.stringify(r) === JSON.stringify(rule))).toBe(true);
  });
});

/* ------------------------------ hand-written ------------------------------ */

describe('every hand-written new-pattern question', () => {
  it('is there: at least 10, across the difficulties, in the levels of their difficulty', () => {
    const qs = NEW_CODING.map((e) => questionRepository.getById(e.id));
    expect(qs.every(Boolean)).toBe(true);
    expect(qs.length).toBeGreaterThanOrEqual(10);
    const by = {};
    for (const q of qs) by[q.difficulty] = (by[q.difficulty] || 0) + 1;
    expect(Object.keys(by).sort()).toEqual(['complex', 'easy', 'medium']);
    for (const q of qs) expect(q.levelId).toBe(`coding-decoding-level-${{ easy: 2, medium: 3, complex: 4 }[q.difficulty]}`);
  });

  for (const entry of NEW_CODING) {
    it(`${entry.id}: exactly one option is right, and it is the keyed one`, () => {
      const q = questionRepository.getById(entry.id);
      if (entry.options) expect(q.options.map((o) => o.text)).toEqual(entry.options);
      const right = q.options.filter((o) => entry.fits(o.text));
      expect(right.map((o) => o.id), entry.id).toEqual(q.correctAnswer);
      expect(right[0].text).toBe(entry.answer());
      expect(new Set(q.options.map((o) => o.text)).size).toBe(q.options.length);
    });
  }

  it('says "Cannot be determined" only where two words truly cannot be separated', () => {
    for (const entry of NEW_CODING) {
      const q = questionRepository.getById(entry.id);
      const cbd = q.options.find((o) => o.text === 'Cannot be determined');
      if (!cbd) continue;
      const keyed = q.correctAnswer[0] === cbd.id;
      // The keyed CBD question is the red/rose one; elsewhere the code is settled.
      expect(keyed).toBe(entry.id === 'coding-decoding-q-024');
    }
  });

  it('prints the conditional table as five questions on one stimulus (an authored set)', () => {
    const qs = SET_IDS.map((id) => ({ ...questionRepository.getById(id) }));
    markAuthoredSets(qs);
    expect(new Set(qs.map((q) => q.setId)).size).toBe(1);
    expect(qs[0].setId).toBeTruthy();
    const [headers, row] = [qs[0].table.headers, qs[0].table.rows[0]];
    expect(Object.fromEntries(headers.slice(1).map((l, i) => [l, row[i + 1]]))).toEqual(TABLE);
  });

  it('has the new cards', () => {
    for (const id of ['cd-sentence-compare-f', 'cd-conditional-f', 'cd-word-rule-f']) expect(formulaRepository.getById(id), id).toBeTruthy();
  });
});

/* ------------------------------ generators ------------------------------ */

describe('generators', () => {
  it('cd-gen-sentence-new: the keyed code is the only one every assignment allows, and "Cannot be determined" (printed last) is keyed only when it should be', () => {
    const template = getTemplate('cd-gen-sentence-new');
    let open = 0;
    for (let seed = 1; seed <= 80; seed++) {
      const q = generate(template, seed);
      expect(q, `seed ${seed}`).toBeTruthy();
      const { sentences, word } = q.parameters;
      const codes = [...new Set(solveSentences(sentences).map((m) => m.get(word)))];
      const keyed = q.options.find((o) => o.id === q.correctAnswer[0]).text;
      if (codes.length === 1) expect(keyed).toBe(`‘${codes[0]}’`);
      else {
        expect(keyed).toBe('Cannot be determined');
        open++;
      }
      const cbd = q.options.findIndex((o) => o.text === 'Cannot be determined');
      if (cbd >= 0) expect(cbd).toBe(q.options.length - 1);
      expect(q.options).toHaveLength(5);
    }
    expect(open).toBeGreaterThan(5);
  });

  it('cd-gen-conditional: one option is the code, and every condition (and none) comes up', () => {
    const template = getTemplate('cd-gen-conditional');
    const kinds = new Set();
    for (let seed = 1; seed <= 80; seed++) {
      const q = generate(template, seed);
      const { group, table, conditions } = q.parameters;
      const right = conditionalCodeByEnds(group, table, conditions);
      expect(q.options.filter((o) => o.text === right).map((o) => o.id)).toEqual(q.correctAnswer);
      kinds.add(conditionFor(group, conditions)?.when || 'none');
      expect(q.table.rows[0].slice(1)).toEqual(q.table.headers.slice(1).map((l) => table[l]));
    }
    expect(kinds.size).toBe(5);
  });

  it('set-cd-conditional: five questions on one table, the last a decoding with exactly one matching group', () => {
    const set = QUESTION_SETS.find((s) => s.id === 'set-cd-conditional');
    expect(set.parts).toHaveLength(5);
    for (const seed of [1, 7, 23, 99]) {
      const qs = buildSet(set, seed);
      expect(qs).toHaveLength(5);
      expect(new Set(qs.map((q) => JSON.stringify(q.table))).size).toBe(1);
      expect(new Set(qs.map((q) => q.setId)).size).toBe(1);
      const decode = qs[4];
      const { table, conditions, code } = decode.parameters;
      const matching = decode.options.filter((o) => o.text !== 'None of these' && conditionalCode(o.text, table, conditions) === code);
      expect(matching.map((o) => o.id)).toEqual(decode.correctAnswer);
      expect(decode.options.at(-1).text).toBe('None of these');
    }
  });
});
