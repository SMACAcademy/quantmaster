/**
 * Paper cutting and punching with pictures: a plain square sheet (the unit
 * square, x to the right, y down) is folded, punched or cut through every
 * layer, and opened out again.
 *
 * Folds, each through the middle of the paper as it now lies (the centre of
 * its bounding box):
 *   'left'    the left half over onto the right half      (line x = c)
 *   'right'   the right half over onto the left half
 *   'top'     the top half down onto the bottom half      (line y = c)
 *   'bottom'  the bottom half up onto the top half
 *   'diag'    along the diagonal running from top-left to bottom-right, the
 *             top-right half onto the bottom-left half      (line y − x = c)
 *   'anti'    along the other diagonal, the top-left half onto the
 *             bottom-right half                             (line x + y = c)
 * A fold must be a line of symmetry of the folded paper, as it is on paper:
 * a square takes any of the six, a half sheet only folds across its length,
 * and the triangle left by a diagonal fold folds along its own axis.
 *
 * A hole is { shape, x, y, size, rot }: a circle, square or (equilateral)
 * triangle of size s, m or l centred at (x, y), turned `rot` degrees
 * clockwise (a triangle with rot 0 points up). Every hole shape is mirror
 * symmetric about its pointing line, so a mirror image of a hole is again a
 * hole: the same shape at the mirrored place, its turn mirrored.
 *
 * A punch lies inside the folded paper. A cut is a hole centred on a fold
 * edge (or a corner where two folds meet), so only part of it is on the
 * paper; it must be symmetric about every fold line it crosses, which is
 * what makes the cut open into one whole shape.
 *
 * Two independent ways to open the paper:
 *   unfoldHoles   reflect every hole across each fold line, last fold first
 *                 (with the mistakes a learner makes, for wrong options)
 *   openedByLayers  carry each point of the sheet forward through the folds
 *                 to the folded paper and see whether a punch went through it
 * compared through rasterHoles (the same grid of sample points).
 */

export const FOLDS = ['left', 'right', 'top', 'bottom', 'diag', 'anti'];
export const HOLE_SHAPES = ['circle', 'square', 'triangle'];
export const HOLE_SIZES = { s: 0.05, m: 0.07, l: 0.095 };
const EPS = 1e-9;
export const mod = (a, n) => ((a % n) + n) % n;

/* ------------------------------ geometry ------------------------------ */

const round = (v) => Math.round(v * 1e6) / 1e6;
const ptKey = ([x, y]) => `${round(x)},${round(y)}`;

/** Which side of a fold line a point is on (negative: the side that moves for left, top, diag, anti). */
export function side([x, y], line) {
  if (line.kind === 'v') return x - line.c;
  if (line.kind === 'h') return y - line.c;
  if (line.kind === 'd') return y - x - line.c;
  return x + y - line.c;
}

/** The mirror image of a point in a fold line. */
export function reflectPoint([x, y], line) {
  if (line.kind === 'v') return [2 * line.c - x, y];
  if (line.kind === 'h') return [x, 2 * line.c - y];
  if (line.kind === 'd') return [y - line.c, x + line.c];
  return [line.c - y, line.c - x];
}

/** The mirror image of a direction (degrees clockwise from up) in a line of the given kind. */
export function reflectRot(rot, kind) {
  if (kind === 'v') return mod(-rot, 360);
  if (kind === 'h') return mod(180 - rot, 360);
  if (kind === 'd') return mod(270 - rot, 360);
  return mod(90 - rot, 360);
}

/** Keep the part of a polygon where f(p) ≥ 0 (Sutherland–Hodgman). */
export function clipPolygon(poly, f) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const fa = f(a);
    const fb = f(b);
    if (fa >= -EPS) out.push(a);
    if ((fa > EPS && fb < -EPS) || (fa < -EPS && fb > EPS)) {
      const t = fa / (fa - fb);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    }
  }
  return tidy(out);
}

