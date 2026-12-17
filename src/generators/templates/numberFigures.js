/**
 * Number matrices and missing numbers in figures: a circle of opposite pairs,
 * a 3 × 3 or 3 × 4 matrix read along the rows, three triangles with a centre
 * number, and three squares (or circles) with a centre number and the "?"
 * sometimes at a corner.
 *
 * Each question is built from one exam rule (utils/reasoning/numberFigures.js)
 * and kept only if, of the whole catalogue, in every reading of the figure,
 * exactly that one rule fits the complete rows or figures and exactly one
 * option fits it. `verify` solves the printed figure again from scratch, with
 * every rule, and checks that the answer is the only option it accepts.
 * Wrong options are rules that fit the first row or figure but not the next,
 * a forgotten fixed number, a pattern read down the results, or a slip.
 */

import {
  MISSING,
  RULES,
  applyRule,
  describeNumberFigure,
  fitRule,
  readingsOf,
  ruleText,
  ruleWork,
  solveNumberFigure,
  unitLabel,
  valuesFor,
  workedSolution
} from '../../utils/reasoning/numberFigures.js';

const TOPIC = 'number-figures';
const byPrefix = (prefix) => RULES.filter((r) => r.id === prefix || r.id.startsWith(`${prefix}:`));

/** Rules the generators build from, with the fixed numbers each may take. */
const CIRCLE_RULES = [
  { ids: ['2:sq'], inputs: [2, 9] },
  { ids: ['2:cube'], inputs: [2, 6] },
  { ids: ['2:mul'], ks: [2, 3, 4, 5], inputs: [2, 12] },
  { ids: ['2:add'], ks: [3, 4, 5, 6, 7, 8, 9, 11], inputs: [2, 20] },
  { ids: ['2:twice'], ks: [1, -1, 3, -3], inputs: [3, 15] },
  { ids: ['2:thrice'], ks: [1, -1, 2, -2], inputs: [3, 12] },
  { ids: ['2:sqk'], ks: [1, -1, 2, -2, 3], inputs: [2, 9] },
  { ids: ['2:cubek'], ks: [1, -1], inputs: [2, 6] }
];
const GRID3_RULES = [
  { ids: ['3:prod'], inputs: [2, 9] },
  { ids: ['3:prodk'], ks: [1, -1, 2, -2, 3, -3], inputs: [2, 9] },
  { ids: ['3:sumsq'], inputs: [1, 7] },
  { ids: ['3:sqsum'], inputs: [1, 6] },
  { ids: ['3:summ'], ks: [2, 3], inputs: [2, 12] },
  { ids: ['3:sumk'], ks: [2, 3, 5, -1, -2], inputs: [3, 15] },
  { ids: ['3:sqplus'], inputs: [2, 9] },
  { ids: ['3:twoplus'], inputs: [2, 12] },
  { ids: ['3:diffsq'], inputs: [1, 9], positive: true },
  { ids: ['3:digits'], inputs: [11, 98] }
];
const GRID4_RULES = [
  { ids: ['4:spm'], inputs: [1, 7] },
  { ids: ['4:pms'], inputs: [2, 8], positive: true },
  { ids: ['4:pps'], inputs: [1, 7] },
  { ids: ['4:sumsq'], inputs: [1, 6] },
  { ids: ['4:dpm'], inputs: [1, 9], positive: true }
];
const TRIANGLE_RULES = [
  { ids: ['4:sum'], inputs: [1, 15] },
  { ids: ['4:pms'], inputs: [2, 9], positive: true },
  { ids: ['4:pps'], inputs: [1, 8] },
  { ids: ['4:spm'], inputs: [1, 8] },
  { ids: ['4:dpm'], inputs: [1, 9], positive: true },
  { ids: ['4:halfsum'], inputs: [1, 15] },
  { ids: ['4:sumsq'], inputs: [1, 6] },
  { ids: ['4:sumk'], ks: [2, 3, 4, -1, -2, -3], inputs: [2, 12] },
  { ids: ['4:pq'], inputs: [1, 12] }
];
const SQUARE_RULES = [
  { ids: ['5:pp'], inputs: [1, 9] },
  { ids: ['5:pmp'], inputs: [1, 9], positive: true },
  { ids: ['5:ssd'], inputs: [1, 15], positive: true },
  { ids: ['5:sts'], inputs: [1, 6] },
  { ids: ['5:halfsum'], inputs: [1, 15] },
  { ids: ['5:sumk'], ks: [2, 3, 5, -1, -2, -3], inputs: [1, 12] },
  { ids: ['5:pms'], inputs: [2, 9], positive: true }
];

