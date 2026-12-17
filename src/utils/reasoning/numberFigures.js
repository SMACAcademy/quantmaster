/**
 * Number matrices and missing numbers in figures (SSC, RRB, AFCAT style):
 * the figure model, a catalogue of the rules these papers use, and a solver
 * that finds every rule fitting the complete rows or figures.
 *
 * Figures (`figure.type === 'numberfigure'`), every value an integer or "?":
 *
 *   { layout: 'grid', grid: [[3, 4, 11], [5, 2, 9], [6, 3, '?']] }
 *       rows of 2 to 5 numbers; read along each row and down each column
 *   { layout: 'circle', sectors: [...], centre? }
 *       3 to 8 sectors listed clockwise from the one just right of 12 o'clock;
 *       read across opposite sectors and from each sector to the next
 *   { layout: 'triangle', corners: [top, bottom right, bottom left], centre }
 *   { layout: 'square', corners: [top left, top right, bottom right, bottom left], centre }
 *   { layout: 'row', figures: [{ shape: 'triangle' | 'square' | 'circle', ... }, ...] }
 *       2 or 3 figures of the same shape; read figure by figure (the last
 *       number, the centre if there is one, from the others) and position by
 *       position across the figures
 *
 * A "reading" splits a figure into units (rows, columns, figures, pairs of
 * opposite sectors), each a list of numbers whose last is worked out from the
 * others. A rule fits a reading when it holds in every complete unit. A
 * question is sound only when exactly one rule in exactly one reading fits,
 * that rule gives exactly one value for "?", and exactly one option is that
 * value (`solveNumberFigure`).
 */

export const MISSING = '?';

/* ------------------------------ arithmetic ------------------------------ */

export const digitSum = (n) => String(Math.abs(n)).split('').reduce((s, d) => s + Number(d), 0);
export const reverseDigits = (n) => (n >= 10 && n % 10 !== 0 ? Number(String(n).split('').reverse().join('')) : null);
const div = (a, b) => (b !== 0 && a % b === 0 ? a / b : null);
const int = (v) => (Number.isInteger(v) ? v : null);
/** The sum of all the digits, for numbers of two digits or more (with one-digit numbers it is just their sum). */
const digitsOf = (x) => (x.every((v) => v >= 10) ? x.reduce((s, v) => s + digitSum(v), 0) : null);

/* ------------------------------ the rule catalogue ------------------------------ */

/**
 * A rule works out the last number of a unit from the others (`x`).
 *   label   the rule in words, {0}, {1}, ... standing for the unit's places
 *   f(x, k) the last number, or null where the rule does not apply
 *   param   'add': f = g(x) + k, k ≠ 0 (k = 0 is a rule of its own)
 *           'mul': f = g(x) × k, k ≠ 0, 1
 *           'total': every unit adds up to the same k
 *   exam    one of the rules papers set most, used by the generators
 */
function make(id, arity, label, g, extra = {}) {
  return { id, arity, label, g, param: null, ...extra };
}

/** Every distinct arrangement of the inputs of a formula; `vars` says which places the formula names. */
function permutations(n) {
  if (n === 1) return [[0]];
  const out = [];
  for (const p of permutations(n - 1)) for (let i = 0; i <= p.length; i++) out.push([...p.slice(0, i), n - 1, ...p.slice(i)]);
  // In order, so the first of two equal arrangements (the one kept) reads left to right.
  return out.sort((a, b) => a.join('').localeCompare(b.join('')));
}

function arranged(base, perm) {
  return {
    ...base,
    id: `${base.id}:${perm.join('')}`,
    label: base.label.replace(/\{(\d)\}/g, (m, i) => `{${perm[Number(i)]}}`),
    g: (x) => base.g(perm.map((i) => x[i]))
  };
}

