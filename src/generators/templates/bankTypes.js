/**
 * Bank question types (Wave 2b): Quantity I vs Quantity II word problems, the
 * "? ≈" approximation with close options, the usual bank number-series
 * patterns (missing and wrong term), a large DI table with missing values, and
 * an eight-person floor puzzle with two attributes. Every answer is checked a
 * second way, as for the other templates.
 */

import { fmt, nearlyEqual } from '../core.js';
import { defineSet } from '../sets.js';
import { pickNames, numbered } from './reasoningShared.js';
import { THEMES, list, puzzleClueText } from '../../utils/reasoning/puzzleText.js';
import { makeBigPuzzle, solveBigBySlots } from '../../utils/reasoning/bigPuzzle.js';

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const sum = (values) => values.reduce((acc, v) => acc + v, 0);
const others = (answer, values, why) => values.filter((v) => v !== answer).map((value) => ({ value, why }));

/* ======================= Quantity I vs Quantity II ======================= */

export const QTY_OPTIONS = [
  'Quantity I > Quantity II',
  'Quantity I < Quantity II',
  'Quantity I ≥ Quantity II',
  'Quantity I ≤ Quantity II',
  'Quantity I = Quantity II or the relation cannot be established'
];
const EPS = 1e-9;

/** The answer choice from every possible value of each quantity. */
function qtyVerdict(ones, twos) {
  const diffs = ones.flatMap((a) => twos.map((b) => a - b));
  if (diffs.every((d) => d > EPS)) return QTY_OPTIONS[0];
  if (diffs.every((d) => d < -EPS)) return QTY_OPTIONS[1];
  if (diffs.every((d) => Math.abs(d) <= EPS)) return QTY_OPTIONS[4];
  if (diffs.every((d) => d >= -EPS)) return QTY_OPTIONS[2];
  if (diffs.every((d) => d <= EPS)) return QTY_OPTIONS[3];
  return QTY_OPTIONS[4];
}
/** The same choice from the extreme values only. */
function qtyVerdictFromRange(ones, twos) {
  const [lo1, hi1, lo2, hi2] = [Math.min(...ones), Math.max(...ones), Math.min(...twos), Math.max(...twos)];
  const same = (a, b) => Math.abs(a - b) <= EPS;
  if (same(lo1, hi1) && same(lo2, hi2) && same(lo1, lo2)) return QTY_OPTIONS[4];
  if (lo1 > hi2 + EPS) return QTY_OPTIONS[0];
  if (hi1 < lo2 - EPS) return QTY_OPTIONS[1];
  if (same(lo1, hi2)) return QTY_OPTIONS[2];
  if (same(hi1, lo2)) return QTY_OPTIONS[3];
  return QTY_OPTIONS[4];
}
/** With one value on each side only >, < and = can come up. */
const ONE_EACH = [QTY_OPTIONS[0], QTY_OPTIONS[1], QTY_OPTIONS[4]];
const qtyTable = (one, two) => ({ caption: 'Work out both quantities, then compare them', headers: ['Quantity I', 'Quantity II'], rows: [[one, two]] });
const QTY_QUESTION = 'Compare Quantity I and Quantity II. Which is true?';
const qtyBase = {
  topicId: 'quadratic-comparison',
  conceptId: 'qc-compare',
  type: 'single_choice',
  formulaIds: ['qc-compare-f'],
  optionOrder: QTY_OPTIONS,
  optionCount: 5,
  formatValue: (v) => v,
  tags: ['bank'],
  distractors: () => QTY_OPTIONS.map((value) => ({ value, why: 'a different relation' }))
};

/** Pick until the verdict is a target (from `reachable`), so every answer choice that can come up does. */
function aim(rng, draw, reachable = QTY_OPTIONS) {
  const target = rng.pick(reachable);
  for (let i = 0; i < 80; i++) {
    const p = draw();
    if (p && qtyVerdict(p.ones, p.twos) === target) return p;
  }
  return null;
}

