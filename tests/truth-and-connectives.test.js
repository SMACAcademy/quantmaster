/**
 * Truth-tellers, liars and logical connectives (utils/reasoning/truthLogic.js),
 * its hand-written questions, its generators and its simulation.
 *
 *   - The propositional core: truth tables, entailment, equivalence, and the
 *     English templates (unless = if not; either-or read both ways).
 *   - Puzzles are solved two independent ways, by reading every claim in every
 *     world and by the truth table of the whole puzzle as one formula; the two
 *     are held to each other on hundreds of random puzzles.
 *   - Every hand-written question is re-solved from its structured form
 *     (tests/fixtures/truthConnectives.js): the printed text must state the
 *     statements word for word, exactly one world may fit (for puzzles), and
 *     exactly one option may be right, the keyed one, with every wrong option
 *     wrong under every reading.
 *   - Generated questions are re-solved the same way.
 *   - The truth-explorer simulation agrees with the solver.
 */

import { describe, it, expect } from 'vitest';

import { createRng } from '../src/generators/core.js';
import { getTemplate, templatesForTopic } from '../src/generators/index.js';
import { buildInstance } from '../src/generators/engine.js';
import { getSimulation } from '../src/simulations/index.js';
import { initialValues, run } from '../src/simulations/core.js';
import { questionRepository, levelRepository } from '../src/repositories/contentRepository.js';
import {
  AND,
  IMP,
  NOT,
  OR,
  V,
  allWorlds,
  claimHolds,
  claimText,
  consistent,
  consistentWorlds,
  entailsFormula,
  equivalentFormula,
  fitsType,
  follows,
  groupText,
  ofType,
  pairFollows,
  readings,
  relatives,
  ruleText,
  sameMeaning,
  statementLine,
  statementText,
  worldKey,
  worldsByFormula
} from '../src/utils/reasoning/truthLogic.js';
import { makeCulprit, makeThree } from '../src/generators/templates/truthConnectives.js';
import { questions as FIXTURE } from './fixtures/truthConnectives.js';

const TOPIC = 'truth-and-connectives';
const keys = (ws) => ws.map(worldKey).sort();
const lit = (atom, neg = false) => ({ atom, neg });

/* ------------------------------ the logic ------------------------------ */

describe('propositional core', () => {
  const P = V('P');
  const Q = V('Q');

  it('decides entailment and equivalence by truth table', () => {
    expect(entailsFormula([IMP(P, Q), P], Q)).toBe(true); // modus ponens
    expect(entailsFormula([IMP(P, Q), NOT(Q)], NOT(P))).toBe(true); // modus tollens
    expect(entailsFormula([IMP(P, Q), Q], P)).toBe(false); // affirming the consequent
    expect(entailsFormula([IMP(P, Q), NOT(P)], NOT(Q))).toBe(false); // denying the antecedent
    expect(equivalentFormula(IMP(P, Q), IMP(NOT(Q), NOT(P)))).toBe(true);
    expect(equivalentFormula(IMP(P, Q), IMP(Q, P))).toBe(false);
    expect(equivalentFormula(NOT(OR(P, Q)), AND(NOT(P), NOT(Q)))).toBe(true); // De Morgan
  });

  it('keeps a conditional and its contrapositive equivalent, and not its converse or inverse', () => {
    const r = relatives(lit('P'), lit('Q'));
    expect(sameMeaning(r.statement, r.contrapositive)).toBe('yes');
    expect(sameMeaning(r.statement, r.converse)).toBe('no');
    expect(sameMeaning(r.statement, r.inverse)).toBe('no');
    expect(sameMeaning(r.converse, r.inverse)).toBe('yes');
  });

  it('reads "unless" as "if not", and "either … or" both ways', () => {
    const unless = { form: 'unless', a: lit('P'), b: lit('Q') };
    expect(sameMeaning(unless, { form: 'if', a: lit('Q', true), b: lit('P') })).toBe('yes');
    expect(follows([unless, { form: 'fact', a: lit('Q') }], { form: 'fact', a: lit('P', true) })).toBe('no');
    expect(readings({ form: 'either', a: lit('P'), b: lit('Q') })).toHaveLength(2);
    const either = { form: 'either', a: lit('P'), b: lit('Q') };
    expect(follows([either, { form: 'fact', a: lit('P', true) }], { form: 'fact', a: lit('Q') })).toBe('yes');
    expect(follows([either, { form: 'fact', a: lit('P') }], { form: 'fact', a: lit('Q', true) })).toBe('depends');
    expect(pairFollows(either, lit('P'), lit('Q', true))).toBe('depends');
    expect(consistent([either, { form: 'neither', a: lit('P'), b: lit('Q') }])).toBe('no');
    expect(follows([{ form: 'if', a: lit('P'), b: lit('Q') }], { form: 'open', a: lit('Q') })).toBe('yes');
  });

  it('words statements from fixed templates', () => {
    const atoms = {
      R: { yes: 'it rains', no: 'it does not rain' },
      C: { yes: 'the match is cancelled', no: 'the match is not cancelled' },
      A: { yes: 'Arun passed', no: 'Arun did not pass', subject: 'Arun', verb: 'passed' },
      B: { yes: 'Bina passed', no: 'Bina did not pass', subject: 'Bina', verb: 'passed' },
      M: { yes: 'Ravi is a member', no: 'Ravi is not a member', group: 'members' },
      G: { yes: 'Ravi is a graduate', no: 'Ravi is not a graduate', group: 'graduates' }
    };
    expect(statementText(atoms, { form: 'if', a: lit('R'), b: lit('C') })).toBe('If it rains, the match is cancelled.');
    expect(statementText(atoms, { form: 'onlyIf', a: lit('C'), b: lit('R') })).toBe('The match is cancelled only if it rains.');
    expect(statementText(atoms, { form: 'unless', a: lit('C', true), b: lit('R') })).toBe('The match is not cancelled unless it rains.');
    expect(statementText(atoms, { form: 'either', a: lit('R'), b: lit('C') })).toBe('Either it rains or the match is cancelled.');
    expect(statementText(atoms, { form: 'neither', a: lit('A'), b: lit('B') })).toBe('Neither Arun nor Bina passed.');
    expect(statementText(atoms, { form: 'all', a: lit('M'), b: lit('G') })).toBe('All members are graduates.');
    expect(statementText(atoms, { form: 'no', a: lit('M'), b: lit('G') })).toBe('No members are graduates.');
    expect(() => statementText(atoms, { form: 'neither', a: lit('R'), b: lit('C') })).toThrow();
  });
});