// Inputs to tell formulas apart: small numbers, with some exact divisions.
const PROBES = [
  [3, 7, 2, 5],
  [6, 3, 2, 1],
  [12, 4, 2, 6],
  [8, 2, 4, 1],
  [9, 3, 1, 3],
  [5, 11, 4, 9],
  [2, 6, 3, 12],
  [10, 5, 5, 2],
  [24, 6, 4, 3],
  [7, 1, 13, 2],
  [18, 9, 3, 6],
  [4, 8, 16, 2],
  [15, 3, 5, 1],
  [21, 7, 14, 4]
];
const fingerprint = (rule) => `${rule.param}|${PROBES.map((p) => rule.g(p.slice(0, rule.arity - 1))).join(',')}`;

/** Formulas of two numbers (a, b → c), three (a, b, c → d) and four (a, b, c, d → e). */
const FORMULAS = {
  2: [
    ['sq', '{0}²', (x) => x[0] ** 2, { exam: true }],
    ['cube', '{0}³', (x) => x[0] ** 3, { exam: true }],
    ['sqa', '{0}² + {0}', (x) => x[0] ** 2 + x[0]],
    ['sqs', '{0}² − {0}', (x) => x[0] ** 2 - x[0]],
    ['rev', 'the digits of {0} reversed', (x) => reverseDigits(x[0])],
    ['ds', 'the sum of the digits of {0}', (x) => (x[0] >= 10 ? digitSum(x[0]) : null)],
    ['root', 'the square root of {0}', (x) => int(Math.sqrt(x[0]))],
    ['add', '{0}', (x) => x[0], { param: 'add', exam: true }],
    ['mul', '{0}', (x) => x[0], { param: 'mul', exam: true }],
    ['sqk', '{0}²', (x) => x[0] ** 2, { param: 'add', exam: true }],
    ['cubek', '{0}³', (x) => x[0] ** 3, { param: 'add' }],
    ['twice', '2 × {0}', (x) => 2 * x[0], { param: 'add', exam: true }],
    ['thrice', '3 × {0}', (x) => 3 * x[0], { param: 'add' }],
    ['half', '{0} ÷ 2', (x) => div(x[0], 2)],
    ['third', '{0} ÷ 3', (x) => div(x[0], 3)]
  ],
  3: [
    ['sum', '{0} + {1}', (x) => x[0] + x[1], { exam: true }],
    ['diff', '{0} − {1}', (x) => x[0] - x[1], { perms: true, exam: true }],
    ['prod', '{0} × {1}', (x) => x[0] * x[1], { exam: true }],
    ['quot', '{0} ÷ {1}', (x) => div(x[0], x[1]), { perms: true, exam: true }],
    ['sumsq', '{0}² + {1}²', (x) => x[0] ** 2 + x[1] ** 2, { exam: true }],
    ['diffsq', '{0}² − {1}²', (x) => x[0] ** 2 - x[1] ** 2, { perms: true, exam: true }],
    ['sqsum', '({0} + {1})²', (x) => (x[0] + x[1]) ** 2, { exam: true }],
    ['sqdiff', '({0} − {1})²', (x) => (x[0] - x[1]) ** 2],
    ['sqplus', '{0}² + {1}', (x) => x[0] ** 2 + x[1], { perms: true, exam: true }],
    ['sqminus', '{0}² − {1}', (x) => x[0] ** 2 - x[1], { perms: true }],
    ['twoplus', '2 × {0} + {1}', (x) => 2 * x[0] + x[1], { perms: true, exam: true }],
    ['twominus', '2 × {0} − {1}', (x) => 2 * x[0] - x[1], { perms: true }],
    ['prodlesssum', '{0} × {1} − ({0} + {1})', (x) => x[0] * x[1] - x[0] - x[1]],
    ['prodplussum', '{0} × {1} + {0} + {1}', (x) => x[0] * x[1] + x[0] + x[1]],
    ['halfsum', '({0} + {1}) ÷ 2', (x) => div(x[0] + x[1], 2)],
    ['halfprod', '{0} × {1} ÷ 2', (x) => div(x[0] * x[1], 2)],
    ['digits', 'the sum of the digits of {0} and {1}', (x) => digitsOf(x), { exam: true }],
    ['cubes', '{0}³ + {1}³', (x) => x[0] ** 3 + x[1] ** 3],
    ['sumk', '{0} + {1}', (x) => x[0] + x[1], { param: 'add', exam: true }],
    ['prodk', '{0} × {1}', (x) => x[0] * x[1], { param: 'add', exam: true }],
    ['summ', '{0} + {1}', (x) => x[0] + x[1], { param: 'mul', exam: true }],
    ['prodm', '{0} × {1}', (x) => x[0] * x[1], { param: 'mul' }],
    ['sumsqk', '{0}² + {1}²', (x) => x[0] ** 2 + x[1] ** 2, { param: 'add' }]
  ],
  4: [
    ['sum', '{0} + {1} + {2}', (x) => x[0] + x[1] + x[2], { exam: true }],
    ['prod', '{0} × {1} × {2}', (x) => x[0] * x[1] * x[2], { exam: true }],
    ['sumsq', '{0}² + {1}² + {2}²', (x) => x[0] ** 2 + x[1] ** 2 + x[2] ** 2, { exam: true }],
    ['sqsum', '({0} + {1} + {2})²', (x) => (x[0] + x[1] + x[2]) ** 2],
    ['halfsum', '({0} + {1} + {2}) ÷ 2', (x) => div(x[0] + x[1] + x[2], 2), { exam: true }],
    ['digits', 'the sum of the digits of {0}, {1} and {2}', (x) => digitsOf(x), { exam: true }],
    ['pms', '{0} × {1} − {2}', (x) => x[0] * x[1] - x[2], { perms: true, exam: true }],
    ['pps', '{0} × {1} + {2}', (x) => x[0] * x[1] + x[2], { perms: true, exam: true }],
    ['spm', '({0} + {1}) × {2}', (x) => (x[0] + x[1]) * x[2], { perms: true, exam: true }],
    ['dpm', '({0} − {1}) × {2}', (x) => (x[0] - x[1]) * x[2], { perms: true, exam: true }],
    ['pq', '{0} × {1} ÷ {2}', (x) => div(x[0] * x[1], x[2]), { perms: true, exam: true }],
    ['sq', '({0} + {1}) ÷ {2}', (x) => div(x[0] + x[1], x[2]), { perms: true }],
    ['sms', '{0} + {1} − {2}', (x) => x[0] + x[1] - x[2], { perms: true, exam: true }],
    ['sqd', '{0}² + {1}² − {2}²', (x) => x[0] ** 2 + x[1] ** 2 - x[2] ** 2, { perms: true }],
    ['sqp', '{0}² + {1} + {2}', (x) => x[0] ** 2 + x[1] + x[2], { perms: true }],
    ['sumk', '{0} + {1} + {2}', (x) => x[0] + x[1] + x[2], { param: 'add', exam: true }],
    ['summ', '{0} + {1} + {2}', (x) => x[0] + x[1] + x[2], { param: 'mul', exam: true }],
    ['prodk', '{0} × {1} × {2}', (x) => x[0] * x[1] * x[2], { param: 'add' }]
  ],
  5: [
    ['sum', '{0} + {1} + {2} + {3}', (x) => x[0] + x[1] + x[2] + x[3], { exam: true }],
    ['sumsq', '{0}² + {1}² + {2}² + {3}²', (x) => x[0] ** 2 + x[1] ** 2 + x[2] ** 2 + x[3] ** 2],
    ['halfsum', '({0} + {1} + {2} + {3}) ÷ 2', (x) => div(x[0] + x[1] + x[2] + x[3], 2), { exam: true }],
    ['prod', '{0} × {1} × {2} × {3}', (x) => x[0] * x[1] * x[2] * x[3]],
    ['digits', 'the sum of the digits of {0}, {1}, {2} and {3}', (x) => digitsOf(x)],
    ['pp', '{0} × {1} + {2} × {3}', (x) => x[0] * x[1] + x[2] * x[3], { perms: true, exam: true }],
    ['pmp', '{0} × {1} − {2} × {3}', (x) => x[0] * x[1] - x[2] * x[3], { perms: true, exam: true }],
    ['ssd', '({0} + {1}) − ({2} + {3})', (x) => x[0] + x[1] - x[2] - x[3], { perms: true, exam: true }],
    ['sts', '({0} + {1}) × ({2} + {3})', (x) => (x[0] + x[1]) * (x[2] + x[3]), { perms: true, exam: true }],
    ['ssm', '{0} + {1} + {2} − {3}', (x) => x[0] + x[1] + x[2] - x[3], { perms: true }],
    ['pms', '{0} × {1} − ({2} + {3})', (x) => x[0] * x[1] - x[2] - x[3], { perms: true }],
    ['sumk', '{0} + {1} + {2} + {3}', (x) => x[0] + x[1] + x[2] + x[3], { param: 'add', exam: true }],
    ['summ', '{0} + {1} + {2} + {3}', (x) => x[0] + x[1] + x[2] + x[3], { param: 'mul' }]
  ]
};