const qtyTemplates = [
  {
    ...qtyBase,
    id: 'qty-interest',
    version: 1,
    difficulty: 'medium',
    estimatedSeconds: 60,
    params(rng) {
      return aim(rng, () => {
        const P = 1000 * rng.int(2, 12);
        const r1 = rng.pick([5, 8, 10, 12, 15, 20]);
        const t1 = rng.int(2, 4);
        const Q = 1000 * rng.int(2, 12);
        const r2 = rng.pick([5, 10, 20]);
        const si = (P * r1 * t1) / 100;
        const ci = Q * ((1 + r2 / 100) ** 2 - 1);
        return { P, r1, t1, Q, r2, ones: [si], twos: [Math.round(ci * 100) / 100] };
      }, ONE_EACH);
    },
    answer: ({ ones, twos }) => qtyVerdict(ones, twos),
    // Compound interest year by year, simple interest by adding a year's interest t times.
    verify: ({ P, r1, t1, Q, r2 }, value) => {
      let amount = Q;
      for (let y = 0; y < 2; y++) amount += (amount * r2) / 100;
      let si = 0;
      for (let y = 0; y < t1; y++) si += (P * r1) / 100;
      return qtyVerdictFromRange([si], [Math.round((amount - Q) * 100) / 100]) === value;
    },
    render({ P, r1, t1, Q, r2, ones, twos }, { fmt: show }) {
      const ci = twos[0];
      return {
        context: 'Read both quantities and compare them.',
        table: qtyTable(`Simple interest on ₹${fmt(P)} at ${r1}% a year for ${t1} years`, `Compound interest on ₹${fmt(Q)} at ${r2}% a year for 2 years, compounded yearly`),
        question: QTY_QUESTION,
        explanation: `Quantity I = ${fmt(P)} × ${r1} × ${t1} ÷ 100 = ₹${fmt(ones[0])}. Quantity II = ${fmt(Q)} × [(1 + ${r2}/100)² − 1] = ₹${fmt(ci)}. So: ${show(this.answer({ ones, twos }))}.`,
        solutionSteps: [`SI = P × R × T ÷ 100 = ₹${fmt(ones[0])}.`, `CI for 2 years = P × (2R + R²/100) ÷ 100 = ₹${fmt(ci)}.`, `Compare ₹${fmt(ones[0])} with ₹${fmt(ci)}.`],
        method: 'For 2 years, CI = P × (2R + R²/100) ÷ 100: no need to find the amount first.',
        hints: ['Work out each quantity on its own before comparing.', 'For two years, CI is SI plus interest on the first year’s interest.'],
        commonMistakes: ['Comparing the rates instead of the interest amounts.', 'Giving the amount instead of the interest.']
      };
    }
  },
  {
    ...qtyBase,
    id: 'qty-train-speed',
    version: 1,
    difficulty: 'easy',
    estimatedSeconds: 45,
    params(rng) {
      return aim(rng, () => {
        const t = rng.pick([8, 9, 10, 12, 15, 18, 20, 24]);
        const ms = 5 * rng.int(2, 8);
        const L = ms * t;
        const kmh = (ms * 18) / 5;
        const other = rng.chance(0.25) ? kmh : kmh + 6 * rng.pick([-3, -2, -1, 1, 2, 3]);
        return other > 0 ? { L, t, other, ones: [kmh], twos: [other] } : null;
      }, ONE_EACH);
    },
    answer: ({ ones, twos }) => qtyVerdict(ones, twos),
    verify: ({ L, t, other }, value) => qtyVerdictFromRange([(L / 1000) / (t / 3600)], [other]) === value,
    render({ L, t, other, ones, twos }, { fmt: show }) {
      return {
        context: 'Read both quantities and compare them.',
        table: qtyTable(`The speed, in km/h, of a ${fmt(L)} m train that passes a pole in ${t} seconds`, `${fmt(other)} km/h`),
        question: QTY_QUESTION,
        explanation: `Quantity I = ${fmt(L)} ÷ ${t} = ${fmt(L / t)} m/s = ${fmt(L / t)} × 18/5 = ${fmt(ones[0])} km/h. Quantity II = ${fmt(twos[0])} km/h. So: ${show(this.answer({ ones, twos }))}.`,
        solutionSteps: [`Passing a pole, the train covers its own length: ${fmt(L)} m in ${t} s = ${fmt(L / t)} m/s.`, `× 18/5 = ${fmt(ones[0])} km/h.`, `Compare with ${fmt(other)} km/h.`],
        method: 'm/s × 18/5 = km/h.',
        hints: ['Passing a pole means covering the train’s own length.', 'Convert m/s to km/h before comparing.'],
        commonMistakes: ['Comparing m/s with km/h without converting.']
      };
    }
  },
  {
    ...qtyBase,
    id: 'qty-roots',
    version: 1,
    difficulty: 'medium',
    estimatedSeconds: 50,
    params(rng) {
      return aim(rng, () => {
        const a = rng.int(-9, 9);
        const b = rng.int(-9, 9);
        if (a === b || a === 0 || b === 0) return null;
        const c = rng.pick([a, b, Math.min(a, b) - rng.int(1, 4), Math.max(a, b) + rng.int(1, 4), Math.round((a + b) / 2)]);
        return { s: a + b, prod: a * b, c, ones: [a, b].sort((x, y) => x - y), twos: [c] };
      });
    },
    answer: ({ ones, twos }) => qtyVerdict(ones, twos),
    // Roots from the quadratic formula rather than from how the numbers were picked.
    verify: ({ s, prod, c }, value) => {
      const d = Math.sqrt(s * s - 4 * prod);
      return qtyVerdictFromRange([(s - d) / 2, (s + d) / 2], [c]) === value;
    },
    render({ s, prod, c, ones }, { fmt: show }) {
      const sign = (n) => (n < 0 ? `− ${Math.abs(n)}` : `+ ${n}`);
      const eq = `x² ${s === 0 ? '' : `${s > 0 ? '−' : '+'} ${Math.abs(s) === 1 ? '' : Math.abs(s)}x `}${sign(prod)} = 0`.replace('  ', ' ');
      return {
        context: 'Read both quantities and compare them.',
        table: qtyTable(`x, where ${eq}`, String(c).replace('-', '−')),
        question: QTY_QUESTION,
        explanation: `The roots are ${ones.map((v) => String(v).replace('-', '−')).join(' and ')}. Comparing both with ${String(c).replace('-', '−')}: ${show(this.answer({ ones, twos: [c] }))}.`,
        solutionSteps: [`Two numbers with sum ${s} and product ${prod}: ${ones.join(' and ')}.`, `Quantity I can be either root; compare each with ${c}.`],
        method: 'Quantity I takes every root: if the roots fall on both sides of Quantity II, no single relation holds.',
        hints: ['Factorise: find two numbers with the right sum and product.', 'Compare both roots, not just one.'],
        commonMistakes: ['Using only the larger root.', 'Forgetting that a tie with one root gives ≥ or ≤.']
      };
    }
  }
];

/* ========================= "? ≈" approximation ========================= */

/** A gap between options that keeps them about 8% apart, in round steps. */
function optionStep(value) {
  const raw = Math.max(Math.abs(value) * 0.08, 2);
  const mag = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw);
}
/** A number shown slightly off its round value: 799.87 for 800. */
const nudge = (rng, value, spread, decimals = 2) => Number((value + rng.pick([-1, 1]) * spread * rng.int(1, 9) / 10).toFixed(decimals));
const show2 = (v) => fmt(v, 2);

function closeChoices(rng, answer, step) {
  const rank = rng.int(0, 4);
  return [0, 1, 2, 3, 4].map((k) => answer + (k - rank) * step).filter((v) => v !== answer && v > 0);
}
/** The answer is the option nearest the exact value, and clearly so. */
const nearest = (exact, value, step) => Math.abs(exact - value) <= step * 0.3;

