/**
 * Question sets (see ../sets.js): one bar graph, caselet, seating or floor
 * puzzle with five questions on it, as bank and campus papers print them.
 * Every part's answer is read from the shared data and checked again from the
 * printed data, the same way as the single-question templates.
 */

import { fmt, nearlyEqual } from '../core.js';
import { defineSet } from '../sets.js';
import { chartOf } from './dataInterpretation.js';
import { seating } from './reasoningSeating.js';
import { puzzles, puzzleClueText } from './reasoningPuzzles.js';
import { nameDistractors } from './reasoningShared.js';
import { clueText, countBetweenFrom, ordinal, personOpposite, personToSide } from '../../utils/reasoning/seating.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const CHANGES = [-40, -25, -20, -15, -10, 10, 15, 20, 25, 30, 40, 50];
const sum = (list) => list.reduce((acc, v) => acc + v, 0);
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const ratio = (a, b) => {
  const g = gcd(a, b) || 1;
  return `${a / g} : ${b / g}`;
};
const others = (answer, values, why) => values.filter((v) => v !== answer).map((value) => ({ value, why }));

/**
 * The first candidate, in random order, that `ok` accepts: a question about it
 * must not be answered by a single printed clue. Null rejects the seed.
 */
function firstFree(rng, candidates, ok) {
  for (const candidate of rng.shuffle(candidates)) if (ok(candidate)) return candidate;
  return null;
}
/** Does any one clue name every one of `words`? Then it gives the answer away. */
const saidOutright = (clues, ...words) => clues.some((text) => words.every((w) => text.includes(w)));
const seatClues = (puzzle) => puzzle.clues.map((c) => clueText(puzzle, c));
const floorClues = (puzzle) => puzzle.clues.map((c) => puzzleClueText(puzzle, c));
const EIGHT = [0, 1, 2, 3, 4, 5, 6, 7];
const FIVE = [0, 1, 2, 3, 4];

/* ================================ bar graph ================================ */

