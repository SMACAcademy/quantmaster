/**
 * Binomial theorem (binomial-theorem): a named term, the coefficient of a
 * power of x in (axᵖ + b/x^q)ⁿ, the term independent of x, the middle term,
 * sums of the even- or odd-power coefficients, the number of terms of a
 * multinomial, and remainders of powers by binomial expansion.
 *
 * Answers come from the general term Tᵣ₊₁ = ⁿCᵣ aⁿ⁻ʳ bʳ (utils/binomial.js,
 * in BigInt). Each `verify` takes another route: the binomial multiplied out
 * one factor at a time (`expandPower`), the terms of a multinomial counted one
 * by one, and the remainder by repeated squaring of the power itself.
 */

import {
  asPolynomial,
  binom,
  expandPower,
  generalTerm,
  groupDigits,
  monomial,
  nCrText,
  powMod,
  rForPower,
  sub,
  sup,
  termCount,
  xPower
} from '../../utils/binomial.js';

const TOPIC = 'binomial-theorem';

const ordinal = (k) => `${k}${k % 100 >= 11 && k % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] || 'th'}`;
const signed = (v) => (v < 0 ? `(−${-v})` : String(v));

/** (2x² − 1/x)⁸, (x + 3)⁵, (x³ + 2/x²)¹⁰ as printed. */
export function binomialText({ a, p, b, q }, n) {
  const first = `${a === 1 ? '' : a}${xPower(p) || ''}` || '1';
  const m = Math.abs(b);
  let second;
  if (q === 0) second = String(m);
  else if (q > 0) second = `${m === 1 ? '' : m}${xPower(q)}`;
  else second = `${m}/${xPower(-q)}`;
  return `(${first} ${b < 0 ? '−' : '+'} ${second})${sup(n)}`;
}

/** The binomial's terms in descending powers of x, multiplied out (no formula). */
function expandedTerms(binomial, n) {
  return [...expandPower(asPolynomial(binomial), n)].sort((x, y) => y[0] - x[0]);
}

/** The first factor a·xᵖ and the second b·x^q, written for a working line. */
const firstText = ({ a, p }) => (a === 1 ? xPower(p) : `${a}${xPower(p)}`);
function secondText({ b, q }) {
  const m = Math.abs(b);
  const body = q === 0 ? String(m) : q > 0 ? `${m === 1 ? '' : m}${xPower(q)}` : `${m}/${xPower(-q)}`;
  return b < 0 ? `−${body}` : body;
}

/** "⁸C₄ × (2x²)⁴ × (−1/x)⁴" with numbers; a bare x is not bracketed. */
function termWorking(bi, n, r) {
  const first = bi.a === 1 && bi.p === 1 ? `x${sup(n - r)}` : `(${firstText(bi)})${sup(n - r)}`;
  return `${nCrText(n, r)} × ${first} × (${secondText(bi)})${sup(r)}`;
}

/** The power of x in Tᵣ₊₁, written out: 2(8 − r) − r. */
function powerText({ p, q }, n) {
  const left = p === 1 ? `(${n} − r)` : `${p}(${n} − r)`;
  if (q === 0) return left;
  const right = Math.abs(q) === 1 ? 'r' : `${Math.abs(q)}r`;
  return `${left} ${q < 0 ? '−' : '+'} ${right}`;
}