const approxTemplates = [
  {
    id: 'ap-bank-missing',
    version: 1,
    topicId: 'approximation',
    conceptId: 'ap-friendly',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['ap-friendly-f', 'ap-percent-f'],
    optionCount: 5,
    optionsAscending: true,
    tags: ['bank'],
    estimatedSeconds: 40,
    formatValue: (v) => fmt(v),
    params(rng) {
      const pct = rng.pick([10, 15, 20, 25, 30, 40, 45, 60, 75]);
      const B = 20 * rng.int(10, 60);
      const C = rng.int(11, 29);
      const D = rng.int(11, 19);
      const left = (pct * B) / 100 + C * D;
      const step = optionStep(left * 0.4);
      const q = step * rng.int(Math.ceil((left * 0.2) / step), Math.floor((left * 0.6) / step));
      const E = left - q;
      if (q <= 0 || E <= 0) return null;
      const shown = { pct: nudge(rng, pct, 0.05), B: nudge(rng, B, 0.4, 1), C: nudge(rng, C, 0.05), D: nudge(rng, D, 0.05) };
      return { pct, B, C, D, E, q, step, shown, others: closeChoices(rng, q, step) };
    },
    answer: ({ q }) => q,
    distractors: ({ others }) => others.map((value) => ({ value, why: 'an option one or two steps away' })),
    verify: ({ shown, E, step }, value) => nearest((shown.pct * shown.B) / 100 + shown.C * shown.D - E, value, step),
    render({ pct, B, C, D, E, q, shown }) {
      return {
        question: `What approximate value should replace the question mark (?)?\n${show2(shown.pct)}% of ${show2(shown.B)} + ${show2(shown.C)} × ${show2(shown.D)} − ? ≈ ${fmt(E)}`,
        explanation: `Round: ${pct}% of ${fmt(B)} = ${fmt((pct * B) / 100)}; ${C} × ${D} = ${fmt(C * D)}. So ${fmt((pct * B) / 100)} + ${fmt(C * D)} − ? = ${fmt(E)}, and ? ≈ ${fmt(q)}.`,
        solutionSteps: [`${show2(shown.pct)}% ≈ ${pct}%, ${show2(shown.B)} ≈ ${fmt(B)}: ${fmt((pct * B) / 100)}.`, `${show2(shown.C)} × ${show2(shown.D)} ≈ ${C} × ${D} = ${fmt(C * D)}.`, `? ≈ ${fmt((pct * B) / 100 + C * D)} − ${fmt(E)} = ${fmt(q)}.`],
        method: 'Round every number to the nearest friendly value first; the options are far enough apart to absorb the rounding.',
        hints: ['Round each number to the nearest whole (or friendly) value.', 'Move ? to one side: ? = (the rest) − the right-hand side.'],
        commonMistakes: ['Working with the decimals exactly and running out of time.', 'Adding the right-hand side instead of subtracting it.']
      };
    }
  },
  {
    id: 'ap-bank-estimate',
    version: 1,
    topicId: 'approximation',
    conceptId: 'ap-roots',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['ap-roots-f', 'ap-friendly-f'],
    optionCount: 5,
    optionsAscending: true,
    tags: ['bank'],
    estimatedSeconds: 40,
    formatValue: (v) => fmt(v),
    params(rng) {
      const s = rng.int(12, 35);
      const a = rng.int(11, 25);
      const b = rng.int(11, 19);
      const frac = rng.pick([[1, 4], [3, 4], [2, 5], [3, 8], [5, 8], [1, 3], [2, 3]]);
      const M = frac[1] * rng.int(20, 120);
      const value = s * a + b * b - (frac[0] * M) / frac[1];
      if (value <= 0) return null;
      const step = optionStep(value);
      const answer = Math.round(value / step) * step;
      if (Math.abs(answer - value) > step * 0.2) return null;
      const shown = { N: nudge(rng, s * s, 0.6), a: nudge(rng, a, 0.05), b: nudge(rng, b, 0.04), M: nudge(rng, M, 0.3, 1) };
      return { s, a, b, frac, M, value, answer, step, shown, others: closeChoices(rng, answer, step) };
    },
    answer: ({ answer }) => answer,
    distractors: ({ others }) => others.map((value) => ({ value, why: 'an option one or two steps away' })),
    verify: ({ shown, frac, step }, value) => nearest(Math.sqrt(shown.N) * shown.a + shown.b ** 2 - (frac[0] / frac[1]) * shown.M, value, step),
    render({ s, a, b, frac, M, value, answer, shown }) {
      return {
        question: `What approximate value should come in place of the question mark (?)?\n√${show2(shown.N)} × ${show2(shown.a)} + (${show2(shown.b)})² − ${frac[0]}/${frac[1]} of ${show2(shown.M)} ≈ ?`,
        explanation: `√${show2(shown.N)} ≈ √${s * s} = ${s}, so ${s} × ${a} = ${fmt(s * a)}; ${b}² = ${b * b}; ${frac[0]}/${frac[1]} of ${fmt(M)} = ${fmt((frac[0] * M) / frac[1])}. Total ≈ ${fmt(value)}, closest to ${fmt(answer)}.`,
        solutionSteps: [`√${show2(shown.N)} ≈ ${s} (${s}² = ${s * s}).`, `${s} × ${a} + ${b}² = ${fmt(s * a + b * b)}.`, `${frac[0]}/${frac[1]} of ${fmt(M)} = ${fmt((frac[0] * M) / frac[1])}.`, `${fmt(s * a + b * b)} − ${fmt((frac[0] * M) / frac[1])} = ${fmt(value)} ≈ ${fmt(answer)}.`],
        method: 'Take the nearest perfect square under the root, and round the other numbers to whole values.',
        hints: [`Which perfect square is ${show2(shown.N)} close to?`, 'Square the rounded number; take the fraction of the rounded total.'],
        commonMistakes: ['Squaring before rounding (a slower route to the same answer).', 'Taking the fraction of the wrong number.']
      };
    }
  }
];

