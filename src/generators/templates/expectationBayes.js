/**
 * Conditional probability, Bayes and expected value (expectation-bayes).
 *
 * Every answer is an exact fraction, printed as text ("9/58"). Answers come
 * from the formulas (Bayes, total probability, E = Σ x·p, linearity, 1/p);
 * each `verify` gets there another way: counting a whole population in
 * natural frequencies, listing every (outcome, mood) pair for a liar's
 * report, adding the payout of every face, listing every sequence of rolls,
 * summing the waiting-time series numerically, or listing every ball.
 *
 * The bag-chosen-by-a-die Bayes question is already the hard-tier template
 * hard-prob-bayes-bags (catHard.js); the total-probability template here asks
 * for P(colour) instead, with a coin choosing the bag.
 */

import { nearlyEqual } from '../core.js';
import { add, div, frac, fracText, mul, parseFrac, sub, value, ONE } from '../../utils/probability/fractions.js';
import { bayesTree } from '../../utils/probability/probTree.js';

const TOPIC = 'expectation-bayes';
const text = (n, d) => fracText(frac(n, d));
const rupees = (f) => `₹${fracText(f)}`;
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const lcm = (a, b) => (a / gcd(a, b)) * b;

/* --------------------------- screening tests --------------------------- */

const TEST_STORIES = [
  { intro: (n) => `1 person in ${n} in a town carries a virus.`, test: 'A test', has: 'the carriers', not: 'the people who do not carry it', pick: 'A person chosen at random tests positive.', ask: 'the person carries the virus', are: 'carriers', cause: 'Carrier', other: 'Not carrier', seen: 'Positive', unseen: 'Negative' },
  { intro: (n) => `1 email in ${n} reaching an inbox is spam.`, test: 'A filter', has: 'the spam emails', not: 'the genuine emails', pick: 'An email is flagged.', ask: 'it is spam', are: 'spam', cause: 'Spam', other: 'Genuine', seen: 'Flagged', unseen: 'Not flagged' },
  { intro: (n) => `1 part in ${n} from a supplier is faulty.`, test: 'An inspection', has: 'the faulty parts', not: 'the sound parts', pick: 'A part is rejected.', ask: 'it is faulty', are: 'faulty', cause: 'Faulty', other: 'Sound', seen: 'Rejected', unseen: 'Passed' },
  { intro: (n) => `1 loan applicant in ${n} will default.`, test: 'A screening model', has: 'those who will default', not: 'those who will repay', pick: 'An applicant is flagged as risky.', ask: 'the applicant will default', are: 'going to default', cause: 'Defaults', other: 'Repays', seen: 'Flagged', unseen: 'Not flagged' }
];

