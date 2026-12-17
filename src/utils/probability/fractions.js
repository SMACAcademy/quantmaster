/**
 * Exact fractions for the expectation-bayes topic: every probability and
 * expected value there is a ratio of whole numbers, so nothing is rounded.
 *
 * A fraction is `{ n, d }` with d > 0 and gcd(n, d) = 1. The numbers stay
 * small (denominators of a few thousand at most), well inside exact
 * floating-point integers.
 */

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));

export function frac(n, d = 1) {
  if (!Number.isInteger(n) || !Number.isInteger(d) || d === 0) throw new Error(`bad fraction ${n}/${d}`);
  const g = gcd(n, d) || 1;
  const sign = d < 0 ? -1 : 1;
  return { n: (sign * n) / g, d: (sign * d) / g };
}

export const add = (a, b) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a, b) => frac(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a, b) => frac(a.n * b.n, a.d * b.d);
export const div = (a, b) => frac(a.n * b.d, a.d * b.n);
export const sum = (list) => list.reduce(add, frac(0));
export const equal = (a, b) => a.n === b.n && a.d === b.d;
export const value = (a) => a.n / a.d;
export const ONE = frac(1);

/** "3/8", "2", "−1/6" (a true minus sign, as the questions print it). */
export function fracText(a) {
  const body = a.d === 1 ? `${Math.abs(a.n)}` : `${Math.abs(a.n)}/${a.d}`;
  return a.n < 0 ? `−${body}` : body;
}

/** Reads "3/8", "2" or "−1/6"; null if the text is not a fraction. */
export function parseFrac(text) {
  const m = /^\s*([−-])?(\d+)(?:\s*\/\s*(\d+))?\s*$/.exec(String(text));
  if (!m) return null;
  const d = m[3] === undefined ? 1 : Number(m[3]);
  if (d === 0) return null;
  return frac((m[1] ? -1 : 1) * Number(m[2]), d);
}
