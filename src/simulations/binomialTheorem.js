/**
 * Simulation: build (ax + b)ⁿ on Pascal's triangle (binomial-theorem).
 *
 * Sliders set a, b and n, and r picks the general term Tᵣ₊₁. The triangle is
 * drawn down to row n with ⁿCᵣ highlighted and the two entries above it that
 * add to it ringed (Pascal's rule). The readouts give the term
 * ⁿCᵣ (ax)ⁿ⁻ʳ bʳ worked out, the middle term(s), the greatest binomial
 * coefficient and the sum of the coefficients (x = 1). The maths comes from
 * utils/binomial.js, in BigInt.
 */

import { binom, generalTerm, groupDigits, middleTerms, monomial, nCrText, sub, sup } from '../utils/binomial.js';

const N_DEFAULT = 5;
const R_DEFAULT = 2;

/** (2x − 3), (x + 1), (3x), … as printed. */
function binomialText(a, b) {
  const ax = a === 1 ? 'x' : `${a}x`;
  if (b === 0) return `(${ax})`;
  return `(${ax} ${b < 0 ? '−' : '+'} ${Math.abs(b)})`;
}

const ordinal = (k) => `${k}${k % 100 >= 11 && k % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] || 'th'}`;

function insightFor(asked, n, r, b, middle) {
  if (asked > n) return `r runs only from 0 to n, so with n = ${n} the last term is T${sub(n + 1)} (r = ${n}).`;
  if (b === 0) return 'With b = 0 only the first term, aⁿxⁿ, survives: every other term has a factor 0ʳ.';
  if (middle.includes(r + 1)) {
    const which = n % 2 === 0 ? `n is even, so there is one, T${sub(n / 2 + 1)}` : `n is odd, so there are two, T${sub(middle[0])} and T${sub(middle[1])}`;
    return `This is a middle term: ${which}. Its binomial coefficient is the greatest in row ${n}.`;
  }
  if (b < 0) return `b is negative, so each term takes the sign of (−${-b})ʳ: here r = ${r} is ${r % 2 ? 'odd, so the term is negative' : 'even, so the term is positive'}.`;
  return `Tᵣ₊₁ counts from 1 but r from 0: the ${ordinal(r + 1)} term uses ${nCrText(n, r)}, and the power of x is n − r = ${n - r}.`;
}

export const binomialBuilder = {
  id: 'binomial-builder',
  topicId: 'binomial-theorem',
  title: 'Build (ax + b)ⁿ on Pascal’s triangle',
  summary: 'Set a, b and n, then slide r to pick the general term Tᵣ₊₁. Its coefficient ⁿCᵣ lights up in Pascal’s triangle, with the two entries above that add to it, and the readouts work out the term, the middle term and the sum of the coefficients.',
  controls: [
    { id: 'a', label: 'a (the coefficient of x)', type: 'range', min: 1, max: 3, step: 1, default: 1 },
    { id: 'b', label: 'b (the constant)', type: 'range', min: -3, max: 3, step: 1, default: 1 },
    { id: 'n', label: 'n (the power)', type: 'range', min: 1, max: 10, step: 1, default: N_DEFAULT },
    { id: 'r', label: 'r (the term is Tᵣ₊₁)', type: 'range', min: 0, max: 10, step: 1, default: R_DEFAULT }
  ],
  compute(values) {
    const { a, b, n } = values;
    const r = Math.min(values.r, n);
    const term = generalTerm({ a, p: 1, b, q: 0 }, n, r);
    const coef = Number(term.coef);
    let sum = 0n;
    for (let k = 0; k <= n; k++) sum += generalTerm({ a, p: 1, b, q: 0 }, n, k).coef;
    const middle = middleTerms(n);
    const middleText = middle.map((t) => `T${sub(t)} = ${monomial(generalTerm({ a, p: 1, b, q: 0 }, n, t - 1).coef, n - t + 1)}`).join(' and ');
    const greatestR = Math.floor(n / 2);
    const greatest = Number(binom(n, greatestR));
    const expr = `${binomialText(a, b)}${sup(n)}`;
    const termText = monomial(term.coef, term.power);
    const working = `${nCrText(n, r)} × ${a === 1 ? 'x' : `(${a}x)`}${sup(n - r)} × (${b < 0 ? '−' : ''}${Math.abs(b)})${sup(r)} = ${groupDigits(binom(n, r))} × ${groupDigits(BigInt(a) ** BigInt(n - r))} × ${groupDigits(BigInt(b) ** BigInt(r))}`;
    const parents = r > 0 && r < n ? [[n - 1, r - 1], [n - 1, r]] : [];
    return {
      numbers: { a, b, n, r, coef, power: term.power, binomial: Number(binom(n, r)), sum: Number(sum), middle, greatest, terms: n + 1, isMiddle: middle.includes(r + 1) },
      readouts: [
        { label: 'Expansion', value: `${expr}, ${n + 1} terms` },
        { label: `General term T${sub(r + 1)} (r = ${r})`, value: `${working} → ${termText}` },
        { label: 'Middle term(s)', value: middleText },
        { label: 'Greatest binomial coefficient', value: n % 2 === 0 ? `${nCrText(n, greatestR)} = ${groupDigits(greatest)}` : `${nCrText(n, greatestR)} = ${nCrText(n, greatestR + 1)} = ${groupDigits(greatest)}` },
        { label: 'Sum of coefficients (put x = 1)', value: `(${a} ${b < 0 ? '−' : '+'} ${Math.abs(b)})${sup(n)} = ${groupDigits(sum)}` }
      ],
      plot: {
        kind: 'pascalrows',
        rows: n,
        highlight: [[n, r]],
        ring: parents,
        caption: `${nCrText(n, r)} = ${groupDigits(binom(n, r))}${parents.length ? ` = ${nCrText(n - 1, r - 1)} + ${nCrText(n - 1, r)}` : ''}`,
        summary: `Pascal's triangle to row ${n}; entry ${r} of row ${n}, ${groupDigits(binom(n, r))}, is highlighted${parents.length ? ', with the two entries above it that add to it' : ''}. The ${ordinal(r + 1)} term of ${expr} is ${termText}.`
      },
      insight: insightFor(values.r, n, r, b, middle)
    };
  },
  tasks: [
    {
      id: 'middle-eight',
      prompt: 'Make n = 8 and move r to the middle term of the expansion.',
      check: (values, n) => n.n === 8 && n.isMiddle,
      solution: { n: 8, r: 4 }
    },
    {
      id: 'x-squared',
      prompt: 'Set up (2x − 1)⁶ and highlight the term in x². What is its coefficient?',
      check: (values, n) => n.a === 2 && n.b === -1 && n.n === 6 && n.power === 2,
      solution: { a: 2, b: -1, n: 6, r: 4 }
    },
    {
      id: 'sum-243',
      prompt: 'Find an expansion whose coefficients add up to 243.',
      check: (values, n) => n.sum === 243,
      solution: { a: 2, b: 1, n: 5 }
    }
  ]
};

export const binomialTheoremSims = [binomialBuilder];
