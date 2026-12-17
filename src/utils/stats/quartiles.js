/**
 * Quartiles, percentiles, box plots, the normal curve, correlation and the
 * effect of rescaling data. Pure functions with no DOM, shared by the
 * quartiles-percentiles questions, generators, figures and simulation, and
 * held to every hand-written answer by tests/quartiles-percentiles.test.js.
 *
 * The taught quartile method is the median of halves (as in the GRE's own
 * maths review): sort the data and find the median; for an odd count leave the
 * median out; Q1 is the median of the lower half and Q3 the median of the
 * upper half. Other methods exist (keeping the median in both halves, or the
 * spreadsheet interpolations), so `quartileMethodsAgree` checks whether a data
 * set gives the same quartiles under all four. With a count that is a multiple
 * of 4 the two median-of-halves methods always agree; ties next to the
 * quartile positions make the interpolations agree as well.
 */

export const sum = (values) => values.reduce((acc, v) => acc + v, 0);
export const ascending = (values) => [...values].sort((a, b) => a - b);
export const mean = (values) => sum(values) / values.length;

/** Rounds away floating-point dust (0.1 + 0.2 → 0.3). */
export const tidy = (x) => Number(x.toFixed(10));

export function median(values) {
  const s = ascending(values);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/** The value at a 1-based position p of sorted data, interpolating between neighbours. */
function atPosition(s, p) {
  const lo = Math.min(Math.max(Math.floor(p), 1), s.length);
  const hi = Math.min(lo + 1, s.length);
  const frac = Math.min(Math.max(p - Math.floor(p), 0), 1);
  return tidy(s[lo - 1] + frac * (s[hi - 1] - s[lo - 1]));
}

export const QUARTILE_METHODS = ['halves', 'halves-inclusive', 'linear', 'n-plus-1'];

/**
 * Q1 and Q3 of a data set by one of four methods:
 *   halves            the taught method: median of each half, the median left out when n is odd
 *   halves-inclusive  the median kept in both halves when n is odd (Tukey's hinges)
 *   linear            position 1 + (n − 1)p, interpolated (spreadsheet QUARTILE.INC)
 *   n-plus-1          position (n + 1)p, interpolated (spreadsheet QUARTILE.EXC)
 */
export function quartiles(values, method = 'halves') {
  const s = ascending(values);
  const n = s.length;
  if (n < 2) throw new Error('quartiles need at least two values');
  if (method === 'halves' || method === 'halves-inclusive') {
    const half = Math.floor(n / 2);
    const keep = method === 'halves-inclusive' && n % 2 ? 1 : 0;
    return { q1: median(s.slice(0, half + keep)), q3: median(s.slice(n - half - keep)) };
  }
  if (method === 'linear') return { q1: atPosition(s, 1 + (n - 1) / 4), q3: atPosition(s, 1 + (3 * (n - 1)) / 4) };
  if (method === 'n-plus-1') return { q1: atPosition(s, (n + 1) / 4), q3: atPosition(s, (3 * (n + 1)) / 4) };
  throw new Error(`unknown quartile method ${method}`);
}

/** True when every method in QUARTILE_METHODS gives the same Q1 and the same Q3. */
export function quartileMethodsAgree(values, methods = QUARTILE_METHODS) {
  const all = methods.map((m) => quartiles(values, m));
  return all.every((q) => Math.abs(q.q1 - all[0].q1) < 1e-9 && Math.abs(q.q3 - all[0].q3) < 1e-9);
}

/** Lower and upper fences: Q1 − k·IQR and Q3 + k·IQR (k = 1.5 for outliers). */
export function fences(q1, q3, k = 1.5) {
  const iqr = q3 - q1;
  return { lower: tidy(q1 - k * iqr), upper: tidy(q3 + k * iqr) };
}

/**
 * Everything a box plot shows: the five-number summary, the IQR and range,
 * the fences, the values beyond them (outliers, strictly outside), and the
 * whisker ends (the most extreme values that are not outliers).
 */
export function boxSummary(values, k = 1.5) {
  const s = ascending(values);
  const { q1, q3 } = quartiles(s);
  const { lower, upper } = fences(q1, q3, k);
  const inside = s.filter((v) => v >= lower && v <= upper);
  return {
    n: s.length,
    min: s[0],
    q1,
    median: median(s),
    q3,
    max: s[s.length - 1],
    iqr: tidy(q3 - q1),
    range: tidy(s[s.length - 1] - s[0]),
    lowerFence: lower,
    upperFence: upper,
    outliers: s.filter((v) => v < lower || v > upper),
    whiskerLow: inside[0],
    whiskerHigh: inside[inside.length - 1]
  };
}

/** Percent of the values strictly below x (the percentile rank used in this topic). */
export function percentBelow(values, x) {
  return tidy((values.filter((v) => v < x).length / values.length) * 100);
}

/** Percentile (percent of candidates below) of the candidate ranked `rank` from the top among `total`, no ties. */
export function percentileOfRank(total, rank) {
  return tidy(((total - rank) / total) * 100);
}

/** Rank from the top of a candidate whose percentile (percent below) is p among `total`, no ties. */
export function rankOfPercentile(total, p) {
  return Math.round(total - (p / 100) * total);
}

/** Population standard deviation (dividing by n), as the dispersion topic uses. */
export function sd(values) {
  const m = mean(values);
  return Math.sqrt(sum(values.map((v) => (v - m) ** 2)) / values.length);
}

export const zScore = (x, mu, sigma) => tidy((x - mu) / sigma);

/* ------------------------------ the normal curve ------------------------------ */

/**
 * The 68–95–99.7 rule as percent in each band of one standard deviation,
 * kept in hundredths of a percent so sums stay exact: 0 to 1 SD holds 34%,
 * 1 to 2 holds 13.5%, 2 to 3 holds 2.35%, and beyond 3 holds 0.15%.
 */
const BAND_HUNDREDTHS = [3400, 1350, 235, 15];

/**
 * Percent of a normal distribution between z = a and z = b by the 68–95–99.7
 * rule. a and b are whole numbers from −3 to 3, or −Infinity / Infinity.
 */
export function rulePercent(a, b) {
  const ok = (z) => z === Infinity || z === -Infinity || (Number.isInteger(z) && Math.abs(z) <= 3);
  if (!ok(a) || !ok(b) || !(a < b)) throw new Error(`rulePercent needs whole z from −3 to 3 with a < b, got ${a}, ${b}`);
  const lo = Math.max(a, -4);
  const hi = Math.min(b, 4);
  let total = 0;
  for (let k = lo; k < hi; k++) total += BAND_HUNDREDTHS[k >= 0 ? k : -k - 1];
  return total / 100;
}

/** Standard normal cumulative probability, by the error function (accurate to about 1e-7). */
export function normalCdf(z) {
  if (z === Infinity) return 1;
  if (z === -Infinity) return 0;
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const erf = 1 - poly * Math.exp(-x * x);
  return z >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
}

/** Exact percent between z = a and z = b (not the rounded rule). */
export const normalPercent = (a, b) => (normalCdf(b) - normalCdf(a)) * 100;

/** Height of the standard normal curve at z. */
export const normalDensity = (z) => Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI);