const barSet = defineSet({
  id: 'set-di-bar',
  version: 1,
  topicId: 'di-bar-graphs',
  conceptId: 'bg-compare',
  difficulty: 'medium',
  name: 'Bar graph: two stores, six months',
  shared(rng) {
    const a = MONTHS.map(() => 10 * rng.int(6, 20));
    const b = MONTHS.map(() => 10 * rng.int(6, 20));
    // Store A's six months add to a multiple of 60, so its average is a whole multiple of 10.
    const fits = [];
    for (let v = 60; v <= 200; v += 10) if ((sum(a.slice(0, 5)) + v) % 60 === 0) fits.push(v);
    a[5] = rng.pick(fits);
    // Store B moves by a clean percentage between two months.
    const from = rng.int(0, 4);
    const to = rng.int(from + 1, 5);
    const old = 20 * rng.int(4, 10);
    const pct = rng.pick(CHANGES);
    const next = old + (old * pct) / 100;
    if (next < 50 || next > 240) return null;
    b[from] = old;
    b[to] = next;
    if (a.some((v, i) => v === b[i])) return null;
    const ahead = a.filter((v, i) => v > b[i]).length;
    if (ahead === 0 || ahead === 6) return null;
    const both = a.map((v, i) => v + b[i]);
    const best = Math.max(...both);
    if (both.filter((v) => v === best).length !== 1) return null;
    return { a, b, from, to };
  },
  stimulus: ({ a, b }) => ({
    context: 'Study the bar graph of the monthly sales of two stores and answer the questions that follow.',
    chart: chartOf('bar', 'Monthly sales of two stores (₹ thousand)', '₹ thousand', MONTHS, [
      { label: 'Store A', data: a },
      { label: 'Store B', data: b }
    ])
  }),
  parts: [
    {
      key: 'average',
      conceptId: 'bg-reading',
      difficulty: 'easy',
      type: 'numerical_input',
      formulaIds: ['bg-read-f'],
      estimatedSeconds: 45,
      answer: ({ a }) => sum(a) / 6,
      verify: ({ a }, value) => nearlyEqual(value * 6, sum(a)),
      render: ({ a }) => ({
        question: 'What were Store A’s average monthly sales over the six months, in ₹ thousand?',
        explanation: `Total = ${a.map(fmt).join(' + ')} = ${fmt(sum(a))}. Average = ${fmt(sum(a))} ÷ 6 = ${fmt(sum(a) / 6)}.`,
        solutionSteps: [`Add Store A’s six bars: ${fmt(sum(a))}.`, `Divide by 6: ${fmt(sum(a) / 6)}.`],
        method: 'Average = total ÷ number of months.',
        hints: ['Read only the Store A bars.', 'Add the six values, then divide by 6.'],
        commonMistakes: ['Including Store B’s bars in the total.', 'Dividing by 12 because there are twelve bars.']
      })
    },
    {
      key: 'ahead',
      difficulty: 'easy',
      type: 'numerical_input',
      formulaIds: ['bg-read-f'],
      estimatedSeconds: 40,
      answer: ({ a, b }) => a.filter((v, i) => v > b[i]).length,
      verify: ({ a, b }, value) => MONTHS.reduce((n, _, i) => n + (Math.sign(a[i] - b[i]) === 1 ? 1 : 0), 0) === value,
      render({ a, b }) {
        const months = MONTHS.filter((_, i) => a[i] > b[i]);
        return {
          question: 'In how many of the six months did Store A sell more than Store B?',
          explanation: `Store A was ahead in ${months.join(', ')}: ${months.length} month${months.length === 1 ? '' : 's'}.`,
          solutionSteps: MONTHS.map((m, i) => `${m}: ${fmt(a[i])} vs ${fmt(b[i])} → Store ${a[i] > b[i] ? 'A' : 'B'} ahead.`),
          method: 'Compare the two bars month by month and count.',
          hints: ['Compare the pair of bars for each month.', 'Count only the months where Store A’s bar is taller.'],
          commonMistakes: ['Counting the months where Store B was ahead.']
        };
      }
    },
    {
      key: 'growth',
      conceptId: 'bg-growth',
      type: 'numerical_input',
      unit: '%',
      formulaIds: ['bg-growth-f'],
      estimatedSeconds: 60,
      answer: ({ b, from, to }) => (Math.abs(b[to] - b[from]) / b[from]) * 100,
      verify: ({ b, from, to }, value) => nearlyEqual(b[to], b[from] * (1 + (Math.sign(b[to] - b[from]) * value) / 100)),
      render({ b, from, to }) {
        const rise = b[to] > b[from];
        const change = Math.abs(b[to] - b[from]);
        const pct = (change / b[from]) * 100;
        return {
          question: `By what percentage did Store B’s sales ${rise ? 'increase' : 'decrease'} from ${MONTHS[from]} to ${MONTHS[to]}?`,
          explanation: `Store B sold ${fmt(b[from])} in ${MONTHS[from]} and ${fmt(b[to])} in ${MONTHS[to]}. Change = ${fmt(change)}; ${fmt(change)} ÷ ${fmt(b[from])} × 100 = ${fmt(pct)}%.`,
          solutionSteps: [`Change: ${fmt(b[to])} − ${fmt(b[from])} = ${fmt(b[to] - b[from])}.`, `${fmt(change)} ÷ ${fmt(b[from])} × 100 = ${fmt(pct)}%.`],
          method: 'Percentage change = change ÷ the earlier value × 100.',
          hints: [`Read Store B’s ${MONTHS[from]} and ${MONTHS[to]} bars.`, `Divide the change by the ${MONTHS[from]} value.`],
          commonMistakes: ['Dividing by the later month’s value.', 'Reading Store A’s bars.']
        };
      }
    },
    {
      key: 'best',
      type: 'single_choice',
      formulaIds: ['bg-read-f'],
      formatValue: (v) => v,
      estimatedSeconds: 50,
      answer: ({ a, b }) => {
        const both = a.map((v, i) => v + b[i]);
        return MONTHS[both.indexOf(Math.max(...both))];
      },
      distractors({ a, b }) {
        const both = a.map((v, i) => v + b[i]);
        const byTotal = MONTHS.map((m, i) => [m, both[i]]).sort((x, y) => y[1] - x[1]).map(([m]) => m);
        const singleBest = [MONTHS[a.indexOf(Math.max(...a))], MONTHS[b.indexOf(Math.max(...b))]];
        return others(this.answer({ a, b }), [...singleBest, ...byTotal], 'another month');
      },
      verify: ({ a, b }, value) => {
        const i = MONTHS.indexOf(value);
        return i >= 0 && MONTHS.every((_, j) => j === i || a[j] + b[j] < a[i] + b[i]);
      },
      render({ a, b }, { fmt: show }) {
        const both = a.map((v, i) => v + b[i]);
        return {
          question: 'In which month were the combined sales of the two stores the highest?',
          explanation: `Combined sales: ${MONTHS.map((m, i) => `${m} ${fmt(both[i])}`).join(', ')}. The highest is ${show(this.answer({ a, b }))}.`,
          solutionSteps: MONTHS.map((m, i) => `${m}: ${fmt(a[i])} + ${fmt(b[i])} = ${fmt(both[i])}.`),
          method: 'Add the two bars for each month, then compare the totals.',
          hints: ['The tallest single bar need not give the largest total.', 'Add each pair of bars.'],
          commonMistakes: ['Picking the month with the tallest single bar.']
        };
      }
    },
    {
      key: 'gap',
      type: 'numerical_input',
      formulaIds: ['bg-read-f'],
      estimatedSeconds: 50,
      pick(shared, rng) {
        const [p, q] = rng.shuffle([0, 1, 2, 3, 4, 5]).slice(0, 2);
        const both = (i) => shared.a[i] + shared.b[i];
        return both(p) > both(q) ? { p, q } : both(q) > both(p) ? { p: q, q: p } : null;
      },
      answer: ({ a, b, p, q }) => a[p] + b[p] - (a[q] + b[q]),
      verify: ({ a, b, p, q }, value) => nearlyEqual(a[q] + b[q] + value, a[p] + b[p]),
      render({ a, b, p, q }) {
        const P = a[p] + b[p];
        const Q = a[q] + b[q];
        return {
          question: `By how much (in ₹ thousand) did the combined sales of the two stores in ${MONTHS[p]} exceed those in ${MONTHS[q]}?`,
          explanation: `${MONTHS[p]}: ${fmt(a[p])} + ${fmt(b[p])} = ${fmt(P)}. ${MONTHS[q]}: ${fmt(a[q])} + ${fmt(b[q])} = ${fmt(Q)}. Difference = ${fmt(P - Q)}.`,
          solutionSteps: [`${MONTHS[p]} total: ${fmt(P)}.`, `${MONTHS[q]} total: ${fmt(Q)}.`, `${fmt(P)} − ${fmt(Q)} = ${fmt(P - Q)}.`],
          method: 'Total each month, then subtract.',
          hints: [`Add both stores for ${MONTHS[p]}, then for ${MONTHS[q]}.`, 'Subtract the smaller total from the larger.'],
          commonMistakes: ['Comparing only one store’s bars.']
        };
      }
    }
  ]
});

