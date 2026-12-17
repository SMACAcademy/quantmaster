/**
 * Number figure builder: pick a rule and watch a 3 × 3 matrix (or three
 * triangles with a number in the middle) fill row by row, the working shown;
 * then hide the last number and try rules against the complete rows, as a
 * learner does in the exam. The catalogue solver (utils/reasoning/numberFigures.js)
 * says how many of its rules fit the finished puzzle, so an accidental second
 * rule shows up at once.
 * Plot kind: numberfig (components/reasoningPlotsNumberFigures.js).
 */

import { MISSING, RULE_BY_ID, applyRule, ruleText, ruleWork, solveNumberFigure } from '../utils/reasoning/numberFigures.js';

const RULES = [
  { id: 'sum', label: 'Add them' },
  { id: 'product', label: 'Multiply them' },
  { id: 'prodminus', label: 'Multiply, then subtract' },
  { id: 'squares', label: 'Add the squares' },
  { id: 'summul', label: 'Add, then multiply' }
];

/** Each choice as a catalogue rule (and its fixed number) for each layout. */
const PICK = {
  grid: { sum: ['3:sum'], product: ['3:prod'], prodminus: ['3:prodk', -1], squares: ['3:sumsq'], summul: ['3:summ', 2] },
  triangles: { sum: ['4:sum'], product: ['4:prod'], prodminus: ['4:pms:012'], squares: ['4:sumsq'], summul: ['4:spm:012'] }
};

/** The inputs of each row (or the corners of each triangle). The first row fits more than one rule on purpose. */
const INPUTS = {
  grid: [[2, 2], [4, 5], [3, 7]],
  triangles: [[3, 2, 1], [4, 3, 5], [5, 6, 2]]
};
const ROLES = { grid: ['first number', 'second number', 'third number'], triangles: ['top', 'bottom right', 'bottom left', 'centre'] };
const UNIT = { grid: 'Row', triangles: 'Triangle' };

function ruleFor(layout, choice) {
  const [id, k = null] = PICK[layout][choice];
  return { rule: RULE_BY_ID.get(id), k };
}

/** The figure with every unit filled, and the cell ids of each unit. */
function build(layout, rule, k) {
  const units = INPUTS[layout].map((x) => [...x, applyRule(rule, x, k)]);
  if (layout === 'grid') return { units, ids: units.map((u, r) => u.map((v, c) => `r${r}c${c}`)), figure: (vals) => ({ type: 'numberfigure', layout: 'grid', grid: vals }) };
  return {
    units,
    ids: units.map((u, i) => [`f${i}.c0`, `f${i}.c1`, `f${i}.c2`, `f${i}.m`]),
    figure: (vals) => ({ type: 'numberfigure', layout: 'row', figures: vals.map((u) => ({ shape: 'triangle', corners: u.slice(0, 3), centre: u[3] })) })
  };
}

