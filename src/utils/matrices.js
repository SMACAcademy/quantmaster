/**
 * Exact matrix arithmetic for the matrices-determinants topic: integer and
 * fraction entries, determinants (cofactor expansion, and fraction row
 * reduction as an independent check), products, transposes, adjugates,
 * inverses, Cramer's rule and powers. Also the text notation used in options
 * and explanations, and the checks for `figure.type === 'matrix'`.
 *
 * Fractions are `{ n, d }` with d > 0 and gcd(n, d) = 1. Matrices are arrays of
 * rows; entries are integers or fractions (the helpers accept both).
 *
 * Text notation: a matrix is written row by row in square brackets, entries
 * separated by commas and rows by semicolons, with a true minus sign:
 * [2, −1; 0, 3] is the matrix with first row 2, −1 and second row 0, 3.
 */

const MINUS = '−';

function gcd(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

/** A fraction n/d in lowest terms with a positive denominator. */
export function frac(n, d = 1) {
  if (d === 0) throw new Error('zero denominator');
  if (typeof n === 'object') return frac(n.n * d, n.d);
  const g = gcd(n, d);
  const s = d < 0 ? -1 : 1;
  return { n: (s * n) / g + 0, d: Math.abs(d) / g };
}

const F = (x) => (typeof x === 'number' ? frac(x) : x);
export const fadd = (a, b) => frac(F(a).n * F(b).d + F(b).n * F(a).d, F(a).d * F(b).d);
export const fsub = (a, b) => frac(F(a).n * F(b).d - F(b).n * F(a).d, F(a).d * F(b).d);
export const fmul = (a, b) => frac(F(a).n * F(b).n, F(a).d * F(b).d);
export const fdiv = (a, b) => frac(F(a).n * F(b).d, F(a).d * F(b).n);
export const feq = (a, b) => F(a).n === F(b).n && F(a).d === F(b).d;
export const fzero = (a) => F(a).n === 0;
/** A fraction as a number (only for whole results and drawing). */
export const fnum = (a) => F(a).n / F(a).d;

/** A number or fraction as text: −3, 7, −16/3. */
export function numText(x) {
  const f = F(x);
  const sign = f.n < 0 ? MINUS : '';
  return f.d === 1 ? `${sign}${Math.abs(f.n)}` : `${sign}${Math.abs(f.n)}/${f.d}`;
}

/** A matrix in the topic's text notation: [2, −1; 0, 3]. */
export function matText(m) {
  return `[${m.map((row) => row.map(numText).join(', ')).join('; ')}]`;
}

/** A number or fraction from its text (−3, 7, −16/3). */
export function parseNum(text) {
  const [n, d = '1'] = String(text).trim().replace(/−/g, '-').split('/');
  return frac(Number(n), Number(d));
}

/** A matrix back from the text notation: "[1, −3; −1, 4]" → [[1, −3], [−1, 4]]. */
export function parseMat(text) {
  const body = String(text).trim().replace(/^\[|\]$/g, '');
  return tidy(body.split(';').map((row) => row.split(',').map(parseNum)));
}

export const order = (m) => [m.length, m[0].length];
export const isSquare = (m) => m.length === m[0].length;

export function identity(n) {
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
}

/** Entries back to plain integers where every entry is whole. */
function tidy(m) {
  return m.map((row) => row.map((x) => (typeof x === 'number' ? x : F(x).d === 1 ? F(x).n : F(x))));
}

export const transpose = (m) => m[0].map((_, j) => m.map((row) => row[j]));
export const addM = (a, b) => tidy(a.map((row, i) => row.map((x, j) => fadd(x, b[i][j]))));
export const subM = (a, b) => tidy(a.map((row, i) => row.map((x, j) => fsub(x, b[i][j]))));
export const scaleM = (k, a) => tidy(a.map((row) => row.map((x) => fmul(k, x))));
export const equalM = (a, b) => a.length === b.length && a.every((row, i) => row.length === b[i].length && row.every((x, j) => feq(x, b[i][j])));

/** The product AB, or null when the orders do not allow it. */
export function mulM(a, b) {
  if (a[0].length !== b.length) return null;
  return tidy(
    a.map((row) =>
      b[0].map((_, j) => row.reduce((sum, x, k) => fadd(sum, fmul(x, b[k][j])), frac(0)))
    )
  );
}

/** A^n for a square matrix and n ≥ 0, by repeated squaring. */
export function powM(a, n) {
  let result = identity(a.length);
  let base = a;
  let k = n;
  while (k > 0) {
    if (k & 1) result = mulM(result, base);
    base = mulM(base, base);
    k >>= 1;
  }
  return result;
}

export function trace(m) {
  return tidy([[m.reduce((sum, row, i) => fadd(sum, row[i]), frac(0))]])[0][0];
}

/** The matrix left when row r and column c are struck out. */
export const minorMatrix = (m, r, c) => m.filter((_, i) => i !== r).map((row) => row.filter((_, j) => j !== c));

/** The determinant by cofactor expansion along the first row. */
export function det(m) {
  if (!isSquare(m)) throw new Error('determinant of a non-square matrix');
  if (m.length === 1) return tidy([[F(m[0][0])]])[0][0];
  let total = frac(0);
  for (let j = 0; j < m.length; j++) {
    const term = fmul(m[0][j], det(minorMatrix(m, 0, j)));
    total = j % 2 ? fsub(total, term) : fadd(total, term);
  }
  return tidy([[total]])[0][0];
}

/** The determinant by fraction row reduction to triangular form (a different route from `det`). */
export function detByElimination(m) {
  const a = m.map((row) => row.map(F));
  const n = a.length;
  let result = frac(1);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    while (pivot < n && fzero(a[pivot][col])) pivot++;
    if (pivot === n) return 0;
    if (pivot !== col) {
      [a[pivot], a[col]] = [a[col], a[pivot]];
      result = fmul(result, -1);
    }
    result = fmul(result, a[col][col]);
    for (let r = col + 1; r < n; r++) {
      const factor = fdiv(a[r][col], a[col][col]);
      for (let c = col; c < n; c++) a[r][c] = fsub(a[r][c], fmul(factor, a[col][c]));
    }
  }
  return tidy([[result]])[0][0];
}