/** One rule (a catalogue rule and its fixed number) from a list. */
function pickRule(rng, list) {
  const entry = rng.pick(list);
  const rule = rng.pick(entry.ids.flatMap(byPrefix));
  const k = entry.ks ? rng.pick(entry.ks) : null;
  return { rule, k, entry };
}

/** n units of `arity` numbers built by the rule, with distinct inputs, outputs and the rule's sign rule. */
function unitsFor(rng, { rule, k, entry }, n) {
  const units = [];
  for (let tries = 0; units.length < n && tries < 200; tries++) {
    const x = Array.from({ length: rule.arity - 1 }, () => rng.int(entry.inputs[0], entry.inputs[1]));
    const out = applyRule(rule, x, k);
    if (out === null || out < 0 || (entry.positive && out <= 0) || out > 9999) continue;
    const key = x.join(',');
    if (units.some((u) => u.slice(0, -1).join(',') === key || u[u.length - 1] === out)) continue;
    units.push([...x, out]);
  }
  return units.length === n ? units : null;
}

/* ------------------------------ wrong options ------------------------------ */

/**
 * Plausible wrong answers, each named: a rule that fits the first complete
 * unit but fails the next; the rule without its fixed number; the results read
 * as a series; and a slip of one or two.
 */
function wrongOptions(rng, figure, answer) {
  const worked = workedSolution(figure);
  if (!worked) return null;
  const { reading, rule, k } = worked;
  const open = reading.units.find((u) => u.values.includes(MISSING));
  const complete = reading.units.map((u, i) => ({ ...u, label: unitLabel(reading, i) })).filter((u) => !u.values.includes(MISSING));
  const [first, second] = complete;
  const out = [];
  const add = (value, why) => {
    if (!Number.isInteger(value) || value <= 0 || value === answer || out.some((o) => o.value === value)) return;
    out.push({ value, why });
  };

  // Rules that fit the first unit only, exam rules first.
  const nearMisses = [];
  for (const other of RULES) {
    if (other.arity !== rule.arity || other === rule || other.param === 'total') continue;
    const fit = fitRule(other, [first.values]);
    if (!fit || fitRule(other, [first.values, second.values])) continue;
    const vals = valuesFor(other, fit.k, open.values, 999);
    if (vals.length !== 1) continue;
    const want = applyRule(other, second.values.slice(0, -1), fit.k);
    nearMisses.push({
      exam: other.exam,
      value: vals[0],
      why: `uses "${ruleText(other, reading.roles, fit.k, reading.unitName)}", which fits ${first.label.toLowerCase()} (${ruleWork(other, first.values, fit.k)}) but not ${second.label.toLowerCase()} (it gives ${want === null ? 'no whole number' : want}, not ${second.values[second.values.length - 1]})`
    });
  }
  const exam = rng.shuffle(nearMisses.filter((m) => m.exam));
  const rest = rng.shuffle(nearMisses.filter((m) => !m.exam));
  for (const m of [...exam, ...rest].slice(0, 2)) add(m.value, m.why);

  const at = open.values.indexOf(MISSING);
  if (rule.param && rule.param !== 'total' && at === open.values.length - 1) {
    add(rule.g(open.values.slice(0, -1)), `leaves out the fixed ${rule.param === 'add' ? `${k < 0 ? '− ' : '+ '}${Math.abs(k)}` : `× ${k}`}`);
  }
  if (at === open.values.length - 1 && complete.length >= 2) {
    const a = first.values[first.values.length - 1];
    const b = second.values[second.values.length - 1];
    add(b + (b - a), `reads the results ${a}, ${b} as a series going ${b >= a ? 'up' : 'down'} by ${Math.abs(b - a)}; each result comes from its own ${reading.unitName}`);
  }
  // The same rule with the numbers taken in another order.
  const stem = rule.id.split(':').slice(0, 2).join(':');
  for (const other of rng.shuffle(RULES.filter((r) => r !== rule && r.id.startsWith(`${stem}:`)))) {
    const vals = valuesFor(other, k, open.values, 999);
    if (vals.length === 1) add(vals[0], `takes the numbers in the wrong order: ${ruleText(other, reading.roles, k, reading.unitName)}`);
  }
  if (out.length < 3) add(answer + rng.pick([1, -1, 2, -2, 10, -10]), `is a slip in the arithmetic (the working gives ${answer})`);
  return out.length >= 3 ? out.slice(0, 3) : null;
}