/* ========================= bank number series ========================= */

/**
 * Patterns from bank papers. `next(t, i)` gives the term after t (t is term i);
 * `prev(t, i)` undoes it (t is term i + 1), a separate route for the check.
 */
const RULES = [
  { id: 'mul-add-inc', text: () => '×1 + 1, ×2 + 2, ×3 + 3, …', start: (rng) => rng.int(2, 9), next: (t, i) => t * (i + 1) + (i + 1), prev: (t, i) => (t - (i + 1)) / (i + 1) },
  { id: 'mul-sub-inc', text: () => '×2 − 1, ×3 − 2, ×4 − 3, …', start: (rng) => rng.int(3, 9), next: (t, i) => t * (i + 2) - (i + 1), prev: (t, i) => (t + (i + 1)) / (i + 2) },
  { id: 'add-squares', text: (k) => `+${k}², +${k + 1}², +${k + 2}², …`, start: (rng) => rng.int(3, 40), k: (rng) => rng.int(2, 6), next: (t, i, k) => t + (k + i) ** 2, prev: (t, i, k) => t - (k + i) ** 2 },
  { id: 'add-cubes', text: (k) => `+${k}³, +${k + 1}³, +${k + 2}³, …`, start: (rng) => rng.int(3, 30), k: (rng) => rng.int(1, 3), next: (t, i, k) => t + (k + i) ** 3, prev: (t, i, k) => t - (k + i) ** 3 },
  { id: 'half-steps', text: () => '×0.5, ×1, ×1.5, ×2, …', start: (rng) => 32 * rng.int(1, 6), next: (t, i) => t * (0.5 * (i + 1)), prev: (t, i) => t / (0.5 * (i + 1)) },
  { id: 'add-primes', text: () => '+2, +3, +5, +7, +11, … (the primes in order)', start: (rng) => rng.int(5, 60), next: (t, i) => t + [2, 3, 5, 7, 11, 13, 17, 19][i], prev: (t, i) => t - [2, 3, 5, 7, 11, 13, 17, 19][i] },
  { id: 'double-diff', text: (k) => `+${k}, +${2 * k}, +${4 * k}, … (the difference doubles)`, start: (rng) => rng.int(5, 40), k: (rng) => rng.int(2, 7), next: (t, i, k) => t + k * 2 ** i, prev: (t, i, k) => t - k * 2 ** i },
  // k = 10 × multiplier + (1 for "+ 1", 2 for "− 1"): ×2 + 1 is 21, ×3 − 1 is 32.
  { id: 'mul-const-add', text: (k) => `×${Math.floor(k / 10)} ${k % 10 === 1 ? '+' : '−'} 1 each time`, start: (rng) => rng.int(2, 9), k: (rng) => rng.int(2, 3) * 10 + rng.int(1, 2), next: (t, i, k) => t * Math.floor(k / 10) + (k % 10 === 1 ? 1 : -1), prev: (t, i, k) => (t - (k % 10 === 1 ? 1 : -1)) / Math.floor(k / 10) }
];
const ruleById = new Map(RULES.map((r) => [r.id, r]));

function seriesOf(rule, first, k, length) {
  const terms = [first];
  for (let i = 0; i < length - 1; i++) terms.push(rule.next(terms[i], i, k));
  return terms;
}
const cleanSeries = (terms) => terms.every((t) => Number.isInteger(t) && t > 0 && t < 100000);

const seriesTemplates = [
  {
    id: 'sq-bank-missing',
    version: 1,
    topicId: 'sequences',
    conceptId: 'sq-other',
    difficulty: 'medium',
    type: 'numerical_input',
    formulaIds: ['sq-other-f'],
    tags: ['bank'],
    estimatedSeconds: 45,
    params(rng) {
      const rule = rng.pick(RULES);
      const k = rule.k ? rule.k(rng) : null;
      const terms = seriesOf(rule, rule.start(rng), k, 6);
      if (!cleanSeries(terms)) return null;
      return { rule: rule.id, k, terms, gap: rng.int(1, 5) };
    },
    answer: ({ terms, gap }) => terms[gap],
    // Undo the step from the term after the gap (or check the step back to the term before it).
    verify: ({ rule, k, terms, gap }, value) => {
      const r = ruleById.get(rule);
      if (gap < terms.length - 1 && !nearlyEqual(r.prev(terms[gap + 1], gap, k), value)) return false;
      return nearlyEqual(r.prev(value, gap - 1, k), terms[gap - 1]);
    },
    render({ rule, k, terms, gap }) {
      const r = ruleById.get(rule);
      const shown = terms.map((t, i) => (i === gap ? '?' : fmt(t))).join(', ');
      return {
        question: `What should come in place of the question mark (?) in the series?\n${shown}`,
        explanation: `The pattern is ${r.text(k)}: ${terms.map(fmt).join(', ')}. So ? = ${fmt(terms[gap])}.`,
        solutionSteps: terms.slice(1).map((t, i) => `${fmt(terms[i])} → ${fmt(t)}`),
        method: 'Check differences first; if they grow fast, try "× something + something".',
        hints: ['Write the differences between neighbours.', 'If the differences grow quickly, look for multiplication.'],
        commonMistakes: ['Stopping at the first two terms without checking the pattern on the rest.']
      };
    }
  },
  {
    id: 'sq-bank-wrong',
    version: 1,
    topicId: 'sequences',
    conceptId: 'sq-wrong',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['sq-wrong-f'],
    optionCount: 5,
    tags: ['bank'],
    estimatedSeconds: 45,
    formatValue: (v) => fmt(v),
    params(rng) {
      const rule = rng.pick(RULES);
      const k = rule.k ? rule.k(rng) : null;
      const terms = seriesOf(rule, rule.start(rng), k, 7);
      if (!cleanSeries(terms)) return null;
      const bad = rng.int(1, 6);
      const shown = terms.slice();
      shown[bad] = terms[bad] + rng.pick([-1, 1]) * rng.int(1, Math.max(2, Math.min(9, Math.floor(terms[bad] / 10))));
      if (shown[bad] <= 0 || new Set(shown).size !== shown.length) return null;
      return { rule: rule.id, k, terms, shown, bad };
    },
    answer: ({ shown, bad }) => shown[bad],
    distractors: ({ shown, bad }) => others(shown[bad], shown.filter((_, i) => i !== bad && i !== 0), 'a term that fits the pattern'),
    // Exactly one term breaks the steps back from its neighbours.
    verify: ({ rule, k, shown }, value) => {
      const r = ruleById.get(rule);
      const fits = (i) => nearlyEqual(r.prev(shown[i + 1], i, k), shown[i]);
      // A wrong term breaks the step into it and the step out of it; only that term breaks both.
      const culprit = shown.map((_, i) => i).filter((i) => i > 0 && !fits(i - 1) && (i === shown.length - 1 || !fits(i)));
      return culprit.length === 1 && shown[culprit[0]] === value;
    },
    render({ rule, k, terms, shown, bad }) {
      const r = ruleById.get(rule);
      return {
        question: `Find the wrong number in the series.\n${shown.map(fmt).join(', ')}`,
        explanation: `The pattern is ${r.text(k)}: ${terms.map(fmt).join(', ')}. The term ${fmt(shown[bad])} should be ${fmt(terms[bad])}.`,
        solutionSteps: [`Pattern: ${r.text(k)}.`, `Correct series: ${terms.map(fmt).join(', ')}.`, `${fmt(shown[bad])} is wrong; it should be ${fmt(terms[bad])}.`],
        method: 'Find the pattern from the first few terms, then test each step; the wrong term breaks the step into it and the step out of it.',
        hints: ['Use the first three or four terms to find the pattern.', 'The wrong term spoils two neighbouring steps.'],
        commonMistakes: ['Picking the term after the wrong one, whose step also looks broken.']
      };
    }
  }
];

