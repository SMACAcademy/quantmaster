/**
 * Binomial theorem arithmetic for the binomial-theorem topic: exact binomial
 * coefficients and terms in BigInt (they outgrow Number quickly), polynomials
 * multiplied out term by term, Pascal's triangle, modular powers, and the
 * checks for the `pascal` figure (drawn by components/pascalFigure.js).
 *
 * Two routes to every answer, kept apart on purpose:
 *   - the general term: Tᵣ₊₁ = ⁿCᵣ aⁿ⁻ʳ bʳ, with r solved from the power of x
 *     (`generalTerm`, `coefficientOf`), used to build questions;
 *   - multiplying the binomial out, one factor at a time (`expandPower`), used
 *     by the generators' `verify` and by the tests.
 *
 * A binomial is { a, p, b, q }: a·xᵖ + b·x^q with whole a, b, p, q (q is
 * negative for b/x^|q|). Coefficients are BigInt; powers are Numbers.
 */

const big = (v) => (typeof v === 'bigint' ? v : BigInt(v));

/** ⁿCᵣ as a BigInt (0 outside 0 ≤ r ≤ n). */
export function binom(n, r) {
  if (r < 0 || r > n) return 0n;
  const k = Math.min(r, n - r);
  let out = 1n;
  for (let i = 1; i <= k; i++) out = (out * BigInt(n - k + i)) / BigInt(i);
  return out;
}

/** bᵉ for a BigInt-able base and whole e ≥ 0. */
export const bigPow = (b, e) => big(b) ** BigInt(e);

/** The term Tᵣ₊₁ of (a·xᵖ + b·x^q)ⁿ: { coef, power }. */
export function generalTerm({ a, p, b, q }, n, r) {
  return { coef: binom(n, r) * bigPow(a, n - r) * bigPow(b, r), power: p * (n - r) + q * r };
}

/** The r (0..n) whose term has x^k, or null when no term does. */
export function rForPower({ p, q }, n, k) {
  if (p === q) return null;
  const r = (p * n - k) / (p - q);
  return Number.isInteger(r) && r >= 0 && r <= n ? r : null;
}

/** Coefficient of x^k in (a·xᵖ + b·x^q)ⁿ by the general term (0n when there is no such term). */
export function coefficientOf(binomial, n, k) {
  const r = rForPower(binomial, n, k);
  return r === null ? 0n : generalTerm(binomial, n, r).coef;
}

/**
 * A polynomial (Map power → BigInt coefficient) raised to the nth power by
 * multiplying it out one factor at a time. Zero coefficients are dropped.
 */
export function expandPower(terms, n) {
  let acc = new Map([[0, 1n]]);
  for (let i = 0; i < n; i++) acc = multiply(acc, terms);
  return acc;
}

/** Product of two polynomials given as Maps (or [power, coef] lists) of power → coefficient. */
export function multiply(left, right) {
  const out = new Map();
  for (const [pa, ca] of left) {
    for (const [pb, cb] of right) {
      const k = pa + pb;
      out.set(k, (out.get(k) || 0n) + big(ca) * big(cb));
    }
  }
  for (const [k, c] of out) if (c === 0n) out.delete(k);
  return out;
}

/** The binomial (a·xᵖ + b·x^q) as a polynomial Map. */
export function asPolynomial({ a, p, b, q }) {
  return multiply(new Map([[0, 1n]]), [
    [p, big(a)],
    [q, big(b)]
  ]);
}

/** Rows 0..last of Pascal's triangle, as Numbers (exact up to row 50). */
export function pascalRows(last) {
  const rows = [[1]];
  for (let n = 1; n <= last; n++) {
    const prev = rows[n - 1];
    rows.push(Array.from({ length: n + 1 }, (_, r) => (r === 0 || r === n ? 1 : prev[r - 1] + prev[r])));
  }
  return rows;
}

/** (base^exp) mod m by repeated squaring, as a Number (base, m whole; exp ≥ 0). */
export function powMod(base, exp, m) {
  const mod = big(m);
  let result = 1n % mod;
  let b = ((big(base) % mod) + mod) % mod;
  let e = big(exp);
  while (e > 0n) {
    if (e & 1n) result = (result * b) % mod;
    b = (b * b) % mod;
    e >>= 1n;
  }
  return Number(result);
}

/** Middle term number(s), counted from 1: [n/2 + 1] or [(n+1)/2, (n+3)/2]. */
export const middleTerms = (n) => (n % 2 === 0 ? [n / 2 + 1] : [(n + 1) / 2, (n + 3) / 2]);

/** Number of terms of (x₁ + … + x_k)ⁿ when the k letters are different: ⁿ⁺ᵏ⁻¹Cₖ₋₁. */
export const termCount = (n, k) => Number(binom(n + k - 1, k - 1));

/* ------------------------------ formatting ------------------------------ */

const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻' };
const SUB = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉' };
export const sup = (v) => String(v).split('').map((c) => SUP[c] ?? c).join('');
export const sub = (v) => String(v).split('').map((c) => SUB[c] ?? c).join('');

/** ⁿCᵣ written with numbers, such as ¹⁰C₃. */
export const nCrText = (n, r) => `${sup(n)}C${sub(r)}`;

/** A whole number (Number or BigInt) with Indian digit grouping and a true minus sign: −13,440. */
export function groupDigits(v) {
  const s = big(v).toString();
  const neg = s.startsWith('-');
  const digits = neg ? s.slice(1) : s;
  let out = digits;
  if (digits.length > 3) {
    const head = digits.slice(0, -3);
    out = `${head.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${digits.slice(-3)}`;
  }
  return `${neg ? '−' : ''}${out}`;
}

/** x to a power: 1 for x⁰, x, x³, x⁻². */
export function xPower(k) {
  if (k === 0) return '';
  return k === 1 ? 'x' : `x${sup(k)}`;
}

/** A monomial: 160x³, −x², 20, and with a negative power −56/x². */
export function monomial(coef, power) {
  const c = big(coef);
  if (power === 0 || c === 0n) return groupDigits(c);
  if (power < 0) return `${groupDigits(c)}/${xPower(-power)}`;
  if (c === 1n) return xPower(power);
  if (c === -1n) return `−${xPower(power)}`;
  return `${groupDigits(c)}${xPower(power)}`;
}

/* ------------------------------ figure checks ------------------------------ */

/**
 * `pascal` figure: { type: 'pascal', rows: N, highlight?: [[n, r]], ring?: [[n, r]], hidden?: [[n, r]], labels?: boolean }
 * draws rows 0..N (N from 2 to 12) of Pascal's triangle; highlighted entries are
 * tinted, ringed ones get a dashed ring, hidden ones print "?", and `labels`
 * writes "n = 0", "n = 1", … beside the rows.
 */
export function pascalFigureProblems(figure) {
  const out = [];
  const { rows } = figure;
  if (!Number.isInteger(rows) || rows < 2 || rows > 12) {
    out.push('a pascal figure needs rows, a whole number from 2 to 12 (the last row shown)');
    return out;
  }
  const inside = (cell) => Array.isArray(cell) && cell.length === 2 && cell.every(Number.isInteger) && cell[0] >= 0 && cell[0] <= rows && cell[1] >= 0 && cell[1] <= cell[0];
  for (const key of ['highlight', 'ring', 'hidden']) {
    const cells = figure[key] || [];
    if (!Array.isArray(cells)) out.push(`pascal ${key} must be a list of [n, r] cells`);
    else for (const cell of cells) if (!inside(cell)) out.push(`pascal ${key} cell ${JSON.stringify(cell)} is not in rows 0 to ${rows}`);
  }
  return out;
}
