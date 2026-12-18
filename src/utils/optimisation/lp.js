/**
 * Two-variable linear programming and the small maxima and minima tools of
 * the maxima-minima topic.
 *
 * A constraint is `{ a, b, op, c }`, read "a·x + b·y op c" with op '<=' or
 * '>='. Unless `nonNegative` is false, x ≥ 0 and y ≥ 0 are added, as in
 * every exam LP. The corner points are found exactly the way the
 * corner-point method teaches: intersect every pair of boundary lines and
 * keep the points that satisfy every constraint.
 */

const EPS = 1e-9;
const tidy = (v) => (Math.abs(v - Math.round(v)) < 1e-9 ? Math.round(v) : v);

export const AXES = [
  { a: 1, b: 0, op: '>=', c: 0 },
  { a: 0, b: 1, op: '>=', c: 0 }
];

export function withAxes(constraints, nonNegative = true) {
  return nonNegative ? [...constraints, ...AXES] : [...constraints];
}

export function satisfies(con, [x, y]) {
  const lhs = con.a * x + con.b * y;
  return con.op === '<=' ? lhs <= con.c + EPS : lhs >= con.c - EPS;
}

export const feasible = (constraints, point, nonNegative = true) => withAxes(constraints, nonNegative).every((con) => satisfies(con, point));

/** Where the boundary lines of two constraints meet, or null when they are parallel. */
export function intersect(p, q) {
  const det = p.a * q.b - p.b * q.a;
  if (Math.abs(det) < EPS) return null;
  return [tidy((p.c * q.b - p.b * q.c) / det), tidy((p.a * q.c - p.c * q.a) / det)];
}

/** Points sorted anticlockwise about their centre (a convex polygon's vertices in order). */
export function sortAround(points) {
  if (points.length < 3) return points;
  const cx = points.reduce((s, p) => s + p[0], 0) / points.length;
  const cy = points.reduce((s, p) => s + p[1], 0) / points.length;
  return [...points].sort((p, q) => Math.atan2(p[1] - cy, p[0] - cx) - Math.atan2(q[1] - cy, q[0] - cx));
}

/** The corner points of the feasible region, anticlockwise; [] when it is empty. */
export function cornerPoints(constraints, { nonNegative = true } = {}) {
  const all = withAxes(constraints, nonNegative);
  const out = [];
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const p = intersect(all[i], all[j]);
      if (!p || !all.every((con) => satisfies(con, p))) continue;
      if (!out.some((q) => Math.abs(q[0] - p[0]) < 1e-7 && Math.abs(q[1] - p[1]) < 1e-7)) out.push(p);
    }
  }
  return sortAround(out);
}

/**
 * True when the region runs off to infinity: some direction d ≠ 0 keeps
 * every constraint (a·d ≤ 0 for ≤, ≥ 0 for ≥). The extreme directions to try
 * are the axes and each boundary line's own direction.
 */
export function isUnbounded(constraints, { nonNegative = true } = {}) {
  if (!cornerPoints(constraints, { nonNegative }).length) return false;
  const all = withAxes(constraints, nonNegative);
  const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  for (const con of all) dirs.push([con.b, -con.a], [-con.b, con.a]);
  return dirs.some(([dx, dy]) => (dx || dy) && all.every((con) => {
    const lhs = con.a * dx + con.b * dy;
    return con.op === '<=' ? lhs <= EPS : lhs >= -EPS;
  }));
}

export const objectiveAt = ({ p, q }, [x, y]) => tidy(p * x + q * y);

/**
 * The corner-point method: Z = p·x + q·y at every corner, the best value
 * and the corners that reach it. `best` is null when the region is empty or
 * the objective can grow without limit.
 */