/* ==================== DI table with missing values (a set) ==================== */

const SHOPS = ['A', 'B', 'C', 'D', 'E', 'F'];

const tableSet = defineSet({
  id: 'set-di-missing-table',
  version: 1,
  topicId: 'di-tables',
  conceptId: 'di-read',
  difficulty: 'medium',
  name: 'DI table: six shops, missing values',
  shared(rng) {
    const total = SHOPS.map(() => 20 * rng.int(10, 40));
    // The six totals add to a multiple of 6, so their average is whole.
    const fits = [];
    for (let k = 10; k <= 40; k++) if ((sum(total.slice(0, 5)) + 20 * k) % 6 === 0) fits.push(20 * k);
    total[5] = rng.pick(fits);
    const pct = SHOPS.map(() => 5 * rng.int(4, 16));
    const online = total.map((t, i) => (t * pct[i]) / 100);
    const offline = total.map((t, i) => t - online[i]);
    // Each shop hides one figure (or none), which the other two give back.
    const hidden = rng.shuffle(['total', 'total', 'pct', 'pct', 'offline', 'offline']);
    if (new Set(total).size < 6) return null;
    return { total, pct, online, offline, hidden };
  },
  stimulus: ({ total, pct, offline, hidden }) => ({
    context: 'The table shows the items six shops sold in a month, the share sold online, and the number sold offline. Some figures are missing (—); work them out from the others. Answer the questions that follow.',
    table: {
      caption: 'Items sold by six shops in a month',
      headers: ['Shop', 'Items sold', 'Sold online (%)', 'Sold offline'],
      rows: SHOPS.map((s, i) => [s, hidden[i] === 'total' ? '—' : fmt(total[i]), hidden[i] === 'pct' ? '—' : String(pct[i]), hidden[i] === 'offline' ? '—' : fmt(offline[i])])
    }
  }),
  parts: [
    {
      key: 'missing-total',
      type: 'numerical_input',
      formulaIds: ['di-share'],
      estimatedSeconds: 50,
      pick: ({ hidden }, rng) => ({ i: rng.pick(SHOPS.map((_, j) => j).filter((j) => hidden[j] === 'total')) }),
      answer: ({ total, i }) => total[i],
      verify: ({ pct, offline, i }, value) => nearlyEqual((value * (100 - pct[i])) / 100, offline[i]),
      render: ({ total, pct, offline, i }) => ({
        question: `How many items did shop ${SHOPS[i]} sell in all?`,
        explanation: `Shop ${SHOPS[i]} sold ${100 - pct[i]}% offline, which is ${fmt(offline[i])} items. So the total = ${fmt(offline[i])} × 100 ÷ ${100 - pct[i]} = ${fmt(total[i])}.`,
        solutionSteps: [`Offline share = 100% − ${pct[i]}% = ${100 - pct[i]}%.`, `${100 - pct[i]}% of the total = ${fmt(offline[i])}.`, `Total = ${fmt(offline[i])} ÷ ${100 - pct[i]} × 100 = ${fmt(total[i])}.`],
        method: 'Offline items are (100 − online %) of the total.',
        hints: ['What percentage of the items were sold offline?', 'Divide the offline count by that percentage.'],
        commonMistakes: [`Dividing by ${pct[i]}% (the online share) instead of ${100 - pct[i]}%.`]
      })
    },
    {
      key: 'missing-pct',
      type: 'numerical_input',
      unit: '%',
      formulaIds: ['di-share'],
      estimatedSeconds: 50,
      pick: ({ hidden }, rng) => ({ i: rng.pick(SHOPS.map((_, j) => j).filter((j) => hidden[j] === 'pct')) }),
      answer: ({ pct, i }) => pct[i],
      verify: ({ total, offline, i }, value) => nearlyEqual(total[i] * (1 - value / 100), offline[i]),
      render: ({ total, pct, offline, online, i }) => ({
        question: `What percentage of its items did shop ${SHOPS[i]} sell online?`,
        explanation: `Online = ${fmt(total[i])} − ${fmt(offline[i])} = ${fmt(online[i])}. ${fmt(online[i])} ÷ ${fmt(total[i])} × 100 = ${pct[i]}%.`,
        solutionSteps: [`Online items: ${fmt(total[i])} − ${fmt(offline[i])} = ${fmt(online[i])}.`, `${fmt(online[i])} ÷ ${fmt(total[i])} × 100 = ${pct[i]}%.`],
        method: 'Share = part ÷ whole × 100.',
        hints: ['Find the online items first: total − offline.', 'Divide by the total, not by the offline items.'],
        commonMistakes: ['Giving the offline percentage.']
      })
    },
    {
      key: 'online-of',
      type: 'numerical_input',
      formulaIds: ['di-share'],
      estimatedSeconds: 50,
      pick: ({ hidden }, rng) => ({ i: rng.pick(SHOPS.map((_, j) => j).filter((j) => hidden[j] !== 'offline')) }),
      answer: ({ online, i }) => online[i],
      verify: ({ total, pct, offline, i }, value) => nearlyEqual(value + offline[i], total[i]) && nearlyEqual((value * 100) / total[i], pct[i]),
      render: ({ total, pct, online, offline, hidden, i }) => ({
        question: `How many items did shop ${SHOPS[i]} sell online?`,
        explanation:
          hidden[i] === 'total'
            ? `Shop ${SHOPS[i]}’s total is missing: ${fmt(offline[i])} ÷ ${100 - pct[i]}% = ${fmt(total[i])}. Online = ${fmt(total[i])} − ${fmt(offline[i])} = ${fmt(online[i])}.`
            : hidden[i] === 'pct'
              ? `Shop ${SHOPS[i]}’s percentage is missing, but online = total − offline = ${fmt(total[i])} − ${fmt(offline[i])} = ${fmt(online[i])}.`
              : `${pct[i]}% of ${fmt(total[i])} = ${fmt(online[i])}.`,
        solutionSteps:
          hidden[i] === 'total'
            ? [`Total = ${fmt(offline[i])} × 100 ÷ ${100 - pct[i]} = ${fmt(total[i])}.`, `Online = ${fmt(total[i])} − ${fmt(offline[i])} = ${fmt(online[i])}.`]
            : hidden[i] === 'pct'
              ? [`Online = ${fmt(total[i])} − ${fmt(offline[i])} = ${fmt(online[i])}.`]
              : [`Online = ${fmt(total[i])} × ${pct[i]} ÷ 100 = ${fmt(online[i])}.`],
        method: 'Online = total × online% ÷ 100, or total − offline.',
        hints: ['Fill in any missing figure in the row first.', 'Online + offline = total.'],
        commonMistakes: ['Giving the offline figure.']
      })
    },
    {
      key: 'average-total',
      type: 'numerical_input',
      formulaIds: ['di-share'],
      estimatedSeconds: 90,
      answer: ({ total }) => sum(total) / 6,
      verify: ({ pct, offline, total }, value) => nearlyEqual(value * 6, sum(offline.map((o, i) => (o * 100) / (100 - pct[i])))) && nearlyEqual(value * 6, sum(total)),
      render: ({ total, hidden }) => ({
        question: 'What is the average number of items sold by the six shops?',
        explanation: `Totals (filling in the missing ones): ${SHOPS.map((s, i) => `${s} ${fmt(total[i])}`).join(', ')}. Sum = ${fmt(sum(total))}; average = ${fmt(sum(total))} ÷ 6 = ${fmt(sum(total) / 6)}.`,
        solutionSteps: [
          `Missing totals: ${SHOPS.filter((_, i) => hidden[i] === 'total').map((s) => `shop ${s}`).join(' and ')}, from offline ÷ (100 − online%).`,
          `Sum of the six totals = ${fmt(sum(total))}.`,
          `${fmt(sum(total))} ÷ 6 = ${fmt(sum(total) / 6)}.`
        ],
        method: 'Fill in the missing totals first, then add and divide by 6.',
        hints: ['Two shops’ totals are missing; find them first.', 'Average = sum ÷ 6.'],
        commonMistakes: ['Averaging only the totals that are printed.']
      })
    },
    {
      key: 'offline-ratio',
      type: 'single_choice',
      formatValue: (v) => v,
      formulaIds: ['di-share'],
      estimatedSeconds: 60,
      pick({ offline, online }, rng) {
        const [i, j] = rng.shuffle([0, 1, 2, 3, 4, 5]).slice(0, 2);
        return offline[i] === online[j] ? null : { i, j };
      },
      answer: ({ offline, online, i, j }) => {
        const g = gcd(offline[i], online[j]);
        return `${offline[i] / g} : ${online[j] / g}`;
      },
      distractors({ offline, online, total, i, j }) {
        const r = (a, b) => `${a / gcd(a, b)} : ${b / gcd(a, b)}`;
        return others(this.answer({ offline, online, i, j }), [r(online[j], offline[i]), r(online[i], online[j]), r(offline[i], offline[j]), r(total[i], total[j]), r(offline[i], total[j])], 'a ratio of the wrong figures');
      },
      verify: ({ offline, online, i, j }, value) => {
        const [x, y] = value.split(':').map(Number);
        return gcd(x, y) === 1 && nearlyEqual(x * online[j], y * offline[i]);
      },
      render({ offline, online, total, pct, i, j }, { fmt: show }) {
        return {
          question: `What is the ratio of the items shop ${SHOPS[i]} sold offline to the items shop ${SHOPS[j]} sold online?`,
          explanation: `Shop ${SHOPS[i]} offline = ${fmt(offline[i])}; shop ${SHOPS[j]} online = ${pct[j]}% of ${fmt(total[j])} = ${fmt(online[j])}. Ratio = ${fmt(offline[i])} : ${fmt(online[j])} = ${show(this.answer({ offline, online, i, j }))}.`,
          solutionSteps: [`Shop ${SHOPS[i]} offline: ${fmt(offline[i])}.`, `Shop ${SHOPS[j]} online: ${fmt(online[j])}.`, `Cancel by ${gcd(offline[i], online[j])}.`],
          method: 'Find both figures (filling in any missing value), then cancel.',
          hints: ['Fill in the missing figures for both shops first.', 'Keep the order the question asks for.'],
          commonMistakes: ['Writing the ratio the wrong way round.']
        };
      }
    }
  ]
});