const testBayes = {
  id: 'eb-gen-test-bayes',
  version: 1,
  topicId: TOPIC,
  conceptId: 'eb-bayes',
  difficulty: 'medium',
  type: 'single_choice',
  formulaIds: ['eb-bayes-f', 'eb-total-f'],
  estimatedSeconds: 90,
  formatValue: (v) => v,
  params(rng) {
    const n = rng.pick([10, 20, 25, 40, 50, 100]);
    const [s, sd] = rng.pick([[9, 10], [4, 5], [3, 4], [19, 20], [7, 10], [17, 20]]);
    const [f, fd] = rng.pick([[1, 10], [1, 20], [1, 25], [1, 50], [3, 100], [1, 5]]);
    // A rare condition and an accurate test: the case the question is about.
    if (f / fd >= s / sd) return null;
    return { n, s, sd, f, fd, story: rng.int(0, TEST_STORIES.length - 1) };
  },
  answer({ n, s, sd, f, fd }) {
    const joint = mul(frac(1, n), frac(s, sd));
    const evidence = add(joint, mul(frac(n - 1, n), frac(f, fd)));
    return fracText(div(joint, evidence));
  },
  distractors({ n, s, sd, f, fd }) {
    const joint = mul(frac(1, n), frac(s, sd));
    const evidence = add(joint, mul(frac(n - 1, n), frac(f, fd)));
    return [
      { value: text(s, sd), why: 'the detection rate P(positive | condition), the reverse condition' },
      { value: fracText(joint), why: 'P(condition and positive), not divided by P(positive)' },
      { value: fracText(evidence), why: 'P(positive), the total' },
      { value: text(1, n), why: 'the chance before the test' },
      { value: fracText(div(frac(s, sd), add(frac(s, sd), frac(f, fd)))), why: 'ignored how rare the condition is' }
    ];
  },
  // Natural frequencies: a whole population, every count a whole number.
  verify({ n, s, sd, f, fd }, answer) {
    const N = n * lcm(sd, fd);
    const carriers = N / n;
    const truePositives = (carriers / sd) * s;
    const falsePositives = ((N - carriers) / fd) * f;
    if (!Number.isInteger(truePositives) || !Number.isInteger(falsePositives)) return false;
    return answer === text(truePositives, truePositives + falsePositives);
  },
  render({ n, s, sd, f, fd, story }, ctx) {
    const st = TEST_STORIES[story];
    const joint = mul(frac(1, n), frac(s, sd));
    const falseJoint = mul(frac(n - 1, n), frac(f, fd));
    const evidence = add(joint, falseJoint);
    const N = n * lcm(sd, fd);
    const tp = ((N / n) / sd) * s;
    const fp = ((N - N / n) / fd) * f;
    return {
      question: `${st.intro(n)} ${st.test} picks out ${s} in ${sd} of ${st.has}, but it also wrongly picks out ${f} in ${fd} of ${st.not}. ${st.pick} What is the probability that ${st.ask}?`,
      figure: {
        ...bayesTree({ causes: [st.cause, st.other], outcomes: [st.seen, st.unseen], priors: [frac(1, n), frac(n - 1, n)], likelihoods: [frac(s, sd), frac(f, fd)] }),
        caption: 'The two stages, with the evidence marked',
        ariaSummary: `Probability tree: ${st.cause} with 1/${n}, then ${st.seen} ${s}/${sd}; ${st.other} with ${n - 1}/${n}, then ${st.seen} ${f}/${fd}. The ${st.seen.toLowerCase()} leaves are marked.`
      },
      explanation: `Out of ${N}: ${N / n} are ${st.are}, and ${tp} of them are picked out; ${N - N / n} are not, and ${fp} of them are wrongly picked out. So ${tp} of the ${tp + fp} picked out are ${st.are}: ${ctx.fmt(this.answer({ n, s, sd, f, fd }))}. By Bayes: (1/${n} × ${s}/${sd}) ÷ (1/${n} × ${s}/${sd} + ${n - 1}/${n} × ${f}/${fd}) = ${fracText(joint)} ÷ ${fracText(evidence)}. The detection rate ${s}/${sd} is the chance the other way round.`,
      solutionSteps: [
        `True path: 1/${n} × ${s}/${sd} = ${fracText(joint)}.`,
        `False path: ${n - 1}/${n} × ${f}/${fd} = ${fracText(falseJoint)}.`,
        `Total picked out: ${fracText(evidence)}.`,
        `Answer: ${fracText(joint)} ÷ ${fracText(evidence)} = ${this.answer({ n, s, sd, f, fd })}.`
      ],
      method: 'Bayes: the true path\'s share of all the marked paths (or count a population).',
      hints: ['Two kinds are picked out: the real cases and the false alarms.', `Imagine ${N} of them and count each kind.`],
      commonMistakes: [`Answering ${s}/${sd}, the detection rate, which is P(picked out | real case).`, 'Forgetting the false alarms from the large group without the condition.']
    };
  }
};

/* ----------------------------- liar's report ----------------------------- */

// An event as `count` favourable outcomes of `of` equally likely ones.
const EVENTS = [
  { what: 'rolls a fair die', report: 'whether it shows a six', says: 'says it is a six', is: 'it really is a six', count: 1, of: 6 },
  { what: 'rolls a fair die', report: 'whether it shows a number above 4', says: 'says it is above 4', is: 'it really is above 4', count: 2, of: 6 },
  { what: 'draws a card from a full pack', report: 'whether it is a spade', says: 'says it is a spade', is: 'it really is a spade', count: 13, of: 52 },
  { what: 'draws a card from a full pack', report: 'whether it is an ace', says: 'says it is an ace', is: 'it really is an ace', count: 4, of: 52 },
  { what: 'rolls a fair die', report: 'whether it shows a 1 or a 2', says: 'says it shows a 1 or a 2', is: 'it really does', count: 2, of: 6 }
];
const NAMES = ['Ravi', 'Meena', 'Arjun', 'Kavya', 'Imran', 'Leela', 'Suresh', 'Nisha'];

