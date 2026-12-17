/**
 * Eligibility tests (decision making), topic eligibility-tests:
 *
 *   elg-gen-basic       easy: four conditions (age on a date, graduation marks,
 *                       a written test, a bond) and two exceptions; one candidate
 *   elg-gen-candidate   medium: five conditions, experience counted from a
 *                       joining date, two exceptions from a pool of four
 *   set-elg-decision    complex: six conditions, two exceptions and five
 *                       candidates on one block, as bank mains print it
 *
 * Each candidate is built aiming at one of the five outcomes, often sitting on
 * a boundary (turning the limit age the day after the date, exactly the
 * "at least" mark, exactly the "more than" mark) or with a fact left out. The
 * answer is decide() (three-valued logic, utils/reasoning/eligibility.js);
 * verify is decideByCases(), which fills each missing fact with every value
 * that matters, reads ages as birth-date cut-offs and decides each complete
 * case on its own. The five options are printed in their fixed order.
 */

import { defineSet } from '../sets.js';
import { OUTCOMES, addDays, addYears, completedYears, dateText, decide, decideByCases, explain, outcomeTexts, policyContext } from '../../utils/reasoning/eligibility.js';

const TOPIC = 'eligibility-tests';
const pad = (n) => String(n).padStart(2, '0');
const yrs = (n) => `${n} year${n === 1 ? '' : 's'}`;

const PEOPLE = [
  ['Aditya Rao', 'm'],
  ['Bhavana Nair', 'f'],
  ['Chirag Mehta', 'm'],
  ['Divya Saxena', 'f'],
  ['Eshan Gupta', 'm'],
  ['Fatima Sheikh', 'f'],
  ['Gautam Bhat', 'm'],
  ['Harini Subramanian', 'f'],
  ['Imran Ansari', 'm'],
  ['Jyoti Pandey', 'f'],
  ['Karthik Raman', 'm'],
  ['Lavanya Hegde', 'f'],
  ['Manoj Tiwari', 'm'],
  ['Neha Kapoor', 'f'],
  ['Pranav Joshi', 'm'],
  ['Ritu Agarwal', 'f'],
  ['Siddharth Das', 'm'],
  ['Tanvi Kulkarni', 'f'],
  ['Varun Chopra', 'm'],
  ['Yamini Reddy', 'f']
];
const POSTS = ['Probationary Officers', 'Assistant Managers', 'Credit Officers', 'Marketing Executives', 'Management Trainees', 'Customer Service Officers'];

/* ------------------------------ policies ------------------------------ */

/**
 * kinds: which conditions to print, in order. Each is built with random
 * thresholds; `exceptionPool` lists the exceptions that may be chosen.
 */