/** Each unit adds up to the same total (a rule of its own for every size). */
const TOTAL = (arity) => ({ id: `total${arity}`, arity, label: 'every {unit} adds up to the same total', g: (x) => -x.reduce((s, v) => s + v, 0), param: 'total', exam: true });

function buildCatalogue() {
  const rules = [];
  for (const [n, list] of Object.entries(FORMULAS)) {
    const arity = Number(n);
    const seen = new Set();
    for (const [id, label, g, opts = {}] of list) {
      const base = make(`${arity}:${id}`, arity, label, g, { param: opts.param || null, exam: Boolean(opts.exam) });
      const variants = opts.perms ? permutations(arity - 1).map((p) => arranged(base, p)) : [base];
      for (const v of variants) {
        const print = fingerprint(v);
        if (seen.has(print)) continue;
        seen.add(print);
        rules.push(v);
      }
    }
    rules.push(TOTAL(arity));
  }
  return rules.map((r) => Object.freeze(r));
}

export const RULES = buildCatalogue();
export const RULE_BY_ID = new Map(RULES.map((r) => [r.id, r]));
export const rulesOfArity = (arity) => RULES.filter((r) => r.arity === arity);

/** The rule's last number for inputs `x` with constant `k`, or null. */
export function applyRule(rule, x, k = null) {
  if (x.some((v) => !Number.isInteger(v))) return null;
  const g = rule.g(x);
  if (g === null || !Number.isFinite(g)) return null;
  if (rule.param === 'add') return g + k;
  if (rule.param === 'mul') return g * k;
  if (rule.param === 'total') return k + g;
  return g;
}

