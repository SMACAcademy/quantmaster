/**
 * Word formation, alphabet test and digit arrangement
 * (utils/reasoning/alphaDigits.js), its hand-written questions, its generators
 * and its simulation.
 *
 *   - Every question type has two methods in the util; they are held to each
 *     other over whole word lists and every 3-digit number.
 *   - Every hand-written question is re-solved from its data
 *     (tests/fixtures/wordAlphabetDigits.js): exactly one option is right, and
 *     it is the keyed one.
 *   - Generated questions: exactly one option passes an independent re-solve,
 *     and it is the keyed one.
 *   - The arrangement-lab simulation agrees with the util.
 */

import { describe, it, expect } from 'vitest';

import { createRng } from '../src/generators/core.js';
import { getTemplate, templatesForTopic, QUESTION_SETS } from '../src/generators/index.js';
import { buildInstance } from '../src/generators/engine.js';
import { buildSet } from '../src/generators/sets.js';
import { getSimulation } from '../src/simulations/index.js';
import { initialValues, run } from '../src/simulations/core.js';
import { questionRepository, levelRepository } from '../src/repositories/contentRepository.js';
import { getPattern } from '../src/mock/patterns.js';
import {
  ALPHABET,
  COMMON_WORDS,
  DICTIONARY_GROUPS,
  DIGIT_OPS,
  PAIR_WORDS,
  SHORT_WORDS,
  SOURCE_WORDS,
  applyOp,
  applyOpByValue,
  canForm,
  canFormByStriking,
  dictionaryOrder,
  dictionaryOrderByRank,
  extremeIndex,
  letter,
  letterPairs,
  letterPairsByWalk,
  pos,
  rankDesc,
  relative,
  relativeByWalk,
  samePlaces,
  shiftLetters,
  sortLetters,
  sortLettersByCount
} from '../src/utils/reasoning/alphaDigits.js';
import { letterPairsByCounting } from '../src/utils/reasoning/series.js';
import { DIGIT_SETS, LAB_OPS, LAB_WORDS } from '../src/simulations/alphaDigits.js';
import { specs } from './fixtures/wordAlphabetDigits.js';

const TOPIC = 'word-alphabet-digits';
const keyed = (q) => q.options.find((o) => o.id === q.correctAnswer[0]).text;
const ALL_WORDS = [...new Set([...SOURCE_WORDS, ...COMMON_WORDS, ...PAIR_WORDS, ...SHORT_WORDS, ...DICTIONARY_GROUPS.flat()])];

/* ------------------------------ the util ------------------------------ */