const liar = {
  id: 'eb-gen-liar',
  version: 1,
  topicId: TOPIC,
  conceptId: 'eb-bayes',
  difficulty: 'medium',
  type: 'single_choice',
  formulaIds: ['eb-bayes-f', 'eb-liar-f'],
  estimatedSeconds: 80,
  formatValue: (v) => v,
  params(rng) {
    const [t, td] = rng.pick([[3, 4], [4, 5], [2, 3], [5, 6], [7, 10], [3, 5], [9, 10]]);
    return { t, td, event: rng.int(0, EVENTS.length - 1), name: rng.pick(NAMES) };
  },
  answer({ t, td, event }) {
    const { count, of } = EVENTS[event];
    const p = frac(count, of);
    const truth = mul(p, frac(t, td));
    return fracText(div(truth, add(truth, mul(sub(ONE, p), frac(td - t, td)))));
  },
  distractors({ t, td, event }) {
    const { count, of } = EVENTS[event];
    const p = frac(count, of);
    const truth = mul(p, frac(t, td));
    const says = add(truth, mul(sub(ONE, p), frac(td - t, td)));
    return [
      { value: text(t, td), why: 'the truth rate' },
      { value: fracText(says), why: 'the chance of the report' },
      { value: fracText(p), why: 'ignored the report' },
      { value: fracText(truth), why: 'P(event and truth), not divided' },
      { value: fracText(sub(ONE, div(truth, says))), why: 'the chance the report is a lie' }
    ];
  },
  // List every (outcome, mood) pair: `of` outcomes × `td` equally likely moods, t of them truthful.
  verify({ t, td, event }, answer) {
    const { count, of } = EVENTS[event];
    let saysYes = 0;
    let saysYesAndTrue = 0;
    for (let outcome = 0; outcome < of; outcome++) {
      const happened = outcome < count;
      for (let mood = 0; mood < td; mood++) {
        const honest = mood < t;
        const says = honest ? happened : !happened;
        if (says) {
          saysYes += 1;
          if (happened) saysYesAndTrue += 1;
        }
      }
    }
    return answer === text(saysYesAndTrue, saysYes);
  },
  render({ t, td, event, name }) {
    const e = EVENTS[event];
    const p = frac(e.count, e.of);
    const q = sub(ONE, p);
    const truth = mul(p, frac(t, td));
    const lie = mul(q, frac(td - t, td));
    const answer = this.answer({ t, td, event });
    return {
      question: `${name} tells the truth ${t} times out of ${td}. ${name} ${e.what} out of your sight, reports only ${e.report}, and ${e.says}. What is the probability that ${e.is}?`,
      explanation: `Two paths give that report: the event happened and ${name} told the truth, ${fracText(p)} × ${t}/${td} = ${fracText(truth)}; or it did not happen and ${name} lied, ${fracText(q)} × ${td - t}/${td} = ${fracText(lie)}. The chance it is true = ${fracText(truth)} ÷ (${fracText(truth)} + ${fracText(lie)}) = ${answer}. The truth rate ${t}/${td} is not the answer: it ignores how likely the event was in the first place.`,
      solutionSteps: [`Event and truth: ${fracText(p)} × ${t}/${td} = ${fracText(truth)}.`, `No event and a lie: ${fracText(q)} × ${td - t}/${td} = ${fracText(lie)}.`, `Answer: ${fracText(truth)} ÷ ${fracText(add(truth, lie))} = ${answer}.`],
      method: 'Two paths lead to the report; the true one\'s share is the answer.',
      hints: ['List the ways the report can come about.', 'One path is "it happened and the truth", the other "it did not happen and a lie".'],
      commonMistakes: [`Giving the truth rate ${t}/${td}.`, 'Leaving out the lie path, which matters most when the event is unlikely.']
    };
  }
};

/* ------------------------------ fair price ------------------------------ */