/** The constant a unit gives a rule with one (null if it cannot). */
function constantOf(rule, values) {
  const x = values.slice(0, -1);
  const out = values[values.length - 1];
  const g = rule.g(x);
  if (g === null || !Number.isFinite(g)) return null;
  if (rule.param === 'add') return out - g;
  if (rule.param === 'mul') return div(out, g);
  if (rule.param === 'total') return out - g;
  return null;
}

const excluded = (rule, k) => (rule.param === 'add' && k === 0) || (rule.param === 'mul' && (k === 0 || k === 1));

/** Does the rule hold in every complete unit? Returns { k } (k null without a constant) or null. */
export function fitRule(rule, completeUnits) {
  if (!completeUnits.length || completeUnits.some((u) => u.length !== rule.arity)) return null;
  if (!rule.param) {
    return completeUnits.every((u) => applyRule(rule, u.slice(0, -1)) === u[u.length - 1]) ? { k: null } : null;
  }
  const ks = completeUnits.map((u) => constantOf(rule, u));
  const k = ks[0];
  if (k === null || excluded(rule, k) || ks.some((v) => v !== k)) return null;
  return { k };
}

export const holds = (rule, k, values) => values.every(Number.isInteger) && applyRule(rule, values.slice(0, -1), k) === values[values.length - 1];