describe('alphabet, word and digit util', () => {
  it('keeps clean word lists: capitals only, no repeats', () => {
    for (const list of [SOURCE_WORDS, COMMON_WORDS, PAIR_WORDS, SHORT_WORDS, ...DICTIONARY_GROUPS]) {
      expect(new Set(list).size).toBe(list.length);
      for (const w of list) expect(w).toMatch(/^[A-Z]+$/);
    }
  });

  it('finds the same letter by arithmetic and by walking the alphabet', () => {
    for (let k = 1; k <= 26; k++)
      for (let m = 0; m <= 26; m++)
        for (const end of ['left', 'right']) for (const dir of ['left', 'right']) expect(relative({ k, end, m, dir })).toBe(relativeByWalk({ k, end, m, dir }));
    expect(relative({ k: 11, end: 'left', m: 8, dir: 'right' })).toBe('S');
    expect(relative({ k: 9, end: 'right', m: 6, dir: 'left' })).toBe('L');
  });

  it('orders words the same way by comparison and by rank', () => {
    const rng = createRng(5);
    for (const group of DICTIONARY_GROUPS) {
      for (let t = 0; t < 20; t++) {
        const words = rng.shuffle(group).slice(0, rng.int(3, group.length));
        expect(dictionaryOrderByRank(words)).toEqual(dictionaryOrder(words));
      }
    }
    expect(dictionaryOrder(['CARE', 'CAR', 'CARD'])).toEqual(['CAR', 'CARD', 'CARE']);
  });

  it('counts letter pairs in both directions, the same three ways', () => {
    for (const w of ALL_WORDS) {
      const both = letterPairs(w);
      expect(letterPairsByWalk(w), w).toBe(both.length);
      expect(letterPairsByCounting(w), w).toBe(both.length);
      for (const dir of ['forward', 'backward']) expect(letterPairsByWalk(w, dir), `${w} ${dir}`).toBe(both.filter((p) => p.dir === dir).length);
    }
    // The convention: neighbours count, and so do backward pairs.
    expect(letterPairs('ST').length).toBe(1);
    expect(letterPairs('TS').length).toBe(1);
    expect(letterPairs('DXB').map((p) => p.dir)).toEqual(['backward']);
    expect(letterPairs('STUDENT').map((p) => p.pair)).toEqual(['ST', 'SU', 'SN', 'TU', 'DE']);
  });

  it('sorts letters and forms words the same two ways', () => {
    for (const w of ALL_WORDS) expect(sortLettersByCount(w)).toBe(sortLetters(w));
    for (const src of SOURCE_WORDS) for (const w of COMMON_WORDS) expect(canFormByStriking(src, w), `${w} from ${src}`).toBe(canForm(src, w));
    expect(canForm('EDUCATION', 'NATION')).toBe(false);
    expect(canForm('EDUCATION', 'AUCTION')).toBe(true);
  });

  it('applies every digit operation the same way to strings and by place value', () => {
    const all = [];
    for (let n = 100; n <= 999; n++) all.push(String(n));
    for (const op of Object.keys(DIGIT_OPS)) {
      const bySurgery = applyOp(all, op).map((s) => (s === null ? null : Number(s)));
      expect(applyOpByValue(all, op), op).toEqual(bySurgery);
    }
    expect(applyOp(['592'], 'oddPlus')).toEqual([null]);
  });

  it('marks no extreme on a tie', () => {
    expect(extremeIndex(['123', '321', '321'], 'max')).toBeNull();
    expect(extremeIndex(['123', '321', '213'], 'min')).toBe(0);
  });
});

/* ------------------------------ hand-written questions ------------------------------ */

describe('hand-written word-alphabet-digits questions', () => {
  for (const spec of specs) {
    it(`${spec.id}: prints its data, and only the keyed option is right`, () => {
      const q = questionRepository.getById(spec.id);
      expect(q, spec.id).toBeTruthy();
      const full = `${q.context || ''}\n${q.question}`;
      for (const phrase of spec.phrases) expect(full, spec.id).toContain(phrase);
      const right = q.options.filter((o) => spec.right(o.text));
      expect(right.map((o) => o.text), spec.id).toEqual([keyed(q)]);
    });
  }

  it('checks every question of the topic: 7 easy, 7 medium, 7 complex, each letter keyed 3 times or more', () => {
    const qs = questionRepository.getByTopic(TOPIC);
    expect(qs.length).toBeGreaterThanOrEqual(21);
    expect(qs.map((q) => q.id).sort()).toEqual(specs.map((s) => s.id).sort());
    for (const d of ['easy', 'medium', 'complex']) expect(qs.filter((q) => q.difficulty === d).length, d).toBe(7);
    for (const l of ['a', 'b', 'c', 'd']) expect(qs.filter((q) => q.correctAnswer[0] === l).length, l).toBeGreaterThanOrEqual(3);
    for (const q of qs) expect(q.fixedOptionOrder, q.id).toBeUndefined();
  });

  it('prints a five-number set and a five-word set', () => {
    const qs = questionRepository.getByTopic(TOPIC);
    const contexts = new Map();
    for (const q of qs) if (q.context && q.context.length >= 120) contexts.set(q.context, (contexts.get(q.context) || 0) + 1);
    expect([...contexts.values()].sort()).toEqual([4, 5]);
  });

  it('teaches the letter-pair convention and embeds the simulation first', () => {
    const blocks = levelRepository.getById(`${TOPIC}-level-0`).lesson.blocks;
    expect(blocks[0]).toEqual({ type: 'simulation', simulationId: 'arrangement-lab' });
    const text = blocks.map((b) => b.body || '').join(' ');
    expect(text).toMatch(/both directions count/);
    expect(text).toMatch(/Neighbouring letters count/);
  });

  it('joins the reasoning sections of bank prelims, SSC CHSL and RRB NTPC', () => {
    const has = (pattern, label) => getPattern(pattern).blueprint.find((s) => s.label === label).topics.includes(TOPIC);
    expect(has('bank-prelims-reasoning', 'Coding, ranking and series')).toBe(true);
    expect(has('ssc-chsl-reasoning', 'Series, analogy and classification')).toBe(true);
    expect(has('rrb-ntpc-reasoning', 'Series, analogy and coding')).toBe(true);
  });
});