const FACE_SETS = [
  { faces: [6], words: 'a 6' },
  { faces: [1], words: 'a 1' },
  { faces: [4, 5], words: 'a 4 or a 5' },
  { faces: [5, 6], words: 'a 5 or a 6' },
  { faces: [2, 3, 5], words: 'a prime number (2, 3 or 5)' },
  { faces: [1, 2], words: 'a 1 or a 2' },
  { faces: [1, 3], words: 'a 1 or a 3' }
];

const fairPrice = {
  id: 'eb-gen-fair-price',
  version: 1,
  topicId: TOPIC,
  conceptId: 'eb-expectation',
  difficulty: 'easy',
  type: 'single_choice',
  formulaIds: ['eb-fair-f', 'eb-ev-f'],
  estimatedSeconds: 55,
  formatValue: (v) => v,
  params(rng) {
    const a = rng.int(0, FACE_SETS.length - 1);
    const b = rng.int(0, FACE_SETS.length - 1);
    const A = FACE_SETS[a].faces;
    const B = FACE_SETS[b].faces;
    if (A.some((x) => B.includes(x))) return null;
    const X = 6 * rng.int(2, 8);
    const Y = 3 * rng.int(1, 5);
    if (Y >= X) return null;
    // A whole-rupee fair fee.
    if ((X * A.length + Y * B.length) % 6) return null;
    return { a, b, X, Y };
  },
  answer({ a, b, X, Y }) {
    return rupees(frac(X * FACE_SETS[a].faces.length + Y * FACE_SETS[b].faces.length, 6));
  },
  distractors({ a, b, X, Y }) {
    const na = FACE_SETS[a].faces.length;
    const nb = FACE_SETS[b].faces.length;
    return [
      { value: rupees(frac(X + Y, 3)), why: 'averaged the three prizes (X, Y and 0)' },
      { value: rupees(frac(X + Y, 2)), why: 'averaged the two prizes' },
      { value: rupees(frac(X + Y, 6)), why: 'one face for each prize' },
      { value: rupees(frac(X * na, 6)), why: 'left out the smaller prize' },
      { value: rupees(frac(X * na + Y * nb, 1)), why: 'forgot to divide by 6' }
    ];
  },
  // Add up the payout of every face.
  verify({ a, b, X, Y }, answer) {
    let total = 0;
    for (let face = 1; face <= 6; face++) total += FACE_SETS[a].faces.includes(face) ? X : FACE_SETS[b].faces.includes(face) ? Y : 0;
    return answer === `₹${text(total, 6)}`;
  },
  render({ a, b, X, Y }) {
    const A = FACE_SETS[a];
    const B = FACE_SETS[b];
    const answer = this.answer({ a, b, X, Y });
    return {
      question: `A stall charges a fee to roll a fair die once. It pays ₹${X} for ${A.words}, ₹${Y} for ${B.words}, and nothing otherwise. What fee makes the game fair?`,
      explanation: `A fair fee equals the expected prize. ${A.words[0].toUpperCase()}${A.words.slice(1)} has probability ${A.faces.length}/6 and ${B.words} ${B.faces.length}/6, so the expected prize = ${X} × ${A.faces.length}/6 + ${Y} × ${B.faces.length}/6 = ${answer}. Averaging the prize amounts ignores how likely each one is.`,
      solutionSteps: [`P(₹${X}) = ${A.faces.length}/6; P(₹${Y}) = ${B.faces.length}/6.`, `Expected prize = ${X} × ${A.faces.length}/6 + ${Y} × ${B.faces.length}/6.`, `Fair fee = ${answer}.`],
      method: 'Fair fee = expected prize = Σ prize × probability.',
      hints: ['A game is fair when the fee equals the expected prize.', 'Count the faces that win each prize.'],
      commonMistakes: ['Averaging the prizes without their chances.', 'Counting each prize as one face when it is won on several.']
    };
  }
};

/* -------------------------- linearity: faces seen -------------------------- */

const DICE = [
  { n: 4, words: 'a fair four-sided die (faces 1 to 4)' },
  { n: 6, words: 'a fair die' },
  { n: 8, words: 'a fair eight-sided die (faces 1 to 8)' }
];