/* ================================== caselet ================================== */

const caseletSet = defineSet({
  id: 'set-caselet-office',
  version: 1,
  topicId: 'di-caselet',
  conceptId: 'csl-derived',
  difficulty: 'medium',
  name: 'Caselet: an office’s staff',
  shared(rng) {
    const total = 100 * rng.int(4, 15);
    const womenPct = 5 * rng.int(7, 13);
    const wPct = rng.pick([20, 25, 30, 40, 45, 50, 60, 75, 80]);
    const mPct = rng.pick([20, 25, 30, 40, 45, 50, 60, 75, 80]);
    if (wPct === mPct) return null;
    const women = (total * womenPct) / 100;
    const men = total - women;
    const wg = (women * wPct) / 100;
    const mg = (men * mPct) / 100;
    if (!Number.isInteger(wg) || !Number.isInteger(mg)) return null;
    const grads = wg + mg;
    if (!Number.isInteger((grads * 100) / total) || grads * 2 === total) return null;
    if (women - wg === men - mg) return null;
    return { total, womenPct, wPct, mPct, women, men, wg, mg };
  },
  stimulus: ({ total, womenPct, wPct, mPct }) => ({
    context: `Read the information and answer the questions that follow.\nAn office has ${fmt(total)} employees, of whom ${womenPct}% are women and the rest are men. ${wPct}% of the women and ${mPct}% of the men are graduates; everyone else is a non-graduate.`
  }),
  parts: [
    {
      key: 'women-grads',
      conceptId: 'csl-extract',
      difficulty: 'easy',
      type: 'numerical_input',
      formulaIds: ['csl-organize-f'],
      estimatedSeconds: 45,
      answer: ({ wg }) => wg,
      verify: ({ total, womenPct, wPct }, value) => nearlyEqual(value * 100 * 100, total * womenPct * wPct),
      render: ({ total, womenPct, wPct, women, wg }) => ({
        question: 'How many women in the office are graduates?',
        explanation: `Women = ${womenPct}% of ${fmt(total)} = ${fmt(women)}. Graduates among them = ${wPct}% of ${fmt(women)} = ${fmt(wg)}.`,
        solutionSteps: [`Women: ${fmt(total)} × ${womenPct}% = ${fmt(women)}.`, `Women graduates: ${fmt(women)} × ${wPct}% = ${fmt(wg)}.`],
        method: 'Take the percentage of the right base: first of all staff, then of the women.',
        hints: ['Find the number of women first.', `Then take ${wPct}% of the women, not of everyone.`],
        commonMistakes: [`Taking ${wPct}% of all ${fmt(total)} employees.`]
      })
    },
    {
      key: 'men-non-grads',
      type: 'numerical_input',
      formulaIds: ['csl-organize-f'],
      estimatedSeconds: 50,
      answer: ({ men, mg }) => men - mg,
      verify: ({ total, womenPct, mPct }, value) => nearlyEqual(value * 100 * 100, total * (100 - womenPct) * (100 - mPct)),
      render: ({ total, womenPct, mPct, men, mg }) => ({
        question: 'How many men in the office are not graduates?',
        explanation: `Men = ${100 - womenPct}% of ${fmt(total)} = ${fmt(men)}. Non-graduates are ${100 - mPct}% of them: ${fmt(men)} − ${fmt(mg)} = ${fmt(men - mg)}.`,
        solutionSteps: [`Men: ${fmt(total)} × ${100 - womenPct}% = ${fmt(men)}.`, `Men graduates: ${fmt(men)} × ${mPct}% = ${fmt(mg)}.`, `Non-graduates: ${fmt(men)} − ${fmt(mg)} = ${fmt(men - mg)}.`],
        method: 'A 2 × 2 grid (women/men × graduate/not) keeps every number in its place.',
        hints: [`Men are ${100 - womenPct}% of the staff.`, `${100 - mPct}% of the men are not graduates.`],
        commonMistakes: ['Giving the number of men graduates.', 'Using the women’s percentage for the men.']
      })
    },
    {
      key: 'grad-share',
      conceptId: 'csl-relative',
      type: 'numerical_input',
      unit: '%',
      formulaIds: ['csl-relative-f'],
      estimatedSeconds: 60,
      answer: ({ wg, mg, total }) => ((wg + mg) * 100) / total,
      verify: ({ total, womenPct, wPct, mPct }, value) => nearlyEqual(value * 100, womenPct * wPct + (100 - womenPct) * mPct),
      render: ({ total, wg, mg }) => ({
        question: 'What percentage of all the employees are graduates?',
        explanation: `Graduates = ${fmt(wg)} + ${fmt(mg)} = ${fmt(wg + mg)}. ${fmt(wg + mg)} ÷ ${fmt(total)} × 100 = ${fmt(((wg + mg) * 100) / total)}%.`,
        solutionSteps: [`Graduates: ${fmt(wg)} women + ${fmt(mg)} men = ${fmt(wg + mg)}.`, `${fmt(wg + mg)} ÷ ${fmt(total)} × 100 = ${fmt(((wg + mg) * 100) / total)}%.`],
        method: 'Overall share = all graduates ÷ all employees × 100 (a weighted average, not a plain average of the two percentages).',
        hints: ['Count the graduates in both groups.', 'Divide by the whole staff.'],
        commonMistakes: ['Averaging the two percentages directly.']
      })
    },
    {
      key: 'non-grad-ratio',
      conceptId: 'csl-relative',
      type: 'single_choice',
      formulaIds: ['csl-relative-f'],
      formatValue: (v) => v,
      estimatedSeconds: 60,
      answer: ({ women, wg, men, mg }) => ratio(women - wg, men - mg),
      distractors: ({ women, wg, men, mg }) =>
        others(ratio(women - wg, men - mg), [ratio(men - mg, women - wg), ratio(wg, mg), ratio(women, men), ratio(women - wg, mg), ratio(wg, men - mg)], 'a ratio of the wrong groups'),
      verify: ({ women, wg, men, mg }, value) => {
        const [x, y] = value.split(':').map(Number);
        return x > 0 && y > 0 && gcd(x, y) === 1 && nearlyEqual(x * (men - mg), y * (women - wg));
      },
      render: ({ women, wg, men, mg }) => ({
        question: 'What is the ratio of women who are not graduates to men who are not graduates?',
        explanation: `Women non-graduates = ${fmt(women)} − ${fmt(wg)} = ${fmt(women - wg)}. Men non-graduates = ${fmt(men)} − ${fmt(mg)} = ${fmt(men - mg)}. Ratio = ${fmt(women - wg)} : ${fmt(men - mg)} = ${ratio(women - wg, men - mg)}.`,
        solutionSteps: [`Women non-graduates: ${fmt(women - wg)}.`, `Men non-graduates: ${fmt(men - mg)}.`, `Divide both by ${gcd(women - wg, men - mg)}: ${ratio(women - wg, men - mg)}.`],
        method: 'Find both counts, then cancel by their HCF.',
        hints: ['Non-graduates = group − its graduates.', 'Write women first, as the question does.'],
        commonMistakes: ['Writing the ratio the wrong way round.', 'Using the graduates instead of the non-graduates.']
      })
    },
    {
      key: 'difference',
      conceptId: 'csl-multistep',
      type: 'numerical_input',
      formulaIds: ['csl-derived-f'],
      estimatedSeconds: 50,
      answer: ({ total, wg, mg }) => Math.abs(2 * (wg + mg) - total),
      verify: ({ total, wg, mg }, value) => nearlyEqual(Math.abs(wg + mg - (total - wg - mg)), value),
      render({ total, wg, mg }) {
        const g = wg + mg;
        const more = g > total - g;
        return {
          question: `By how many does the number of ${more ? 'graduates' : 'non-graduates'} exceed the number of ${more ? 'non-graduates' : 'graduates'}?`,
          explanation: `Graduates = ${fmt(g)}; non-graduates = ${fmt(total)} − ${fmt(g)} = ${fmt(total - g)}. Difference = ${fmt(Math.abs(2 * g - total))}.`,
          solutionSteps: [`Graduates: ${fmt(wg)} + ${fmt(mg)} = ${fmt(g)}.`, `Non-graduates: ${fmt(total - g)}.`, `Difference: ${fmt(Math.abs(2 * g - total))}.`],
          method: 'Graduates and non-graduates together make the whole staff.',
          hints: ['Find all the graduates first.', 'Non-graduates = total − graduates.'],
          commonMistakes: ['Comparing only the women or only the men.']
        };
      }
    }
  ]
});

