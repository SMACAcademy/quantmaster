/**
 * Three-statement data sufficiency (bank mains): one question, statements I, II
 * and III, and five options printed in a fixed order.
 *
 *   rds3-gen-arrangement  reasoning: floors, lecture days or a row of five
 *   rds3-gen-circle       reasoning: six around a table, or a row of six
 *   dsq3-gen-ages         quant: the ages of three people
 *
 * Each template first picks the option it is aiming for, so every option comes
 * up, then deals three statements that are true in a hidden world until the
 * smallest sufficient sets (utils/reasoning/threeStatements.js) are the ones that
 * option names. `verify` works the sets out again by the other method: for
 * arrangements, the geometric clue reader and the conflicting-pairs method; for
 * ages, the conflicting-pairs method over a wider range of ages, so a statement
 * that only looks sufficient because the ages were capped is never printed.
 */

import {
  OPTION_SETS,
  ROMAN,
  SUBSETS,
  answersLeft,
  answersBySubset,
  familyByConflicts,
  familyByConflictsFromTables,
  familyFromTables,
  familyText,
  sameFamily
} from '../../utils/reasoning/threeStatements.js';
import { allArrangements, clueHolds, clueHoldsGeometric } from '../../utils/reasoning/seating.js';
import {
  arrangementAnswer,
  arrangementAnswerGeometric,
  arrangementAskText,
  arrangementClueText,
  arrangementValueText
} from '../../utils/reasoning/sufficiency.js';
import { pickNames } from './reasoningShared.js';

const DEALS = 400;

/* ------------------------------ shared ------------------------------ */

/** Why a wrong family is wrong: the first set (singles, then pairs, then all three) it judges differently. */
function familyWhy(wrong, right) {
  const sufficientIn = (family, s) => family.some((f) => f.every((i) => s.includes(i)));
  const s = SUBSETS.find((set) => sufficientIn(wrong, set) !== sufficientIn(right, set));
  const label = s.length === 1 ? `${ROMAN[s[0]]} alone` : s.length === 3 ? 'all three together' : `${s.map((i) => ROMAN[i]).join(' and ')} together`;
  return sufficientIn(wrong, s) ? `thought ${label} answers it` : `missed that ${label} answers it`;
}

function optionShared(setName) {
  const families = OPTION_SETS[setName];
  const texts = families.map(familyText);
  return {
    version: 1,
    type: 'single_choice',
    formatValue: (value) => value,
    optionOrder: texts,
    optionCount: 5,
    answer: ({ target }) => texts[target],
    distractors: ({ target }) => families.map((f, i) => ({ f, i })).filter(({ i }) => i !== target).map(({ f, i }) => ({ value: texts[i], why: familyWhy(f, families[target]) })),
    families
  };
}

const showList = (values, show) => {
  const texts = values.map(show);
  if (texts.length > 4) return `${texts.slice(0, 3).join(', ')} and more`;
  return texts.length === 1 ? texts[0] : `${texts.slice(0, -1).join(', ')} or ${texts.at(-1)}`;
};

/** One line per set, singles then pairs then all three, from the answers each set leaves. */
function judgementLines(bySubset, show) {
  return SUBSETS.map((s, k) => {
    const answers = bySubset[k];
    const label = s.length === 1 ? `${ROMAN[s[0]]} alone` : s.length === 3 ? 'All three' : `${s.map((i) => ROMAN[i]).join(' and ')}`;
    return answers.length === 1 ? `${label}: only ${show(answers[0])}, sufficient.` : `${label}: ${showList(answers, show)} possible, not sufficient.`;
  });
}

const statementBlock = (lines) => lines.map((line, i) => `${ROMAN[i]}. ${line}`).join('\n');
const LEAD = 'Each question below is followed by three statements. Decide which of the statements is/are sufficient to answer it.';

/* ------------------------------ arrangements ------------------------------ */

const WORDS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
const listOf = (names) => names.join(', ').replace(/, ([^,]*)$/, ' and $1');
const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth'];

function arrangementIntro({ setting, people }) {
  const n = people.length;
  if (setting === 'row') return `${WORDS[n]} friends, ${listOf(people)}, sit in a row facing north.`;
  if (setting === 'circle') return `${WORDS[n]} friends, ${listOf(people)}, sit around a circular table facing the centre.`;
  if (setting === 'floors') return `${WORDS[n]} people, ${listOf(people)}, live on the ${n} floors of a building, one on each floor. The bottom floor is the first floor and the top floor is the ${ORD[n]}.`;
  return `${WORDS[n]} guest lecturers, ${listOf(people)}, each give one lecture at a college, on different days from Monday to ${['', '', '', '', 'Thursday', 'Friday', 'Saturday'][n]} of the same week.`;
}