const distinctFaces = {
  id: 'eb-gen-distinct-faces',
  version: 1,
  topicId: TOPIC,
  conceptId: 'eb-linearity',
  difficulty: 'complex',
  type: 'single_choice',
  formulaIds: ['eb-linear-f'],
  estimatedSeconds: 110,
  tags: ['cat'],
  formatValue: (v) => v,
  params(rng) {
    const die = rng.int(0, DICE.length - 1);
    const k = rng.int(2, DICE[die].n === 8 ? 3 : 4);
    return { die, k, missing: rng.chance(0.4) };
  },
  answer({ die, k, missing }) {
    const n = DICE[die].n;
    const never = frac((n - 1) ** k, n ** k);
    return fracText(mul(frac(n), missing ? never : sub(ONE, never)));
  },
  distractors({ die, k, missing }) {
    const n = DICE[die].n;
    const never = frac((n - 1) ** k, n ** k);
    const seen = sub(ONE, never);
    return [
      { value: fracText(missing ? frac(n - k) : frac(k)), why: 'assumed no repeats' },
      { value: fracText(missing ? never : seen), why: 'the chance for one face, not times n' },
      { value: fracText(mul(frac(n), missing ? seen : never)), why: 'counted the other kind of face' },
      { value: fracText(mul(frac(k), frac(n - 1, n))), why: 'k × (n − 1)/n' },
      { value: fracText(mul(frac(n), frac(missing ? n - k : k, n))), why: 'k/n per face' }
    ];
  },
  // List every sequence of k rolls and count its different faces.
  verify({ die, k, missing }, answer) {
    const n = DICE[die].n;
    let total = 0;
    const count = n ** k;
    for (let code = 0; code < count; code++) {
      const seen = new Set();
      let c = code;
      for (let i = 0; i < k; i++) {
        seen.add(c % n);
        c = Math.floor(c / n);
      }
      total += missing ? n - seen.size : seen.size;
    }
    return answer === text(total, count);
  },
  render({ die, k, missing }) {
    const { n, words } = DICE[die];
    const never = `(${n - 1}/${n})^${k}`;
    const answer = this.answer({ die, k, missing });
    const what = missing ? 'faces that never appear' : 'different faces that appear';
    return {
      question: `${words[0].toUpperCase()}${words.slice(1)} is rolled ${k} times. What is the expected number of ${what}?`,
      explanation: `Use one indicator per face. A face never appears in ${k} rolls with probability ${never} = ${text((n - 1) ** k, n ** k)}${missing ? '' : `, so it appears with probability ${fracText(sub(ONE, frac((n - 1) ** k, n ** k)))}`}. By linearity, the expected number of ${what} is ${n} × that chance = ${answer}. The rolls can repeat, so the answer is not simply ${missing ? n - k : k}.`,
      solutionSteps: [`P(a given face never appears) = ${never} = ${text((n - 1) ** k, n ** k)}.`, missing ? 'That is the indicator for "this face is missing".' : `P(it appears) = 1 − ${text((n - 1) ** k, n ** k)}.`, `Expected number = ${n} × that = ${answer}.`],
      method: 'Linearity: one 0-or-1 indicator per face, add their chances.',
      hints: ['Think face by face, not roll by roll.', `What is the chance that a particular face never shows in ${k} rolls?`],
      commonMistakes: [`Assuming the ${k} rolls never repeat.`, 'Giving the chance for one face without multiplying by the number of faces.']
    };
  }
};

/* --------------------------- waiting for success --------------------------- */