/* ============================== circular seating ============================== */

const name = (puzzle, i) => (i === null || i === undefined ? null : puzzle.people[i]);
const seatQuestion = (puzzle, answer) => ({
  explanation: `${seating.layoutText(puzzle, puzzle.truth)} Facing the centre, left is clockwise and right is anticlockwise, so the answer is ${answer}.`,
  solutionSteps: seating.steps(puzzle),
  method: 'Fix one person anywhere (a circle has no first seat), then place the others relative to them.',
  hints: [seating.conventionHint(puzzle), 'Solve the arrangement once; every question in the set reads from the same circle.'],
  commonMistakes: ['Taking left as anticlockwise for people facing the centre.', 'Counting the starting person as the first seat.']
});

const seatingSet = defineSet({
  id: 'set-seating-circle',
  version: 1,
  topicId: 'seating-arrangement',
  conceptId: 'sa-circle',
  difficulty: 'complex',
  name: 'Seating: eight around a table',
  shared(rng) {
    const puzzle = seating.make(rng, { layout: 'circle', n: 8, maxClues: 8 });
    return puzzle ? { puzzle } : null;
  },
  stimulus: ({ puzzle }) => ({ context: `Read the information and answer the questions that follow.\n${seating.contextOf(puzzle)}` }),
  parts: [
    {
      key: 'opposite',
      type: 'single_choice',
      formulaIds: ['sa-circle-f'],
      formatValue: (v) => v,
      estimatedSeconds: 60,
      pick: ({ puzzle }, rng) => {
        const x = firstFree(rng, EIGHT, (i) => !saidOutright(seatClues(puzzle), puzzle.people[i], name(puzzle, personOpposite(puzzle, puzzle.truth, i))));
        return x === null ? null : { x };
      },
      answer: ({ puzzle, x }) => name(puzzle, personOpposite(puzzle, puzzle.truth, x)),
      distractors: ({ puzzle, x }) =>
        nameDistractors(
          name(puzzle, personOpposite(puzzle, puzzle.truth, x)),
          [personToSide(puzzle, puzzle.truth, personOpposite(puzzle, puzzle.truth, x), 'left', 1), personToSide(puzzle, puzzle.truth, personOpposite(puzzle, puzzle.truth, x), 'right', 1)].map((i) => name(puzzle, i)),
          puzzle.people.filter((_, i) => i !== x)
        ),
      verify: ({ puzzle, x }, value) => seating.sameEverywhere(puzzle, value, (a) => name(puzzle, personOpposite(puzzle, a, x))),
      render({ puzzle, x }, { fmt: show }) {
        return { question: `Who sits opposite ${puzzle.people[x]}?`, ...seatQuestion(puzzle, show(this.answer({ puzzle, x }))) };
      }
    },
    {
      key: 'second-left',
      type: 'single_choice',
      formulaIds: ['sa-circle-f'],
      formatValue: (v) => v,
      estimatedSeconds: 50,
      pick: ({ puzzle }, rng) => {
        const x = firstFree(rng, EIGHT, (i) => !saidOutright(seatClues(puzzle), puzzle.people[i], name(puzzle, personToSide(puzzle, puzzle.truth, i, 'left', 2))));
        return x === null ? null : { x };
      },
      answer: ({ puzzle, x }) => name(puzzle, personToSide(puzzle, puzzle.truth, x, 'left', 2)),
      distractors: ({ puzzle, x }) =>
        nameDistractors(
          name(puzzle, personToSide(puzzle, puzzle.truth, x, 'left', 2)),
          [personToSide(puzzle, puzzle.truth, x, 'right', 2), personToSide(puzzle, puzzle.truth, x, 'left', 1), personToSide(puzzle, puzzle.truth, x, 'left', 3)].map((i) => name(puzzle, i)),
          puzzle.people.filter((_, i) => i !== x)
        ),
      verify: ({ puzzle, x }, value) => seating.sameEverywhere(puzzle, value, (a) => name(puzzle, personToSide(puzzle, a, x, 'left', 2))),
      render({ puzzle, x }, { fmt: show }) {
        return { question: `Who sits second to the left of ${puzzle.people[x]}?`, ...seatQuestion(puzzle, show(this.answer({ puzzle, x }))) };
      }
    },
    {
      key: 'right-of-opposite',
      type: 'single_choice',
      formulaIds: ['sa-circle-f'],
      formatValue: (v) => v,
      estimatedSeconds: 60,
      pick: ({ puzzle }, rng) => {
        const k = rng.int(1, 2);
        const t = puzzle.truth;
        const x = firstFree(rng, EIGHT, (i) => !saidOutright(seatClues(puzzle), puzzle.people[i], name(puzzle, personToSide(puzzle, t, personOpposite(puzzle, t, i), 'right', k))));
        return x === null ? null : { x, k };
      },
      answer: ({ puzzle, x, k }) => name(puzzle, personToSide(puzzle, puzzle.truth, personOpposite(puzzle, puzzle.truth, x), 'right', k)),
      distractors({ puzzle, x, k }) {
        const t = puzzle.truth;
        const opp = personOpposite(puzzle, t, x);
        return nameDistractors(
          this.answer({ puzzle, x, k }),
          [personToSide(puzzle, t, opp, 'left', k), personToSide(puzzle, t, x, 'right', k), opp].map((i) => name(puzzle, i)),
          puzzle.people.filter((_, i) => i !== x)
        );
      },
      verify: ({ puzzle, x, k }, value) => seating.sameEverywhere(puzzle, value, (a) => name(puzzle, personToSide(puzzle, a, personOpposite(puzzle, a, x), 'right', k))),
      render({ puzzle, x, k }, { fmt: show }) {
        const where = k === 1 ? 'immediately to the right of' : `${ordinal(k)} to the right of`;
        return { question: `Who sits ${where} the person who sits opposite ${puzzle.people[x]}?`, ...seatQuestion(puzzle, show(this.answer({ puzzle, x, k }))) };
      }
    },
    {
      key: 'count-between',
      conceptId: 'sa-circle',
      type: 'numerical_input',
      formulaIds: ['sa-circle-f'],
      estimatedSeconds: 50,
      pick({ puzzle }, rng) {
        const pairs = EIGHT.flatMap((x) => EIGHT.filter((y) => y !== x).map((y) => [x, y]));
        const pair = firstFree(rng, pairs, ([x, y]) => {
          const between = countBetweenFrom(puzzle, puzzle.truth, x, y, 'left');
          return between >= 1 && between <= 5 && !saidOutright(seatClues(puzzle), puzzle.people[x], puzzle.people[y]);
        });
        return pair && { x: pair[0], y: pair[1] };
      },
      answer: ({ puzzle, x, y }) => countBetweenFrom(puzzle, puzzle.truth, x, y, 'left'),
      verify: ({ puzzle, x, y }, value) => seating.sameEverywhere(puzzle, value, (a) => countBetweenFrom(puzzle, a, x, y, 'left')),
      render({ puzzle, x, y }) {
        const n = this.answer({ puzzle, x, y });
        return {
          question: `How many people sit between ${puzzle.people[x]} and ${puzzle.people[y]}, counting from ${puzzle.people[x]}’s left?`,
          ...seatQuestion(puzzle, String(n)),
          explanation: `${seating.layoutText(puzzle, puzzle.truth)} Going from ${puzzle.people[x]} towards their left (clockwise), ${n} ${n === 1 ? 'person sits' : 'people sit'} before ${puzzle.people[y]}.`
        };
      }
    },
    {
      key: 'neighbours',
      type: 'single_choice',
      formulaIds: ['sa-circle-f'],
      formatValue: (v) => v,
      estimatedSeconds: 50,
      pick: ({ puzzle }, rng) => {
        const side = (i, s) => name(puzzle, personToSide(puzzle, puzzle.truth, i, s, 1));
        const x = firstFree(rng, EIGHT, (i) => !saidOutright(seatClues(puzzle), puzzle.people[i], side(i, 'left')) && !saidOutright(seatClues(puzzle), puzzle.people[i], side(i, 'right')));
        return x === null ? null : { x };
      },
      // "Who sits between A and B?" where A and B are the two neighbours of x.
      answer: ({ puzzle, x }) => puzzle.people[x],
      distractors({ puzzle, x }) {
        const t = puzzle.truth;
        return nameDistractors(
          puzzle.people[x],
          [personOpposite(puzzle, t, x), personToSide(puzzle, t, x, 'left', 2), personToSide(puzzle, t, x, 'right', 2)].map((i) => name(puzzle, i)),
          puzzle.people.filter((_, i) => i !== personToSide(puzzle, t, x, 'left', 1) && i !== personToSide(puzzle, t, x, 'right', 1))
        );
      },
      verify: ({ puzzle, x }, value) => {
        const l = personToSide(puzzle, puzzle.truth, x, 'left', 1);
        const r = personToSide(puzzle, puzzle.truth, x, 'right', 1);
        return seating.sameEverywhere(puzzle, value, (a) => {
          const seated = puzzle.people.findIndex((_, i) => personToSide(puzzle, a, i, 'left', 1) === l && personToSide(puzzle, a, i, 'right', 1) === r);
          return name(puzzle, seated);
        });
      },
      render({ puzzle, x }, { fmt: show }) {
        const l = puzzle.people[personToSide(puzzle, puzzle.truth, x, 'left', 1)];
        const r = puzzle.people[personToSide(puzzle, puzzle.truth, x, 'right', 1)];
        return { question: `Who sits immediately to the right of ${l} and immediately to the left of ${r}?`, ...seatQuestion(puzzle, show(puzzle.people[x])) };
      }
    }
  ]
});