/** Every true clue of the kinds the setting uses, in the hidden arrangement. */
function candidates(problem, truth) {
  const n = problem.people.length;
  const puzzle = { layout: problem.layout, people: problem.people };
  const out = [];
  const add = (clue) => {
    if (clueHolds(puzzle, truth, clue)) out.push(clue);
  };
  for (let p = 0; p < n; p++) {
    if (problem.layout === 'row') {
      for (let k = 1; k <= n; k++) add({ t: 'pos', p, k, from: 'left' });
      add({ t: 'end', p });
      add({ t: 'notEnd', p });
    }
    for (let q = 0; q < n; q++) {
      if (p === q) continue;
      for (const side of ['left', 'right']) for (const k of [1, 2, 3]) if (problem.layout === 'row' || k < 3) add({ t: 'side', p, q, side, k });
      if (p < q) {
        add({ t: 'adj', p, q });
        add({ t: 'notAdj', p, q });
        if (problem.layout === 'row') for (let k = 1; k <= 2; k++) add({ t: 'gap', p, q, k });
        if (problem.layout === 'circle' && n % 2 === 0) add({ t: 'opp', p, q });
      }
    }
  }
  return out;
}

function makeAsk(rng, layout, n) {
  if (layout === 'circle') return rng.chance(0.5) ? { q: 'opp', p: rng.int(0, n - 1) } : { q: 'side', p: rng.int(0, n - 1), side: rng.pick(['left', 'right']), k: 1 };
  return rng.chance(0.5) ? { q: 'at', seat: rng.pick([0, n - 1, Math.floor((n - 1) / 2)]) } : { q: 'pos', p: rng.int(0, n - 1) };
}

/** The problem in the form threeStatements.js reads, with either clue reader. */
export function arrangementProblem(problem, geometric = false) {
  const puzzle = { layout: problem.layout, people: problem.people };
  const holds = geometric ? clueHoldsGeometric : clueHolds;
  const ask = geometric ? arrangementAnswerGeometric : arrangementAnswer;
  const all = (clues) => (a) => clues.every((c) => holds(puzzle, a, c));
  return {
    worlds: allArrangements(puzzle).filter(all(problem.base)),
    statements: problem.statements.map(all),
    ask: (a) => ask(puzzle, a, problem.ask)
  };
}

function dealArrangement(rng, { settings, size, per }, target, families) {
  const setting = rng.pick(settings);
  const layout = setting === 'circle' ? 'circle' : 'row';
  const people = pickNames(rng, size);
  const puzzle = { layout, people };
  const worlds = allArrangements(puzzle);
  for (let attempt = 0; attempt < 12; attempt++) {
    let seats = rng.shuffle(people.map((_, i) => i));
    if (layout === 'circle') {
      const at = seats.indexOf(0);
      seats = [...seats.slice(at), ...seats.slice(0, at)];
    }
    const truth = { seats, facing: null };
    const ask = makeAsk(rng, layout, size);
    const shell = { setting, layout, people, ask, base: [] };
    const pool = candidates(shell, truth);
    const answers = worlds.map((a) => arrangementAnswer(puzzle, a, ask));
    if (answers.some((v) => v === null || v === undefined)) continue;
    const table = new Map();
    const holdsOf = (clue) => {
      const key = JSON.stringify(clue);
      if (!table.has(key)) table.set(key, Uint8Array.from(worlds, (a) => (clueHolds(puzzle, a, clue) ? 1 : 0)));
      return table.get(key);
    };
    for (let d = 0; d < DEALS / 12; d++) {
      const shuffled = rng.shuffle(pool);
      const statements = [0, 1, 2].map(() => shuffled.splice(0, rng.int(per[0], per[1])));
      if (statements.some((s) => !s.length)) continue;
      const holds = statements.map((clues) => {
        const out = new Uint8Array(worlds.length).fill(1);
        for (const c of clues) {
          const h = holdsOf(c);
          for (let w = 0; w < out.length; w++) out[w] &= h[w];
        }
        return out;
      });
      if (sameFamily(familyFromTables(holds, answers), families[target])) return { ...shell, statements };
    }
  }
  return null;
}