/* ------------------------------ scatter plots ------------------------------ */

/** Pearson's correlation coefficient of [x, y] pairs. */
export function pearson(points) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const mx = mean(xs);
  const my = mean(ys);
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (const [x, y] of points) {
    sxy += (x - mx) * (y - my);
    sxx += (x - mx) ** 2;
    syy += (y - my) ** 2;
  }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
}

/**
 * Words for a correlation, by the bands this topic teaches:
 * |r| ≥ 0.8 strong, 0.5 to 0.8 moderate, 0.2 to 0.5 weak, below 0.2 none.
 */
export function describeCorrelation(r) {
  const a = Math.abs(r);
  if (a < 0.2) return 'No clear correlation';
  const strength = a >= 0.8 ? 'Strong' : a >= 0.5 ? 'Moderate' : 'Weak';
  return `${strength} ${r > 0 ? 'positive' : 'negative'} correlation`;
}

/** Least-squares line y = intercept + slope · x through [x, y] pairs. */
export function leastSquares(points) {
  const mx = mean(points.map((p) => p[0]));
  const my = mean(points.map((p) => p[1]));
  let sxy = 0;
  let sxx = 0;
  for (const [x, y] of points) {
    sxy += (x - mx) * (y - my);
    sxx += (x - mx) ** 2;
  }
  const slope = sxy / sxx;
  return { slope, intercept: my - slope * mx };
}

/* ------------------------------ rescaling data ------------------------------ */

/**
 * The measures after every value x becomes k·x + c. Centres (mean, median,
 * quartiles) go through the same change; spreads (IQR, range, SD) are only
 * multiplied by |k|; z-scores keep their size and flip sign when k < 0.
 */
export function transformMeasures({ mean: m, median: med, q1, q3, iqr, range, sd: s }, k, c) {
  const out = {};
  if (m !== undefined) out.mean = tidy(k * m + c);
  if (med !== undefined) out.median = tidy(k * med + c);
  if (q1 !== undefined && q3 !== undefined) {
    const a = tidy(k * q1 + c);
    const b = tidy(k * q3 + c);
    out.q1 = Math.min(a, b);
    out.q3 = Math.max(a, b);
  }
  if (iqr !== undefined) out.iqr = tidy(Math.abs(k) * iqr);
  if (range !== undefined) out.range = tidy(Math.abs(k) * range);
  if (s !== undefined) out.sd = tidy(Math.abs(k) * s);
  return out;
}
