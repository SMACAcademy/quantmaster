/**
 * Line figures: counting figures and embedded figures (topic counting-figures).
 *
 * A line figure is a list of straight segments, each [x1, y1, x2, y2] in grid
 * units with y pointing down, as on the screen. Everything is worked out from
 * the segments alone, by enumeration:
 *
 *   analyse(lines)      merges collinear, touching segments into the drawn
 *                       straight lines, finds every corner and crossing, and
 *                       which pairs of points are joined by one drawn line
 *   countShapes(...)    every triangle, square or rectangle whose sides are all
 *                       drawn, each with its size: how many of the smallest
 *                       regions of the figure it covers ("pieces")
 *   countLines(...)     the straight lines (a line cut by crossings is one line)
 *   occurrences(t, c)   the places where figure t sits inside figure c, the same
 *                       way up and the same size (a shift only, as in exams)
 *
 * Floating point with a small tolerance is exact enough here: inputs are whole
 * numbers (or a few decimals for a star) no bigger than 24.
 */

export const EPS = 1e-6;
export const MAX_COORD = 24;
export const LABELS = ['(a)', '(b)', '(c)', '(d)'];
export const SHAPE_KINDS = ['triangles', 'squares', 'rectangles'];

const near = (a, b) => Math.abs(a - b) < EPS;
const samePoint = (p, q) => near(p[0], q[0]) && near(p[1], q[1]);

/* ------------------------------ analysis ------------------------------ */

/** The drawn straight lines: segments on one supporting line, merged where they overlap or touch. */
function mergeLines(lines) {
  const groups = [];
  for (const [x1, y1, x2, y2] of lines) {
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < EPS) continue;
    let d = [(x2 - x1) / len, (y2 - y1) / len];
    if (d[0] < -EPS || (Math.abs(d[0]) <= EPS && d[1] < 0)) d = [-d[0], -d[1]];
    // Normal n = (-dy, dx); every point p on the line has n·p = c.
    const c = -d[1] * x1 + d[0] * y1;
    let g = groups.find((h) => Math.abs(h.d[0] * d[1] - h.d[1] * d[0]) < EPS && near(h.c, c));
    if (!g) {
      g = { d, c, spans: [] };
      groups.push(g);
    }
    const t1 = g.d[0] * x1 + g.d[1] * y1;
    const t2 = g.d[0] * x2 + g.d[1] * y2;
    g.spans.push([Math.min(t1, t2), Math.max(t1, t2)]);
  }
  for (const g of groups) {
    g.spans.sort((a, b) => a[0] - b[0]);
    const merged = [];
    for (const s of g.spans) {
      const last = merged[merged.length - 1];
      if (last && s[0] <= last[1] + EPS) last[1] = Math.max(last[1], s[1]);
      else merged.push([...s]);
    }
    g.spans = merged;
  }
  return groups;
}

const pointAt = (g, t) => [-g.d[1] * g.c + g.d[0] * t, g.d[0] * g.c + g.d[1] * t];
const paramOf = (g, p) => g.d[0] * p[0] + g.d[1] * p[1];
const onLine = (g, p) => near(-g.d[1] * p[0] + g.d[0] * p[1], g.c);
const spanOf = (g, t) => g.spans.findIndex(([a, b]) => t >= a - EPS && t <= b + EPS);

/**
 * Analyse a figure: its straight lines, its points (ends and crossings), which
 * pairs of points one drawn line joins (`conn[i][j]` is that line, or -1), and
 * the short edges between neighbouring points (for counting regions).
 */
export function analyse(lines) {
  const groups = mergeLines(lines);
  const points = [];
  const add = (p) => {
    const i = points.findIndex((q) => samePoint(p, q));
    if (i >= 0) return i;
    points.push(p);
    return points.length - 1;
  };
  for (const g of groups) for (const [a, b] of g.spans) {
    add(pointAt(g, a));
    add(pointAt(g, b));
  }
  for (let i = 0; i < groups.length; i++) {
    for (let j = i + 1; j < groups.length; j++) {
      const g = groups[i];
      const h = groups[j];
      const det = -g.d[1] * h.d[0] + g.d[0] * h.d[1];
      if (Math.abs(det) < EPS) continue;
      // Solve n_g·p = c_g, n_h·p = c_h.
      const x = (g.c * h.d[0] - h.c * g.d[0]) / det;
      const y = (g.c * h.d[1] - h.c * g.d[1]) / det;
      const p = [x, y];
      if (spanOf(g, paramOf(g, p)) >= 0 && spanOf(h, paramOf(h, p)) >= 0) add(p);
    }
  }
  const n = points.length;
  const conn = Array.from({ length: n }, () => new Int16Array(n).fill(-1));
  const edges = [];
  groups.forEach((g, li) => {
    const members = points
      .map((p, i) => ({ i, t: paramOf(g, p) }))
      .filter(({ i, t }) => onLine(g, points[i]) && spanOf(g, t) >= 0)
      .map((m) => ({ ...m, s: spanOf(g, m.t) }))
      .sort((a, b) => a.t - b.t);
    for (let a = 0; a < members.length; a++) {
      for (let b = a + 1; b < members.length; b++) {
        if (members[a].s !== members[b].s) continue;
        conn[members[a].i][members[b].i] = li;
        conn[members[b].i][members[a].i] = li;
      }
      const next = members[a + 1];
      if (next && next.s === members[a].s) edges.push([members[a].i, next.i]);
    }
  });
  return { groups, points, conn, edges };
}