// Events on two dice, as a test of the pair (a, b), each 1..6.
const DICE_EVENTS = [
  { words: 'the total is 9 or more', test: [9, 'atLeast'] },
  { words: 'the total is 10 or more', test: [10, 'atLeast'] },
  { words: 'the total is 8 or more', test: [8, 'atLeast'] },
  { words: 'the total is 6', test: [6, 'equal'] },
  { words: 'the total is 7', test: [7, 'equal'] },
  { words: 'the total is 5', test: [5, 'equal'] },
  { words: 'they show a doublet (both the same)', test: [0, 'double'] },
  { words: 'at least one of them shows a six', test: [6, 'some'] },
  { words: 'both show odd numbers', test: [0, 'bothOdd'] },
  { words: 'the total is 4', test: [4, 'equal'] },
  { words: 'the total is 8', test: [8, 'equal'] },
  { words: 'the total is 9', test: [9, 'equal'] },
  { words: 'the total is 10', test: [10, 'equal'] },
  { words: 'the total is 11', test: [11, 'equal'] },
  { words: 'the total is 7 or more', test: [7, 'atLeast'] },
  { words: 'the total is 11 or more', test: [11, 'atLeast'] },
  { words: 'the total is a prime number', test: [0, 'prime'] },
  { words: 'the product of the two numbers is even', test: [0, 'productEven'] },
  { words: 'the two numbers differ by exactly 3', test: [3, 'differ'] }
];
const PRIMES = [2, 3, 5, 7, 11];
const hits = ([x, kind], a, b) =>
  kind === 'atLeast' ? a + b >= x
    : kind === 'equal' ? a + b === x
      : kind === 'double' ? a === b
        : kind === 'some' ? a === x || b === x
          : kind === 'prime' ? PRIMES.includes(a + b)
            : kind === 'productEven' ? (a * b) % 2 === 0
              : kind === 'differ' ? Math.abs(a - b) === x
                : a % 2 === 1 && b % 2 === 1;
/** Favourable pairs, counted by formula rather than by listing. */
function favourable([x, kind]) {
  if (kind === 'double') return 6;
  if (kind === 'some') return 11;
  if (kind === 'bothOdd') return 9;
  if (kind === 'productEven') return 36 - 9;
  if (kind === 'differ') return 2 * (6 - x);
  const ways = (s) => (s < 2 || s > 12 ? 0 : 6 - Math.abs(s - 7));
  if (kind === 'prime') return PRIMES.reduce((t, p) => t + ways(p), 0);
  if (kind === 'equal') return ways(x);
  let total = 0;
  for (let s = x; s <= 12; s++) total += ways(s);
  return total;
}

const waiting = {
  id: 'eb-gen-waiting',
  version: 1,
  topicId: TOPIC,
  conceptId: 'eb-waiting',
  difficulty: 'easy',
  type: 'single_choice',
  formulaIds: ['eb-geom-f'],
  estimatedSeconds: 55,
  formatValue: (v) => v,
  params(rng) {
    return { event: rng.int(0, DICE_EVENTS.length - 1) };
  },
  answer: ({ event }) => text(36, favourable(DICE_EVENTS[event].test)),
  distractors({ event }) {
    const c = favourable(DICE_EVENTS[event].test);
    return [
      { value: text(c, 36), why: 'p itself' },
      { value: text(36 - c, c), why: 'failures only, (1 − p)/p' },
      { value: text(36, 36 - c), why: '1/(1 − p)' },
      { value: text(18, c), why: 'halved' }
    ];
  },
  // List the 36 pairs for p, then add n·p(1 − p)^(n − 1) until the terms vanish.
  verify({ event }, answer) {
    let c = 0;
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (hits(DICE_EVENTS[event].test, a, b)) c += 1;
    const p = c / 36;
    let expected = 0;
    for (let k = 1; k <= 5000; k++) expected += k * p * (1 - p) ** (k - 1);
    return nearlyEqual(expected, value(parseFrac(answer)), 1e-9);
  },
  render({ event }) {
    const e = DICE_EVENTS[event];
    const c = favourable(e.test);
    const answer = this.answer({ event });
    return {
      question: `Two fair dice are thrown together, again and again, until ${e.words}. What is the expected number of throws, counting the last one?`,
      explanation: `${c} of the 36 equally likely outcomes succeed, so each throw succeeds with p = ${text(c, 36)}. The expected number of throws up to and including the first success is 1/p = ${answer}. (1 − p)/p = ${text(36 - c, c)} would count only the failed throws.`,
      solutionSteps: [`Favourable outcomes: ${c} of 36.`, `p = ${text(c, 36)}.`, `Expected throws = 1/p = ${answer}.`],
      method: 'Count outcomes for p; expected tries to a first success = 1/p.',
      hints: ['Find the chance that one throw succeeds by counting the 36 outcomes.', 'The expected number of tries to a first success is 1/p.'],
      commonMistakes: ['Giving p instead of 1/p.', 'Counting only the failures, (1 − p)/p.']
    };
  }
};