export function cornerMethod(constraints, objective, sense = 'max', options = {}) {
  const corners = cornerPoints(constraints, options);
  const values = corners.map((pt) => objectiveAt(objective, pt));
  if (!corners.length) return { corners, values, best: null, bestCorners: [] };
  if (isUnbounded(constraints, options)) {
    // Unbounded: the optimum exists only if Z cannot improve along any escape direction.
    const all = withAxes(constraints, options.nonNegative !== false);
    const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1], ...all.flatMap((c) => [[c.b, -c.a], [-c.b, c.a]])];
    const escapes = dirs.filter(([dx, dy]) => (dx || dy) && all.every((con) => {
      const lhs = con.a * dx + con.b * dy;
      return con.op === '<=' ? lhs <= EPS : lhs >= -EPS;
    }));
    const improves = escapes.some(([dx, dy]) => (sense === 'max' ? objective.p * dx + objective.q * dy > EPS : objective.p * dx + objective.q * dy < -EPS));
    if (improves) return { corners, values, best: null, bestCorners: [], unbounded: true };
  }
  const best = sense === 'max' ? Math.max(...values) : Math.min(...values);
  const near = 1e-7 * Math.max(1, Math.abs(best));
  return { corners, values, best, bestCorners: corners.filter((_, i) => Math.abs(values[i] - best) <= near) };
}

/** Every whole-number point of the region with 0 ≤ x, y ≤ limit. */
export function latticePoints(constraints, limit) {
  const out = [];
  for (let x = 0; x <= limit; x++) for (let y = 0; y <= limit; y++) if (feasible(constraints, [x, y])) out.push([x, y]);
  return out;
}

/** The best whole-number point by trying every one (a brute-force grid). */
export function integerOptimum(constraints, objective, sense = 'max', limit = 60) {
  let best = null;
  let at = [];
  for (const pt of latticePoints(constraints, limit)) {
    const z = objectiveAt(objective, pt);
    if (best === null || (sense === 'max' ? z > best + EPS : z < best - EPS)) {
      best = z;
      at = [pt];
    } else if (Math.abs(z - best) < EPS) at.push(pt);
  }
  return { best, at };
}

/** "2x + 3y ≤ 24", with proper signs. */
export function constraintText({ a, b, op, c }) {
  const term = (k, v, first) => {
    if (k === 0) return '';
    const mag = Math.abs(k) === 1 ? v : `${Math.abs(k)}${v}`;
    if (first) return k < 0 ? `−${mag}` : mag;
    return k < 0 ? ` − ${mag}` : ` + ${mag}`;
  };
  const lhs = `${term(a, 'x', true)}${term(b, 'y', a === 0)}`;
  const rhs = c < 0 ? `−${Math.abs(c)}` : `${c}`;
  return `${lhs} ${op === '<=' ? '≤' : '≥'} ${rhs}`;
}

export const pointText = ([x, y]) => `(${fmtNum(x)}, ${fmtNum(y)})`;

function fmtNum(v) {
  const t = tidy(v);
  if (Number.isInteger(t)) return t < 0 ? `−${Math.abs(t)}` : `${t}`;
  const s = String(Number(t.toFixed(2)));
  return s.startsWith('-') ? `−${s.slice(1)}` : s;
}

/* ------------------------------ one variable ------------------------------ */

/** Value of a·x² + b·x + c. */
export const quad = ({ a, b, c }, x) => a * x * x + b * x + c;

/**
 * Largest and smallest of a quadratic on [lo, hi]: the vertex −b/2a counts
 * only if it lies inside, and the ends always count.
 */
export function quadOnRange(f, lo, hi) {
  const xs = [lo, hi];
  const v = -f.b / (2 * f.a);
  if (v > lo && v < hi) xs.push(v);
  const ys = xs.map((x) => tidy(quad(f, x)));
  const max = Math.max(...ys);
  const min = Math.min(...ys);
  return { max, min, argMax: xs[ys.indexOf(max)], argMin: xs[ys.indexOf(min)], vertex: v };
}

/** Largest and smallest of a piecewise-linear f on [lo, hi]: only the corners and the ends can be extremes. */
export function piecewiseOnRange(f, breaks, lo, hi) {
  const xs = [lo, hi, ...breaks.filter((x) => x > lo && x < hi)];
  const ys = xs.map((x) => tidy(f(x)));
  const max = Math.max(...ys);
  const min = Math.min(...ys);
  return { max, min, argMax: xs[ys.indexOf(max)], argMin: xs[ys.indexOf(min)] };
}