/* ------------------------------ shapes ------------------------------ */

const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

/** Inside or on a convex polygon (its corners in order, either way round). */
function insideConvex(poly, p) {
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const c = cross(poly[i], poly[(i + 1) % poly.length], p);
    if (Math.abs(c) < EPS) continue;
    const s = Math.sign(c);
    if (sign && s !== sign) return false;
    sign = s;
  }
  return true;
}

/**
 * How many of the figure's smallest regions a convex shape covers. The drawn
 * edges inside the shape (its own sides included) form a plane graph; by
 * Euler's formula it has E − V + C bounded faces.
 */
export function piecesInside(an, poly) {
  const inside = an.edges.filter(([i, j]) => insideConvex(poly, [(an.points[i][0] + an.points[j][0]) / 2, (an.points[i][1] + an.points[j][1]) / 2]));
  const parent = new Map();
  const find = (x) => {
    while (parent.get(x) !== x) {
      parent.set(x, parent.get(parent.get(x)));
      x = parent.get(x);
    }
    return x;
  };
  for (const [i, j] of inside) {
    if (!parent.has(i)) parent.set(i, i);
    if (!parent.has(j)) parent.set(j, j);
    parent.set(find(i), find(j));
  }
  const roots = new Set([...parent.keys()].map(find));
  return inside.length - parent.size + roots.size;
}

/** Every triangle whose three sides are drawn: corners as point indices. */
function triangles(an) {
  const { conn, points } = an;
  const n = points.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const ij = conn[i][j];
      if (ij < 0) continue;
      for (let k = j + 1; k < n; k++) {
        const jk = conn[j][k];
        const ik = conn[i][k];
        if (jk < 0 || ik < 0 || jk === ij || ik === ij) continue;
        out.push([i, j, k]);
      }
    }
  }
  return out;
}

/** Every rectangle (squares included) whose four sides are drawn, corners in order. */
function rectangles(an) {
  const { conn, points } = an;
  const n = points.length;
  const seen = new Set();
  const out = [];
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      if (conn[i][j] < 0) continue;
      for (let k = i + 1; k < n; k++) {
        if (conn[j][k] < 0 || conn[j][k] === conn[i][j]) continue;
        const a = [points[i][0] - points[j][0], points[i][1] - points[j][1]];
        const b = [points[k][0] - points[j][0], points[k][1] - points[j][1]];
        if (Math.abs(a[0] * b[0] + a[1] * b[1]) > EPS * Math.hypot(...a) * Math.hypot(...b) * 10) continue;
        const target = [points[i][0] + b[0], points[i][1] + b[1]];
        const l = points.findIndex((p) => samePoint(p, target));
        if (l < 0 || conn[k][l] < 0 || conn[l][i] < 0) continue;
        const key = [i, j, k, l].sort((x, y) => x - y).join(',');
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ corners: [i, j, k, l], square: Math.abs(Math.hypot(...a) - Math.hypot(...b)) < EPS });
      }
    }
  }
  return out;
}

/**
 * The triangles, squares or rectangles of a figure (squares are rectangles
 * too). Each shape: `pts` its corners in order, `pieces` its size. Shapes are
 * listed smallest first, then from the top and from the left.
 */
export function countShapes(lines, kind) {
  if (!SHAPE_KINDS.includes(kind)) throw new Error(`unknown shape kind "${kind}"`);
  const an = analyse(lines);
  const corners =
    kind === 'triangles'
      ? triangles(an)
      : rectangles(an)
          .filter((r) => kind === 'rectangles' || r.square)
          .map((r) => r.corners);
  const shapes = corners.map((c) => {
    const pts = c.map((i) => an.points[i]);
    return { pts, pieces: piecesInside(an, pts) };
  });
  const top = (s) => Math.min(...s.pts.map((p) => p[1]));
  const left = (s) => Math.min(...s.pts.map((p) => p[0]));
  shapes.sort((a, b) => a.pieces - b.pieces || top(a) - top(b) || left(a) - left(b));
  const bySize = {};
  for (const s of shapes) bySize[s.pieces] = (bySize[s.pieces] || 0) + 1;
  return { total: shapes.length, bySize, shapes };
}