/** Values in 0 … SEARCH_MAX that make a unit with one "?" fit the rule. */
export const SEARCH_MAX = 20000;
export function valuesFor(rule, k, unit, max = SEARCH_MAX) {
  const at = unit.indexOf(MISSING);
  if (at === unit.length - 1) {
    const v = applyRule(rule, unit.slice(0, -1), k);
    return v === null ? [] : [v];
  }
  const out = [];
  for (let v = 0; v <= max; v++) {
    const filled = unit.map((u, i) => (i === at ? v : u));
    if (holds(rule, k, filled)) out.push(v);
  }
  return out;
}

/* ------------------------------ wording ------------------------------ */

const shown = (v) => (typeof v === 'number' && v < 0 ? `(−${-v})` : String(v));

/** The rule in words, its places named by `roles`, e.g. "top × bottom right − bottom left". */
export function ruleText(rule, roles, k = null, unitName = 'unit') {
  if (rule.param === 'total') return `the numbers in each ${unitName} add up to ${k === null ? 'the same total' : k}`;
  let body = rule.label.replace(/\{(\d)\}/g, (m, i) => roles[Number(i)]);
  if (rule.param === 'add') body = `${body} ${k === null ? '+ a fixed number' : k < 0 ? `− ${-k}` : `+ ${k}`}`;
  if (rule.param === 'mul') body = `${wrap(body)} × ${k === null ? 'a fixed number' : k}`;
  return `${roles[rule.arity - 1]} = ${body}`;
}

const wrap = (body) => (/[+−]/.test(body) && !/^\([^()]*\)$/.test(body) ? `(${body})` : body);
const isDigitRule = (rule) => /:(digits|ds)$/.test(rule.id);

/** The working for one unit, e.g. "5 × 4 − 3 = 17". */
export function ruleWork(rule, values, k = null) {
  const x = values.slice(0, -1);
  const out = values[values.length - 1];
  if (rule.param === 'total') return `${values.map(shown).join(' + ')} = ${k}`;
  if (isDigitRule(rule)) return `${x.flatMap((v) => String(v).split('')).join(' + ')} = ${shown(out)}`;
  let body = rule.label.replace(/\{(\d)\}/g, (m, i) => shown(x[Number(i)]));
  if (rule.param === 'add') body = `${body} ${k < 0 ? `− ${-k}` : `+ ${k}`}`;
  if (rule.param === 'mul') body = `${wrap(body)} × ${k}`;
  return `${body} = ${shown(out)}`;
}

/* ------------------------------ figures ------------------------------ */

export const LAYOUTS = ['grid', 'circle', 'triangle', 'square', 'row'];
export const SHAPES = ['triangle', 'square', 'circle'];
export const TRIANGLE_ROLES = ['top', 'bottom right', 'bottom left'];
export const SQUARE_ROLES = ['top left', 'top right', 'bottom right', 'bottom left'];
const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth'];
const FIGURE_NAMES = ['figure 1', 'figure 2', 'figure 3'];

const isValue = (v) => v === MISSING || Number.isInteger(v);

/** The numbers of one shape (a triangle, square or circle, alone or in a row), in reading order, with their ids and names. */
function shapeCells(shape, fig, prefix = '') {
  const cells = [];
  if (shape === 'circle') {
    (fig.sectors || []).forEach((v, i) => cells.push({ id: `${prefix}s${i}`, value: v, role: `sector ${i + 1}` }));
  } else {
    const names = shape === 'triangle' ? TRIANGLE_ROLES : SQUARE_ROLES;
    (fig.corners || []).forEach((v, i) => cells.push({ id: `${prefix}c${i}`, value: v, role: names[i] || `corner ${i + 1}` }));
  }
  if (fig.centre !== undefined) cells.push({ id: `${prefix}m`, value: fig.centre, role: 'centre' });
  return cells;
}