describe('truth-teller puzzles', () => {
  it('lets an alternator alternate either way, and nothing else', () => {
    expect(fitsType('alt', [true, false, true])).toBe(true);
    expect(fitsType('alt', [false, true])).toBe(true);
    expect(fitsType('alt', [true, true])).toBe(false);
    expect(fitsType('truth', [true, true])).toBe(true);
    expect(fitsType('liar', [false, true])).toBe(false);
  });

  it('words claims from the speaker’s point of view', () => {
    const p = { people: ['Asha', 'Bala', 'Chitra'], types: ['truth', 'liar'], deed: { did: 'took it', didNot: 'did not take it' }, statements: [] };
    expect(claimText(p, { t: 'is', who: 0, type: 'liar' }, 0)).toBe('I am a liar');
    expect(claimText(p, { t: 'same', a: 1, b: 0 }, 0)).toBe('Bala and I are of the same type');
    expect(claimText(p, { t: 'count', type: 'liar', op: 'eq', k: 2 }, 1)).toBe('Exactly two of us are liars');
    expect(claimText(p, { t: 'oneOf', a: 0, b: 2 }, 2)).toBe('Either Asha or I took it');
    expect(ruleText(p, { t: 'count', type: 'liar', op: 'eq', k: 1 })).toBe('Exactly one of them is a liar.');
    expect(statementLine(p, { speaker: 1, claims: [{ t: 'didNot', who: 1 }] })).toBe('Bala: "I did not take it."');
  });

  it('finds the same worlds both ways on random puzzles, with and without alternators', () => {
    const rng = createRng(77);
    const people = ['P', 'Q', 'R', 'S'];
    const claim = (n) => {
      const a = rng.int(0, n - 1);
      const b = (a + rng.int(1, n - 1)) % n;
      return rng.pick([
        { t: 'is', who: a, type: rng.pick(['truth', 'liar', 'alt']) },
        { t: 'isNot', who: a, type: rng.pick(['truth', 'liar', 'alt']) },
        { t: 'same', a, b },
        { t: 'diff', a, b },
        { t: 'count', type: rng.pick(['truth', 'liar', 'alt']), op: rng.pick(['eq', 'ge', 'le']), k: rng.int(0, n) },
        { t: 'did', who: a },
        { t: 'didNot', who: a },
        { t: 'oneOf', a, b },
        { t: 'and', parts: [{ t: 'is', who: a, type: 'liar' }, { t: 'didNot', who: b }] },
        { t: 'if', a: { t: 'did', who: a }, b: { t: 'is', who: b, type: 'truth' } }
      ]);
    };
    for (let trial = 0; trial < 150; trial++) {
      const n = rng.int(2, 4);
      const alt = rng.chance(0.4);
      const puzzle = {
        people: people.slice(0, n),
        types: alt ? ['truth', 'liar', 'alt'] : ['truth', 'liar'],
        deed: { did: 'did it', didNot: 'did not do it' },
        rules: rng.chance(0.5) ? [{ t: 'count', type: 'liar', op: 'eq', k: rng.int(0, n) }] : [],
        statements: people.slice(0, n).map((_, s) => ({ speaker: s, claims: Array.from({ length: alt ? 2 : 1 }, () => claim(n)) }))
      };
      expect(keys(worldsByFormula(puzzle)), JSON.stringify(puzzle)).toEqual(keys(consistentWorlds(puzzle)));
    }
    for (let i = 0; i < 40; i++) {
      for (const made of [makeThree(rng), makeCulprit(rng)]) {
        expect(keys(worldsByFormula(made.puzzle))).toEqual([worldKey(made.world)]);
      }
    }
  });
});