function arrangementTemplate({ id, difficulty, settings, size, per, seconds }) {
  const shared = optionShared('pairs');
  return {
    ...shared,
    id,
    topicId: 'reasoning-data-sufficiency',
    tags: ['three-statements'],
    conceptId: 'rds-choices',
    difficulty,
    formulaIds: ['rds-three-f', 'rds-arrangements-f'],
    estimatedSeconds: seconds,
    params(rng) {
      const target = rng.int(0, 4);
      const problem = dealArrangement(rng, { settings, size, per }, target, shared.families);
      return problem ? { target, problem } : null;
    },
    // The geometric clue reader, and the conflicting-pairs method.
    verify: ({ problem }, value) => {
      const family = familyByConflicts(arrangementProblem(problem, true));
      const i = shared.families.findIndex((f) => sameFamily(f, family));
      return i >= 0 && shared.optionOrder[i] === value;
    },
    render({ problem, target }, { fmt }) {
      const say = (clues) => clues.map((c) => arrangementClueText(problem, c)).join(' ');
      const p = arrangementProblem(problem);
      const lines = judgementLines(SUBSETS.map((s) => answersLeft(p, s).answers), (v) => arrangementValueText(problem, v));
      return {
        context: `${LEAD}\n${arrangementIntro(problem)}`,
        question: `${arrangementAskText(problem)}\n${statementBlock(problem.statements.map(say))}`,
        explanation: `Test the statements one at a time, then in pairs, then all three, starting afresh each time. ${lines.join(' ')} The smallest sets that answer the question match the option: ${fmt(shared.optionOrder[target])}.`,
        solutionSteps: [...lines, `Answer: ${shared.optionOrder[target]}.`],
        method: 'Singles first, then the three pairs, then all three. A set is sufficient when every arrangement it leaves gives the same answer.',
        hints: [
          'Take each statement alone. How many different answers does each leave?',
          'Then try I and II, I and III, II and III. Any pair that pins the answer down is a smallest sufficient set unless one of its statements already does.'
        ],
        commonMistakes: [
          'Carrying what one statement says into the test of another.',
          'Stopping at the first sufficient pair without testing the other two pairs.'
        ]
      };
    }
  };
}

/* ------------------------------ ages ------------------------------ */

const AGE_NAMES = [
  ['Ravi', 'Sunil', 'Tara'],
  ['Meena', 'Kabir', 'Leela'],
  ['Arjun', 'Bhavna', 'Charu'],
  ['Nikhil', 'Pooja', 'Rohan'],
  ['Farhan', 'Gauri', 'Harish']
];

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const vec = (entries) => {
  const a = [0, 0, 0];
  for (const [i, v] of entries) a[i] += v;
  return a;
};

/**
 * A fact about the ages w = [x, y, z] is linear: { a, rel: '=' | '>', c } means
 * a·w rel c; `above: [[p, k]]` also needs w[p] > k, and `mod: [p, r]` means
 * w[p] is r modulo 2.
 */
export function factHolds(fact, w) {
  if (fact.mod) return w[fact.mod[0]] % 2 === fact.mod[1];
  if (fact.above && !fact.above.every(([p, k]) => w[p] > k)) return false;
  const v = fact.a[0] * w[0] + fact.a[1] * w[1] + fact.a[2] * w[2];
  return fact.rel === '>' ? v > fact.c : v === fact.c;
}

/** Every true fact about the ages t, as { text, ...linear form }. */
function ageFacts(names, t, rng) {
  const out = [];
  for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
    out.push({ text: `The sum of the present ages of ${names[p]} and ${names[q]} is ${t[p] + t[q]} years.`, a: vec([[p, 1], [q, 1]]), rel: '=', c: t[p] + t[q] });
    const [hi, lo] = t[p] > t[q] ? [p, q] : [q, p];
    const d = t[hi] - t[lo];
    out.push({ text: `${names[hi]} is ${d} years older than ${names[lo]}.`, a: vec([[hi, 1], [lo, -1]]), rel: '=', c: d });
    out.push({ text: `${names[hi]} is older than ${names[lo]}.`, a: vec([[hi, 1], [lo, -1]]), rel: '>', c: 0 });
    const g = gcd(t[p], t[q]);
    if (g > 1 && t[p] / g <= 12 && t[q] / g <= 12) {
      const [a, b] = [t[p] / g, t[q] / g];
      out.push({ text: `The ratio of the present ages of ${names[p]} and ${names[q]} is ${a} : ${b}.`, a: vec([[p, b], [q, -a]]), rel: '=', c: 0 });
    }
    const k = rng.int(2, 6);
    if (t[p] > k && t[q] > k) {
      const g2 = gcd(t[p] - k, t[q] - k);
      const [a, b] = [(t[p] - k) / g2, (t[q] - k) / g2];
      if (g2 > 1 && a <= 12 && b <= 12)
        out.push({ text: `${k} years ago, the ratio of the ages of ${names[p]} and ${names[q]} was ${a} : ${b}.`, a: vec([[p, b], [q, -a]]), rel: '=', c: k * (b - a), above: [[p, k], [q, k]] });
    }
  }
  for (let p = 0; p < 3; p++) {
    const k = rng.int(2, 8);
    out.push({ text: `After ${k} years, ${names[p]} will be ${t[p] + k} years old.`, a: vec([[p, 1]]), rel: '=', c: t[p] });
    out.push({ text: `${names[p]}’s present age is an ${t[p] % 2 ? 'odd' : 'even'} number.`, mod: [p, t[p] % 2] });
  }
  const s = t[0] + t[1] + t[2];
  const all = vec([[0, 1], [1, 1], [2, 1]]);
  out.push(s % 3 === 0 ? { text: `The average present age of ${listOf(names)} is ${s / 3} years.`, a: all, rel: '=', c: s } : { text: `The present ages of ${listOf(names)} add up to ${s} years.`, a: all, rel: '=', c: s });
  return out;
}