/** Every number in the figure, with an id, in reading order. */
export function figureCells(figure) {
  if (figure.layout === 'grid') return (figure.grid || []).flatMap((row, r) => row.map((v, c) => ({ id: `r${r}c${c}`, value: v, role: `row ${r + 1}, column ${c + 1}` })));
  if (figure.layout === 'row') return (figure.figures || []).flatMap((f, i) => shapeCells(f.shape, f, `f${i}.`).map((c) => ({ ...c, role: `figure ${i + 1}, ${c.role}` })));
  return shapeCells(figure.layout, figure);
}

/** Structural problems with a number figure (empty when it can be drawn and read). */
export function numberFigureProblems(figure) {
  const problems = [];
  if (!figure || !LAYOUTS.includes(figure.layout)) return [`layout must be one of ${LAYOUTS.join(', ')}`];
  const checkShape = (shape, fig, where) => {
    if (shape === 'circle') {
      const n = (fig.sectors || []).length;
      if (n < 3 || n > 8) problems.push(`${where}a circle needs 3 to 8 sectors`);
    } else if (shape === 'triangle') {
      if ((fig.corners || []).length !== 3) problems.push(`${where}a triangle needs 3 corners`);
      if (fig.centre === undefined) problems.push(`${where}a triangle needs a centre number`);
    } else if (shape === 'square') {
      if ((fig.corners || []).length !== 4) problems.push(`${where}a square needs 4 corners`);
      if (fig.centre === undefined) problems.push(`${where}a square needs a centre number`);
    } else problems.push(`${where}unknown shape "${shape}"`);
  };
  if (figure.layout === 'grid') {
    const grid = figure.grid || [];
    if (grid.length < 2 || grid.length > 4) problems.push('a grid needs 2 to 4 rows');
    if (grid.some((row) => !Array.isArray(row) || row.length !== grid[0].length)) problems.push('every row of a grid needs the same number of cells');
    else if (grid.length && (grid[0].length < 2 || grid[0].length > 5)) problems.push('a grid needs 2 to 5 columns');
  } else if (figure.layout === 'row') {
    const figs = figure.figures || [];
    if (figs.length < 2 || figs.length > 3) problems.push('a row needs 2 or 3 figures');
    figs.forEach((f, i) => checkShape(f.shape, f, `figure ${i + 1}: `));
    if (figs.some((f) => f.shape !== figs[0]?.shape)) problems.push('the figures in a row must be the same shape');
    const sizes = new Set(figs.map((f) => shapeCells(f.shape, f).length));
    if (sizes.size > 1) problems.push('the figures in a row must hold the same number of numbers');
  } else {
    checkShape(figure.layout, figure, '');
  }
  if (problems.length) return problems;
  const cells = figureCells(figure);
  for (const c of cells) if (!isValue(c.value)) problems.push(`${c.role}: "${c.value}" is not a whole number or "?"`);
  if (cells.filter((c) => c.value === MISSING).length > 1) problems.push('a figure can have at most one "?"');
  return problems;
}

/**
 * The ways to read a figure: [{ id, name, unitName, roles, units: [{ ids, values }] }].
 * Only readings with at least two complete units are listed (with fewer,
 * almost any rule fits, so they cannot settle a question).
 */