/** Straight lines: a line cut into pieces by crossings is still one line. */
export const countLines = (lines) => mergeLines(lines).reduce((sum, g) => sum + g.spans.length, 0);

/** The short edges between neighbouring points: what a learner counts by mistake as "lines". */
export const countEdges = (lines) => analyse(lines).edges.length;

/** The smallest regions of the figure (bounded faces). */
export function countRegions(lines) {
  const an = analyse(lines);
  const all = [[-1e3, -1e3], [1e3, -1e3], [1e3, 1e3], [-1e3, 1e3]];
  return piecesInside(an, all);
}

/* ------------------------------ embedded figures ------------------------------ */

/** A point where two drawn lines of the figure meet at an angle: it must land on a crossing or corner. */
function anchorOf(an) {
  for (let i = 0; i < an.points.length; i++) {
    const through = new Set();
    for (let j = 0; j < an.points.length; j++) if (an.conn[i][j] >= 0) through.add(an.conn[i][j]);
    if (through.size >= 2) return an.points[i];
  }
  return null;
}

/** Whether figure `host` draws the whole straight stretch from p to q. */
function draws(hostGroups, p, q) {
  return hostGroups.some((g) => {
    if (!onLine(g, p) || !onLine(g, q)) return false;
    const s = spanOf(g, paramOf(g, p));
    return s >= 0 && s === spanOf(g, paramOf(g, q));
  });
}

/**
 * The shifts [dx, dy] that place `target` inside `host` line for line, with
 * no turning, mirroring or resizing. Extra lines of the host may cross it.
 */
export function occurrences(target, host) {
  const t = analyse(target);
  const anchor = anchorOf(t);
  if (!anchor) return [];
  const h = analyse(host);
  const spans = t.groups.flatMap((g) => g.spans.map(([a, b]) => [pointAt(g, a), pointAt(g, b)]));
  const found = [];
  for (const p of h.points) {
    const dx = p[0] - anchor[0];
    const dy = p[1] - anchor[1];
    if (spans.every(([a, b]) => draws(h.groups, [a[0] + dx, a[1] + dy], [b[0] + dx, b[1] + dy]))) found.push([dx, dy]);
  }
  return found;
}

/** The labels of the answer figures that hide the target. */
export function embeddedMatches(figure) {
  return (figure.choices || []).filter((c) => occurrences(figure.target.lines, c.lines).length > 0).map((c) => c.label);
}

/* ------------------------------ building figures ------------------------------ */

const round = (v) => Math.round(v * 1000) / 1000 + 0;

/**
 * Turn (clockwise, in quarter turns, on screen), mirror ('v': left–right,
 * 'h': top–bottom), resize, then shift so the figure's top-left corner is at
 * (x, y).
 */
export function place(lines, { turn = 0, reflect = null, scale = 1, x = 0, y = 0 } = {}) {
  const map = ([px, py]) => {
    let [qx, qy] = [px * scale, py * scale];
    if (reflect === 'v') qx = -qx;
    if (reflect === 'h') qy = -qy;
    for (let k = 0; k < ((turn % 4) + 4) % 4; k++) [qx, qy] = [-qy, qx];
    return [qx, qy];
  };
  const moved = lines.map(([x1, y1, x2, y2]) => [...map([x1, y1]), ...map([x2, y2])]);
  const minX = Math.min(...moved.flatMap((l) => [l[0], l[2]]));
  const minY = Math.min(...moved.flatMap((l) => [l[1], l[3]]));
  return moved.map(([x1, y1, x2, y2]) => [x1 - minX + x, y1 - minY + y, x2 - minX + x, y2 - minY + y].map(round));
}

/** The closed outline through the given points. */
export const polygon = (...pts) => pts.map((p, i) => [...p, ...pts[(i + 1) % pts.length]]);

/** Width and height of a figure's drawing (from 0). */
export const extent = (lines) => [Math.max(...lines.flatMap((l) => [l[0], l[2]])), Math.max(...lines.flatMap((l) => [l[1], l[3]]))];

/** A key that is the same for two figures that draw the same lines. */
export function drawingKey(lines) {
  return mergeLines(lines)
    .flatMap((g) => g.spans.map(([a, b]) => [pointAt(g, a), pointAt(g, b)].map((p) => p.map((v) => Math.round(v * 1000)).join(',')).sort().join('-')))
    .sort()
    .join('|');
}