/** Tables over every age triple 1..max: which facts hold, and the asked age. */
function ageTables(facts, asked, max) {
  const n = max ** 3;
  const holds = facts.map(() => new Uint8Array(n));
  const answers = new Int32Array(n);
  const w = [0, 0, 0];
  let i = 0;
  for (w[0] = 1; w[0] <= max; w[0]++)
    for (w[1] = 1; w[1] <= max; w[1]++)
      for (w[2] = 1; w[2] <= max; w[2]++, i++) {
        answers[i] = w[asked];
        for (let f = 0; f < facts.length; f++) holds[f][i] = factHolds(facts[f], w) ? 1 : 0;
      }
  return { holds, answers };
}

/**
 * For dealing fast: each fact as a bitset over the worlds, ordered so the worlds
 * with one value of the asked age form one block of `words` 32-bit words.
 */
function ageBitsets(facts, asked, max) {
  const others = [0, 1, 2].filter((i) => i !== asked);
  const words = Math.ceil((max * max) / 32);
  const bits = facts.map(() => new Uint32Array(words * max));
  const w = [0, 0, 0];
  for (let v = 1; v <= max; v++) {
    w[asked] = v;
    let j = 0;
    for (w[others[0]] = 1; w[others[0]] <= max; w[others[0]]++)
      for (w[others[1]] = 1; w[others[1]] <= max; w[others[1]]++, j++)
        for (let f = 0; f < facts.length; f++) if (factHolds(facts[f], w)) bits[f][(v - 1) * words + (j >> 5)] |= 1 << (j & 31);
  }
  return { bits, words, blocks: max };
}

/** Method 1 on the bitsets: a set is sufficient when exactly one block (asked age) has a world it allows. */
function familyFromBitsets(three, { words, blocks }) {
  const sufficient = SUBSETS.filter((s) => {
    let hit = 0;
    for (let b = 0; b < blocks && hit < 2; b++) {
      for (let k = b * words; k < (b + 1) * words; k++) {
        let x = 0xffffffff;
        for (const i of s) x &= three[i][k];
        if (x) {
          hit++;
          break;
        }
      }
    }
    return hit === 1;
  });
  return sufficient.filter((s) => !sufficient.some((t) => t.length < s.length && t.every((i) => s.includes(i))));
}

const GEN_MAX = 36;
const CHECK_MAX = 60;

const agesShared = optionShared('mixed');