/** Drop repeated points and points in the middle of a straight edge. */
function tidy(poly) {
  let pts = poly.filter((p, i) => ptKey(p) !== ptKey(poly[(i + 1) % poly.length]));
  let changed = true;
  while (changed && pts.length > 2) {
    changed = false;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[(i + pts.length - 1) % pts.length];
      const b = pts[i];
      const c = pts[(i + 1) % pts.length];
      const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (Math.abs(cross) < 1e-9) {
        pts = pts.filter((_, k) => k !== i);
        changed = true;
        break;
      }
    }
  }
  return pts;
}

export function area(poly) {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    s += x1 * y2 - x2 * y1;
  }
  return Math.abs(s) / 2;
}

export function inside([x, y], poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

const samePointSet = (a, b) => {
  const ka = a.map(ptKey).sort().join(' ');
  const kb = b.map(ptKey).sort().join(' ');
  return ka === kb;
};

/** A convex polygon clipped to another convex polygon (counter- or clockwise). */
export function clipToConvex(poly, region) {
  const orient = Math.sign(region.reduce((s, p, i) => {
    const q = region[(i + 1) % region.length];
    return s + p[0] * q[1] - q[0] * p[1];
  }, 0));
  let out = poly;
  for (let i = 0; i < region.length && out.length; i++) {
    const a = region[i];
    const b = region[(i + 1) % region.length];
    out = clipPolygon(out, (p) => orient * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])));
  }
  return out;
}

/* ------------------------------ folding ------------------------------ */

const SHEET = [[0, 0], [1, 0], [1, 1], [0, 1]];
export const sheetPolygon = () => SHEET.map((p) => [...p]);
/** The side of its line that each fold moves: -1 for the negative side. */
const MOVING = { left: -1, top: -1, diag: -1, anti: -1, right: 1, bottom: 1 };
const KIND = { left: 'v', right: 'v', top: 'h', bottom: 'h', diag: 'd', anti: 'a' };

function boxCentre(poly) {
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
}

function lineThrough(kind, [cx, cy]) {
  if (kind === 'v') return { kind, c: cx };
  if (kind === 'h') return { kind, c: cy };
  if (kind === 'd') return { kind, c: cy - cx };
  return { kind, c: cx + cy };
}

/**
 * Fold step by step. Returns { steps: [{ fold, region, line, moving, stay }],
 * region } (each step's paper before the fold, the fold line, the part that
 * moves and the part that stays), or null if a fold is not a line of
 * symmetry of the paper at that point.
 */
export function foldStates(folds) {
  if (!Array.isArray(folds)) return null;
  let region = sheetPolygon();
  const steps = [];
  for (const fold of folds) {
    if (!FOLDS.includes(fold)) return null;
    const line = lineThrough(KIND[fold], boxCentre(region));
    if (!samePointSet(region.map((p) => reflectPoint(p, line)), region)) return null;
    const m = MOVING[fold];
    const stay = clipPolygon(region, (p) => -m * side(p, line));
    const moving = clipPolygon(region, (p) => m * side(p, line));
    steps.push({ fold, region, line, moving, stay });
    region = stay;
  }
  return { steps, region };
}

/** Carry a point of the open sheet through the folds to where it lies on the folded paper. */
export function foldPoint(p, states) {
  let q = p;
  for (const step of states.steps) {
    if (MOVING[step.fold] * side(q, step.line) > EPS) q = reflectPoint(q, step.line);
  }
  return q;
}

/* ------------------------------ holes ------------------------------ */

const regular = (n, offset = 0) => Array.from({ length: n }, (_, k) => {
  const a = ((offset + (360 * k) / n) * Math.PI) / 180;
  return [Math.sin(a), -Math.cos(a)];
});
const BASE = {
  circle: regular(36),
  square: [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]],
  triangle: regular(3)
};

/** A hole with every field filled in: size m, turn 0 (a circle's turn is always 0). */
export function normHole(h) {
  const out = { shape: h.shape, x: h.x, y: h.y, size: h.size || 'm', rot: mod(h.rot || 0, 360) };
  if (out.shape === 'circle') out.rot = 0;
  if (out.shape === 'square') out.rot = mod(out.rot, 90);
  return out;
}