function makePolicy(rng, { kinds, exceptionPool, authorities }) {
  const year = rng.int(2023, 2026);
  const asOn = `${year}-${pad(rng.int(1, 12))}-01`;
  const on = dateText(asOn);
  const ageMin = rng.pick([21, 22, 23]);
  const ageMax = rng.pick([28, 30, 32]);
  const g = rng.pick([55, 60, 65]);
  const e = rng.pick([1, 2, 3]);
  const w = rng.pick([40, 45, 50]);
  const strict = kinds.includes('testStrict') ? rng.chance(0.6) : false;
  const iv = rng.pick([35, 40]);
  const make = {
    age: { id: 'age', text: `be at least ${ageMin} and not more than ${ageMax} years old on ${on} (age in completed years)`, test: { kind: 'age', min: ageMin, max: ageMax }, need: `${ageMin} to ${ageMax}` },
    grad: { id: 'grad', text: `be a graduate with at least ${g}% marks`, test: { kind: 'num', field: 'grad', min: g }, need: `at least ${g}%` },
    exp: { id: 'exp', text: `have at least ${yrs(e)} of work experience after graduation, counted to ${on}`, test: { kind: 'since', field: 'joined', min: e }, need: `at least ${e} completed year${e === 1 ? '' : 's'}` },
    test: strict
      ? { id: 'test', text: `have secured more than ${w}% marks in the written test`, test: { kind: 'num', field: 'test', min: w, minStrict: true }, need: `more than ${w}%` }
      : { id: 'test', text: `have secured at least ${w}% marks in the written test`, test: { kind: 'num', field: 'test', min: w }, need: `at least ${w}%` },
    iv: { id: 'iv', text: `have secured at least ${iv}% marks in the interview`, test: { kind: 'num', field: 'iv', min: iv }, need: `at least ${iv}%` },
    bond: { id: 'bond', text: 'be willing to sign a bond to serve for 3 years', test: { kind: 'flag', field: 'bond' }, need: 'willing' }
  };
  const conditions = kinds.map((k) => make[k === 'testStrict' ? 'test' : k]);
  const roman = (id) => ['i', 'ii', 'iii', 'iv', 'v', 'vi'][conditions.findIndex((c) => c.id === id)];
  const P = Math.min(g + rng.pick([5, 10]), 75);
  const W = w - 5;
  const old = ageMax + 5;
  const E = e + 3;
  const pool = {
    grad: { replaces: 'grad', text: `condition (${roman('grad')}), but has a postgraduate degree with at least ${P}% marks`, tests: [{ kind: 'num', field: 'pg', min: P }], need: `a postgraduate degree with at least ${P}%` },
    test: {
      replaces: 'test',
      text: `condition (${roman('test')}), but has secured at least ${W}% marks in the written test and at least 60% marks in the interview`,
      tests: [
        { kind: 'num', field: 'test', min: W },
        { kind: 'num', field: 'iv', min: 60 }
      ],
      need: `at least ${W}% in the written test and 60% in the interview`
    },
    age: {
      replaces: 'age',
      text: `condition (${roman('age')}), but is more than ${ageMax} and not more than ${old} years old on that date and has at least ${yrs(E)} of work experience`,
      tests: [
        { kind: 'age', min: ageMax, minStrict: true, max: old },
        { kind: 'since', field: 'joined', min: E }
      ],
      need: `age above ${ageMax} up to ${old} and at least ${E} completed years of work`
    },
    exp: { replaces: 'exp', text: `condition (${roman('exp')}), but holds a diploma in banking and finance`, tests: [{ kind: 'flag', field: 'dbf' }], need: 'a diploma in banking and finance' }
  };
  const chosen = rng.shuffle(exceptionPool.filter((k) => conditions.some((c) => c.id === k))).slice(0, 2);
  // Print the exceptions in the order of the conditions they replace; who gets which authority is random.
  chosen.sort((a, b) => conditions.findIndex((c) => c.id === a) - conditions.findIndex((c) => c.id === b));
  const refers = rng.shuffle([0, 1]);
  const exceptions = chosen.map((k, j) => ({ ...pool[k], refer: refers[j] }));
  const post = rng.pick(POSTS);
  return {
    intro: `An organisation is recruiting ${post}. A candidate must`,
    asOn,
    authorities,
    conditions,
    exceptions,
    numbers: { ageMin, ageMax, g, e, w, strict, iv, P, W, old, E }
  };
}

/* ------------------------------ candidates ------------------------------ */

/** A date `years` completed years before `asOn`, with the birthday (or anniversary) `days` days earlier still. */
const yearsAgo = (asOn, years, days) => addDays(addYears(asOn, -years), -days);
/** Exactly `years` on `asOn`, the next anniversary the day after it. */
const lastDayAt = (asOn, years) => addDays(addYears(asOn, -(years + 1)), 1);