/* ------------------------------ hand-written questions ------------------------------ */

const LETTERS = ['A', 'B', 'C', 'D'];
const keyedText = (q) => q.options.find((o) => o.id === q.correctAnswer[0]).text;

/** For a puzzle question: is each option right? Throws if an option is not a well-formed answer. */
function puzzleVerdicts(entry, q, world) {
  const p = entry.puzzle;
  const worlds = allWorlds(p);
  const answerOf = {
    truthTellers: (w) => groupText(p, ofType(w, 'truth')),
    liars: (w) => groupText(p, ofType(w, 'liar')),
    alt: (w) => groupText(p, ofType(w, 'alt')).replace(/ only$/, ''),
    culprit: (w) => p.people[w.culprit],
    countLiars: (w) => String(ofType(w, 'liar').length)
  }[entry.ask];
  return q.options.map((o) => {
    if (o.text === 'Cannot be determined') return false; // a unique world always determines the answer
    if (entry.ask === 'trueClaim' || entry.ask === 'unsayable') {
      const c = entry.candidates.filter((x) => (entry.ask === 'trueClaim' ? `${claimText(p, x)}.` : `"${claimText(p, x, 0)}."`) === o.text);
      expect(c, `${q.id}: option "${o.text}" is not one of the candidates`).toHaveLength(1);
      if (entry.ask === 'trueClaim') return claimHolds(c[0], world);
      return worlds.every((w) => !fitsType(w.types[0], [claimHolds(c[0], w)]));
    }
    const domain = new Set(worlds.map(answerOf));
    expect(domain.has(o.text), `${q.id}: option "${o.text}" is not a possible answer`).toBe(true);
    return answerOf(world) === o.text;
  });
}

/** For a connective question: 'yes' / 'no' / 'depends' for each option. */
function connectiveVerdicts(entry, q) {
  const { atoms, premises, mode } = entry;
  if (mode === 'follows' || mode === 'same') {
    return q.options.map((o) => {
      const c = entry.candidates.filter((x) => statementText(atoms, x) === o.text);
      expect(c, `${q.id}: option "${o.text}" is not one of the candidates`).toHaveLength(1);
      return mode === 'follows' ? follows(premises, c[0]) : sameMeaning(premises[0], c[0]);
    });
  }
  const lits = entry.letters;
  const pair = (text) => {
    expect(text, `${q.id}: pair "${text}"`).toMatch(/^[A-D]{2}$/);
    return pairFollows(premises[0], lits[text[0]], lits[text[1]]);
  };
  if (mode === 'pair') return q.options.map((o) => pair(o.text));
  // pairSet: the option must list exactly the pairs that follow, with no pair in doubt.
  const all = LETTERS.flatMap((x) => LETTERS.filter((y) => y !== x).map((y) => `${x}${y}`));
  const verdicts = Object.fromEntries(all.map((xy) => [xy, pairFollows(premises[0], lits[xy[0]], lits[xy[1]])]));
  expect(Object.values(verdicts).filter((v) => v === 'depends'), `${q.id}: a pair depends on the reading`).toEqual([]);
  const valid = all.filter((xy) => verdicts[xy] === 'yes').sort().join(',');
  return q.options.map((o) => {
    const listed = o.text.replace(/ only$/, '').split(' and ');
    listed.forEach((xy) => expect(all, `${q.id}: "${xy}"`).toContain(xy));
    return [...listed].sort().join(',') === valid ? 'yes' : 'no';
  });
}