/** A hole as stored in JSON: size m and turn 0 left out. */
export function compactHole(h) {
  const n = normHole(h);
  const out = { shape: n.shape, x: round(n.x), y: round(n.y) };
  if (n.size !== 'm') out.size = n.size;
  if (n.rot) out.rot = n.rot;
  return out;
}

/** The outline of a hole, in sheet units. */
export function holePolygon(raw) {
  const h = normHole(raw);
  const r = HOLE_SIZES[h.size];
  const t = (h.rot * Math.PI) / 180;
  const [c, s] = [Math.cos(t), Math.sin(t)];
  return BASE[h.shape].map(([x, y]) => [h.x + (x * c - y * s) * r, h.y + (x * s + y * c) * r]);
}

/** Holes drawn the same way are the same hole. */
export const holeKey = (h) => holePolygon(h).map(ptKey).sort().join(' ');

export function reflectHole(raw, line) {
  const h = normHole(raw);
  const [x, y] = reflectPoint([h.x, h.y], line);
  return normHole({ ...h, x, y, rot: reflectRot(h.rot, line.kind) });
}

/** The learner's slip: the copy goes to the mirrored place but is not flipped over. */
export function slideHole(raw, line) {
  const h = normHole(raw);
  const [x, y] = reflectPoint([h.x, h.y], line);
  return normHole({ ...h, x, y });
}