export const numberFigureBuilder = {
  id: 'number-figure-builder',
  topicId: 'number-figures',
  title: 'Fill a number matrix, then crack it',
  summary: 'Choose a rule and watch a matrix (or three triangles) fill row by row with the working shown. Then hide the last number and try rules against the complete rows: the app marks each row fits or fails, and counts how many rules in its catalogue fit the puzzle.',
  controls: [
    { id: 'layout', label: 'Figure', type: 'choice', options: [{ id: 'grid', label: '3 × 3 matrix' }, { id: 'triangles', label: 'Three triangles' }], default: 'grid' },
    { id: 'rule', label: 'Rule that builds it', type: 'choice', options: RULES, default: 'sum' },
    { id: 'step', label: 'Rows filled (4: hide the last number)', type: 'range', min: 1, max: 4, step: 1, default: 1 },
    { id: 'tryRule', label: 'Try a rule on the complete rows', type: 'choice', options: [{ id: 'none', label: 'Not yet' }, ...RULES], default: 'none' }
  ],
  compute(values) {
    const layout = PICK[values.layout] ? values.layout : 'grid';
    const choice = PICK[layout][values.rule] ? values.rule : 'sum';
    const step = Math.min(4, Math.max(1, Math.round(values.step)));
    const { rule, k } = ruleFor(layout, choice);
    const roles = ROLES[layout];
    const { units, ids, figure } = build(layout, rule, k);
    const puzzle = step === 4;
    const filled = puzzle ? 3 : step;
    const last = units.length - 1;
    const shownUnits = units.map((u, i) => (i >= filled ? u.map(() => 0) : puzzle && i === last ? [...u.slice(0, -1), MISSING] : u));
    const blank = ids.flatMap((row, i) => (i >= filled ? row : []));
    const focus = puzzle ? [ids[last][ids[last].length - 1]] : ids[filled - 1];
    const fig = figure(shownUnits);

    // The units the learner can see whole: all filled ones, less the hidden one.
    const complete = units.slice(0, puzzle ? last : filled);
    const tried = values.tryRule !== 'none' && PICK[layout][values.tryRule] ? ruleFor(layout, values.tryRule) : null;
    const verdicts = tried ? complete.map((u) => applyRule(tried.rule, u.slice(0, -1), tried.k) === u[u.length - 1]) : [];
    const tryFitsFirst = Boolean(tried && verdicts[0]);
    const tryFitsAll = Boolean(tried && verdicts.length >= 2 && verdicts.every(Boolean));

    const lines = tried
      ? complete.map((u, i) => {
          const want = applyRule(tried.rule, u.slice(0, -1), tried.k);
          const work = ruleWork(tried.rule, [...u.slice(0, -1), want], tried.k);
          return { text: `${UNIT[layout]} ${i + 1}: ${work}${verdicts[i] ? '' : `, but it has ${u[u.length - 1]}`}`, ok: verdicts[i] };
        })
      : units.slice(0, filled).map((u, i) => ({ text: `${UNIT[layout]} ${i + 1}: ${puzzle && i === last ? `${ruleWork(rule, u, k).replace(/= -?\d+$/, '= ?')}` : ruleWork(rule, u, k)}`, ok: null }));
    if (tried && puzzle) {
      const guess = applyRule(tried.rule, units[last].slice(0, -1), tried.k);
      lines.push({ text: `${UNIT[layout]} 3 by this rule: ? = ${guess}`, ok: null });
    }

    const solved = puzzle ? solveNumberFigure(fig) : null;
    const fits = solved ? solved.fits.length : 0;
    const name = ruleText(rule, roles, k, 'row');
    const triedName = tried ? ruleText(tried.rule, roles, tried.k, 'row') : '';
    const readouts = [
      { label: 'Rule', value: name.charAt(0).toUpperCase() + name.slice(1) },
      puzzle
        ? { label: 'Rules in the catalogue that fit the puzzle', value: fits === 1 ? '1: a fair question' : `${fits}: not a fair question` }
        : { label: `${UNIT[layout]} ${filled}`, value: ruleWork(rule, units[filled - 1], k) }
    ];
    if (tried) readouts.push({ label: 'Your rule', value: tryFitsAll ? 'fits every complete row' : tryFitsFirst ? `fits ${UNIT[layout].toLowerCase()} 1 only` : `fails ${UNIT[layout].toLowerCase()} 1` });

    const insight = tried
      ? tryFitsAll
        ? tried.rule === rule && tried.k === k
          ? 'Your rule fits every complete row, so it is safe to use for the "?".'
          : 'Your rule fits every complete row but is not the one that built the figure: the puzzle has two answers, which is why a fair question needs exactly one rule to fit.'
        : tryFitsFirst
          ? 'It fits the first row by accident (2 and 2, or 3, 2 and 1, suit several rules); the next row rules it out. Always check every complete row.'
          : 'This rule fails at once. Compare the size of the result with the numbers: near their sum, near their product, or much bigger?'
      : puzzle
        ? fits === 1
          ? 'One rule in the catalogue fits the complete rows, so the "?" has one answer. Now hide your knowledge: choose a rule to try.'
          : `${fits} rules in the catalogue fit these rows, so the question would be ambiguous. Exam setters avoid such data; the question bank rejects it.`
        : `Each ${UNIT[layout].toLowerCase()} is a worked example of the same rule. Step on to fill the next one.`;

    return {
      numbers: { step, layout, rule: choice, tryRule: values.tryRule, tryFitsFirst, tryFitsAll, fits, unique: fits === 1, filled },
      readouts,
      plot: {
        kind: 'numberfig',
        figure: fig,
        focus,
        blank,
        lines,
        summary: `${layout === 'grid' ? 'A 3 by 3 matrix' : 'Three triangles'} built by the rule ${name}. ${shownUnits.slice(0, filled).map((u, i) => `${UNIT[layout]} ${i + 1}: ${u.join(', ')}`).join('. ')}.${lines.length ? ` ${lines.map((l) => `${l.text}${l.ok === null ? '' : l.ok ? ', fits' : ', fails'}`).join('. ')}.` : ''}`
      },
      insight
    };
  },
  tasks: [
    {
      id: 'fill-triangles',
      prompt: 'Fill all three triangles with the rule "Multiply, then subtract", and read the working for each.',
      check: (values, n) => n.layout === 'triangles' && n.rule === 'prodminus' && n.filled === 3,
      solution: { layout: 'triangles', rule: 'prodminus', step: 3 }
    },
    {
      id: 'accident',
      prompt: 'In the matrix, try a rule that fits the first row but fails a later one.',
      check: (values, n) => n.layout === 'grid' && n.tryRule !== 'none' && n.tryFitsFirst && !n.tryFitsAll && n.filled >= 2,
      solution: { layout: 'grid', rule: 'sum', step: 4, tryRule: 'product' }
    },
    {
      id: 'crack',
      prompt: 'Hide the last number (4 on the slider), then find a rule that fits every complete row or triangle.',
      check: (values, n) => n.step === 4 && n.tryRule !== 'none' && n.tryFitsAll,
      solution: { rule: 'squares', step: 4, tryRule: 'squares' }
    }
  ]
};

export const numberFigureSims = [numberFigureBuilder];