/* ================================ floor puzzle ================================ */

const floorAnswer = (puzzle, answer) => ({
  explanation: `${puzzles.solutionText(puzzle, puzzle.truth)} So the answer is ${answer}.`,
  solutionSteps: puzzles.steps(puzzle),
  method: 'Floors as a column, lowest at the bottom; place people first, then hang each colour on its person.',
  hints: [puzzles.firstHint(puzzle), 'Solve the building once; every question in the set reads from it.'],
  commonMistakes: ['Numbering the floors from the top.', 'Treating "the person who likes red" as an extra person.']
});

const floorSet = defineSet({
  id: 'set-puzzle-floors',
  version: 1,
  topicId: 'puzzles',
  conceptId: 'pz-floor',
  difficulty: 'complex',
  name: 'Puzzle: five floors, five colours',
  shared(rng) {
    const puzzle = puzzles.make(rng, { kind: 'floors', n: 5, attrs: ['colour'], maxClues: 8 });
    return puzzle ? { puzzle } : null;
  },
  stimulus: ({ puzzle }) => ({ context: `Read the information and answer the questions that follow.\n${puzzles.contextOf(puzzle)}` }),
  parts: [
    {
      key: 'on-floor',
      type: 'single_choice',
      formulaIds: ['pz-order-f'],
      formatValue: (v) => v,
      estimatedSeconds: 60,
      pick: ({ puzzle }, rng) => {
        const k = firstFree(rng, FIVE, (f) => !saidOutright(floorClues(puzzle), puzzle.people[puzzle.truth.slot.indexOf(f)], `floor ${f + 1}`));
        return k === null ? null : { k };
      },
      answer: ({ puzzle, k }) => puzzle.people[puzzle.truth.slot.indexOf(k)],
      distractors: ({ puzzle, k }) => {
        const s = puzzle.truth.slot;
        return others(puzzle.people[s.indexOf(k)], [s.indexOf(k + 1), s.indexOf(k - 1), s.indexOf(4 - k)].filter((i) => i >= 0).map((i) => puzzle.people[i]).concat(puzzle.people), 'a neighbouring floor');
      },
      verify: ({ puzzle, k }, value) => puzzles.sameEverywhere(puzzle, value, (s) => puzzle.people[s.slot.indexOf(k)]),
      render({ puzzle, k }, { fmt: show }) {
        return { question: `Who lives on floor ${k + 1}?`, ...floorAnswer(puzzle, show(this.answer({ puzzle, k }))) };
      }
    },
    {
      key: 'colour-of',
      formulaIds: ['pz-grid-f'],
      type: 'single_choice',
      formatValue: (v) => v,
      estimatedSeconds: 45,
      pick: ({ puzzle }, rng) => {
        const p = firstFree(rng, FIVE, (i) => !saidOutright(floorClues(puzzle), puzzle.people[i], puzzle.attrSpecs[0].values[puzzle.truth.attr[0][i]]));
        return p === null ? null : { p };
      },
      answer: ({ puzzle, p }) => puzzle.attrSpecs[0].values[puzzle.truth.attr[0][p]],
      distractors: ({ puzzle, p }) => others(puzzle.attrSpecs[0].values[puzzle.truth.attr[0][p]], puzzle.attrSpecs[0].values, 'another colour'),
      verify: ({ puzzle, p }, value) => puzzles.sameEverywhere(puzzle, value, (s) => puzzle.attrSpecs[0].values[s.attr[0][p]]),
      render({ puzzle, p }, { fmt: show }) {
        return { question: `Which colour does ${puzzle.people[p]} like?`, ...floorAnswer(puzzle, show(this.answer({ puzzle, p }))) };
      }
    },
    {
      key: 'between',
      type: 'numerical_input',
      formulaIds: ['pz-gap-f'],
      estimatedSeconds: 40,
      pick({ puzzle }, rng) {
        const pairs = FIVE.flatMap((p) => FIVE.filter((q) => q > p).map((q) => [p, q]));
        const pair = firstFree(rng, pairs, ([p, q]) => Math.abs(puzzle.truth.slot[p] - puzzle.truth.slot[q]) >= 2 && !saidOutright(floorClues(puzzle), puzzle.people[p], puzzle.people[q]));
        return pair && { p: pair[0], q: pair[1] };
      },
      answer: ({ puzzle, p, q }) => Math.abs(puzzle.truth.slot[p] - puzzle.truth.slot[q]) - 1,
      verify: ({ puzzle, p, q }, value) => puzzles.sameEverywhere(puzzle, value, (s) => Math.abs(s.slot[p] - s.slot[q]) - 1),
      render({ puzzle, p, q }) {
        return { question: `How many people live between ${puzzle.people[p]} and ${puzzle.people[q]}?`, ...floorAnswer(puzzle, String(this.answer({ puzzle, p, q }))) };
      }
    },
    {
      key: 'above-colour',
      type: 'single_choice',
      formulaIds: ['pz-link-f'],
      formatValue: (v) => v,
      estimatedSeconds: 60,
      pick({ puzzle }, rng) {
        const t = puzzle.truth;
        const above = (c) => puzzle.people[t.slot.indexOf(t.slot[t.attr[0].indexOf(c)] + 1)];
        const c = firstFree(rng, FIVE, (v) => t.slot[t.attr[0].indexOf(v)] < 4 && !saidOutright(floorClues(puzzle), puzzle.attrSpecs[0].values[v], above(v)));
        return c === null ? null : { c };
      },
      answer: ({ puzzle, c }) => {
        const t = puzzle.truth;
        return puzzle.people[t.slot.indexOf(t.slot[t.attr[0].indexOf(c)] + 1)];
      },
      distractors({ puzzle, c }) {
        const t = puzzle.truth;
        const floor = t.slot[t.attr[0].indexOf(c)];
        return others(this.answer({ puzzle, c }), [t.slot.indexOf(floor - 1), t.attr[0].indexOf(c), t.slot.indexOf(floor + 2)].filter((i) => i >= 0).map((i) => puzzle.people[i]).concat(puzzle.people), 'a nearby floor');
      },
      verify: ({ puzzle, c }, value) => puzzles.sameEverywhere(puzzle, value, (s) => puzzle.people[s.slot.indexOf(s.slot[s.attr[0].indexOf(c)] + 1)] ?? null),
      render({ puzzle, c }, { fmt: show }) {
        return { question: `Who lives immediately above the person who likes ${puzzle.attrSpecs[0].values[c]}?`, ...floorAnswer(puzzle, show(this.answer({ puzzle, c }))) };
      }
    },
    {
      key: 'floor-of-colour',
      type: 'numerical_input',
      formulaIds: ['pz-link-f'],
      estimatedSeconds: 45,
      pick({ puzzle }, rng) {
        const t = puzzle.truth;
        const c = firstFree(rng, FIVE, (v) => !saidOutright(floorClues(puzzle), puzzle.attrSpecs[0].values[v], `floor ${t.slot[t.attr[0].indexOf(v)] + 1}`));
        return c === null ? null : { c };
      },
      answer: ({ puzzle, c }) => puzzle.truth.slot[puzzle.truth.attr[0].indexOf(c)] + 1,
      verify: ({ puzzle, c }, value) => puzzles.sameEverywhere(puzzle, value, (s) => s.slot[s.attr[0].indexOf(c)] + 1),
      render({ puzzle, c }) {
        return { question: `On which floor does the person who likes ${puzzle.attrSpecs[0].values[c]} live?`, ...floorAnswer(puzzle, `floor ${this.answer({ puzzle, c })}`) };
      }
    }
  ]
});

/** Every question set, in the order the topic pages list them. */
export const QUESTION_SETS = [barSet, caseletSet, seatingSet, floorSet];

/** Their parts, as ordinary templates for the registry. */
export const questionSetTemplates = QUESTION_SETS.flatMap((set) => set.parts);
