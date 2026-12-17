/**
 * Counting for the distributions-derangements topic: objects into boxes in
 * all four cases, Stirling numbers of the second kind, partitions into parts,
 * surjections, derangements, rectangles and squares on a grid, and shortest
 * lattice paths with a blocked or a required point.
 *
 * These are the formula routes. The generators' `verify` functions and the
 * tests count the same things by enumeration instead.
 */

/** n choose r for whole numbers (0 when r is out of range). */
export function binom(n, r) {
  if (!Number.isInteger(n) || !Number.isInteger(r) || r < 0 || n < 0 || r > n) return 0;
  let out = 1;
  for (let i = 1; i <= Math.min(r, n - r); i++) out = (out * (n - i + 1)) / i;
  return Math.round(out);
}

export function factorial(n) {
  let out = 1;
  for (let i = 2; i <= n; i++) out *= i;
  return out;
}

/** Onto functions from n distinct objects to k distinct boxes, by inclusion–exclusion. */
export function surjections(n, k) {
  let total = 0;
  for (let i = 0; i <= k; i++) total += (i % 2 ? -1 : 1) * binom(k, i) * (k - i) ** n;
  return total;
}

/** Stirling number of the second kind S(n, k): n distinct objects into k identical non-empty boxes. */
export function stirling2(n, k) {
  if (n === 0 && k === 0) return 1;
  if (n === 0 || k === 0 || k > n) return 0;
  return surjections(n, k) / factorial(k);
}

/** Partitions of n into exactly k positive parts, p(n, k) = p(n − 1, k − 1) + p(n − k, k). */
export function partitionsExact(n, k) {
  if (n === 0 && k === 0) return 1;
  if (n <= 0 || k <= 0 || k > n) return 0;
  return partitionsExact(n - 1, k - 1) + partitionsExact(n - k, k);
}

/** Partitions of n into at most k parts (identical objects into k identical boxes, empties allowed). */
export function partitionsAtMost(n, k) {
  let total = 0;
  for (let j = 0; j <= k; j++) total += partitionsExact(n, j);
  return total;
}

/** Derangements D(n) by D(n) = (n − 1)(D(n − 1) + D(n − 2)). */
export function derangements(n) {
  if (n === 0) return 1;
  if (n === 1) return 0;
  let a = 1; // D(0)
  let b = 0; // D(1)
  for (let i = 2; i <= n; i++) [a, b] = [b, (i - 1) * (a + b)];
  return b;
}

/** Permutations of n with exactly k fixed points: C(n, k) × D(n − k). */
export const exactlyFixed = (n, k) => binom(n, k) * derangements(n - k);

/** Whole-number solutions of x1 + … + xk = n with lo ≤ xi ≤ hi (hi = Infinity for no cap), by inclusion–exclusion. */
export function boundedCompositions(n, k, lo = 0, hi = Infinity) {
  const rest = n - k * lo;
  if (rest < 0) return 0;
  if (hi === Infinity) return binom(rest + k - 1, k - 1);
  const width = hi - lo + 1;
  let total = 0;
  for (let i = 0; i <= k; i++) {
    const left = rest - i * width;
    if (left < 0) break;
    total += (i % 2 ? -1 : 1) * binom(k, i) * binom(left + k - 1, k - 1);
  }
  return total;
}

/**
 * The four cases of putting n objects into k boxes.
 * objects, boxes: 'distinct' | 'identical'; empty: whether a box may stay empty.
 */
export function distributionCount(n, k, objects, boxes, empty) {
  if (objects === 'distinct' && boxes === 'distinct') return empty ? k ** n : surjections(n, k);
  if (objects === 'identical' && boxes === 'distinct') return empty ? binom(n + k - 1, k - 1) : binom(n - 1, k - 1);
  if (objects === 'distinct' && boxes === 'identical') {
    if (!empty) return stirling2(n, k);
    let total = 0;
    for (let j = 0; j <= k; j++) total += stirling2(n, j);
    return total;
  }
  return empty ? partitionsAtMost(n, k) : partitionsExact(n, k);
}

/** Rectangles (squares included) on a grid of cols × rows unit squares. */
export const rectangles = (cols, rows) => binom(cols + 1, 2) * binom(rows + 1, 2);

/** Squares of every size on a grid of cols × rows unit squares. */
export function squares(cols, rows) {
  let total = 0;
  for (let s = 1; s <= Math.min(cols, rows); s++) total += (cols - s + 1) * (rows - s + 1);
  return total;
}

/** Rectangles containing the unit cell in column c (1 = left) and row r (1 = top). */
export const rectanglesThroughCell = (cols, rows, c, r) => c * (cols - c + 1) * r * (rows - r + 1);

/** Shortest right/up paths from (x1, y1) to (x2, y2) on a street grid. */
export function paths(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (dx < 0 || dy < 0) return 0;
  return binom(dx + dy, dx);
}

/** Shortest paths from (0, 0) to (cols, rows) through the point p. */
export const pathsVia = (cols, rows, p) => paths(0, 0, p.x, p.y) * paths(p.x, p.y, cols, rows);

/** Shortest paths from (0, 0) to (cols, rows) that avoid the point p. */
export const pathsAvoiding = (cols, rows, p) => paths(0, 0, cols, rows) - pathsVia(cols, rows, p);

/**
 * Shortest paths from (0, 0) to (cols, rows) through every point of `via`
 * (taken in path order) and through none of `avoid`, by summing over the
 * avoided points with inclusion–exclusion.
 */
export function pathsThrough(cols, rows, via = [], avoid = []) {
  let total = 0;
  for (let mask = 0; mask < 1 << avoid.length; mask++) {
    const chosen = avoid.filter((_, i) => mask & (1 << i));
    const stops = [{ x: 0, y: 0 }, ...via, ...chosen, { x: cols, y: rows }].sort((a, b) => a.x - b.x || a.y - b.y);
    let count = 1;
    for (let i = 1; i < stops.length; i++) count *= paths(stops[i - 1].x, stops[i - 1].y, stops[i].x, stops[i].y);
    total += (chosen.length % 2 ? -1 : 1) * count;
  }
  return total;
}