/** Facts that meet every condition, with an optional boundary value. */
function goodFacts(rng, policy, edge) {
  const n = policy.numbers;
  const facts = {};
  const ids = policy.conditions.map((c) => c.id);
  const age = rng.int(n.ageMin + 1, n.ageMax - 1);
  facts.dob = edge === 'ageMax' ? lastDayAt(policy.asOn, n.ageMax) : edge === 'ageMin' ? addYears(policy.asOn, -n.ageMin) : yearsAgo(policy.asOn, age, rng.int(1, 300));
  facts.grad = edge === 'grad' ? n.g : n.g + rng.int(1, 14);
  if (ids.includes('exp')) {
    // Never so long that the candidate would have started work before 18.
    const span = Math.min(n.e + rng.int(0, 2), completedYears(facts.dob, policy.asOn) - 19);
    facts.joined = edge === 'exp' ? addYears(policy.asOn, -n.e) : yearsAgo(policy.asOn, Math.max(span, n.e), rng.int(1, 300));
  }
  facts.test = edge === 'test' && !n.strict ? n.w : n.w + rng.int(1, 20);
  if (ids.includes('iv')) facts.iv = n.iv + rng.int(0, 25);
  if (ids.includes('bond')) facts.bond = true;
  return facts;
}

/** Make one condition fail; `inBand` keeps the failure inside what its exception could rescue. */
function failCondition(rng, policy, facts, id, { inBand = false, edge = false } = {}) {
  const n = policy.numbers;
  if (id === 'age') {
    if (inBand) facts.dob = yearsAgo(policy.asOn, rng.int(n.ageMax + 1, n.old), rng.int(1, 300));
    else if (edge) facts.dob = addYears(policy.asOn, -(n.ageMax + 1));
    else facts.dob = rng.chance(0.5) ? yearsAgo(policy.asOn, n.ageMin - 1, rng.int(1, 300)) : yearsAgo(policy.asOn, n.old + rng.int(1, 3), rng.int(1, 300));
  } else if (id === 'grad') facts.grad = edge ? n.g - 1 : n.g - rng.int(1, 10);
  else if (id === 'exp') facts.joined = edge ? addDays(addYears(policy.asOn, -n.e), 1) : yearsAgo(policy.asOn, n.e - 1, rng.int(1, 300));
  else if (id === 'test') {
    if (inBand) facts.test = n.strict ? rng.int(n.W, n.w) : rng.int(n.W, n.w - 1);
    else facts.test = edge ? (n.strict ? n.w : n.w - 1) : n.W - rng.int(1, 8);
  } else if (id === 'iv') facts.iv = n.iv - rng.int(1, 10);
  else if (id === 'bond') facts.bond = false;
}

/** Make an exception's own requirements hold (or fail). */
function setException(rng, policy, facts, exception, met) {
  const n = policy.numbers;
  if (exception.replaces === 'grad') facts.pg = met ? n.P + rng.int(0, 10) : n.P - rng.int(1, 4);
  else if (exception.replaces === 'test') facts.iv = met ? 60 + rng.int(0, 15) : rng.int(Math.max(n.iv, 45), 59);
  else if (exception.replaces === 'exp') facts.dbf = met;
  else if (exception.replaces === 'age' && facts.dob !== undefined) {
    // An older candidate's work experience: enough, or one year short, of what the exception asks.
    const age = completedYears(facts.dob, policy.asOn);
    facts.joined = yearsAgo(policy.asOn, met ? Math.min(n.E + rng.int(0, 3), age - 19) : n.E - 1, rng.int(1, 300));
  }
}

/** Facts an exception reads that a description would leave out to make the data inadequate. */
const exceptionOnlyFields = (exception) => ({ grad: ['pg'], test: ['iv'], exp: ['dbf'], age: ['joined'] })[exception.replaces];