/* =================== eight-person floor puzzle (a set) =================== */

const COLOURS = ['red', 'blue', 'green', 'yellow', 'white', 'black', 'pink', 'orange'];
const CITIES = ['Chennai', 'Delhi', 'Kolkata', 'Mumbai', 'Pune', 'Jaipur', 'Lucknow', 'Bhopal'];
const colourSpec = (values) => ({ name: 'colour', each: 'likes a different colour', values, who: (v) => `the person who likes ${v}`, is: (v) => `likes ${v}`, isNot: (v) => `does not like ${v}` });
const citySpec = (values) => ({ name: 'city', each: 'is from a different city', values, who: (v) => `the person from ${v}`, is: (v) => `is from ${v}`, isNot: (v) => `is not from ${v}` });

/** The second solver's answer for a puzzle, once per puzzle (every part of the set checks against it). */
const solvedOnce = new WeakMap();
function secondSolution(puzzle) {
  if (!solvedOnce.has(puzzle)) {
    const { solutions, complete } = solveBigBySlots(puzzle, puzzle.clues, { limit: 2, budget: 5000000 });
    solvedOnce.set(puzzle, complete && solutions.length === 1 ? solutions[0] : null);
  }
  return solvedOnce.get(puzzle);
}
/** Checks a part's answer against the second solver's one solution. */
const checkBig = (puzzle, value, read) => {
  const s = secondSolution(puzzle);
  return Boolean(s) && read(s) === value;
};