/** Keep a figure only if exactly one rule fits, giving `answer`, and exactly one option is it. */
function settle(rng, figure, answer) {
  const solved = solveNumberFigure(figure);
  if (!solved.unique || solved.answer !== answer) return null;
  const wrongs = wrongOptions(rng, figure, answer);
  if (!wrongs) return null;
  const check = solveNumberFigure(figure, [answer, ...wrongs.map((w) => w.value)]);
  return check.unique ? { figure, answer, wrongs } : null;
}

/* ------------------------------ rendering ------------------------------ */

function render(p, { question, caption, method, hints, mistakes }) {
  const worked = workedSolution(p.figure);
  const ruleLine = worked.ruleLine;
  return {
    question,
    figure: { type: 'numberfigure', ...p.figure, caption, ariaSummary: describeNumberFigure(p.figure) },
    explanation: `${worked.reading.name.charAt(0).toUpperCase()}${worked.reading.name.slice(1)}: ${ruleLine}. ${worked.complete.join('. ')}. ${worked.open}. No other rule fits every complete ${worked.reading.unitName}. ${p.wrongs.map((w) => `Option ${w.value} ${w.why}.`).join(' ')}`,
    solutionSteps: [`Find the rule ${worked.reading.name}: ${ruleLine}.`, ...worked.complete.map((l) => `${l} ✓`), `${worked.open}.`],
    method,
    hints,
    commonMistakes: [...mistakes, ...p.wrongs.slice(0, 1).map((w) => `${w.value}: ${w.why}.`)]
  };
}

const base = (id, conceptId, difficulty, formulaIds, estimatedSeconds) => ({
  id,
  version: 1,
  topicId: TOPIC,
  conceptId,
  difficulty,
  type: 'single_choice',
  formulaIds,
  formatValue: (v) => String(v),
  estimatedSeconds,
  answer: (p) => p.answer,
  distractors: (p) => p.wrongs.map((w) => ({ value: w.value, why: w.why })),
  // Solve the printed figure again with every rule of the catalogue, in every reading.
  verify: (p, value) => {
    const options = [value, ...p.wrongs.map((w) => w.value)];
    const solved = solveNumberFigure({ type: 'numberfigure', ...p.figure }, options);
    return solved.unique && solved.answer === value && solved.matches.filter(Boolean).length === 1;
  }
});