/* ------------------------------ generated questions ------------------------------ */

/** Independent re-solves: is this option text the right answer for these params? */
const RESOLVE = {
  'wad-gen-alphabet': (t, p) => t === relativeByWalk(p),
  'wad-gen-dictionary': (t, p) => t === dictionaryOrderByRank(p.words)[p.end === 'left' ? p.k - 1 : 5 - p.k],
  'wad-gen-pairs': (t, p) => Number(t) === letterPairsByWalk(p.word),
  'wad-gen-sorted': (t, p) => {
    const s = sortLettersByCount(p.word);
    return p.mode === 'same' ? Number(t) === [...p.word].filter((ch, i) => s[i] === ch).length : t === (p.end === 'left' ? s[p.n - 1] : s[s.length - p.n]);
  },
  'wad-gen-formation': (t, p) => canFormByStriking(p.source, t) === (p.mode === 'can'),
  'wad-gen-wordset': (t, p) => {
    const change = { sorted: sortLettersByCount, next: (w) => shiftLetters(w, 1), prev: (w) => shiftLetters(w, -1), swap: (w) => w.at(-1) + w.slice(1, -1) + w[0] }[p.op];
    const changed = p.words.map(change);
    if (p.ask === 'unchanged') return Number(t) === changed.filter((w, i) => w === p.words[i]).length;
    if (p.ask === 'vowel') return Number(t) === changed.filter((w) => /[AEIOU]/.test(w)).length;
    const order = dictionaryOrderByRank(changed);
    return t === p.words[changed.indexOf(p.which === 'first' ? order[0] : order[4])];
  },
  'set-wad-digits.after': (t, p) => {
    const vals = applyOpByValue(p.numbers, p.op);
    return t === p.numbers[vals.indexOf(p.top ? Math.max(...vals) : Math.min(...vals))];
  },
  'set-wad-digits.rank': (t, p) => {
    const vals = applyOpByValue(p.numbers, p.op);
    const sorted = [...vals].sort((a, b) => (p.top ? b - a : a - b));
    return t === p.numbers[vals.indexOf(sorted[p.k - 1])];
  },
  'set-wad-digits.second-digit': (t, p) => {
    const vals = p.op === 'none' ? p.numbers.map(Number) : applyOpByValue(p.numbers, p.op);
    const tens = (v) => Math.floor(v / 10) % 10;
    return Number(t) === Math.abs(tens(Math.max(...vals)) - tens(Math.min(...vals)));
  },
  'set-wad-digits.parity': (t, p) => Number(t) === applyOpByValue(p.numbers, p.op).filter((v) => v % 2 === (p.parity === 'odd' ? 1 : 0)).length,
  'set-wad-digits.digit-sum': (t, p) => {
    const vals = applyOpByValue(p.numbers, p.op);
    const v = p.top ? Math.max(...vals) : Math.min(...vals);
    return Number(t) === [...String(v)].reduce((a, d) => a + Number(d), 0);
  }
};