export function dedupeHoles(holes) {
  const seen = new Set();
  return holes.filter((h) => {
    const k = holeKey(h);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** The line at right angles to `line` through the middle of the same paper. */
function crossLine(line, region) {
  const other = { v: 'h', h: 'v', d: 'a', a: 'd' }[line.kind];
  return lineThrough(other, boxCentre(region));
}

/**
 * Open the paper: reflect the holes across each fold line, last fold first.
 * Mistakes (each a list of fold indices, counted from 0):
 *   skip   that fold is never opened (its copies are missing)
 *   slide  that fold's copies are slid across, not flipped
 *   cross  that fold is opened across the wrong line (the one at right angles)
 */
export function unfoldHoles(folds, punches, mistakes = {}) {
  const states = foldStates(folds);
  if (!states) return null;
  let holes = dedupeHoles(punches.map(normHole));
  for (let i = folds.length - 1; i >= 0; i--) {
    if ((mistakes.skip || []).includes(i)) continue;
    const step = states.steps[i];
    const line = (mistakes.cross || []).includes(i) ? crossLine(step.line, step.region) : step.line;
    const copy = (mistakes.slide || []).includes(i) ? slideHole : reflectHole;
    holes = dedupeHoles([...holes, ...holes.map((h) => copy(h, line))]);
  }
  return holes;
}

/** Every stage of opening: after 0, 1, ... folds opened, with the holes each opening adds. */
export function unfoldStages(folds, punches) {
  const states = foldStates(folds);
  if (!states) return null;
  let holes = dedupeHoles(punches.map(normHole));
  const stages = [{ region: states.region, holes, added: [] }];
  for (let i = folds.length - 1; i >= 0; i--) {
    const step = states.steps[i];
    const before = new Set(holes.map(holeKey));
    const next = dedupeHoles([...holes, ...holes.map((h) => reflectHole(h, step.line))]);
    stages.push({ region: step.region, holes: next, added: next.filter((h) => !before.has(holeKey(h))), opened: step.fold });
    holes = next;
  }
  return stages;
}

/** Changes to a whole opened pattern, for wrong options: mirror it ('v', 'h', 'd', 'a' about the sheet's centre) or turn every hole. */
export function editPattern(holes, edit = {}) {
  let out = holes.map(normHole);
  if (edit.mirror) {
    const line = lineThrough(edit.mirror, [0.5, 0.5]);
    out = out.map((h) => reflectHole(h, line));
  }
  if (edit.turn) out = out.map((h) => normHole({ ...h, rot: h.rot + 90 * edit.turn }));
  if (edit.drop) out = out.filter((h) => !edit.drop.some((d) => holeKey(d) === holeKey(h)));
  if (edit.add) out = [...out, ...edit.add.map(normHole)];
  return dedupeHoles(out);
}

/* ------------------------------ comparing pictures ------------------------------ */

export const RASTER = 80;
const samples = (n) => {
  const out = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) out.push([(i + 0.5) / n, (j + 0.5) / n]);
  return out;
};
const SAMPLES = samples(RASTER);

const boxOf = (poly) => {
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  return { poly, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
};
const inBox = ([x, y], b) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1 && inside([x, y], b.poly);

/** The open sheet as a grid of 0/1 (1 = a hole there), from the holes drawn on it. */
export function rasterHoles(holes) {
  const out = new Array(SAMPLES.length).fill(0);
  for (const b of holes.map((h) => boxOf(holePolygon(h)))) {
    const i0 = Math.max(0, Math.floor(b.x0 * RASTER));
    const i1 = Math.min(RASTER - 1, Math.floor(b.x1 * RASTER));
    const j0 = Math.max(0, Math.floor(b.y0 * RASTER));
    const j1 = Math.min(RASTER - 1, Math.floor(b.y1 * RASTER));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (inBox(SAMPLES[j * RASTER + i], b)) out[j * RASTER + i] = 1;
  }
  return out;
}

/** The same grid by folding every point of the sheet onto the folded paper (independent of unfoldHoles). */
export function openedByLayers(folds, punches) {
  const states = foldStates(folds);
  if (!states) return null;
  const boxes = punches.map((h) => boxOf(holePolygon(h)));
  return SAMPLES.map((p) => {
    const q = foldPoint(p, states);
    return boxes.some((b) => inBox(q, b)) ? 1 : 0;
  });
}

export const rasterDiff = (a, b) => a.reduce((n, v, i) => n + (v !== b[i] ? 1 : 0), 0);
/** Pictures this close are the same (a sample landing exactly on an edge can go either way). */
export const SAME = 3;
/** Pictures must differ by this many samples to count as visibly different. */
export const DIFFERENT = 12;

/* ------------------------------ validation ------------------------------ */

const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const polyGap = (a, b) => {
  if (a.some((p) => inside(p, b)) || b.some((p) => inside(p, a))) return 0;
  return Math.min(...a.map((p) => Math.min(...b.map((q) => near(p, q)))));
};
const edgeGap = (poly) => Math.min(...poly.map(([x, y]) => Math.min(x, y, 1 - x, 1 - y)));

export function holeProblems(raw) {
  const h = { size: 'm', rot: 0, ...raw };
  if (!HOLE_SHAPES.includes(h.shape)) return [`unknown hole shape "${h.shape}"`];
  const problems = [];
  if (!HOLE_SIZES[h.size]) problems.push(`unknown hole size "${h.size}"`);
  if (!Number.isFinite(h.x) || !Number.isFinite(h.y)) problems.push('a hole needs x and y');
  if (!Number.isInteger(h.rot) || mod(h.rot, 45) !== 0) problems.push('a hole turns in steps of 45°');
  return problems;
}

/** Problems with the holes of an open sheet: off the paper, too near its edge, overlapping. */
export function sheetHolesProblems(holes) {
  const problems = holes.flatMap(holeProblems);
  if (problems.length) return problems;
  const polys = holes.map(holePolygon);
  if (polys.some((p) => edgeGap(p) < 0.02)) problems.push('a hole reaches the edge of the sheet');
  for (let i = 0; i < polys.length; i++) {
    for (let j = i + 1; j < polys.length; j++) {
      if (holeKey(holes[i]) === holeKey(holes[j])) problems.push('the same hole is listed twice');
      else if (polyGap(polys[i], polys[j]) < 0.015) problems.push('two holes touch or overlap');
    }
  }
  return problems;
}

/**
 * Problems with punches (and cuts) on a folded paper: each must be on the
 * paper, away from the sheet's own edges; a cut across a fold must be
 * symmetric about it; a punch beside a fold must clear it; holes must not
 * touch one another.
 */
export function punchProblems(folds, punches) {
  const states = foldStates(folds);
  if (!states) return ['a fold is not a line of symmetry of the folded paper'];
  if (!Array.isArray(punches) || !punches.length) return ['punch at least one hole'];
  const problems = punches.flatMap(holeProblems);
  if (problems.length) return problems;
  const clipped = [];
  for (const h of punches) {
    const poly = holePolygon(h);
    const on = clipToConvex(poly, states.region);
    if (on.length < 3 || area(on) < 1e-5) {
      problems.push('a punch misses the folded paper');
      continue;
    }
    if (edgeGap(on) < 0.02) problems.push('a punch reaches an edge of the sheet itself (only a fold edge may be cut)');
    states.steps.forEach((step, i) => {
      const reach = Math.min(...poly.map((p) => -MOVING[step.fold] * side(p, step.line)));
      const cuts = reach < -1e-6;
      if (cuts && holeKey(reflectHole(h, step.line)) !== holeKey(h)) problems.push(`a cut across fold ${i + 1} is not symmetric about it`);
      if (!cuts && reach < 0.015 * Math.SQRT2 && on.length >= 3) {
        // Only a fold edge of the folded paper counts: a line the paper does not reach is no edge.
        const touches = on.some((p) => Math.abs(side(p, step.line)) < 0.015 * Math.SQRT2);
        if (touches) problems.push(`a punch touches fold ${i + 1}`);
      }
    });
    clipped.push(on);
  }
  for (let i = 0; i < clipped.length; i++) for (let j = i + 1; j < clipped.length; j++) if (polyGap(clipped[i], clipped[j]) < 0.015) problems.push('two punches touch or overlap');
  return problems;
}

/* ------------------------------ words ------------------------------ */

const FOLD_WORDS = {
  left: 'the left half is folded over onto the right half',
  right: 'the right half is folded over onto the left half',
  top: 'the top half is folded down onto the bottom half',
  bottom: 'the bottom half is folded up onto the top half',
  diag: 'it is folded along the diagonal from top-left to bottom-right, the top-right half onto the bottom-left half',
  anti: 'it is folded along the diagonal from top-right to bottom-left, the top-left half onto the bottom-right half'
};
export const foldWords = (fold) => FOLD_WORDS[fold];
const SHORT = { left: 'left half onto right', right: 'right half onto left', top: 'top half down', bottom: 'bottom half up', diag: 'along the top-left to bottom-right diagonal', anti: 'along the top-right to bottom-left diagonal' };
export const foldShort = (fold) => SHORT[fold];

const DIR = ['up', 'up-right', 'right', 'down-right', 'down', 'down-left', 'left', 'up-left'];
const SIZE_WORD = { s: 'small ', m: '', l: 'large ' };

function placeWords(x, y) {
  const col = x < 0.45 ? 'left' : x > 0.55 ? 'right' : '';
  const row = y < 0.45 ? 'top' : y > 0.55 ? 'bottom' : '';
  if (!col && !row) return 'in the middle';
  if (!row) return `in the middle of the ${col} side`;
  if (!col) return `in the middle of the ${row} side`;
  return `in the ${row}-${col} part`;
}

/** A hole in words, e.g. "a small triangle pointing left in the top-right part". */
export function describeHole(raw) {
  const h = normHole(raw);
  let noun = h.shape;
  if (h.shape === 'square' && h.rot === 45) noun = 'diamond';
  const tail = h.shape === 'triangle' ? ` pointing ${DIR[mod(Math.round(h.rot / 45), 8)]}` : '';
  return `a ${SIZE_WORD[h.size]}${noun}${tail} ${placeWords(h.x, h.y)} (${Math.round(h.x * 100)}% across, ${Math.round(h.y * 100)}% down)`;
}

export const describeHoles = (holes) => (holes.length ? `${holes.length} hole${holes.length > 1 ? 's' : ''}: ${holes.map(describeHole).join('; ')}` : 'no holes');