export function readingsOf(figure) {
  const out = [];
  const add = (id, name, unitName, roles, units) => {
    if (!units.length || units.some((u) => u.values.length !== roles.length)) return;
    if (units.filter((u) => !u.values.includes(MISSING)).length >= 2) out.push({ id, name, unitName, roles, units });
  };
  if (figure.layout === 'grid') {
    const grid = figure.grid;
    const R = grid.length;
    const C = grid[0].length;
    if (C >= 3) add('rows', 'along each row', 'row', ORDINALS.slice(0, C).map((o) => `${o} number`), grid.map((row, r) => ({ ids: row.map((v, c) => `r${r}c${c}`), values: [...row] })));
    if (R >= 3) {
      const roles = R === 3 ? ['top number', 'middle number', 'bottom number'] : ORDINALS.slice(0, R).map((o) => `${o} number`);
      add('cols', 'down each column', 'column', roles, grid[0].map((v, c) => ({ ids: grid.map((row, r) => `r${r}c${c}`), values: grid.map((row) => row[c]) })));
    }
    return out;
  }
  if (figure.layout === 'circle') {
    const s = figure.sectors;
    const n = s.length;
    if (n % 2 === 0) {
      const half = n / 2;
      add('opposite', 'across opposite sectors', 'pair of opposite sectors', ['a number', 'the number opposite it'], Array.from({ length: half }, (_, i) => ({ ids: [`s${i}`, `s${i + half}`], values: [s[i], s[i + half]] })));
    }
    add('around', 'from each sector to the next, clockwise', 'pair of neighbouring sectors', ['a number', 'the next number clockwise'], Array.from({ length: n - 1 }, (_, i) => ({ ids: [`s${i}`, `s${i + 1}`], values: [s[i], s[i + 1]] })));
    return out;
  }
  if (figure.layout === 'row') {
    const figs = figure.figures;
    const per = figs.map((f, i) => shapeCells(f.shape, f, `f${i}.`));
    const shape = figs[0].shape;
    const roles = per[0].map((c) => c.role);
    add('figures', 'within each figure', shape === 'circle' && figs[0].centre === undefined ? 'circle' : 'figure', roles, per.map((cells) => ({ ids: cells.map((c) => c.id), values: cells.map((c) => c.value) })));
    add('across', 'across the figures, place by place', 'place', FIGURE_NAMES.slice(0, figs.length).map((f) => `the number in ${f}`), per[0].map((c, j) => ({ ids: per.map((cells) => cells[j].id), values: per.map((cells) => cells[j].value) })));
    return out;
  }
  return out;
}

/**
 * Solve a figure: every (reading, rule) pair that fits all the complete units,
 * with the value(s) it gives "?".
 *
 *   fits     [{ reading, rule, k, values }]
 *   unique   exactly one rule fits, it gives exactly one value, and (when
 *            options are given) exactly one option is that value
 *   answer   that value (or null)
 *   matches  for each option, whether the unique rule accepts it
 *   reason   why the figure is not sound, when it is not
 */
export function solveNumberFigure(figure, options = null) {
  const problems = numberFigureProblems(figure);
  if (problems.length) return { fits: [], unique: false, answer: null, reason: problems.join('; ') };
  const missing = figureCells(figure).filter((c) => c.value === MISSING);
  if (missing.length !== 1) return { fits: [], unique: false, answer: null, reason: 'a question needs exactly one "?"' };
  const fits = [];
  for (const reading of readingsOf(figure)) {
    const complete = reading.units.filter((u) => !u.values.includes(MISSING)).map((u) => u.values);
    const open = reading.units.find((u) => u.values.includes(MISSING));
    for (const rule of rulesOfArity(reading.roles.length)) {
      const fit = fitRule(rule, complete);
      if (!fit) continue;
      fits.push({ reading, rule, k: fit.k, values: open ? valuesFor(rule, fit.k, open.values) : [] });
    }
  }
  const result = { fits, unique: false, answer: null, matches: null, reason: null };
  if (fits.length === 0) return { ...result, reason: 'no rule in the catalogue fits' };
  if (fits.length > 1) return { ...result, reason: `${fits.length} rules fit: ${fits.slice(0, 4).map((f) => `${f.reading.id} ${f.rule.id}${f.k === null ? '' : ` k=${f.k}`}`).join(', ')}` };
  const only = fits[0];
  if (only.values.length !== 1) return { ...result, reason: `the rule gives ${only.values.length} values for "?"` };
  const answer = only.values[0];
  if (options) {
    const matches = options.map((o) => Number(o) === answer);
    if (matches.filter(Boolean).length !== 1) return { ...result, answer, matches, reason: `${matches.filter(Boolean).length} options fit` };
    return { ...result, unique: true, answer, matches };
  }
  return { ...result, unique: true, answer };
}