export const binomialTheoremTemplates = [
  {
    id: 'bt-gen-general-term',
    version: 1,
    topicId: TOPIC,
    conceptId: 'bt-general-term',
    difficulty: 'easy',
    type: 'single_choice',
    formulaIds: ['bt-general-f'],
    estimatedSeconds: 50,
    params(rng) {
      const a = rng.pick([1, 1, 2, 3]);
      const b = rng.pick([1, 2, 3, -1, -2, -3]);
      const n = rng.int(4, 8);
      const r = rng.int(1, n - 1);
      if (a === 1 && Math.abs(b) === 1 && n - r === r) return null;
      return { a, b, n, r };
    },
    answer: ({ a, b, n, r }) => monomial(generalTerm({ a, p: 1, b, q: 0 }, n, r).coef, n - r),
    distractors: ({ a, b, n, r }) => {
      const bi = { a, p: 1, b, q: 0 };
      const term = generalTerm(bi, n, r);
      return [
        { value: monomial(generalTerm(bi, n, r + 1).coef, n - r - 1), why: 'took r as the term number, so found the next term' },
        { value: monomial(binom(n, r), n - r), why: 'left out the powers of a and b' },
        { value: monomial(-term.coef, n - r), why: 'lost the sign of b' },
        { value: monomial(generalTerm(bi, n, n - r).coef, r), why: 'counted the terms from the other end' },
        { value: monomial(generalTerm(bi, n, r - 1).coef, n - r + 1), why: 'took the term before' }
      ];
    },
    verify: ({ a, b, n, r }, value) => {
      const terms = expandedTerms({ a, p: 1, b, q: 0 }, n);
      return terms.length === n + 1 && monomial(terms[r][1], terms[r][0]) === value;
    },
    render({ a, b, n, r }) {
      const bi = { a, p: 1, b, q: 0 };
      const term = generalTerm(bi, n, r);
      const text = binomialText(bi, n);
      return {
        question: `What is the ${ordinal(r + 1)} term in the expansion of ${text}, in descending powers of x?`,
        explanation: `The ${ordinal(r + 1)} term is Tᵣ₊₁ with r = ${r}: T${sub(r + 1)} = ${termWorking(bi, n, r)} = ${groupDigits(binom(n, r))} × ${groupDigits(BigInt(a) ** BigInt(n - r))}${xPower(n - r)} × ${groupDigits(BigInt(b) ** BigInt(r))} = ${monomial(term.coef, n - r)}. Taking r = ${r + 1} gives the ${ordinal(r + 2)} term instead; dropping ${a === 1 ? '' : `${a}${sup(n - r)} and `}${signed(b)}${sup(r)} leaves only ${nCrText(n, r)}.`,
        solutionSteps: [`The ${ordinal(r + 1)} term has r = ${r}.`, `T${sub(r + 1)} = ${termWorking(bi, n, r)}.`, `= ${monomial(term.coef, n - r)}.`],
        method: 'Tᵣ₊₁ = ⁿCᵣ aⁿ⁻ʳ bʳ, with r one less than the term number.',
        hints: [`The ${ordinal(r + 1)} term is Tᵣ₊₁ with r = ${r}.`, `Work out ${termWorking(bi, n, r)}.`],
        commonMistakes: [`Using r = ${r + 1} for the ${ordinal(r + 1)} term.`, `Forgetting to raise ${a === 1 ? signed(b) : `${a} and ${signed(b)}`} to their powers, or dropping the sign of a negative b.`]
      };
    }
  },
  {
    id: 'bt-gen-coefficient',
    version: 1,
    topicId: TOPIC,
    conceptId: 'bt-general-term',
    difficulty: 'medium',
    type: 'numerical_input',
    formulaIds: ['bt-general-f', 'bt-power-f'],
    estimatedSeconds: 90,
    params(rng) {
      const p = rng.pick([1, 2, 2, 3]);
      const q = rng.pick([-1, -1, -2]);
      const a = rng.pick([1, 1, 2, 3]);
      const b = rng.pick([1, 2, 3, -1, -2]);
      const n = rng.int(5, 9);
      const r = rng.int(1, n - 1);
      const bi = { a, p, b, q };
      const { coef, power } = generalTerm(bi, n, r);
      if (power === 0 || coef <= 0n || coef > 5000000n) return null;
      return { a, p, b, q, n, k: power };
    },
    answer: ({ a, p, b, q, n, k }) => {
      const r = rForPower({ p, q }, n, k);
      return Number(generalTerm({ a, p, b, q }, n, r).coef);
    },
    verify: ({ a, p, b, q, n, k }, value) => expandPower(asPolynomial({ a, p, b, q }), n).get(k) === BigInt(value),
    render({ a, p, b, q, n, k }) {
      const bi = { a, p, b, q };
      const r = rForPower(bi, n, k);
      const coef = generalTerm(bi, n, r).coef;
      return {
        question: `What is the coefficient of ${xPower(k) === 'x' ? 'x' : xPower(k)} in the expansion of ${binomialText(bi, n)}?`,
        explanation: `In Tᵣ₊₁ the power of x is ${powerText(bi, n)} = ${p * n} − ${p - q}r. Setting it equal to ${k} gives r = ${r}. T${sub(r + 1)} = ${termWorking(bi, n, r)} = ${groupDigits(binom(n, r))} × ${groupDigits(BigInt(a) ** BigInt(n - r))} × ${groupDigits(BigInt(b) ** BigInt(r))} = ${monomial(coef, k)}, so the coefficient is ${groupDigits(coef)}.`,
        solutionSteps: [`Power of x in Tᵣ₊₁: ${powerText(bi, n)} = ${p * n} − ${p - q}r.`, `${p * n} − ${p - q}r = ${k} → r = ${r}.`, `Coefficient = ${nCrText(n, r)} × ${a}${sup(n - r)} × ${signed(b)}${sup(r)} = ${groupDigits(coef)}.`],
        method: 'Write the power of x in the general term, solve for r, then work out that term.',
        hints: [`Write the general term of ${binomialText(bi, n)} and find the power of x in it.`, `The power of x is ${p * n} − ${p - q}r. Set it equal to ${k}.`],
        commonMistakes: ['Forgetting that the x in the denominator lowers the power.', `Leaving out the powers of ${a === 1 ? signed(b) : `${a} and ${signed(b)}`}.`]
      };
    }
  },
  {
    id: 'bt-gen-independent',
    version: 1,
    topicId: TOPIC,
    conceptId: 'bt-general-term',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['bt-general-f', 'bt-power-f'],
    estimatedSeconds: 90,
    params(rng) {
      const p = rng.pick([1, 2, 3]);
      const q = -rng.pick([1, 2, 3]);
      const n = rng.int(4, 12);
      const r = (p * n) / (p - q);
      if (!Number.isInteger(r) || r === 0 || r === n) return null;
      const a = rng.pick([1, 1, 2, 3]);
      const b = rng.pick([1, 2, 3, -1, -2, -3]);
      const coef = generalTerm({ a, p, b, q }, n, r).coef;
      const abs = coef < 0n ? -coef : coef;
      if (abs > 50000000n || (n % 2 === 0 && r === n / 2 && b > 0 && a === 1 && Math.abs(b) === 1)) return null;
      return { a, p, b, q, n };
    },
    answer: ({ a, p, b, q, n }) => groupDigits(generalTerm({ a, p, b, q }, n, rForPower({ p, q }, n, 0)).coef),
    distractors: ({ a, p, b, q, n }) => {
      const bi = { a, p, b, q };
      const r = rForPower(bi, n, 0);
      const coef = generalTerm(bi, n, r).coef;
      const out = [
        { value: groupDigits(-coef), why: 'wrong sign' },
        { value: groupDigits(binom(n, r)), why: 'only the binomial coefficient' },
        { value: groupDigits(generalTerm(bi, n, r + 1).coef), why: 'took the next term' },
        { value: groupDigits(generalTerm(bi, n, r - 1).coef), why: 'took the term before' }
      ];
      if (n % 2 === 0 && n / 2 !== r) out.unshift({ value: groupDigits(generalTerm(bi, n, n / 2).coef), why: 'took the middle term' });
      return out;
    },
    verify: ({ a, p, b, q, n }, value) => groupDigits(expandPower(asPolynomial({ a, p, b, q }), n).get(0) ?? 0n) === value,
    render({ a, p, b, q, n }) {
      const bi = { a, p, b, q };
      const r = rForPower(bi, n, 0);
      const coef = generalTerm(bi, n, r).coef;
      const middle = n % 2 === 0 && n / 2 !== r;
      return {
        question: `What is the term independent of x in the expansion of ${binomialText(bi, n)}?`,
        explanation: `The power of x in Tᵣ₊₁ is ${powerText(bi, n)} = ${p * n} − ${p - q}r, which is 0 when r = ${r}. T${sub(r + 1)} = ${termWorking(bi, n, r)}: the powers of x cancel, leaving ${groupDigits(binom(n, r))} × ${groupDigits(BigInt(a) ** BigInt(n - r))} × ${groupDigits(BigInt(b) ** BigInt(r))} = ${groupDigits(coef)}.${middle ? ` The middle term, T${sub(n / 2 + 1)}, is not the constant here, because the powers ${p} and ${-q} differ.` : ''}${binom(n, r) === coef ? '' : ` ${groupDigits(binom(n, r))} alone forgets the powers of ${a === 1 ? signed(b) : `${a} and ${signed(b)}`}${binom(n, r) === -coef ? ' and their sign' : ''}.`}`,
        solutionSteps: [`Power of x in Tᵣ₊₁: ${p * n} − ${p - q}r.`, `${p * n} − ${p - q}r = 0 → r = ${r}.`, `T${sub(r + 1)} = ${termWorking(bi, n, r)} = ${groupDigits(coef)}.`],
        method: 'Set the power of x in the general term to 0 and solve for r.',
        hints: ['Find the power of x in Tᵣ₊₁.', `The power is ${p * n} − ${p - q}r. When is it 0?`],
        commonMistakes: [middle ? 'Assuming the middle term is the constant term (true only when both powers of x are equal).' : 'Solving for r with the wrong power of x.', 'Leaving out the powers of the numbers, or the sign.']
      };
    }
  },
  {
    id: 'bt-gen-parity-sum',
    version: 1,
    topicId: TOPIC,
    conceptId: 'bt-sums',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['bt-sum-f', 'bt-alternate-f'],
    estimatedSeconds: 80,
    params(rng) {
      const a = rng.pick([1, 2, 3]);
      const b = rng.pick([1, 2, 3, -1, -2, -3]);
      if (a === Math.abs(b)) return null;
      const n = rng.int(3, 7);
      return { a, b, n, even: rng.chance(0.5) };
    },
    answer: ({ a, b, n, even }) => {
      const f1 = BigInt(a + b) ** BigInt(n);
      const fm = BigInt(b - a) ** BigInt(n);
      return groupDigits(even ? (f1 + fm) / 2n : (f1 - fm) / 2n);
    },
    distractors: ({ a, b, n, even }) => {
      const f1 = BigInt(a + b) ** BigInt(n);
      const fm = BigInt(b - a) ** BigInt(n);
      return [
        { value: groupDigits(even ? (f1 - fm) / 2n : (f1 + fm) / 2n), why: 'the other powers' },
        { value: groupDigits(f1), why: 'all the coefficients' },
        { value: groupDigits(2n ** BigInt(n - 1)), why: 'the binomial-coefficient rule 2ⁿ⁻¹' },
        { value: groupDigits(-(even ? (f1 + fm) / 2n : (f1 - fm) / 2n)), why: 'wrong sign' }
      ];
    },
    verify: ({ a, b, n, even }, value) => {
      let total = 0n;
      for (const [k, c] of expandPower(asPolynomial({ a, p: 1, b, q: 0 }), n)) if (k % 2 === (even ? 0 : 1)) total += c;
      return groupDigits(total) === value;
    },
    render({ a, b, n, even }) {
      const bi = { a, p: 1, b, q: 0 };
      const f1 = BigInt(a + b) ** BigInt(n);
      const fm = BigInt(b - a) ** BigInt(n);
      const ans = even ? (f1 + fm) / 2n : (f1 - fm) / 2n;
      return {
        question: `In the expansion of ${binomialText(bi, n)}, what is the sum of the coefficients of the ${even ? 'even powers of x (the constant term included)' : 'odd powers of x'}?`,
        explanation: `Let f(x) = ${binomialText(bi, n)}. f(1) = ${signed(a + b)}${sup(n)} = ${groupDigits(f1)} adds every coefficient; f(−1) = ${signed(b - a)}${sup(n)} = ${groupDigits(fm)} adds the even-power coefficients and subtracts the odd ones. So the ${even ? 'even' : 'odd'} powers give [f(1) ${even ? '+' : '−'} f(−1)] ÷ 2 = (${groupDigits(f1)} ${even ? '+' : '−'} ${signed(Number(fm))}) ÷ 2 = ${groupDigits(ans)}. ${groupDigits(f1)} is the sum of all the coefficients, and 2${sup(n - 1)} is the rule for binomial coefficients alone, which ignores ${a} and ${signed(b)}.`,
        solutionSteps: [`f(1) = ${groupDigits(f1)}.`, `f(−1) = ${groupDigits(fm)}.`, `${even ? 'Even' : 'Odd'} powers: [f(1) ${even ? '+' : '−'} f(−1)] ÷ 2 = ${groupDigits(ans)}.`],
        method: 'Put x = 1 and x = −1; half the sum gives the even powers, half the difference the odd powers.',
        hints: ['What do x = 1 and x = −1 give?', `f(1) = ${groupDigits(f1)} and f(−1) = ${groupDigits(fm)}.`],
        commonMistakes: ['Using 2ⁿ⁻¹, which is only for the binomial coefficients of (1 + x)ⁿ.', 'Mixing up which of f(1) ± f(−1) gives the even powers.']
      };
    }
  },
  {
    id: 'bt-gen-middle',
    version: 1,
    topicId: TOPIC,
    conceptId: 'bt-middle',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['bt-middle-f', 'bt-general-f'],
    estimatedSeconds: 70,
    params(rng) {
      const n = rng.pick([4, 6, 8, 10]);
      const a = rng.pick([1, 2, 3]);
      const b = rng.pick([1, 2, 3, -1, -2, -3]);
      const q = rng.pick([0, 0, -1]);
      if (a === 1 && Math.abs(b) === 1 && q === 0) return null;
      if (n === 10 && a * Math.abs(b) > 3) return null;
      return { a, b, q, n };
    },
    answer: ({ a, b, q, n }) => {
      const t = generalTerm({ a, p: 1, b, q }, n, n / 2);
      return monomial(t.coef, t.power);
    },
    distractors: ({ a, b, q, n }) => {
      const bi = { a, p: 1, b, q };
      const at = (r) => {
        const t = generalTerm(bi, n, r);
        return monomial(t.coef, t.power);
      };
      const mid = generalTerm(bi, n, n / 2);
      return [
        { value: at(n / 2 - 1), why: `took T${sub(n / 2)}` },
        { value: at(n / 2 + 1), why: `took T${sub(n / 2 + 2)}` },
        { value: monomial(-mid.coef, mid.power), why: 'wrong sign' },
        { value: monomial(binom(n, n / 2), mid.power), why: 'only the binomial coefficient' }
      ];
    },
    verify: ({ a, b, q, n }, value) => {
      const terms = expandedTerms({ a, p: 1, b, q }, n);
      return terms.length === n + 1 && monomial(terms[n / 2][1], terms[n / 2][0]) === value;
    },
    render({ a, b, q, n }) {
      const bi = { a, p: 1, b, q };
      const mid = generalTerm(bi, n, n / 2);
      return {
        question: `What is the middle term in the expansion of ${binomialText(bi, n)}?`,
        explanation: `There are ${n} + 1 = ${n + 1} terms, so the middle one is the ${ordinal(n / 2 + 1)}: T${sub(n / 2 + 1)}, with r = ${n / 2}. T${sub(n / 2 + 1)} = ${termWorking(bi, n, n / 2)} = ${monomial(mid.coef, mid.power)}. T${sub(n / 2)} and T${sub(n / 2 + 2)} are its neighbours (the slip of counting r as the term number, either way)${binom(n, n / 2) === mid.coef ? '' : `, and ${nCrText(n, n / 2)} alone forgets the powers of ${a === 1 ? signed(b) : `${a} and ${signed(b)}`}`}.`,
        solutionSteps: [`${n + 1} terms → middle term T${sub(n / 2 + 1)} (r = ${n / 2}).`, `T${sub(n / 2 + 1)} = ${termWorking(bi, n, n / 2)}.`, `= ${monomial(mid.coef, mid.power)}.`],
        method: `n even: one middle term, T(n/2 + 1).`,
        hints: [`How many terms does a power ${n} have?`, `The middle term is T${sub(n / 2 + 1)}, so r = ${n / 2}.`],
        commonMistakes: [`Taking T${sub(n / 2)} (r = ${n / 2 - 1}) as the middle term.`, 'Dropping the sign or the powers of the numbers.']
      };
    }
  },
  {
    id: 'bt-gen-term-count',
    version: 1,
    topicId: TOPIC,
    conceptId: 'bt-terms',
    difficulty: 'easy',
    type: 'numerical_input',
    formulaIds: ['bt-terms-f'],
    estimatedSeconds: 45,
    params(rng) {
      const k = rng.pick([2, 3, 3, 3, 4]);
      const n = rng.int(4, k === 4 ? 9 : 15);
      return { k, n };
    },
    answer: ({ k, n }) => termCount(n, k),
    verify: ({ k, n }, value) => {
      // Count every way to share the power n among k letters, one tuple at a time.
      let count = 0;
      const walk = (left, slots) => {
        if (slots === 1) {
          count += 1;
          return;
        }
        for (let e = 0; e <= left; e++) walk(left - e, slots - 1);
      };
      walk(n, k);
      return count === value;
    },
    render({ k, n }) {
      const letters = ['a', 'b', 'c', 'd'].slice(0, k);
      const value = termCount(n, k);
      return {
        question: `How many terms are there in the expansion of (${letters.join(' + ')})${sup(n)}?`,
        explanation:
          k === 2
            ? `(a + b)${sup(n)} has one term for each power of b from 0 to ${n}: ${n} + 1 = ${value} terms.`
            : `Each term is ${letters.map((l, i) => `${l}${'ⁱʲᵏˡ'[i]}`).join('')} with the powers adding to ${n}. Sharing ${n} among ${k} letters can be done in ${nCrText(n + k - 1, k - 1)} = ${value} ways, so there are ${value} terms (not ${n + 1}, which is for two letters).`,
        solutionSteps: k === 2 ? [`Terms = n + 1 = ${value}.`] : [`Terms = ⁿ⁺${k - 1 === 2 ? '²' : '³'}C${k - 1 === 2 ? '₂' : '₃'} with n = ${n}.`, `${nCrText(n + k - 1, k - 1)} = ${value}.`],
        method: k === 2 ? 'n + 1 terms for two letters.' : `${k} different letters: ⁿ⁺${k - 1 === 2 ? '²' : '³'}C${k - 1 === 2 ? '₂' : '₃'} terms.`,
        hints: ['A term is fixed by the powers of the letters, which add up to n.', k === 2 ? 'The power of b runs from 0 to n.' : `Share ${n} among ${k} letters, each getting 0 or more.`],
        commonMistakes: ['Using n + 1 for three or more letters.', `Using ⁿ⁺¹C${k - 1 === 2 ? '₂' : '₃'} instead of ⁿ⁺${k - 1 === 2 ? '²' : '³'}C${k - 1 === 2 ? '₂' : '₃'}.`]
      };
    }
  },
  {
    id: 'bt-gen-remainder',
    version: 1,
    topicId: TOPIC,
    conceptId: 'bt-remainders',
    difficulty: 'medium',
    type: 'numerical_input',
    formulaIds: ['bt-remainder-f'],
    estimatedSeconds: 75,
    params(rng) {
      // base^d = m·t + s with s = ±1, so base^E = base^e × (m·t + s)^Q.
      const [base, d, m, s] = rng.pick([
        [9, 1, 8, 1],
        [7, 1, 8, -1],
        [2, 3, 7, 1],
        [2, 3, 9, -1],
        [2, 4, 17, -1],
        [2, 4, 15, 1],
        [3, 3, 26, 1],
        [3, 3, 28, -1],
        [5, 2, 26, -1],
        [5, 2, 24, 1],
        [7, 2, 50, -1],
        [7, 2, 48, 1],
        [3, 2, 10, -1],
        [2, 5, 31, 1],
        [2, 5, 33, -1],
        [4, 3, 65, -1],
        [6, 2, 37, -1],
        [3, 4, 80, 1],
        [11, 1, 10, 1],
        [13, 1, 14, -1]
      ]);
      const E = rng.int(41, 299);
      return { base, d, m, s, E };
    },
    answer: ({ base, d, m, s, E }) => {
      const Q = Math.floor(E / d);
      const e = E - d * Q;
      const sign = s === -1 && Q % 2 === 1 ? -1 : 1;
      return ((((base ** e) % m) * sign) % m + m) % m;
    },
    verify: ({ base, m, E }, value) => powMod(base, E, m) === value,
    render({ base, d, m, s, E }) {
      const Q = Math.floor(E / d);
      const e = E - d * Q;
      const power = base ** d;
      const t = (power - s) / m;
      const sign = s === -1 && Q % 2 === 1 ? -1 : 1;
      const left = base ** e;
      const raw = left * sign;
      const value = ((raw % m) + m) % m;
      const writeAs = d === 1 ? `${base} = ${m}${t === 1 ? '' : ` × ${t}`} ${s > 0 ? '+' : '−'} 1` : `${base}${sup(d)} = ${power} = ${m}${t === 1 ? '' : ` × ${t}`} ${s > 0 ? '+' : '−'} 1`;
      const split = d === 1 ? `${base}${sup(E)} = (${m * t} ${s > 0 ? '+' : '−'} 1)${sup(E)}` : `${base}${sup(E)} = ${e ? `${base}${sup(e)} × ` : ''}(${base}${sup(d)})${sup(Q)} = ${e ? `${left} × ` : ''}(${m * t} ${s > 0 ? '+' : '−'} 1)${sup(Q)}`;
      return {
        question: `What is the remainder when ${base}${sup(E)} is divided by ${m}?`,
        explanation: `${writeAs}. ${split}. Expanding the bracket, every term but the last has a factor ${m * t}, a multiple of ${m}, so it leaves (${s > 0 ? '+' : '−'}1)${sup(Q)} = ${s === -1 && Q % 2 === 1 ? '−1' : '1'}. The remainder is ${e ? `${left} × ` : ''}(${sign === 1 ? '1' : '−1'}) = ${raw}${raw === value ? '' : `, and ${raw} + ${m * Math.ceil(-raw / m)} = ${value}`}${raw >= m ? `, which leaves ${value} on division by ${m}` : ''}.`,
        solutionSteps: [`${writeAs}.`, `${split}.`, `Only the last term of the expansion survives: (${s > 0 ? '+' : '−'}1)${sup(Q)}.`, `Remainder = ${value}.`],
        method: 'Write the base (or a power of it) as a multiple of the divisor ± 1, expand, and keep the last term.',
        hints: [d === 1 ? `${base} is ${s > 0 ? 'one more' : 'one less'} than a multiple of ${m}.` : `${base}${sup(d)} = ${power} is ${s > 0 ? 'one more' : 'one less'} than a multiple of ${m}.`, `In (${m * t} ${s > 0 ? '+' : '−'} 1)${sup(Q)} only the last term, (${s > 0 ? '+' : '−'}1)${sup(Q)}, is not a multiple of ${m}.`],
        commonMistakes: ['Taking (−1) to an odd power as +1.', 'Leaving a negative remainder instead of adding the divisor, or forgetting the leftover factor.']
      };
    }
  }
];