describe('hand-written truth-and-connectives questions', () => {
  for (const entry of FIXTURE) {
    it(`${entry.id}: prints the statements word for word, and only the keyed option is right`, () => {
      const q = questionRepository.getById(entry.id);
      expect(q, entry.id).toBeTruthy();
      expect(q.type).toBe('single_choice');
      const full = `${q.context || ''}\n${q.question}`;
      if (entry.kind === 'puzzle') {
        const p = entry.puzzle;
        for (const r of p.rules || []) expect(full, entry.id).toContain(ruleText(p, r));
        for (const s of p.statements) expect(full, entry.id).toContain(statementLine(p, s));
        const ws = consistentWorlds(p);
        expect(keys(worldsByFormula(p)), `${entry.id}: the two solvers disagree`).toEqual(keys(ws));
        let world = null;
        if (entry.ask !== 'unsayable') {
          expect(ws, `${entry.id}: worlds that fit`).toHaveLength(1);
          world = ws[0];
        }
        const right = puzzleVerdicts(entry, q, world);
        expect(q.options.filter((_, i) => right[i]).map((o) => o.text), `${entry.id}: options that are right`).toEqual([keyedText(q)]);
      } else {
        for (const s of entry.premises) expect(full, entry.id).toContain(statementText(entry.atoms, s));
        if (entry.letters) for (const [k, v] of Object.entries(entry.letters)) expect(full).toContain(`${k}. ${statementText(entry.atoms, { form: 'fact', a: v })}`);
        const verdicts = connectiveVerdicts(entry, q);
        expect(q.options.filter((_, i) => verdicts[i] === 'yes').map((o) => o.text), `${entry.id}: options that are right`).toEqual([keyedText(q)]);
        expect(verdicts.filter((v) => v === 'depends'), `${entry.id}: an option depends on how "either … or" is read`).toEqual([]);
      }
    });
  }

  it('checks every hand-written question: 21, seven per difficulty, each answer letter keyed at least three times', () => {
    const qs = questionRepository.getByTopic(TOPIC);
    expect(qs).toHaveLength(21);
    expect(qs.map((q) => q.id).sort()).toEqual(FIXTURE.map((e) => e.id).sort());
    for (const d of ['easy', 'medium', 'complex']) expect(qs.filter((q) => q.difficulty === d), d).toHaveLength(7);
    for (const letter of ['a', 'b', 'c', 'd']) expect(qs.filter((q) => q.correctAnswer[0] === letter).length, letter).toBeGreaterThanOrEqual(3);
    for (const q of qs) expect(q.explanation.length, q.id).toBeGreaterThan(150);
  });

  it('prints the CAT-style set as one question set of four', () => {
    const qs = questionRepository.getByTopic(TOPIC);
    const contexts = new Map();
    for (const q of qs) if (q.context && q.context.length >= 120) contexts.set(q.context, (contexts.get(q.context) || 0) + 1);
    expect([...contexts.values()]).toEqual([4]);
  });

  it('embeds the simulation first in the lesson', () => {
    const lesson = levelRepository.getById(`${TOPIC}-level-0`).lesson;
    expect(lesson.blocks[0]).toEqual({ type: 'simulation', simulationId: 'truth-explorer' });
  });
});

/* ------------------------------ generated questions ------------------------------ */