/** A candidate aimed at `target`; null when the aim misses (decide is the judge). */
function makeCandidate(rng, policy, target) {
  const ids = policy.conditions.map((c) => c.id);
  const excepted = policy.exceptions.map((e) => e.replaces);
  const plain = ids.filter((id) => !excepted.includes(id));
  const edges = ['ageMax', 'ageMin', 'grad', 'test', ...(ids.includes('exp') ? ['exp'] : [])];
  let facts;
  if (target === 'selected') {
    facts = goodFacts(rng, policy, rng.chance(0.6) ? rng.pick(edges) : null);
    // Sometimes a fact only an exception asks about is given, or left out: neither matters.
    if (rng.chance(0.3)) setException(rng, policy, facts, rng.pick(policy.exceptions), rng.chance(0.5));
  } else if (target === 'refer0' || target === 'refer1') {
    const exception = policy.exceptions.find((e) => `refer${e.refer}` === target);
    facts = goodFacts(rng, policy, rng.chance(0.3) ? rng.pick(edges.filter((x) => !x.startsWith(exception.replaces))) : null);
    failCondition(rng, policy, facts, exception.replaces, { inBand: true, edge: rng.chance(0.3) });
    setException(rng, policy, facts, exception, true);
  } else if (target === 'not') {
    facts = goodFacts(rng, policy, null);
    const mode = rng.pick(['plain', 'plain', 'exception-fails', 'two', 'decided-despite-missing']);
    if (mode === 'plain' || mode === 'decided-despite-missing') {
      const id = rng.pick(plain);
      failCondition(rng, policy, facts, id, { edge: rng.chance(0.5) });
      if (mode === 'decided-despite-missing') {
        const other = rng.pick(ids.filter((x) => x !== id));
        delete facts[{ age: 'dob', grad: 'grad', exp: 'joined', test: 'test', iv: 'iv', bond: 'bond' }[other]];
      }
    } else if (mode === 'exception-fails') {
      const exception = rng.pick(policy.exceptions);
      failCondition(rng, policy, facts, exception.replaces, { inBand: true });
      setException(rng, policy, facts, exception, false);
    } else {
      // Two failures, one of them with its exception met: still not selected.
      const exception = rng.pick(policy.exceptions);
      failCondition(rng, policy, facts, exception.replaces, { inBand: true });
      setException(rng, policy, facts, exception, true);
      failCondition(rng, policy, facts, rng.pick(plain), {});
    }
  } else {
    facts = goodFacts(rng, policy, null);
    const mode = rng.pick(['missing', 'exception-missing', 'other-missing']);
    const fieldFor = { age: 'dob', grad: 'grad', exp: 'joined', test: 'test', iv: 'iv', bond: 'bond' };
    if (mode === 'missing') {
      delete facts[fieldFor[rng.pick(ids)]];
      // A fact only an exception asks about may also be given: it changes nothing.
      if (rng.chance(0.3)) setException(rng, policy, facts, rng.pick(policy.exceptions), true);
    } else {
      const exception = rng.pick(policy.exceptions);
      failCondition(rng, policy, facts, exception.replaces, { inBand: true });
      setException(rng, policy, facts, exception, true);
      if (mode === 'exception-missing') for (const f of exceptionOnlyFields(exception)) delete facts[f];
      else {
        const others = ids.filter((id) => id !== exception.replaces && !exceptionOnlyFields(exception).includes(fieldFor[id]));
        delete facts[fieldFor[rng.pick(others)]];
      }
    }
  }
  return decide(policy, facts).outcome === target ? facts : null;
}

/* ------------------------------ words ------------------------------ */

function describe(policy, facts, [name, sex]) {
  const he = sex === 'm' ? 'He' : 'She';
  const first = name.split(' ')[0];
  const s = [];
  if (facts.dob !== undefined) s.push(`${name} was born on ${dateText(facts.dob)}.`);
  const subject = s.length ? he : name;
  const parts = [];
  if (facts.grad !== undefined) parts.push(`${subject} graduated with ${facts.grad}% marks${facts.pg !== undefined ? ` and has a postgraduate degree with ${facts.pg}% marks` : ''}.`);
  else if (facts.pg !== undefined) parts.push(`${subject} has a postgraduate degree with ${facts.pg}% marks.`);
  const who = () => (s.length || parts.length ? he : name);
  s.push(...parts);
  if (facts.joined !== undefined) s.push(`${who()} has been working since ${dateText(facts.joined)}, after graduation.`);
  if (facts.dbf !== undefined) s.push(`${who()} ${facts.dbf ? 'holds' : 'does not hold'} a diploma in banking and finance.`);
  const scores = [facts.test !== undefined ? `${facts.test}% in the written test` : null, facts.iv !== undefined ? `${facts.iv}% in the interview` : null].filter(Boolean);
  if (scores.length) s.push(`${who()} scored ${scores.join(' and ')}.`);
  if (facts.bond !== undefined) s.push(`${who()} ${facts.bond ? 'is' : 'is not'} willing to sign the bond.`);
  return { text: s.join(' '), first };
}