const agesTemplate = {
  ...agesShared,
  id: 'dsq3-gen-ages',
  // Tables over every age triple: about 0.05 s a question, so checked on fewer seeds.
  heavy: true,
  topicId: 'data-sufficiency',
  tags: ['three-statements'],
  conceptId: 'dsq-combined',
  difficulty: 'complex',
  formulaIds: ['dsq-three-f', 'dsq-combined-f'],
  estimatedSeconds: 120,
  params(rng) {
    const target = rng.int(0, 4);
    const names = rng.pick(AGE_NAMES);
    for (let attempt = 0; attempt < 6; attempt++) {
      const t = [rng.int(16, 34), rng.int(8, 32), rng.int(6, 30)];
      if (new Set(t).size < 3) continue;
      const asked = rng.int(0, 2);
      const pool = ageFacts(names, t, rng);
      const table = ageBitsets(pool, asked, GEN_MAX);
      for (let d = 0; d < 60; d++) {
        const picks = rng.shuffle(pool.map((_, i) => i)).slice(0, 3);
        if (!sameFamily(familyFromBitsets(picks.map((i) => table.bits[i]), table), agesShared.families[target])) continue;
        return { target, names, truth: t, asked, facts: picks.map((i) => ({ text: pool[i].text })) };
      }
    }
    return null;
  },
  // The conflicting-pairs method over ages up to 60, with the facts read back from their text.
  verify: ({ names, facts, asked }, value) => {
    const { holds, answers } = ageTables(facts.map((f) => readAgeFact(names, f.text)), asked, CHECK_MAX);
    const family = familyByConflictsFromTables(holds, answers);
    const i = agesShared.families.findIndex((f) => sameFamily(f, family));
    return i >= 0 && agesShared.optionOrder[i] === value;
  },
  render({ names, asked, target, facts }, { fmt }) {
    const { holds, answers } = ageTables(facts.map((f) => readAgeFact(names, f.text)), asked, GEN_MAX);
    const lines = judgementLines(answersBySubset(holds, answers), (v) => `${v}`);
    return {
      context: `${LEAD}\nAll ages are in whole years.`,
      question: `What is the present age of ${names[asked]}?\n${statementBlock(facts.map((f) => f.text))}`,
      explanation: `Write each statement as an equation (or a condition) in the ages and test singles, then pairs, then all three. For ${names[asked]}’s age: ${lines.join(' ')} So the smallest sufficient sets match: ${fmt(agesShared.optionOrder[target])}.`,
      solutionSteps: [...lines, `Answer: ${agesShared.optionOrder[target]}.`],
      method: 'One equation cannot fix two unknown ages; count independent equations, and watch for two statements that say the same thing.',
      hints: [
        'Turn each statement into an equation. How many unknown ages does each one involve?',
        'A pair is sufficient only if its two equations are independent and the asked age can be solved from them.'
      ],
      commonMistakes: [
        'Counting two statements that give the same equation (a difference stated twice) as two equations.',
        'Treating "older than" or "an even number" as if it fixed an age.'
      ]
    };
  }
};

/** A fact read back from its sentence, so verify never reuses the forms that built the question. */
export function readAgeFact(names, text) {
  const idx = (name) => {
    const i = names.indexOf(name);
    if (i < 0) throw new Error(`unknown name ${name}`);
    return i;
  };
  const n = '(\\w+)';
  const rules = [
    [`^The sum of the present ages of ${n} and ${n} is (\\d+) years\\.$`, (m) => ({ a: vec([[idx(m[1]), 1], [idx(m[2]), 1]]), rel: '=', c: +m[3] })],
    [`^${n} is (\\d+) years older than ${n}\\.$`, (m) => ({ a: vec([[idx(m[1]), 1], [idx(m[3]), -1]]), rel: '=', c: +m[2] })],
    [`^${n} is older than ${n}\\.$`, (m) => ({ a: vec([[idx(m[1]), 1], [idx(m[2]), -1]]), rel: '>', c: 0 })],
    [`^The ratio of the present ages of ${n} and ${n} is (\\d+) : (\\d+)\\.$`, (m) => ({ a: vec([[idx(m[1]), +m[4]], [idx(m[2]), -m[3]]]), rel: '=', c: 0 })],
    [
      `^(\\d+) years ago, the ratio of the ages of ${n} and ${n} was (\\d+) : (\\d+)\\.$`,
      (m) => {
        const [k, p, q, a, b] = [+m[1], idx(m[2]), idx(m[3]), +m[4], +m[5]];
        return { a: vec([[p, b], [q, -a]]), rel: '=', c: k * (b - a), above: [[p, k], [q, k]] };
      }
    ],
    [`^After (\\d+) years, ${n} will be (\\d+) years old\\.$`, (m) => ({ a: vec([[idx(m[2]), 1]]), rel: '=', c: +m[3] - +m[1] })],
    [`^${n}’s present age is an (odd|even) number\\.$`, (m) => ({ mod: [idx(m[1]), m[2] === 'odd' ? 1 : 0] })],
    ['^The average present age of .+ is (\\d+) years\\.$', (m) => ({ a: [1, 1, 1], rel: '=', c: 3 * +m[1] })],
    ['^The present ages of .+ add up to (\\d+) years\\.$', (m) => ({ a: [1, 1, 1], rel: '=', c: +m[1] })]
  ];
  for (const [re, make] of rules) {
    const m = new RegExp(re).exec(text);
    if (m) return make(m);
  }
  throw new Error(`cannot read "${text}"`);
}

export const threeStatementTemplates = [
  arrangementTemplate({ id: 'rds3-gen-arrangement', difficulty: 'medium', settings: ['floors', 'days', 'row'], size: 5, per: [1, 1], seconds: 110 }),
  arrangementTemplate({ id: 'rds3-gen-circle', difficulty: 'complex', settings: ['circle', 'row'], size: 6, per: [1, 2], seconds: 150 }),
  agesTemplate
];