export const numberFigureTemplates = [
  {
    ...base('nf-gen-circle', 'nf-circle', 'easy', ['nf-circle-f', 'nf-check-f'], 40),
    params(rng) {
      const picked = pickRule(rng, CIRCLE_RULES);
      const half = rng.pick([3, 4]);
      const units = unitsFor(rng, picked, half);
      if (!units) return null;
      const open = rng.int(0, half - 1);
      const sectors = [...units.map((u) => u[0]), ...units.map((u, i) => (i === open ? MISSING : u[1]))];
      return settle(rng, { layout: 'circle', sectors }, units[open][1]);
    },
    render: (p) =>
      render(p, {
        question: `The circle is cut into ${p.figure.sectors.length} sectors, and the numbers follow one rule. Which number should replace the question mark?`,
        caption: 'Numbers in a circle',
        method: 'Pair each sector with the one opposite it, find the operation that fits every complete pair, and apply it.',
        hints: ['Compare each number with the one directly opposite it.', 'Find one operation that fits all the complete pairs, not just the first.'],
        mistakes: ['Reading round the circle as a series when the pairs are across it.']
      })
  },
  {
    ...base('nf-gen-grid', 'nf-matrix', 'medium', ['nf-row-f', 'nf-check-f'], 55),
    params(rng) {
      const wide = rng.int(0, 3) === 0;
      const picked = pickRule(rng, wide ? GRID4_RULES : GRID3_RULES);
      const units = unitsFor(rng, picked, 3);
      if (!units) return null;
      const answer = units[2][units[2].length - 1];
      const grid = units.map((u, i) => (i === 2 ? [...u.slice(0, -1), MISSING] : u));
      return settle(rng, { layout: 'grid', grid }, answer);
    },
    render: (p) =>
      render(p, {
        question: 'Each row of the matrix follows the same rule. Find the missing number.',
        caption: 'Number matrix',
        method: 'Find what makes the last number of row 1 from the others, check it on row 2, then use it on row 3.',
        hints: ['Compare the last number of row 1 with the sum and the product of the others.', 'Whatever you find must also work for row 2.'],
        mistakes: ['Using a rule that fits row 1 only.']
      })
  },
  {
    ...base('nf-gen-triangles', 'nf-centre', 'medium', ['nf-centre-f', 'nf-check-f'], 60),
    params(rng) {
      const picked = pickRule(rng, TRIANGLE_RULES);
      const units = unitsFor(rng, picked, 3);
      if (!units) return null;
      const figures = units.map((u, i) => ({ shape: 'triangle', corners: u.slice(0, 3), centre: i === 2 ? MISSING : u[3] }));
      return settle(rng, { layout: 'row', figures }, units[2][3]);
    },
    render: (p) =>
      render(p, {
        question: 'In each triangle the number in the middle comes from the corners in the same way. Find the missing number.',
        caption: 'Three triangles',
        method: 'Try the common rules (sum, a × b − c, (a + b) × c, …) with the corners in each order, and keep the one that fits both complete triangles.',
        hints: ['Is the centre near the sum of the corners, near a product, or far bigger?', 'Check your rule on the second triangle before using it.'],
        mistakes: ['Fixing the order of the corners too soon: (a + b) × c and (b + c) × a are different rules.']
      })
  },
  {
    ...base('nf-gen-squares', 'nf-centre', 'complex', ['nf-centre-f', 'nf-check-f', 'nf-sc-backwards'], 80),
    params(rng) {
      const picked = pickRule(rng, SQUARE_RULES);
      const units = unitsFor(rng, picked, 3);
      if (!units) return null;
      const shape = rng.pick(['square', 'square', 'circle']);
      const hole = rng.int(0, 1) ? 4 : rng.int(0, 3);
      const answer = units[2][hole];
      const figures = units.map((u, i) => {
        const vals = i === 2 ? u.map((v, j) => (j === hole ? MISSING : v)) : u;
        return shape === 'circle' ? { shape, sectors: vals.slice(0, 4), centre: vals[4] } : { shape, corners: vals.slice(0, 4), centre: vals[4] };
      });
      // A "?" at a corner must be the only whole number that works.
      const figure = { layout: 'row', figures };
      if (!readingsOf(figure).length) return null;
      return settle(rng, figure, answer);
    },
    render: (p) => {
      const circles = p.figure.figures[0].shape === 'circle';
      const corner = p.figure.figures[2].centre !== MISSING;
      return render(p, {
        question: `In each ${circles ? 'circle' : 'square'} the number in the middle comes from the four outer numbers in the same way. Find the missing number${corner ? ', which is one of the outer numbers this time' : ''}.`,
        caption: circles ? 'Three circles' : 'Three squares',
        method: corner
          ? 'Find the rule from the two complete figures, then write it for the third with ? in its place and solve.'
          : 'Try sums, half-sums and products along the sides or the diagonals, and keep the rule that fits both complete figures.',
        hints: ['Multiply along the diagonals and along the sides of the first figure, and compare with the middle number.', corner ? 'Write the rule for the third figure with ? in it, and solve.' : 'Check the rule on the second figure before using it.'],
        mistakes: ['Pairing the wrong corners: diagonals and sides give different rules.']
      });
    }
  }
];