describe('generated truth-and-connectives questions', () => {
  const each = (id, seeds, fn) => {
    const template = getTemplate(id);
    let made = 0;
    for (let seed = 1; seed <= seeds; seed++) {
      const { question } = buildInstance(template, seed);
      if (!question) continue;
      made++;
      fn(question, question.parameters);
    }
    expect(made, id).toBeGreaterThan(seeds * 0.8);
  };

  it('registers the four templates', () => {
    expect(templatesForTopic(TOPIC).map((t) => t.id)).toEqual(['tc-gen-three', 'tc-gen-culprit', 'tc-gen-follows', 'tc-gen-pair']);
  });

  it('three speakers: one world fits, and only its truth-tellers are keyed', () => {
    each('tc-gen-three', 80, (q, p) => {
      const ws = consistentWorlds(p.puzzle);
      expect(ws).toHaveLength(1);
      expect(keys(worldsByFormula(p.puzzle))).toEqual(keys(ws));
      for (const s of p.puzzle.statements) expect(q.question).toContain(statementLine(p.puzzle, s));
      const right = q.options.filter((o) => o.text === groupText(p.puzzle, ofType(ws[0], 'truth')));
      expect(right.map((o) => o.text)).toEqual([keyedText(q)]);
      for (const o of q.options) expect(allWorlds(p.puzzle).some((w) => groupText(p.puzzle, ofType(w, 'truth')) === o.text)).toBe(true);
    });
  });

  it('who did it: exactly one culprit gives the stated number of lies', () => {
    each('tc-gen-culprit', 80, (q, p) => {
      const ws = worldsByFormula(p.puzzle);
      expect(ws).toHaveLength(1);
      expect(q.question).toContain(ruleText(p.puzzle, p.puzzle.rules[0]));
      for (const s of p.puzzle.statements) expect(q.question).toContain(statementLine(p.puzzle, s));
      expect(q.options.map((o) => o.text).sort()).toEqual([...p.puzzle.people].sort());
      expect(keyedText(q)).toBe(p.puzzle.people[ws[0].culprit]);
    });
  });

  it('follows: exactly one option must be true under every reading; every other fails under every reading', () => {
    const forms = new Set();
    each('tc-gen-follows', 120, (q, p) => {
      forms.add(p.main.form);
      expect(q.question).toContain(statementText(p.atoms, p.main));
      const verdicts = q.options.map((o) => {
        const c = [p.right, ...p.wrong].find((x) => statementText(p.atoms, x) === o.text);
        return follows([p.main], c);
      });
      expect(q.options.filter((_, i) => verdicts[i] === 'yes').map((o) => o.text)).toEqual([keyedText(q)]);
      expect(verdicts.filter((v) => v === 'no')).toHaveLength(3);
    });
    expect([...forms].sort()).toEqual(['either', 'if', 'onlyIf', 'unless']);
  });

  it('pair: exactly one offered ordered pair follows under every reading', () => {
    each('tc-gen-pair', 120, (q, p) => {
      const lits = p.lits;
      expect(lits.map((l) => `${l.atom}${l.neg}`).sort()).toEqual(['Pfalse', 'Ptrue', 'Qfalse', 'Qtrue']);
      lits.forEach((l, i) => expect(q.question).toContain(`${LETTERS[i]}. ${statementText(p.atoms, { form: 'fact', a: l })}`));
      const verdicts = q.options.map((o) => pairFollows(p.main, lits[LETTERS.indexOf(o.text[0])], lits[LETTERS.indexOf(o.text[1])]));
      expect(q.options.filter((_, i) => verdicts[i] === 'yes').map((o) => o.text)).toEqual([keyedText(q)]);
      expect(verdicts.filter((v) => v === 'no')).toHaveLength(3);
    });
  });
});

/* ------------------------------ simulation ------------------------------ */

describe('truth-explorer simulation', () => {
  const sim = getSimulation('truth-explorer');

  it('three speakers: exactly one of the 8 worlds has no red statement, and it is the solver’s', () => {
    const fits = [];
    for (const a of ['truth', 'liar']) {
      for (const b of ['truth', 'liar']) {
        for (const c of ['truth', 'liar']) {
          const { result } = run(sim, { ...initialValues(sim), mode: 'liars', anil: a, bhavna: b, chetan: c, worlds: 'show' });
          expect(result.plot.statements.filter((s) => s.state === 'conflict').length).toBe(result.numbers.contradictions);
          if (result.numbers.consistent) fits.push([a, b, c].join());
          expect(result.plot.worlds.filter((w) => w.ok)).toHaveLength(1);
        }
      }
    }
    expect(fits).toEqual(['liar,truth,liar']);
  });

  it('who took the pen: only Latha leaves exactly one false statement', () => {
    const fit = ['joel', 'kavin', 'latha', 'mani'].filter((c) => run(sim, { ...initialValues(sim), mode: 'culprit', culprit: c }).result.numbers.consistent);
    expect(fit).toEqual(['latha']);
  });

  it('if P, then Q: false only when P is true and Q false; agrees with its contrapositive in every row', () => {
    for (const p of ['true', 'false']) {
      for (const q of ['true', 'false']) {
        const n = run(sim, { ...initialValues(sim), mode: 'ifthen', p, q }).result.numbers;
        expect(n.statement).toBe(!(p === 'true' && q === 'false'));
        expect(n.contrapositive).toBe(n.statement);
        expect(n.converse).toBe(n.inverse);
      }
    }
  });
});