/** For a known rule: which complete units hold, and the working of each. */
export function checkRule(reading, rule) {
  const complete = reading.units.filter((u) => !u.values.includes(MISSING));
  const fit = fitRule(rule, complete.map((u) => u.values));
  const k0 = rule.param ? constantOf(rule, complete[0].values) : null;
  return complete.map((u) => {
    const want = applyRule(rule, u.values.slice(0, -1), fit ? fit.k : k0);
    return { ids: u.ids, values: u.values, ok: want === u.values[u.values.length - 1], want };
  });
}

/* ------------------------------ text for screen readers ------------------------------ */

const say = (v) => (v === MISSING ? 'a question mark' : String(v));

function describeShape(shape, fig) {
  if (shape === 'circle') {
    return `a circle cut into ${fig.sectors.length} sectors holding, clockwise from the top, ${fig.sectors.map(say).join(', ')}${fig.centre !== undefined ? `, with ${say(fig.centre)} in the middle` : ''}`;
  }
  const names = shape === 'triangle' ? TRIANGLE_ROLES : SQUARE_ROLES;
  return `a ${shape} with ${fig.corners.map((v, i) => `${say(v)} at the ${names[i]}`).join(', ')} and ${say(fig.centre)} in the centre`;
}

export function describeNumberFigure(figure) {
  if (figure.layout === 'grid') return `A grid of ${figure.grid.length} rows. ${figure.grid.map((row, r) => `Row ${r + 1}: ${row.map(say).join(', ')}`).join('. ')}.`;
  if (figure.layout === 'row') return `${figure.figures.length} figures side by side. ${figure.figures.map((f, i) => `Figure ${i + 1}: ${describeShape(f.shape, f)}`).join('. ')}.`;
  const text = describeShape(figure.layout, figure);
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
}

/* ------------------------------ worked solutions ------------------------------ */

const UNIT_WORDS = { rows: 'Row', cols: 'Column', opposite: 'Pair', around: 'Step', across: 'Place' };

/** "Row 2", "Figure 1", "Pair 3", … for unit i of a reading. */
export function unitLabel(reading, i) {
  const word = UNIT_WORDS[reading.id] || `${reading.unitName.charAt(0).toUpperCase()}${reading.unitName.slice(1)}`;
  return `${word} ${i + 1}`;
}

/**
 * The working of a sound question: the one rule, in words, the working of each
 * complete unit and of the unit with "?" (filled with the answer). Null when
 * the figure is not sound.
 */
export function workedSolution(figure) {
  const solved = solveNumberFigure(figure);
  if (!solved.unique) return null;
  const { reading, rule, k } = solved.fits[0];
  const answer = solved.answer;
  const lines = reading.units.map((u, i) => {
    const open = u.values.includes(MISSING);
    const filled = u.values.map((v) => (v === MISSING ? answer : v));
    return { open, label: unitLabel(reading, i), work: ruleWork(rule, filled, k) };
  });
  return {
    reading,
    rule,
    k,
    answer,
    ruleLine: ruleText(rule, reading.roles, k, reading.unitName),
    complete: lines.filter((l) => !l.open).map((l) => `${l.label}: ${l.work}`),
    open: lines.filter((l) => l.open).map((l) => `${l.label}: ${l.work}, so ? = ${answer}`)[0]
  };
}