/** The cofactor C_rc = (−1)^(r+c) × the minor. */
export function cofactor(m, r, c) {
  const minor = det(minorMatrix(m, r, c));
  return (r + c) % 2 ? tidy([[fmul(-1, minor)]])[0][0] : minor;
}

/** The adjugate (adjoint): the transpose of the matrix of cofactors. */
export function adjugate(m) {
  if (m.length === 1) return [[1]];
  return transpose(m.map((row, r) => row.map((_, c) => cofactor(m, r, c))));
}

/** A⁻¹ = adj A ÷ det A, or null when A is singular. */
export function inverse(m) {
  const d = det(m);
  if (fzero(d)) return null;
  return tidy(adjugate(m).map((row) => row.map((x) => fdiv(x, d))));
}

/** Replace column j of m with the column vector v. */
export const withColumn = (m, j, v) => m.map((row, i) => row.map((x, c) => (c === j ? v[i] : x)));

/**
 * Cramer's rule for M x = v: D, the D_j and the solution, or `solution: null`
 * when D = 0.
 */
export function cramer(m, v) {
  const D = det(m);
  const Ds = m[0].map((_, j) => det(withColumn(m, j, v)));
  return { D, Ds, solution: fzero(D) ? null : Ds.map((Dj) => tidy([[fdiv(Dj, D)]])[0][0]) };
}

export const isSymmetric = (m) => equalM(m, transpose(m));
export const isSkewSymmetric = (m) => equalM(transpose(m), scaleM(-1, m));

/* ------------------------------- the figure ------------------------------- */

const finite = (x) => typeof x === 'number' && Number.isFinite(x);

/**
 * Checks for `{ type: 'matrix', items: [{ label?, scale?, rows, det? }] }`:
 * one to four matrices side by side, each up to 4 × 4, entries whole numbers
 * or short text ("k", "x + 2", "1/2"); `det: true` draws vertical bars (a
 * determinant) instead of brackets and needs a square matrix; `label` is
 * printed before it as "label =", `scale` (text) just before the bracket.
 */
export function matrixFigureProblems(figure) {
  const out = [];
  const items = figure.items || [];
  if (items.length < 1 || items.length > 4) out.push('a matrix figure needs one to four items');
  for (const [i, item] of items.entries()) {
    const where = `matrix ${item.label || i + 1}`;
    const rows = item.rows || [];
    if (rows.length < 1 || rows.length > 4) {
      out.push(`${where} needs one to four rows`);
      continue;
    }
    const cols = rows[0]?.length || 0;
    if (cols < 1 || cols > 4) out.push(`${where} needs one to four columns`);
    if (rows.some((row) => !Array.isArray(row) || row.length !== cols)) out.push(`${where} rows must all have the same length`);
    for (const x of rows.flat()) {
      if (finite(x) ? !Number.isInteger(x) : !(typeof x === 'string' && x.trim() && x.length <= 8)) {
        out.push(`${where}: entry ${JSON.stringify(x)} must be a whole number or text of at most 8 characters`);
      }
      if (typeof x === 'string' && /-/.test(x)) out.push(`${where}: write minus as − in "${x}"`);
    }
    if (item.det && rows.length !== cols) out.push(`${where}: a determinant needs a square matrix`);
    if (item.label !== undefined && !(typeof item.label === 'string' && item.label.length <= 14)) out.push(`${where}: label must be short text`);
    if (item.scale !== undefined && !(typeof item.scale === 'string' && item.scale.length <= 6)) out.push(`${where}: scale must be short text`);
  }
  return out;
}