/** A triangle with `feet` lines from its top corner to its base, and lines across parallel to the base at `across` (heights from the top). */
export function fanFigure(feet, across = [], { width = 24, height = 12 } = {}) {
  const apex = [width / 2, 0];
  const lines = polygon(apex, [width, height], [0, height]);
  for (const f of feet) lines.push([...apex, f, height]);
  for (const h of across) lines.push([apex[0] - (h / height) * apex[0], h, apex[0] + (h / height) * apex[0], h]);
  return lines;
}

/** An m-row by n-column grid of unit cells, each `size` units. */
export function gridFigure(rows, cols, size = 1) {
  const lines = [];
  for (let r = 0; r <= rows; r++) lines.push([0, r * size, cols * size, r * size]);
  for (let c = 0; c <= cols; c++) lines.push([c * size, 0, c * size, rows * size]);
  return lines;
}

/** The straight lines of a figure in words, in grid units from the top left (for screen readers). */
export function describeLines(lines) {
  const fmt = (v) => String(Math.round(v * 100) / 100);
  const spans = mergeLines(lines).flatMap((g) => g.spans.map(([a, b]) => [pointAt(g, a), pointAt(g, b)]));
  const parts = spans.map(([p, q]) => `(${fmt(p[0])}, ${fmt(p[1])}) to (${fmt(q[0])}, ${fmt(q[1])})`);
  return `${parts.length} straight line${parts.length === 1 ? '' : 's'}: ${parts.join('; ')}`;
}

/* ------------------------------ formulas (for teaching and checks) ------------------------------ */

const choose2 = (n) => (n * (n - 1)) / 2;
/** Triangles in a fan: k lines from the top corner, m lines across: (m + 1)(k + 1)(k + 2)/2. */
export const fanTriangles = (k, m = 0) => ((m + 1) * (k + 1) * (k + 2)) / 2;
/** Rectangles in an m × n grid: C(m + 1, 2) × C(n + 1, 2). */
export const gridRectangles = (m, n) => choose2(m + 1) * choose2(n + 1);
/** Squares in an m × n grid: sum over k of (m − k + 1)(n − k + 1). */
export function gridSquares(m, n) {
  let sum = 0;
  for (let k = 1; k <= Math.min(m, n); k++) sum += (m - k + 1) * (n - k + 1);
  return sum;
}

/* ------------------------------ checking a figure ------------------------------ */

function linesProblems(lines, where) {
  const out = [];
  if (!Array.isArray(lines) || !lines.length) return [`${where} needs a list of lines`];
  for (const l of lines) {
    if (!Array.isArray(l) || l.length !== 4 || !l.every(Number.isFinite)) {
      out.push(`${where}: every line is [x1, y1, x2, y2]`);
      continue;
    }
    if (l.some((v) => v < 0 || v > MAX_COORD)) out.push(`${where}: coordinates run from 0 to ${MAX_COORD}`);
    if (Math.hypot(l[2] - l[0], l[3] - l[1]) < EPS) out.push(`${where}: a line has no length`);
  }
  return out;
}

/** Problems with a `linefigure` figure, as text; empty if it can be drawn and asked. */
export function lineFigureProblems(figure) {
  if (!figure || !['count', 'embedded'].includes(figure.layout)) return ['linefigure layout must be "count" or "embedded"'];
  if (figure.layout === 'count') {
    const out = linesProblems(figure.lines, 'the figure');
    if (out.length) return out;
    if (figure.lines.length < 2) out.push('the figure needs at least two lines');
    if (figure.labels) {
      const { points } = analyse(figure.lines);
      for (const [name, p] of Object.entries(figure.labels)) {
        if (!/^[A-Z]$/.test(name)) out.push(`label "${name}" must be one capital letter`);
        if (!Array.isArray(p) || !points.some((q) => samePoint(p, q))) out.push(`label "${name}" is not at a corner or crossing of the figure`);
        else if (p.length > 2 && !['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'].includes(p[2])) out.push(`label "${name}" has an unknown side "${p[2]}"`);
      }
    }
    return out;
  }
  const out = [...linesProblems(figure.target?.lines, 'the target figure')];
  const choices = figure.choices || [];
  if (choices.length !== 4) out.push('an embedded-figure question needs four answer figures');
  choices.forEach((c, i) => {
    if (c.label !== LABELS[i]) out.push(`answer figure ${i + 1} must be labelled ${LABELS[i]}`);
    out.push(...linesProblems(c.lines, `answer figure ${c.label}`));
  });
  if (out.length) return out;
  if (!anchorOf(analyse(figure.target.lines))) out.push('the target figure needs two lines that meet at an angle');
  const keys = choices.map((c) => drawingKey(c.lines));
  if (new Set(keys).size !== keys.length) out.push('two answer figures look the same');
  const matches = embeddedMatches(figure);
  if (matches.length !== 1) out.push(`the target figure must hide in exactly one answer figure, not ${matches.length}`);
  return out;
}