/* ------------------------------ two witnesses ------------------------------ */

const RATES = [[3, 4], [4, 5], [2, 3], [5, 6], [7, 10], [3, 5], [9, 10]];

const witnesses = {
  id: 'eb-gen-witnesses',
  version: 1,
  topicId: TOPIC,
  conceptId: 'eb-bayes',
  difficulty: 'complex',
  type: 'single_choice',
  formulaIds: ['eb-bayes-f', 'eb-liar-f'],
  estimatedSeconds: 100,
  tags: ['cat'],
  formatValue: (v) => v,
  params(rng) {
    const i = rng.int(0, RATES.length - 1);
    const j = rng.int(0, RATES.length - 1);
    if (i === j) return null;
    const names = rng.shuffle(NAMES).slice(0, 2);
    return { a: RATES[i], b: RATES[j], names };
  },
  answer({ a, b }) {
    const both = mul(frac(...a), frac(...b));
    const lies = mul(frac(a[1] - a[0], a[1]), frac(b[1] - b[0], b[1]));
    return fracText(div(both, add(both, lies)));
  },
  distractors({ a, b }) {
    const both = mul(frac(...a), frac(...b));
    const lies = mul(frac(a[1] - a[0], a[1]), frac(b[1] - b[0], b[1]));
    return [
      { value: fracText(both), why: 'both truthful' },
      { value: fracText(add(both, lies)), why: 'they agree' },
      { value: fracText(sub(ONE, lies)), why: 'at least one truthful' },
      { value: fracText(value(frac(...a)) > value(frac(...b)) ? frac(...a) : frac(...b)), why: 'trusted the better witness' }
    ];
  },
  // List coin × mood × mood: 2 × a[1] × b[1] equally likely cases.
  verify({ a, b }, answer) {
    let agreeHeads = 0;
    let agreeHeadsTrue = 0;
    for (const heads of [true, false]) {
      for (let m = 0; m < a[1]; m++) {
        for (let k = 0; k < b[1]; k++) {
          const saysA = m < a[0] ? heads : !heads;
          const saysB = k < b[0] ? heads : !heads;
          if (saysA && saysB) {
            agreeHeads += 1;
            if (heads) agreeHeadsTrue += 1;
          }
        }
      }
    }
    return answer === text(agreeHeadsTrue, agreeHeads);
  },
  render({ a, b, names }) {
    const [p, q] = names;
    const both = mul(frac(...a), frac(...b));
    const lies = mul(frac(a[1] - a[0], a[1]), frac(b[1] - b[0], b[1]));
    const answer = this.answer({ a, b });
    return {
      question: `A fair coin is tossed where only ${p} and ${q} can see it. ${p} tells the truth ${a[0]} times in ${a[1]} and ${q} ${b[0]} times in ${b[1]}, independently. Both say it showed heads. What is the probability that it did?`,
      explanation: `Heads and both truthful: 1/2 × ${a[0]}/${a[1]} × ${b[0]}/${b[1]} = 1/2 × ${fracText(both)}. Tails and both lying: 1/2 × ${a[1] - a[0]}/${a[1]} × ${b[1] - b[0]}/${b[1]} = 1/2 × ${fracText(lies)}. The 1/2 cancels: P(heads | both say heads) = ${fracText(both)} ÷ (${fracText(both)} + ${fracText(lies)}) = ${answer}. ${fracText(both)} alone forgets that two lies can agree too.`,
      solutionSteps: [`Both truthful: ${a[0]}/${a[1]} × ${b[0]}/${b[1]} = ${fracText(both)}.`, `Both lying: ${a[1] - a[0]}/${a[1]} × ${b[1] - b[0]}/${b[1]} = ${fracText(lies)}.`, `The coin's 1/2 is on both paths and cancels.`, `Answer: ${fracText(both)} ÷ ${fracText(add(both, lies))} = ${answer}.`],
      method: 'Two paths give the agreeing report: both truthful (heads) or both lying (tails).',
      hints: ['When can both of them say heads?', 'Either it was heads and both told the truth, or tails and both lied.'],
      commonMistakes: [`Giving ${fracText(both)}, the chance both tell the truth.`, 'Giving the chance that they agree instead of the chance that agreement is right.']
    };
  }
};