describe('generated word-alphabet-digits questions', () => {
  it('registers the templates and the digit set', () => {
    expect(templatesForTopic(TOPIC).map((t) => t.id).sort()).toEqual(Object.keys(RESOLVE).sort());
    expect(QUESTION_SETS.map((s) => s.id)).toContain('set-wad-digits');
  });

  for (const id of Object.keys(RESOLVE)) {
    it(`${id}: exactly one option survives an independent re-solve, and it is keyed`, () => {
      const template = getTemplate(id);
      let made = 0;
      for (let seed = 1; seed <= 150; seed++) {
        const { question } = buildInstance(template, seed);
        if (!question) continue;
        made++;
        const right = question.options.filter((o) => RESOLVE[id](o.text, question.parameters));
        expect(right.map((o) => o.text), `${id} seed ${seed}`).toEqual([keyed(question)]);
      }
      expect(made, id).toBeGreaterThan(40);
    });
  }

  it('never lets a digit question rest on a tie', () => {
    for (let seed = 1; seed <= 150; seed++) {
      for (const key of ['after', 'rank', 'digit-sum']) {
        const { question } = buildInstance(getTemplate(`set-wad-digits.${key}`), seed);
        if (!question) continue;
        const vals = applyOpByValue(question.parameters.numbers, question.parameters.op);
        expect(new Set(vals).size).toBe(5);
      }
    }
  });

  it('builds whole digit sets: five questions on one set of numbers', () => {
    const set = QUESTION_SETS.find((s) => s.id === 'set-wad-digits');
    for (const seed of [1, 77, 4242]) {
      const qs = buildSet(set, seed);
      expect(qs).toHaveLength(5);
      expect(new Set(qs.map((q) => q.context)).size).toBe(1);
      expect(new Set(qs.map((q) => q.setId)).size).toBe(1);
      expect(qs[0].context.length).toBeGreaterThanOrEqual(120);
    }
  });
});

/* ------------------------------ simulation ------------------------------ */

describe('arrangement-lab simulation', () => {
  const sim = getSimulation('arrangement-lab');
  const at = (values) => run(sim, { ...initialValues(sim), ...values }).result;

  it('has five different 3-digit numbers after every operation, so highest and lowest are never tied', () => {
    for (const set of Object.keys(DIGIT_SETS)) {
      for (const op of LAB_OPS) {
        const r = at({ mode: 'digits', set, op });
        const vals = applyOpByValue(DIGIT_SETS[set], op);
        expect(vals.every((v) => v !== null && v >= 100), `${set} ${op}`).toBe(true);
        expect(new Set(vals).size).toBe(5);
        expect(r.numbers.highest).toBe(vals.indexOf(Math.max(...vals)));
        expect(r.numbers.lowest).toBe(vals.indexOf(Math.min(...vals)));
        expect(r.plot.rows.filter((row) => row.mark === 'high')).toHaveLength(1);
        expect(r.plot.rows.map((row) => row.rank).sort()).toEqual([1, 2, 3, 4, 5]);
        expect(rankDesc(r.numbers.next)[0]).toBe(r.numbers.highest);
      }
    }
  });

  it('keeps the order when 1 is added to every first digit', () => {
    for (const set of Object.keys(DIGIT_SETS)) {
      const r = at({ mode: 'digits', set, op: 'addFirst' });
      expect(r.numbers.highest).toBe(r.numbers.highestBefore);
      expect(r.numbers.lowest).toBe(r.numbers.lowestBefore);
    }
  });

  it('draws every letter pair, and counts the chosen direction', () => {
    for (const word of LAB_WORDS) {
      for (const direction of ['both', 'forward', 'backward']) {
        const r = at({ mode: 'letters', word, direction });
        expect(r.plot.pairs).toHaveLength(letterPairsByWalk(word));
        expect(r.numbers.counted).toBe(letterPairsByWalk(word, direction));
        expect(r.plot.pairs.filter((p) => p.counted)).toHaveLength(r.numbers.counted);
      }
    }
    expect(at({ mode: 'letters', word: 'MORNING' }).numbers).toMatchObject({ both: 3, forward: 0 });
  });

  it('marks positions as A = 1 ... Z = 26', () => {
    expect([...ALPHABET].map(pos)).toEqual(Array.from({ length: 26 }, (_, i) => i + 1));
    expect(letter(27 - pos('R'))).toBe('I');
    expect(samePlaces('BEST', sortLetters('BEST'))).toBe(4);
  });
});