const FIELDS = {
  dob: { label: 'Age' },
  grad: { label: 'Graduation', show: (v) => `${v}%` },
  pg: { label: 'Postgraduate degree', show: (v) => `${v}%` },
  joined: { label: 'Work experience' },
  test: { label: 'Written test', show: (v) => `${v}%` },
  iv: { label: 'Interview', show: (v) => `${v}%` },
  bond: { label: 'Bond', show: (v) => (v ? 'willing' : 'not willing') },
  dbf: { label: 'Diploma in banking and finance', show: (v) => (v ? 'holds one' : 'does not hold one') }
};

const HINT = {
  'all-met': 'Check each boundary word: does "at least" or "not more than" include the value given?',
  'exception-met': 'Exactly one condition fails. Does an exception replace it, and is everything else met?',
  'exception-failed': 'One condition fails. Check its exception number by number.',
  'two-failed': 'Count the failures. An exception needs every other condition met.',
  'failed-no-exception': 'A condition fails that no exception covers. Can a missing fact still change that?',
  'condition-unknown': 'Is every condition shown to be met, or is something simply not mentioned?',
  'exception-unknown': 'A condition fails. Can its exception be checked from what is given?',
  'other-unknown': 'The exception fits, but is every other condition shown to be met?'
};

const MISTAKES = {
  'all-met': ['Rejecting a candidate who sits exactly on an "at least" or "not more than" boundary.', 'Counting age as the difference of the years without checking the birthday.'],
  'exception-met': ['Choosing "not selected" without looking at the exceptions.', 'Choosing "selected": an exception refers the case, it never selects.'],
  'exception-failed': ['Applying the exception without checking its own requirement.', 'Treating a value one short of the exception\'s threshold as enough.'],
  'two-failed': ['Using an exception while a second condition also fails.', 'Referring the case to the authority of the first exception checked.'],
  'failed-no-exception': ['Choosing "data inadequate" when a definite failure already decides the case.', 'Reading "more than" as "at least", or counting an age one year too low.'],
  'condition-unknown': ['Treating a fact that is not mentioned as a failed condition.', 'Assuming a fact that is not mentioned is met.'],
  'exception-unknown': ['Assuming the exception fails because its facts are not given.', 'Assuming the exception holds and referring the case.'],
  'other-unknown': ['Referring the case without checking that every other condition is met.', 'Choosing "not selected": the missing fact may be met.']
};

function solution(policy, facts, person) {
  const { text, first } = describe(policy, facts, person);
  const { decision, steps, why } = explain(policy, facts, { name: first, fields: FIELDS });
  const others = OUTCOMES.filter((o) => o !== decision.outcome).map((o) => why[o]);
  return {
    question: text,
    explanation: `${steps.at(-1)} ${others.join(' ')}`,
    solutionSteps: steps,
    method: 'Mark each condition met, not met or not given on the stated date; failures first, then the exception for a single failure, then missing facts.',
    hints: [`Count every age and length of experience on ${dateText(policy.asOn)}, and mark each condition ✓, ✗ or ?.`, HINT[decision.reason]],
    commonMistakes: MISTAKES[decision.reason]
  };
}

/* ------------------------------ templates ------------------------------ */

const AUTH_BASIC = ['Regional Manager', 'Zonal Manager'];
const AUTH_CANDIDATE = ['General Manager', 'Executive Director'];
const AUTH_SET = ['Vice-President (HR)', 'Chief Executive Officer'];

const SPECS = {
  basic: { kinds: ['age', 'grad', 'test', 'bond'], exceptionPool: ['grad', 'test', 'age'], authorities: AUTH_BASIC },
  candidate: { kinds: ['age', 'grad', 'exp', 'testStrict', 'iv'], exceptionPool: ['grad', 'test', 'age', 'exp'], authorities: AUTH_CANDIDATE },
  set: { kinds: ['age', 'grad', 'exp', 'testStrict', 'iv', 'bond'], exceptionPool: ['grad', 'test', 'age', 'exp'], authorities: AUTH_SET }
};