const bigText = (puzzle) => puzzle.clues.map((c) => puzzleClueText(puzzle, c));
const saidOutright = (puzzle, ...words) => bigText(puzzle).some((text) => words.every((w) => text.includes(w)));
const firstFree = (rng, candidates, ok) => rng.shuffle(candidates).find(ok) ?? null;
const EIGHT = [0, 1, 2, 3, 4, 5, 6, 7];

function bigSolutionText(puzzle, s) {
  const byFloor = EIGHT.map((f) => s.slot.indexOf(f));
  return byFloor
    .map((p, f) => `Floor ${f + 1}: ${puzzle.people[p]} (${puzzle.attrSpecs[0].values[s.attr[0][p]]}, ${puzzle.attrSpecs[1].values[s.attr[1][p]]})`)
    .reverse()
    .join('; ');
}
const bigAnswer = (puzzle, answer) => ({
  explanation: `${bigSolutionText(puzzle, puzzle.truth)}. So the answer is ${answer}.`,
  solutionSteps: [
    'Draw eight floors, floor 1 at the bottom, with a column each for the person, the colour and the city.',
    'Place the definite clues first (a fixed floor, odd or even, a person’s colour or city), then the "immediately above" and "between" clues, writing down each case they allow.',
    'Strike out a case as soon as a clue breaks it; the "not adjacent" and "not" clues usually finish it.',
    `The only arrangement left: ${bigSolutionText(puzzle, puzzle.truth)}.`
  ],
  method: 'Build the full table once; all five questions read from it.',
  hints: ['Start with a clue that fixes a floor, then chain the "immediately above" clues from it.', 'Keep a separate case for each place a chain can go; one clue will rule each wrong case out.'],
  commonMistakes: ['Numbering the floors from the top.', 'Treating "the person who likes red" as an extra person.']
});