/* --------------------------- total probability --------------------------- */

const total = {
  id: 'eb-gen-total',
  version: 1,
  topicId: TOPIC,
  conceptId: 'eb-total',
  difficulty: 'easy',
  type: 'single_choice',
  formulaIds: ['eb-total-f', 'eb-mult-f'],
  estimatedSeconds: 60,
  formatValue: (v) => v,
  params(rng) {
    const r1 = rng.int(1, 6);
    const b1 = rng.int(1, 6);
    const r2 = rng.int(1, 6);
    const b2 = rng.int(1, 6);
    // Different bag sizes, so pooling the balls gives a different (wrong) answer.
    if (r1 + b1 === r2 + b2) return null;
    return { r1, b1, r2, b2, colour: rng.pick(['red', 'green']) };
  },
  answer({ r1, b1, r2, b2 }) {
    return fracText(add(mul(frac(1, 2), frac(r1, r1 + b1)), mul(frac(1, 2), frac(r2, r2 + b2))));
  },
  distractors({ r1, b1, r2, b2 }) {
    return [
      { value: text(r1 + r2, r1 + b1 + r2 + b2), why: 'pooled the balls' },
      { value: value(add(frac(r1, r1 + b1), frac(r2, r2 + b2))) < 1 ? fracText(add(frac(r1, r1 + b1), frac(r2, r2 + b2))) : null, why: 'forgot the 1/2' },
      { value: fracText(mul(frac(1, 2), frac(r2, r2 + b2))), why: 'second bag only' },
      { value: fracText(mul(frac(1, 2), frac(r1, r1 + b1))), why: 'first bag only' },
      { value: fracText(mul(frac(r1, r1 + b1), frac(r2, r2 + b2))), why: 'multiplied the two chances' }
    ];
  },
  // List every (coin side, ball) pair, each ball weighted so both bags count equally.
  verify({ r1, b1, r2, b2 }, answer) {
    const n1 = r1 + b1;
    const n2 = r2 + b2;
    let wanted = 0;
    let all = 0;
    for (const [r, n, other] of [[r1, n1, n2], [r2, n2, n1]]) {
      for (let ball = 0; ball < n; ball++) {
        all += other;
        if (ball < r) wanted += other;
      }
    }
    return answer === text(wanted, all);
  },
  render({ r1, b1, r2, b2, colour }) {
    const answer = this.answer({ r1, b1, r2, b2 });
    const p1 = mul(frac(1, 2), frac(r1, r1 + b1));
    const p2 = mul(frac(1, 2), frac(r2, r2 + b2));
    return {
      question: `Bag A holds ${r1} ${colour} and ${b1} white balls; bag B holds ${r2} ${colour} and ${b2} white balls. A fair coin picks the bag (heads A, tails B), and one ball is drawn from it. What is the probability that the ball is ${colour}?`,
      explanation: `Two paths end in ${colour}: bag A, 1/2 × ${r1}/${r1 + b1} = ${fracText(p1)}, and bag B, 1/2 × ${r2}/${r2 + b2} = ${fracText(p2)}. Total: ${answer}. Pooling the balls, ${r1 + r2} of ${r1 + b1 + r2 + b2}, is wrong because the bags hold different numbers of balls, so a ball in the smaller bag is more likely to be drawn.`,
      solutionSteps: [`Bag A path: 1/2 × ${r1}/${r1 + b1} = ${fracText(p1)}.`, `Bag B path: 1/2 × ${r2}/${r2 + b2} = ${fracText(p2)}.`, `P(${colour}) = ${answer}.`],
      method: 'Total probability: multiply along each path, add the paths.',
      hints: ['There are two ways to get the colour: through bag A or through bag B.', 'Each path is 1/2 × the chance of the colour from that bag.'],
      commonMistakes: ['Pooling the balls of both bags.', 'Forgetting the 1/2 for the coin.']
    };
  }
};

export const expectationBayesTemplates = [testBayes, liar, fairPrice, distinctFaces, waiting, witnesses, total];