/** The age exception needs work experience, so it is offered only where experience is a condition too. */
function policyFor(rng, spec) {
  const pool = spec.kinds.includes('exp') ? spec.exceptionPool : spec.exceptionPool.filter((k) => k !== 'age');
  return makePolicy(rng, { ...spec, exceptionPool: pool });
}

function oneCandidate(rng, policy, person, target = rng.pick(OUTCOMES)) {
  for (let i = 0; i < 6; i++) {
    const facts = makeCandidate(rng, policy, target);
    if (facts) return { facts, person };
  }
  return null;
}

/** Shared by every template: the fixed options, the two deciders. */
const decisionBase = (authorities) => ({
  topicId: TOPIC,
  type: 'single_choice',
  optionOrder: outcomeTexts(authorities),
  optionCount: 5,
  formatValue: (v) => v,
  tags: ['bank'],
  answer: ({ policy, facts }) => outcomeTexts(policy.authorities)[OUTCOMES.indexOf(decide(policy, facts).outcome)],
  distractors: ({ policy }) => outcomeTexts(policy.authorities).map((value) => ({ value, why: 'a different course of action' })),
  // Every missing fact tried at every value that matters, each complete case decided on its own.
  verify: ({ policy, facts }, value) => {
    const outcome = decideByCases(policy, facts);
    return OUTCOMES.includes(outcome) && outcomeTexts(policy.authorities)[OUTCOMES.indexOf(outcome)] === value;
  }
});

function singleTemplate(id, difficulty, spec, conceptId, formulaIds, estimatedSeconds) {
  return {
    ...decisionBase(spec.authorities),
    id,
    version: 1,
    conceptId,
    difficulty,
    formulaIds,
    estimatedSeconds,
    params(rng) {
      const policy = policyFor(rng, spec);
      const made = oneCandidate(rng, policy, rng.pick(PEOPLE));
      return made && { policy, ...made };
    },
    render({ policy, facts, person }) {
      return { context: policyContext(policy), ...solution(policy, facts, person) };
    }
  };
}

const decisionSet = defineSet({
  id: 'set-elg-decision',
  version: 1,
  topicId: TOPIC,
  conceptId: 'elg-exceptions',
  difficulty: 'complex',
  name: 'Decision making: one block, five candidates',
  shared(rng) {
    const policy = policyFor(rng, SPECS.set);
    // Five outcomes for the five candidates, at least three of them different, as in a real set.
    const targets = [0, 1, 2, 3, 4].map(() => rng.pick(OUTCOMES));
    if (new Set(targets).size < 3) return null;
    return { policy, targets, people: rng.shuffle(PEOPLE).slice(0, 5) };
  },
  stimulus: ({ policy }) => ({ context: policyContext(policy) }),
  parts: [0, 1, 2, 3, 4].map((k) => ({
    key: `candidate-${k + 1}`,
    ...decisionBase(AUTH_SET),
    formulaIds: ['elg-order-f', 'elg-exception-f', 'elg-missing-f'],
    estimatedSeconds: 90,
    pick(shared, rng) {
      // Each part draws its own numbers: skip ahead by an amount that differs per part.
      for (let i = 0; i < 11 * k; i++) rng.next();
      return oneCandidate(rng, shared.policy, shared.people[k], shared.targets[k]);
    },
    render({ policy, facts, person }) {
      return solution(policy, facts, person);
    }
  }))
});

export const ELIGIBILITY_SETS = [decisionSet];

export const eligibilityTemplates = [
  singleTemplate('elg-gen-basic', 'easy', SPECS.basic, 'elg-format', ['elg-order-f', 'elg-boundary-f'], 50),
  singleTemplate('elg-gen-candidate', 'medium', SPECS.candidate, 'elg-exceptions', ['elg-exception-f', 'elg-age-f', 'elg-missing-f'], 75),
  ...decisionSet.parts
];

export { makePolicy, makeCandidate, policyFor, SPECS };