const bigPuzzleSet = defineSet({
  id: 'set-puzzle-eight-floors',
  version: 1,
  topicId: 'puzzles',
  conceptId: 'pz-floor',
  difficulty: 'complex',
  name: 'Puzzle: eight floors, colours and cities',
  cache: true,
  heavy: true,
  shared(rng) {
    const people = pickNames(rng, 8);
    const puzzle = makeBigPuzzle(rng, { people, attrSpecs: [colourSpec(rng.shuffle(COLOURS)), citySpec(rng.shuffle(CITIES))] });
    return puzzle ? { puzzle } : null;
  },
  stimulus: ({ puzzle }) => ({
    context: `Read the information and answer the questions that follow.\n${THEMES.floors.intro(puzzle)} Each of them ${puzzle.attrSpecs[0].each} (${list(puzzle.attrSpecs[0].values)}) and ${puzzle.attrSpecs[1].each} (${list(puzzle.attrSpecs[1].values)}).\n${numbered(bigText(puzzle))}`
  }),
  parts: [
    {
      key: 'on-floor',
      type: 'single_choice',
      optionCount: 5,
      formulaIds: ['pz-order-f'],
      formatValue: (v) => v,
      estimatedSeconds: 75,
      pick: ({ puzzle }, rng) => {
        const k = firstFree(rng, EIGHT, (f) => !saidOutright(puzzle, puzzle.people[puzzle.truth.slot.indexOf(f)], `floor ${f + 1}`));
        return k === null ? null : { k };
      },
      answer: ({ puzzle, k }) => puzzle.people[puzzle.truth.slot.indexOf(k)],
      distractors: ({ puzzle, k }) => {
        const s = puzzle.truth.slot;
        return others(puzzle.people[s.indexOf(k)], [s.indexOf(k + 1), s.indexOf(k - 1), s.indexOf(7 - k)].filter((i) => i >= 0).map((i) => puzzle.people[i]).concat(puzzle.people), 'a nearby floor');
      },
      verify: ({ puzzle, k }, value) => checkBig(puzzle, value, (s) => puzzle.people[s.slot.indexOf(k)]),
      render({ puzzle, k }, { fmt: show }) {
        return { question: `Who lives on floor ${k + 1}?`, ...bigAnswer(puzzle, show(this.answer({ puzzle, k }))) };
      }
    },
    {
      key: 'city-of',
      type: 'single_choice',
      optionCount: 5,
      formulaIds: ['pz-grid-f'],
      formatValue: (v) => v,
      estimatedSeconds: 60,
      pick: ({ puzzle }, rng) => {
        const p = firstFree(rng, EIGHT, (i) => !saidOutright(puzzle, puzzle.people[i], puzzle.attrSpecs[1].values[puzzle.truth.attr[1][i]]));
        return p === null ? null : { p };
      },
      answer: ({ puzzle, p }) => puzzle.attrSpecs[1].values[puzzle.truth.attr[1][p]],
      distractors: ({ puzzle, p }) => others(puzzle.attrSpecs[1].values[puzzle.truth.attr[1][p]], puzzle.attrSpecs[1].values, 'another city'),
      verify: ({ puzzle, p }, value) => checkBig(puzzle, value, (s) => puzzle.attrSpecs[1].values[s.attr[1][p]]),
      render({ puzzle, p }, { fmt: show }) {
        return { question: `Which city is ${puzzle.people[p]} from?`, ...bigAnswer(puzzle, show(this.answer({ puzzle, p }))) };
      }
    },
    {
      key: 'between',
      type: 'numerical_input',
      formulaIds: ['pz-gap-f'],
      estimatedSeconds: 50,
      pick({ puzzle }, rng) {
        const pairs = EIGHT.flatMap((p) => EIGHT.filter((q) => q > p).map((q) => [p, q]));
        const pair = firstFree(rng, pairs, ([p, q]) => Math.abs(puzzle.truth.slot[p] - puzzle.truth.slot[q]) >= 2 && !saidOutright(puzzle, puzzle.people[p], puzzle.people[q]));
        return pair && { p: pair[0], q: pair[1] };
      },
      answer: ({ puzzle, p, q }) => Math.abs(puzzle.truth.slot[p] - puzzle.truth.slot[q]) - 1,
      verify: ({ puzzle, p, q }, value) => checkBig(puzzle, value, (s) => Math.abs(s.slot[p] - s.slot[q]) - 1),
      render({ puzzle, p, q }) {
        return { question: `How many people live between ${puzzle.people[p]} and ${puzzle.people[q]}?`, ...bigAnswer(puzzle, String(this.answer({ puzzle, p, q }))) };
      }
    },
    {
      key: 'above-colour',
      type: 'single_choice',
      optionCount: 5,
      formulaIds: ['pz-link-f'],
      formatValue: (v) => v,
      estimatedSeconds: 60,
      pick({ puzzle }, rng) {
        const t = puzzle.truth;
        const above = (c) => puzzle.people[t.slot.indexOf(t.slot[t.attr[0].indexOf(c)] + 1)];
        const c = firstFree(rng, EIGHT, (v) => t.slot[t.attr[0].indexOf(v)] < 7 && !saidOutright(puzzle, puzzle.attrSpecs[0].values[v], above(v)));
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
      verify: ({ puzzle, c }, value) => checkBig(puzzle, value, (s) => puzzle.people[s.slot.indexOf(s.slot[s.attr[0].indexOf(c)] + 1)] ?? null),
      render({ puzzle, c }, { fmt: show }) {
        return { question: `Who lives immediately above the person who likes ${puzzle.attrSpecs[0].values[c]}?`, ...bigAnswer(puzzle, show(this.answer({ puzzle, c }))) };
      }
    },
    {
      key: 'combination',
      type: 'single_choice',
      optionCount: 5,
      formulaIds: ['pz-grid-f'],
      formatValue: (v) => v,
      estimatedSeconds: 75,
      pick: (_, rng) => ({ p: rng.int(0, 7), twist: rng.int(0, 7) }),
      answer: ({ puzzle, p }) => comboText(puzzle, p, puzzle.truth.attr[0][p], puzzle.truth.attr[1][p]),
      // Each wrong option changes one part of a true triple, so exactly one option is true.
      distractors({ puzzle, p, twist }) {
        const t = puzzle.truth;
        const q = (p + 1 + (twist % 7)) % 8;
        const r = (q + 1) % 8 === p ? (q + 2) % 8 : (q + 1) % 8;
        return [
          comboText(puzzle, p, t.attr[0][q], t.attr[1][p]),
          comboText(puzzle, p, t.attr[0][p], t.attr[1][q]),
          comboText(puzzle, q, t.attr[0][q], t.attr[1][r]),
          comboText(puzzle, r, t.attr[0][q], t.attr[1][r]),
          comboText(puzzle, q, t.attr[0][r], t.attr[1][q])
        ].map((value) => ({ value, why: 'one part belongs to someone else' }));
      },
      verify: ({ puzzle }, value) => {
        const s = secondSolution(puzzle);
        if (!s) return false;
        return EIGHT.some((p) => comboText(puzzle, p, s.attr[0][p], s.attr[1][p]) === value);
      },
      render({ puzzle, p }, { fmt: show }) {
        return { question: 'Which of the following person – colour – city combinations is true?', ...bigAnswer(puzzle, show(this.answer({ puzzle, p }))) };
      }
    }
  ]
});

function comboText(puzzle, p, colour, city) {
  return `${puzzle.people[p]} – ${puzzle.attrSpecs[0].values[colour]} – ${puzzle.attrSpecs[1].values[city]}`;
}

/** The bank sets, for the set registry. */
export const BANK_SETS = [tableSet, bigPuzzleSet];

export const bankTypeTemplates = [...qtyTemplates, ...approxTemplates, ...seriesTemplates, ...BANK_SETS.flatMap((set) => set.parts)];
