/**
 * Figure reasoning (non-verbal): a small model of the cells of a figure
 * question, the rules that change them, and solvers that find the answer from
 * the pictures alone.
 *
 * A cell is `{ parts: [element, ...] }` (or `{ missing: true }` for the "?").
 * An element is
 *   { shape, pos, size, rot, fill, flip, count }
 *     shape  circle, square, triangle, pentagon, hexagon, star, semicircle,
 *            arrow, line, cross, arc, dot, flag
 *     pos    'c' (centre) or one of the eight places around it, clockwise
 *            from the top: n, ne, e, se, s, sw, w, nw (the corners are ne,
 *            se, sw, nw)
 *     size   s, m, l, xl
 *     rot    degrees clockwise, in 45° steps (0 = pointing up)
 *     fill   none, half (its left half, turning with it), full, hatch
 *     flip   mirror image of the shape (only shows on a flag or a half fill)
 *     count  1 to 5 copies side by side (dots in a row, tally lines)
 * Defaults: pos c, size m, rot 0, fill none, flip false, count 1.
 *
 * Equality is by what is drawn: every element becomes the exact points of its
 * outlines and shaded regions (the renderer draws these same points), and two
 * cells are the same figure when those point sets are the same. So a square
 * turned 90° equals the square, a circle never shows a turn, and a flag's
 * mirror image does not equal any turn of it, with no table of symmetries.
 *
 * Rules are pure functions on elements and cells (turn, move, reflect, rotate
 * the whole cell, overlay, ...). The solvers do not know which rule made a
 * question: they try every rule of a family against the figures, keep the ones
 * that fit, and report every figure those rules predict. A question is sound
 * when exactly one figure is predicted and exactly one option shows it.
 */

export const AROUND = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];
export const POSITIONS = ['c', ...AROUND];
export const CORNERS = ['ne', 'se', 'sw', 'nw'];
export const SIZES = { s: 0.1, m: 0.16, l: 0.27, xl: 0.38 };
export const SIZE_ORDER = ['s', 'm', 'l', 'xl'];
export const FILLS = ['none', 'half', 'full', 'hatch'];
/** Polygons by number of sides, for "one more side each time". */
export const SIDED = ['triangle', 'square', 'pentagon', 'hexagon'];

const POS_XY = {
  c: [0.5, 0.5],
  n: [0.5, 0.18],
  ne: [0.82, 0.18],
  e: [0.82, 0.5],
  se: [0.82, 0.82],
  s: [0.5, 0.82],
  sw: [0.18, 0.82],
  w: [0.18, 0.5],
  nw: [0.18, 0.18]
};

export const mod = (a, n) => ((a % n) + n) % n;

/* ------------------------------ shapes ------------------------------ */

const arcPoints = (from, to, r = 1, dy = 0) => {
  const out = [];
  for (let t = from; t <= to; t += 5) {
    const a = (t * Math.PI) / 180;
    out.push([r * Math.sin(a), -r * Math.cos(a) + dy]);
  }
  return out;
};
const regular = (n, r = 1, offset = 0) => Array.from({ length: n }, (_, k) => {
  const a = ((offset + (360 * k) / n) * Math.PI) / 180;
  return [r * Math.sin(a), -r * Math.cos(a)];
});
const starPoints = () => Array.from({ length: 10 }, (_, k) => {
  const a = ((36 * k) * Math.PI) / 180;
  const r = k % 2 ? 0.42 : 1;
  return [r * Math.sin(a), -r * Math.cos(a)];
});

/**
 * Each shape in its own frame (radius about 1, y down, pointing up):
 * `strokes` are the lines drawn, `body` the region a fill shades (null for
 * shapes made only of lines). `turn` is the smallest turn allowed in a
 * question, so a turn is always easy to see (a pentagon only points up or
 * down; a hexagon never turns).
 */
export const SHAPES = {
  circle: { body: arcPoints(0, 355), turn: 360, noun: 'circle', plural: 'circles' },
  square: { body: [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]], turn: 45, noun: 'square', plural: 'squares' },
  triangle: { body: regular(3), turn: 90, noun: 'triangle', plural: 'triangles' },
  pentagon: { body: regular(5), turn: 180, noun: 'pentagon', plural: 'pentagons' },
  hexagon: { body: regular(6), turn: 360, noun: 'hexagon', plural: 'hexagons' },
  star: { body: starPoints(), turn: 180, noun: 'five-pointed star', plural: 'five-pointed stars' },
  semicircle: { body: arcPoints(-90, 90, 1, 0.4), turn: 45, noun: 'half-disc', plural: 'half-discs' },
  arrow: { strokes: [{ closed: false, pts: [[0, 0.95], [0, -0.95]] }, { closed: false, pts: [[-0.45, -0.5], [0, -0.95], [0.45, -0.5]] }], turn: 45, noun: 'arrow', plural: 'arrows' },
  line: { strokes: [{ closed: false, pts: [[0, -1], [0, 1]] }], turn: 45, noun: 'line', plural: 'lines' },
  cross: { strokes: [{ closed: false, pts: [[0, -1], [0, 1]] }, { closed: false, pts: [[-1, 0], [1, 0]] }], turn: 45, noun: 'plus sign', plural: 'plus signs' },
  arc: { strokes: [{ closed: false, pts: arcPoints(-90, 90, 1, 0.5) }], turn: 45, noun: 'arc', plural: 'arcs' },
  dot: { body: arcPoints(0, 355, 0.6), turn: 360, always: 'full', noun: 'dot', plural: 'dots' },
  flag: {
    strokes: [{ closed: false, pts: [[-0.45, 1], [-0.45, -1]] }],
    body: [[-0.45, -1], [0.7, -0.62], [-0.45, -0.24]],
    noHalf: true,
    turn: 45,
    noun: 'flag',
    plural: 'flags'
  }
};
for (const shape of Object.values(SHAPES)) {
  if (!shape.strokes) shape.strokes = [{ closed: true, pts: shape.body }];
  else if (shape.body) shape.strokes = [...shape.strokes, { closed: true, pts: shape.body }];
}
export const SHAPE_NAMES = Object.keys(SHAPES);
export const fillable = (shape) => Boolean(SHAPES[shape]?.body) && !SHAPES[shape].always;
const halfable = (shape) => fillable(shape) && !SHAPES[shape].noHalf;
/** Smallest turn the shape may show in a question (a half fill makes a circle's turn visible). */
export const turnStep = (el) => (el.shape === 'circle' && el.fill === 'half' ? 45 : SHAPES[el.shape].turn);

/* ------------------------------ elements ------------------------------ */

const DEFAULTS = { pos: 'c', size: 'm', rot: 0, fill: 'none', flip: false, count: 1 };
const KEY_ORDER = ['shape', 'pos', 'size', 'rot', 'fill', 'flip', 'count'];

/** An element with every field filled in, its turn in 0..315. */
export function norm(el) {
  const e = { ...DEFAULTS, ...el };
  e.rot = mod(e.rot, 360);
  if (SHAPES[e.shape]?.always) e.fill = 'none';
  return e;
}

/** An element as stored in JSON: defaults left out, keys in a fixed order. */
export function compact(el) {
  const e = norm(el);
  if (Number.isInteger(e.rot / 45) && SHAPES[e.shape]) e.rot = shownTurn(e);
  const out = {};
  for (const k of KEY_ORDER) if (k === 'shape' || e[k] !== DEFAULTS[k]) out[k] = e[k];
  return out;
}
export const compactCell = (cell) => (cell.missing ? { missing: true } : { parts: cell.parts.map(compact) });
export const cell = (...parts) => ({ parts: parts.map(norm) });
export const MISSING = { missing: true };

/** Keep the half of a polygon with x ≤ 0. */
function clipLeft(poly) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const ain = a[0] <= 1e-9;
    const bin = b[0] <= 1e-9;
    if (ain) out.push(a);
    if (ain !== bin) {
      const t = a[0] / (a[0] - b[0]);
      out.push([0, a[1] + t * (b[1] - a[1])]);
    }
  }
  return out;
}

const spacingOf = (shape) => (shape === 'line' ? 0.75 : 2.5);

/**
 * What an element draws, in cell coordinates (the cell is the unit square, y
 * down): outlines `{ kind: 'stroke', closed, pts }` and shaded regions
 * `{ kind: 'fill', style: 'solid' | 'hatch', pts }`.
 */
export function elementPrims(raw) {
  const e = norm(raw);
  const base = SHAPES[e.shape];
  const [cx, cy] = POS_XY[e.pos];
  const r = SIZES[e.size];
  const t = (e.rot * Math.PI) / 180;
  const cos = Math.cos(t);
  const sin = Math.sin(t);
  const prims = [];
  for (let i = 0; i < e.count; i++) {
    const dx = (i - (e.count - 1) / 2) * spacingOf(e.shape);
    const place = (pts) =>
      pts.map(([x0, y]) => {
        const x = e.flip ? -(x0 + dx) : x0 + dx;
        return [cx + (x * cos - y * sin) * r, cy + (x * sin + y * cos) * r];
      });
    const fill = base.always || e.fill;
    if (base.body && fill !== 'none') {
      prims.push({ kind: 'fill', style: fill === 'hatch' ? 'hatch' : 'solid', pts: place(fill === 'half' ? clipLeft(base.body) : base.body) });
    }
    for (const s of base.strokes) prims.push({ kind: 'stroke', closed: s.closed, pts: place(s.pts) });
  }
  return prims;
}

const primKey = (p) =>
  `${p.kind}${p.style || ''}${p.closed ? 'c' : 'o'}:${[...new Set(p.pts.map(([x, y]) => `${Math.round(x * 1e4)},${Math.round(y * 1e4)}`))].sort().join(' ')}`;

const keyCache = new Map();
/** The element as drawn: equal keys draw exactly the same picture. */
export function elementKey(el) {
  const e = norm(el);
  const id = KEY_ORDER.map((k) => e[k]).join('|');
  let key = keyCache.get(id);
  if (key === undefined) {
    key = elementPrims(e).map(primKey).sort().join(';');
    keyCache.set(id, key);
  }
  return key;
}
export const cellKey = (c) => (c.missing ? '?' : c.parts.map(elementKey).sort().join('|'));
export const sameCell = (a, b) => cellKey(a) === cellKey(b);
export const sameElement = (a, b) => elementKey(a) === elementKey(b);

/** The element's turn reduced to the smallest angle that draws the same picture. */
export function shownTurn(el) {
  const e = norm(el);
  const key = elementKey(e);
  for (let r = 0; r < 360; r += 45) if (elementKey({ ...e, rot: r }) === key) return r;
  return e.rot;
}

/* ------------------------------ rules ------------------------------ */

const posIndex = (pos) => AROUND.indexOf(pos);
/** Turn an element in place, `steps` × 45° clockwise (negative: anticlockwise). */
export const turn = (el, steps) => ({ ...norm(el), rot: mod(norm(el).rot + 45 * steps, 360) });
/** Move an element `steps` places clockwise round the cell (the centre stays). */
export function move(el, steps) {
  const e = norm(el);
  return e.pos === 'c' ? e : { ...e, pos: AROUND[mod(posIndex(e.pos) + steps, 8)] };
}
/** Mirror an element in the cell's vertical line ('v', left-right) or horizontal line ('h', top-bottom). */
export function reflectEl(el, axis) {
  const e = norm(el);
  const i = posIndex(e.pos);
  if (axis === 'v') return { ...e, pos: e.pos === 'c' ? 'c' : AROUND[mod(8 - i, 8)], rot: mod(-e.rot, 360), flip: !e.flip };
  return { ...e, pos: e.pos === 'c' ? 'c' : AROUND[mod(4 - i, 8)], rot: mod(180 - e.rot, 360), flip: !e.flip };
}
const mapParts = (c, f) => (c.missing ? c : { parts: c.parts.map((p) => f(norm(p))) });
/** Turn the whole cell `steps` × 45° clockwise: every element moves round and turns with it. */
export const rotateCell = (c, steps) => mapParts(c, (e) => move(turn(e, steps), steps));
/** Mirror the whole cell: 'v' left-right, 'h' top-bottom, 'd' in the top-left to bottom-right diagonal, 'a' in the other. */
export function reflectCell(c, axis) {
  if (axis === 'd') return rotateCell(reflectCell(c, 'v'), -2);
  if (axis === 'a') return rotateCell(reflectCell(c, 'v'), 2);
  return mapParts(c, (e) => reflectEl(e, axis));
}
/** Superimpose two cells; parts drawn in both cancel out. */
export function overlay(a, b) {
  const kb = new Set(b.parts.map(elementKey));
  const ka = new Set(a.parts.map(elementKey));
  return { parts: [...a.parts.filter((p) => !kb.has(elementKey(p))), ...b.parts.filter((p) => !ka.has(elementKey(p)))].map(norm) };
}
/** Superimpose two cells, keeping everything. */
export function union(a, b) {
  const ka = new Set(a.parts.map(elementKey));
  return { parts: [...a.parts, ...b.parts.filter((p) => !ka.has(elementKey(p)))].map(norm) };
}
/** The polygon with `d` more sides (null past the ends of the list or for a shape that is not a polygon). */
export function moreSides(shape, d) {
  const i = SIDED.indexOf(shape);
  if (i < 0) return d === 0 ? shape : null;
  return SIDED[i + d] || null;
}

/**
 * Change part of an answer, for the wrong options. Each edit names one
 * mistake: { el, turn } turned by the wrong amount; { el, move } moved the
 * wrong number of places; { el, fill }, { el, shape }, { el, size }; { el,
 * count } (added to the count); { el, flip: true } its mirror image; { cell:
 * 'reflect', axis } or { cell: 'rotate', steps }; { swap: [i, j] } two
 * elements in each other's places; { remove: i }; { add: element }.
 */
export function applyEdits(c, edits = []) {
  let parts = c.parts.map(norm);
  for (const ed of edits) {
    if (ed.cell === 'reflect') parts = reflectCell({ parts }, ed.axis).parts;
    else if (ed.cell === 'rotate') parts = rotateCell({ parts }, ed.steps).parts;
    else if (ed.swap) {
      const [i, j] = ed.swap;
      const [pi, pj] = [parts[i].pos, parts[j].pos];
      parts = parts.map((p, k) => (k === i ? { ...p, pos: pj } : k === j ? { ...p, pos: pi } : p));
    } else if (ed.remove !== undefined) parts = parts.filter((_, k) => k !== ed.remove);
    else if (ed.add) parts = [...parts, norm(ed.add)];
    else {
      parts = parts.map((p, k) => {
        if (k !== ed.el) return p;
        let q = { ...p };
        if (ed.turn) q = turn(q, ed.turn);
        if (ed.move) q = move(q, ed.move);
        if (ed.fill) q.fill = ed.fill;
        if (ed.shape) q.shape = ed.shape;
        if (ed.size) q.size = ed.size;
        if (ed.pos) q.pos = ed.pos;
        if (ed.count) q.count += ed.count;
        if (ed.flip) q.flip = !q.flip;
        return q;
      });
    }
  }
  return { parts };
}

/* ------------------------------ building questions ------------------------------ */

const tri = (i) => (i * (i - 1)) / 2;

/**
 * Figure i of a series. Each element has its own rule:
 *   { turn, turnAcc }  turn by 45° × (turn + turnAcc × (i − 1)) at step i
 *   { move, moveAcc }  move round the same way
 *   { fills | sizes | flips: [...] }  repeat these in order
 *   { count }  add this many each time;  { sides }  this many more sides each time
 */
export function seriesElement(start, rule, i) {
  const e = norm(start);
  const steps = (a = 0, acc = 0) => a * i + acc * tri(i);
  let out = turn(e, steps(rule.turn, rule.turnAcc));
  out = move(out, steps(rule.move, rule.moveAcc));
  if (rule.fills) out.fill = rule.fills[i % rule.fills.length];
  if (rule.sizes) out.size = rule.sizes[i % rule.sizes.length];
  if (rule.flips) out.flip = rule.flips[i % rule.flips.length];
  if (rule.count) out.count = e.count + rule.count * i;
  if (rule.sides) out.shape = moreSides(e.shape, rule.sides * i);
  return out;
}
export const seriesCell = (start, rules, i) => ({ parts: start.map((s, k) => seriesElement(s, rules[k] || {}, i)) });

/** Fill swaps an analogy can make. */
export const FILL_MAPS = {
  same: { none: 'none', half: 'half', full: 'full', hatch: 'hatch' },
  invert: { none: 'full', half: 'half', full: 'none', hatch: 'hatch' },
  'none-hatch': { none: 'hatch', half: 'half', full: 'full', hatch: 'none' },
  'full-hatch': { none: 'none', half: 'half', full: 'hatch', hatch: 'full' },
  'all-full': { none: 'full', half: 'full', full: 'full', hatch: 'full' },
  'all-none': { none: 'none', half: 'none', full: 'none', hatch: 'none' },
  'all-hatch': { none: 'hatch', half: 'hatch', full: 'hatch', hatch: 'hatch' }
};

/** Marks that a figure counts (dots in a row, tally lines). */
const MARKS = ['dot', 'line'];

/**
 * One change applied to a whole figure, as in "A is to B":
 *   { reflect: false | 'v' | 'h' | 'd' | 'a' (mirror the whole cell first),
 *     rotate: k (turn the whole cell k × 45°), turn: k (each element in
 *     place), fill: FILL_MAPS key, count: +d (dots and lines only), sides: +d
 *     (polygons only), swap: true (the outer and inner shapes at one place
 *     change sizes) }
 * Returns null when the change cannot apply (a count below 1, no seventh side).
 */
export function applyTransform(c, T) {
  let parts = [];
  for (const p0 of c.parts) {
    const p = norm(p0);
    const q = { ...p };
    if (T.fill && fillable(p.shape)) q.fill = FILL_MAPS[T.fill][p.fill];
    if (q.fill === 'half' && !halfable(q.shape)) return null;
    if (T.count && MARKS.includes(p.shape)) {
      q.count = p.count + T.count;
      if (q.count < 1 || q.count > 5) return null;
    }
    if (T.sides && SIDED.includes(p.shape)) {
      q.shape = moreSides(p.shape, T.sides);
      if (!q.shape) return null;
    }
    parts.push(q);
  }
  if (T.swap) {
    const groups = new Map();
    parts.forEach((p, i) => groups.set(p.pos, [...(groups.get(p.pos) || []), i]));
    const pair = [...groups.values()].filter((g) => g.length === 2);
    if (pair.length !== 1) return null;
    const [i, j] = pair[0];
    if (parts[i].size === parts[j].size) return null;
    const [si, sj] = [parts[i].size, parts[j].size];
    parts = parts.map((p, k) => (k === i ? { ...p, size: sj } : k === j ? { ...p, size: si } : p));
  }
  let out = { parts };
  if (T.reflect) out = reflectCell(out, T.reflect);
  if (T.rotate) out = rotateCell(out, T.rotate);
  if (T.turn) out = mapParts(out, (e) => turn(e, T.turn));
  return out;
}

/** Every transform the solvers try. */
const CONTENT = [];
for (const fill of Object.keys(FILL_MAPS)) for (const count of [-2, -1, 0, 1, 2]) for (const sides of [-1, 0, 1]) for (const swap of [false, true]) CONTENT.push({ fill, count, sides, swap });
const PLACEMENT = [];
for (const reflect of [false, 'v', 'h', 'd', 'a']) for (let rotate = 0; rotate < 8; rotate++) for (let t = 0; t < 8; t++) PLACEMENT.push({ reflect, rotate, turn: t });

const contentSig = (c) => c.parts.map((p0) => { const p = norm(p0); return `${p.shape}|${p.size}|${p.fill}|${p.count}`; }).sort().join(',');

/** How many separate changes a transform makes; the solvers take the simplest that fit, as a setter intends. */
export const complexity = (T) =>
  (T.reflect ? 1 : 0) + (T.rotate ? 1 : 0) + (T.turn ? 1 : 0) + (T.fill && T.fill !== 'same' ? 1 : 0) + (T.count ? 1 : 0) + (T.sides ? 1 : 0) + (T.swap ? 1 : 0);
const simplest = (Ts) => {
  const least = Math.min(...Ts.map(complexity));
  return Ts.filter((T) => complexity(T) === least);
};

/** Every transform taking cell a to cell b (as drawn). */
export function transformsBetween(a, b) {
  const target = cellKey(b);
  const sigB = contentSig(b);
  const found = [];
  for (const content of CONTENT) {
    const mid = applyTransform(a, content);
    if (!mid || contentSig(mid) !== sigB) continue;
    for (const place of PLACEMENT) {
      const T = { ...content, ...place };
      const out = applyTransform(mid, place);
      if (out && cellKey(out) === target) found.push(T);
    }
  }
  return found;
}

/* ------------------------------ solvers ------------------------------ */

const permutations = (n) => {
  if (n === 0) return [[]];
  const out = [];
  for (const rest of permutations(n - 1)) for (let i = 0; i <= rest.length; i++) out.push([...rest.slice(0, i), n - 1, ...rest.slice(i)]);
  return out;
};

/** Values of a repeating sequence (period 1 to 3, the repeat seen at least once) at index t. */
function periodic(values, idx, t) {
  const out = new Set();
  for (const p of [1, 2, 3]) {
    const byClass = new Map();
    let ok = true;
    let seen = false;
    idx.forEach((i, k) => {
      const c = i % p;
      if (byClass.has(c)) {
        seen = true;
        if (byClass.get(c) !== values[k]) ok = false;
      } else byClass.set(c, values[k]);
    });
    if (ok && seen && byClass.has(t % p)) out.add(byClass.get(t % p));
  }
  return [...out];
}

/** Steps a + d·(i choose 2)... fitted to positions or turns (mod 8) at the known indices. */
function progressions(fits, idx, t) {
  const out = [];
  const r = idx[0];
  for (let a = 0; a < 8; a++) {
    for (const d of [-2, -1, 0, 1, 2]) {
      const at = (i) => a * (i - r) + d * (tri(i) - tri(r));
      if (idx.every((i, k) => fits(k, at(i)))) out.push(at(t));
    }
  }
  return out;
}

/** What one element's track (its look at the known figures) predicts at index t: a set of element keys. */
function trackPredictions(track, idx, t) {
  const els = track.map(norm);
  const attrs = (name) => els.map((e) => e[name]);
  // Shape: the same, or one polygon step each time.
  let shapes = [];
  if (new Set(attrs('shape')).size === 1) shapes = [els[0].shape];
  else if (els.every((e) => SIDED.includes(e.shape))) {
    for (const d of [-1, 1]) {
      const s0 = SIDED.indexOf(els[0].shape);
      if (els.every((e, k) => SIDED.indexOf(e.shape) === s0 + d * (idx[k] - idx[0]))) {
        const s = moreSides(els[0].shape, d * (t - idx[0]));
        if (s) shapes.push(s);
      }
    }
  }
  if (!shapes.length) return [];
  const sizes = periodic(attrs('size'), idx, t);
  const fills = periodic(attrs('fill'), idx, t);
  const flips = periodic(attrs('flip'), idx, t);
  const counts = new Set(periodic(attrs('count'), idx, t));
  for (const d of [-2, -1, 1, 2]) {
    if (els.every((e, k) => e.count === els[0].count + d * (idx[k] - idx[0]))) {
      const n = els[0].count + d * (t - idx[0]);
      if (n >= 1 && n <= 5) counts.add(n);
    }
  }
  let positions;
  if (els.every((e) => e.pos === 'c')) positions = ['c'];
  else if (els.some((e) => e.pos === 'c')) return [];
  else {
    const p0 = posIndex(els[0].pos);
    positions = [...new Set(progressions((k, s) => posIndex(els[k].pos) === mod(p0 + s, 8), idx, t).map((s) => AROUND[mod(p0 + s, 8)]))];
  }
  // Turns: compared as drawn, so a symmetric shape fits several step sizes.
  const turns = [...new Set(progressions((k, s) => elementKey({ ...els[k], rot: els[0].rot + 45 * s }) === elementKey(els[k]), idx, t).map((s) => mod(els[0].rot + 45 * s, 360)))];
  const out = new Set();
  for (const shape of shapes) for (const size of sizes) for (const fill of fills) for (const flip of flips) for (const count of counts) for (const pos of positions) {
    for (const rot of turns) {
      if (fill === 'half' && !halfable(shape)) continue;
      out.add(elementKey({ shape, size, fill, flip, count, pos, rot }));
    }
  }
  return [...out];
}

/**
 * The figures a series predicts at its missing place. Elements are matched
 * from figure to figure in every possible way; each element must follow a
 * rule of its own (turning, moving round, repeating fills or sizes, counting
 * up, gaining sides).
 */
export function solveSeries(cells) {
  const t = cells.findIndex((c) => c.missing);
  const idx = cells.map((c, i) => i).filter((i) => !cells[i].missing);
  const known = idx.map((i) => cells[i].parts.map(norm));
  const n = known[0].length;
  if (known.some((parts) => parts.length !== n) || n > 3) return { predictions: [], fits: 0 };
  const perms = permutations(n);
  const memo = new Map();
  const predict = (choice) => {
    const id = choice.join(',');
    if (!memo.has(id)) memo.set(id, trackPredictions(choice.map((j, k) => known[k][j]), idx, t));
    return memo.get(id);
  };
  const results = new Set();
  let fits = 0;
  // Choose, for each later figure, which of its elements continues each element of the first.
  const walk = (k, chosen) => {
    if (k === known.length) {
      const tracks = Array.from({ length: n }, (_, e) => predict(chosen.map((perm) => perm[e])));
      if (tracks.some((tr) => !tr.length)) return;
      fits += 1;
      let combos = [[]];
      for (const tr of tracks) combos = combos.flatMap((cmb) => tr.map((key) => [...cmb, key]));
      for (const cmb of combos) results.add([...cmb].sort().join('|'));
      return;
    }
    for (const perm of perms) walk(k + 1, [...chosen, perm]);
  };
  walk(1, [Array.from({ length: n }, (_, i) => i)]);
  return { predictions: [...results], fits };
}

/** The figures that complete "a : b :: c : ?", one for each transform that takes a to b. */
export function solveAnalogy(a, b, c) {
  const Ts = simplest(transformsBetween(a, b));
  const results = new Set();
  for (const T of Ts) {
    const out = applyTransform(c, T);
    if (out) results.add(cellKey(out));
  }
  return { predictions: [...results], fits: Ts.length };
}

/** Properties a classification question may rest on: each gives a value per figure. */
export const PROPERTIES = {
  /** The same figure turned (in quarter turns of the whole figure). */
  turned: (c) => [0, 2, 4, 6].map((k) => cellKey(rotateCell(c, k))).sort()[0],
  /** The same figure turned or mirrored. */
  turnedOrMirrored: (c) => [0, 2, 4, 6].flatMap((k) => [cellKey(rotateCell(c, k)), cellKey(rotateCell(reflectCell(c, 'v'), k))]).sort()[0],
  /** How many elements (counting copies). */
  elements: (c) => String(c.parts.reduce((s, p) => s + norm(p).count, 0)),
  /** How many straight lines are drawn. */
  straightLines: (c) => String(c.parts.reduce((s, p) => s + norm(p).count * straightLines(norm(p).shape), 0)),
  /** How many elements are shaded. */
  shaded: (c) => String(c.parts.filter((p) => norm(p).fill !== 'none' || norm(p).shape === 'dot').length),
  /** Which shapes are used. */
  shapes: (c) => c.parts.map((p) => norm(p).shape).sort().join(','),
  /** Whether any outline is curved. */
  curved: (c) => String(c.parts.some((p) => CURVED.includes(norm(p).shape))),
  /** Whether one element sits inside another. */
  inside: (c) => String(new Set(c.parts.map((p) => norm(p).pos)).size < c.parts.length),
  /** Whether the figure has a mirror line (upright, level or diagonal). */
  symmetric: (c) => String(['v', 'h', 'd', 'a'].some((axis) => cellKey(reflectCell(c, axis)) === cellKey(c)))
};
const CURVED = ['circle', 'semicircle', 'arc', 'dot'];
const LINES = { square: 4, triangle: 3, pentagon: 5, hexagon: 6, star: 10, semicircle: 1, arrow: 3, line: 1, cross: 2, flag: 3, circle: 0, arc: 0, dot: 0 };
export const straightLines = (shape) => LINES[shape];

/**
 * Odd one out: for every property, the figure (if any) that is alone while
 * all the others agree. Sound when every property that singles one out
 * singles out the same figure.
 */
export function solveOdd(cells) {
  const odd = {};
  for (const [name, f] of Object.entries(PROPERTIES)) {
    const values = cells.map(f);
    const counts = new Map();
    for (const v of values) counts.set(v, (counts.get(v) || 0) + 1);
    if (counts.size !== 2) continue;
    const lone = values.findIndex((v) => counts.get(v) === 1);
    if (lone >= 0 && counts.get(values.find((v, i) => i !== lone)) === cells.length - 1) odd[name] = lone;
  }
  return { odd, answers: [...new Set(Object.values(odd))] };
}

/* matrices */

const fromGrid = (cells, cols) => Array.from({ length: cells.length / cols }, (_, r) => cells.slice(r * cols, r * cols + cols));
const transpose = (grid) => grid[0].map((_, c) => grid.map((row) => row[c]));

/** One transform carries each figure of a line to the next. */
function lineTransforms(lines) {
  let candidates = null;
  for (const line of lines) {
    for (let k = 0; k + 1 < line.length; k++) {
      if (line[k].missing || line[k + 1].missing) continue;
      const Ts = transformsBetween(line[k], line[k + 1]).map((T) => JSON.stringify(T));
      candidates = candidates ? candidates.filter((T) => Ts.includes(T)) : Ts;
    }
  }
  return candidates && candidates.length ? simplest(candidates.map((T) => JSON.parse(T))) : [];
}
function predictByLines(lines) {
  const out = new Set();
  for (const T of lineTransforms(lines)) {
    for (const line of lines) {
      const k = line.findIndex((c) => c.missing);
      if (k > 0) {
        const p = applyTransform(line[k - 1], T);
        if (p) out.add(cellKey(p));
      }
    }
  }
  return [...out];
}

/** Each line is an overlay (common parts cancel) or a union of its first two figures. */
function predictByOverlay(lines, kind) {
  const op = kind === 'xor' ? overlay : union;
  const missingLine = lines.find((line) => line.some((c) => c.missing));
  if (lines.some((line) => line.length !== 3)) return [];
  for (const line of lines) if (line !== missingLine && cellKey(op(line[0], line[1])) !== cellKey(line[2])) return [];
  const k = missingLine.findIndex((c) => c.missing);
  if (k === 2) return [cellKey(op(missingLine[0], missingLine[1]))];
  if (kind === 'xor') return [cellKey(overlay(missingLine[2], missingLine[1 - k]))];
  return [];
}

/** The features of a cell's elements, matched by role (bigger first, then by place). */
function roles(c) {
  return c.parts
    .map(norm)
    .sort((x, y) => SIZE_ORDER.indexOf(y.size) - SIZE_ORDER.indexOf(x.size) || POSITIONS.indexOf(x.pos) - POSITIONS.indexOf(y.pos) || x.shape.localeCompare(y.shape));
}
const FEATURES = ['shape', 'pos', 'size', 'fill', 'count', 'flip', 'rot'];
const featureOf = (e, f) => (f === 'rot' ? shownTurn(e) : e[f]);

/**
 * Distribution of three: every feature of every element is the same all
 * over, or each line holds the same three values once each (by rows or by
 * columns).
 */
function predictByDistribution(grid) {
  const flat = grid.flat();
  const known = flat.filter((c) => !c.missing);
  const n = known[0].parts.length;
  if (known.some((c) => c.parts.length !== n)) return [];
  const rows = grid.length;
  const cols = grid[0].length;
  if (rows !== 3 || cols !== 3) return [];
  const mr = Math.floor(flat.findIndex((c) => c.missing) / cols);
  const mc = flat.findIndex((c) => c.missing) % cols;
  const at = (r, c) => (grid[r][c].missing ? null : roles(grid[r][c]));
  const element = {};
  for (let role = 0; role < n; role++) {
    for (const f of FEATURES) {
      const value = (r, c) => (at(r, c) ? featureOf(at(r, c)[role], f) : undefined);
      const options = new Set();
      const all = [];
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) if (!(r === mr && c === mc)) all.push(value(r, c));
      if (new Set(all).size === 1) options.add(all[0]);
      for (const byRows of [true, false]) {
        const line = (i) => [0, 1, 2].map((j) => (byRows ? value(i, j) : value(j, i)));
        const missingLine = byRows ? mr : mc;
        const sets = [0, 1, 2].filter((i) => i !== missingLine).map((i) => new Set(line(i)));
        const S = sets[0];
        if (S.size !== 3 || sets.some((s) => s.size !== 3 || [...s].some((v) => !S.has(v)))) continue;
        const rest = line(missingLine).filter((v) => v !== undefined);
        if (new Set(rest).size !== 2 || rest.some((v) => !S.has(v))) continue;
        options.add([...S].find((v) => !rest.includes(v)));
      }
      if (options.size !== 1) return options.size ? ['ambiguous'] : [];
      element[`${role}.${f}`] = [...options][0];
    }
  }
  const parts = [];
  for (let role = 0; role < n; role++) {
    const e = {};
    for (const f of FEATURES) e[f] = element[`${role}.${f}`];
    if (!SHAPES[e.shape] || (e.fill === 'half' && !halfable(e.shape))) return [];
    parts.push(e);
  }
  return [cellKey({ parts })];
}

/**
 * The figures a matrix predicts for its missing cell, by every rule family
 * that fits the cells shown: one transform along each row (or down each
 * column), overlays (common parts cancel) and unions along rows or columns,
 * and distribution of three.
 */
export function solveMatrix(cells, cols = 3) {
  const grid = fromGrid(cells, cols);
  const byFamily = {
    rows: predictByLines(grid),
    columns: predictByLines(transpose(grid)),
    rowOverlay: predictByOverlay(grid, 'xor'),
    columnOverlay: predictByOverlay(transpose(grid), 'xor'),
    rowUnion: predictByOverlay(grid, 'union'),
    columnUnion: predictByOverlay(transpose(grid), 'union'),
    distribution: predictByDistribution(grid)
  };
  const predictions = [...new Set(Object.values(byFamily).flat())];
  return { predictions, byFamily };
}

/* patterns */

export const QUADS = ['tl', 'tr', 'bl', 'br'];
/** Each symmetry of a square pattern as "this quarter is that one, changed". */
const SYMMETRIES = {
  mirrorLeftRight: [['tr', 'tl', (c) => reflectCell(c, 'v')], ['tl', 'tr', (c) => reflectCell(c, 'v')], ['br', 'bl', (c) => reflectCell(c, 'v')], ['bl', 'br', (c) => reflectCell(c, 'v')]],
  mirrorTopBottom: [['bl', 'tl', (c) => reflectCell(c, 'h')], ['tl', 'bl', (c) => reflectCell(c, 'h')], ['br', 'tr', (c) => reflectCell(c, 'h')], ['tr', 'br', (c) => reflectCell(c, 'h')]],
  quarterTurn: [['tr', 'tl', (c) => rotateCell(c, 2)], ['br', 'tr', (c) => rotateCell(c, 2)], ['bl', 'br', (c) => rotateCell(c, 2)], ['tl', 'bl', (c) => rotateCell(c, 2)]],
  bothMirrors: [['tr', 'tl', (c) => reflectCell(c, 'v')], ['bl', 'tl', (c) => reflectCell(c, 'h')], ['br', 'tl', (c) => rotateCell(c, 4)], ['tl', 'br', (c) => rotateCell(c, 4)], ['tl', 'tr', (c) => reflectCell(c, 'v')], ['tl', 'bl', (c) => reflectCell(c, 'h')]],
  halfTurn: [['br', 'tl', (c) => rotateCell(c, 4)], ['tl', 'br', (c) => rotateCell(c, 4)], ['bl', 'tr', (c) => rotateCell(c, 4)], ['tr', 'bl', (c) => rotateCell(c, 4)]]
};

/** Build a whole pattern from its symmetry and the quarters it needs. */
export function buildPattern(symmetry, given) {
  const q = { ...given };
  for (let pass = 0; pass < 4; pass++) {
    for (const [to, from, f] of SYMMETRIES[symmetry]) if (!q[to] && q[from]) q[to] = f(q[from]);
  }
  return QUADS.map((k) => q[k]);
}

/** The quarters a pattern predicts for its missing one, by every symmetry that the three shown quarters keep. */
export function solvePattern(quads) {
  const q = Object.fromEntries(QUADS.map((k, i) => [k, quads[i]]));
  const missing = QUADS.find((k) => q[k].missing);
  const bySymmetry = {};
  for (const [name, maps] of Object.entries(SYMMETRIES)) {
    let checked = 0;
    let ok = true;
    const preds = new Set();
    for (const [to, from, f] of maps) {
      if (q[from].missing) continue;
      if (to === missing) preds.add(cellKey(f(q[from])));
      else {
        checked += 1;
        if (cellKey(f(q[from])) !== cellKey(q[to])) ok = false;
      }
    }
    if (ok && checked && preds.size === 1) bySymmetry[name] = [...preds];
  }
  const predictions = [...new Set(Object.values(bySymmetry).flat())];
  return { predictions, bySymmetry };
}

/** Solve any figure question: the predicted figures and the labels of the choices that show one. */
export function solveFigure(figure) {
  const cells = figure.cells || [];
  let result;
  if (figure.layout === 'series') result = solveSeries(cells);
  else if (figure.layout === 'analogy') result = solveAnalogy(cells[0], cells[1], cells[2]);
  else if (figure.layout === 'matrix') result = solveMatrix(cells, figure.cols || 3);
  else if (figure.layout === 'pattern') result = solvePattern(cells);
  else if (figure.layout === 'odd') {
    const r = solveOdd(figure.choices);
    return { ...r, matches: r.answers.map((i) => figure.choices[i].label) };
  }
  const keys = new Set(result.predictions);
  return { ...result, matches: figure.choices.filter((c) => keys.has(cellKey(c))).map((c) => c.label) };
}

/* ------------------------------ words ------------------------------ */

const DIRS = ['up', 'up-right', 'right', 'down-right', 'down', 'down-left', 'left', 'up-left'];
const HALVES = ['top', 'top-right', 'right', 'bottom-right', 'bottom', 'bottom-left', 'left', 'top-left'];
export const direction = (rot) => DIRS[mod(Math.round(rot / 45), 8)];
const NUMBER = ['', 'one', 'two', 'three', 'four', 'five'];
const SIZE_WORD = { s: 'small ', m: '', l: 'large ', xl: 'large ' };
const FILL_WORD = { none: '', half: '', full: 'black ', hatch: 'striped ' };
export const POSITION_WORDS = {
  c: 'in the centre',
  n: 'at the top',
  ne: 'in the top-right corner',
  e: 'at the right',
  se: 'in the bottom-right corner',
  s: 'at the bottom',
  sw: 'in the bottom-left corner',
  w: 'at the left',
  nw: 'in the top-left corner'
};

/** An element in words, e.g. "a small black dot" or "an arrow pointing down-left". */
export function describeElement(raw) {
  const e = norm(raw);
  const r = shownTurn(e);
  let noun = SHAPES[e.shape].noun;
  let plural = SHAPES[e.shape].plural;
  let tail = '';
  if (e.shape === 'square' && r % 90 === 45) [noun, plural] = ['diamond', 'diamonds'];
  if (e.shape === 'cross' && r % 90 === 45) [noun, plural] = ['× cross', '× crosses'];
  if (e.shape === 'line') {
    const lineWord = ['vertical', 'slanting (bottom-left to top-right)', 'horizontal', 'slanting (top-left to bottom-right)'][(r / 45) % 4];
    noun = `${lineWord} line`;
    plural = `${lineWord} lines`;
  }
  if (['arrow', 'triangle'].includes(e.shape) || (['pentagon', 'star'].includes(e.shape) && r)) tail = ` pointing ${direction(r)}`;
  if (e.shape === 'arc') tail = ` bulging ${direction(r)}`;
  if (e.shape === 'semicircle') tail = ` with its round side ${direction(r)}`;
  if (e.shape === 'flag') tail = ` with its pole pointing ${direction(r)} and the flag flying ${direction(r + (e.flip ? -90 : 90))}`;
  if (e.fill === 'half') tail += `, its ${HALVES[mod(Math.round((r + (e.flip ? 90 : 270)) / 45), 8)]} half black`;
  const adj = `${SIZE_WORD[e.size]}${FILL_WORD[e.fill]}`;
  if (e.count > 1) {
    const along = (e.shape === 'line' ? ['side by side', 'in a slanting stack', 'one above another', 'in a slanting stack'] : ['in a row', 'in a slanting row', 'in a column', 'in a slanting row'])[(norm(e).rot / 45) % 4];
    return `${NUMBER[e.count]} ${adj}${plural}${tail} ${along}`;
  }
  const words = `${adj}${noun}`;
  return `${/^[aeiou]/.test(words) ? 'an' : 'a'} ${words}${tail}`;
}

export function describeCell(c) {
  if (c.missing) return 'a question mark (the missing figure)';
  if (!c.parts.length) return 'empty';
  return c.parts.map((p) => `${describeElement(p)} ${POSITION_WORDS[norm(p).pos]}`).join('; ');
}

const QUAD_WORDS = { tl: 'top-left', tr: 'top-right', bl: 'bottom-left', br: 'bottom-right' };

/** The whole figure in words, for screen readers. */
export function describeFigure(figure) {
  const cells = figure.cells || [];
  const choices = (figure.choices || []).map((c) => `${c.label}: ${describeCell(c)}`).join('. ');
  let problem = '';
  if (figure.layout === 'series') problem = `Problem figures, left to right. ${cells.map((c, i) => `${i + 1}: ${describeCell(c)}`).join('. ')}.`;
  if (figure.layout === 'analogy') problem = `First pair: ${describeCell(cells[0])}, is to ${describeCell(cells[1])}. Second pair: ${describeCell(cells[2])}, is to ${describeCell(cells[3])}.`;
  if (figure.layout === 'matrix') {
    problem = fromGrid(cells, figure.cols || 3)
      .map((row, r) => `Row ${r + 1}: ${row.map((c, k) => `${k + 1}: ${describeCell(c)}`).join('. ')}.`)
      .join(' ');
  }
  if (figure.layout === 'pattern') problem = `A square pattern in four quarters. ${QUADS.map((k, i) => `${QUAD_WORDS[k]} quarter: ${cells[i].missing ? 'missing' : describeCell(cells[i])}`).join('. ')}.`;
  if (figure.layout === 'odd') return `Figures. ${choices}.`;
  return `${problem} Answer figures. ${choices}.`;
}

/* ------------------------------ validation ------------------------------ */

const LAYOUTS = ['series', 'analogy', 'odd', 'matrix', 'pattern'];

/** Problems with one element, or [] if it is fine. */
export function elementProblems(raw) {
  const problems = [];
  const e = { ...DEFAULTS, ...raw };
  if (!SHAPES[e.shape]) return [`unknown shape "${e.shape}"`];
  if (!POSITIONS.includes(e.pos)) problems.push(`unknown place "${e.pos}"`);
  if (!SIZES[e.size]) problems.push(`unknown size "${e.size}"`);
  if (!FILLS.includes(e.fill)) problems.push(`unknown fill "${e.fill}"`);
  if (!Number.isInteger(e.count) || e.count < 1 || e.count > 5) problems.push('count must be 1 to 5');
  if (typeof e.flip !== 'boolean') problems.push('flip must be true or false');
  if (e.fill !== 'none' && !fillable(e.shape)) problems.push(`the shape "${e.shape}" cannot be filled`);
  if (e.fill === 'half' && !halfable(e.shape)) problems.push(`the shape "${e.shape}" cannot be half filled`);
  if (!problems.length && (!Number.isInteger(e.rot) || mod(e.rot, 45) !== 0 || shownTurn(e) % turnStep(e) !== 0)) problems.push(`a ${e.shape} may only turn in steps of ${turnStep(e)}°`);
  return problems;
}

/** Bounding radius and centre of an element, and points every 0.01 along its outlines, in cell units. */
function extent(el) {
  const e = norm(el);
  const [cx, cy] = POS_XY[e.pos];
  const prims = elementPrims(e).filter((p) => p.kind === 'stroke');
  const pts = prims.flatMap((p) => p.pts);
  const along = [];
  for (const p of prims) {
    const list = p.closed ? [...p.pts, p.pts[0]] : p.pts;
    for (let i = 0; i + 1 < list.length; i++) {
      const [a, b] = [list[i], list[i + 1]];
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.01));
      for (let k = 0; k <= n; k++) along.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
    }
  }
  return { cx, cy, r: Math.max(...pts.map(([x, y]) => Math.hypot(x - cx, y - cy))), pts, along };
}
const gapBetween = (a, b) => Math.min(...a.along.map(([x, y]) => Math.min(...b.along.map(([u, v]) => Math.hypot(x - u, y - v)))));

/** Problems with one cell: bad elements, parts outside the cell, parts on top of one another. */
export function cellProblems(c) {
  if (c.missing) return [];
  if (!Array.isArray(c.parts)) return ['a cell needs parts (or missing: true)'];
  const problems = c.parts.flatMap((p) => elementProblems(p));
  if (problems.length) return problems;
  const ext = c.parts.map(extent);
  for (const x of ext) if (x.pts.some(([px, py]) => px < 0.03 || px > 0.97 || py < 0.03 || py > 0.97)) problems.push('a part reaches outside its cell');
  for (let i = 0; i < c.parts.length; i++) {
    for (let j = i + 1; j < c.parts.length; j++) {
      const [a, b] = [norm(c.parts[i]), norm(c.parts[j])];
      if (a.pos === b.pos) {
        // One inside the other: the inner one clearly smaller, the outer one not shaded over it.
        const [outer, inner] = SIZE_ORDER.indexOf(a.size) > SIZE_ORDER.indexOf(b.size) ? [a, b] : [b, a];
        const ok = SIZE_ORDER.indexOf(outer.size) - SIZE_ORDER.indexOf(inner.size) >= 1 && fillable(outer.shape) && outer.fill === 'none' && inner.count === 1 && extent(inner).r < extent(outer).r * 0.75;
        if (!ok) problems.push(`two parts overlap at "${a.pos}"`);
      } else if (Math.hypot(ext[i].cx - ext[j].cx, ext[i].cy - ext[j].cy) < ext[i].r + ext[j].r + 0.06 && gapBetween(ext[i], ext[j]) < 0.06) problems.push(`parts at "${a.pos}" and "${b.pos}" overlap`);
    }
  }
  return problems;
}

/** Everything wrong with a `figures` figure, or [] if it can be drawn. */
export function figuresFigureProblems(figure) {
  const problems = [];
  if (!LAYOUTS.includes(figure.layout)) return [`layout must be one of ${LAYOUTS.join(', ')}`];
  const cells = figure.cells || [];
  const choices = figure.choices || [];
  const missing = cells.filter((c) => c.missing).length;
  if (figure.layout === 'odd') {
    if (cells.length) problems.push('an odd-one-out figure shows only its choices');
    if (choices.length < 4 || choices.length > 5) problems.push('an odd-one-out figure needs 4 or 5 figures');
  } else {
    if (missing !== 1) problems.push('exactly one cell must be missing');
    if (choices.length < 4 || choices.length > 5) problems.push('give 4 or 5 answer figures');
    if (figure.layout === 'series' && (cells.length < 3 || cells.length > 6)) problems.push('a series shows 3 to 6 cells');
    if (figure.layout === 'analogy' && cells.length !== 4) problems.push('an analogy has 4 cells (A, B, C, ?)');
    if (figure.layout === 'pattern' && cells.length !== 4) problems.push('a pattern has 4 quarters');
    if (figure.layout === 'matrix') {
      const cols = figure.cols || 3;
      if (![2, 3].includes(cols) || cells.length % cols || ![2, 3].includes(cells.length / cols)) problems.push('a matrix is 2 × 2, 2 × 3, 3 × 2 or 3 × 3');
    }
  }
  cells.forEach((c, i) => cellProblems(c).forEach((p) => problems.push(`cell ${i + 1}: ${p}`)));
  const labels = choices.map((c) => c.label);
  if (labels.some((l) => typeof l !== 'string' || !l) || new Set(labels).size !== labels.length) problems.push('answer figures need different labels');
  choices.forEach((c, i) => {
    if (c.missing) problems.push(`answer figure ${i + 1} cannot be missing`);
    else cellProblems(c).forEach((p) => problems.push(`answer figure ${c.label || i + 1}: ${p}`));
  });
  if (!problems.length) {
    const keys = choices.map(cellKey);
    if (new Set(keys).size !== keys.length) problems.push('two answer figures look the same');
  }
  return problems;
}

/* ------------------------------ question specs ------------------------------ */

export const LABELS = ['(a)', '(b)', '(c)', '(d)', '(e)'];
const asCell = (els) => ({ parts: els.map(norm) });

/** The 3 × 3 (or 2 × 2) grid of a matrix spec, row by row. */
function matrixGrid(spec) {
  if (spec.rule === 'latin') {
    const n = spec.size || 3;
    const grid = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const parts = spec.base.map((e) => ({ ...norm(e) }));
        for (const f of spec.features) {
          const k = f.byCol ? (r + (f.shift ?? 1) * c) % n : (c + (f.shift ?? 1) * r) % n;
          if (f.attr === 'turn') parts[f.el] = turn(parts[f.el], f.values[k]);
          else parts[f.el][f.attr] = f.values[k];
        }
        grid.push({ parts });
      }
    }
    return grid;
  }
  if (spec.rule === 'rows' || spec.rule === 'cols') {
    const lines = spec.first.map((els) => {
      const line = [asCell(els)];
      while (line.length < (spec.length || 3)) line.push(applyTransform(line[line.length - 1], spec.T));
      return line;
    });
    const grid = spec.rule === 'rows' ? lines : lines[0].map((_, c) => lines.map((line) => line[c]));
    return grid.flat();
  }
  if (spec.rule === 'xor' || spec.rule === 'union') {
    const op = spec.rule === 'xor' ? overlay : union;
    const lines = spec.pairs.map(([a, b]) => [asCell(a), asCell(b), op(asCell(a), asCell(b))]);
    const grid = spec.byCols ? lines[0].map((_, c) => lines.map((line) => line[c])) : lines;
    return grid.flat();
  }
  throw new Error(`unknown matrix rule ${spec.rule}`);
}

/**
 * Build a question's figure from its spec (tests/fixtures/figureSeries.js and
 * figureMatrix.js describe the kinds). Returns the figure (without caption and
 * summary), the answer figure and the label of the option that shows it.
 * Options: { answer: true }, or { edits, why } (the answer with one named
 * mistake), or { copy: i, edits?, why } (problem cell i, perhaps changed).
 */
export function buildQuestionFigure(spec) {
  let cells;
  let answer;
  let layout = spec.kind;
  const extra = {};
  if (spec.kind === 'series') {
    const all = Array.from({ length: spec.length }, (_, i) => seriesCell(spec.start, spec.rules, i));
    const ask = spec.ask ?? spec.length - 1;
    answer = all[ask];
    cells = all.map((c, i) => (i === ask ? MISSING : c));
  } else if (spec.kind === 'analogy') {
    const a = asCell(spec.a);
    const c = asCell(spec.c);
    answer = applyTransform(c, spec.T);
    cells = [a, applyTransform(a, spec.T), c, MISSING];
  } else if (spec.kind === 'matrix') {
    const grid = matrixGrid(spec);
    const ask = spec.ask ?? grid.length - 1;
    answer = grid[ask];
    cells = grid.map((c, i) => (i === ask ? MISSING : c));
    extra.cols = Math.round(Math.sqrt(grid.length));
  } else if (spec.kind === 'pattern') {
    const given = Object.fromEntries(Object.entries(spec.quads).map(([k, els]) => [k, asCell(els)]));
    const quads = buildPattern(spec.symmetry, given);
    const ask = QUADS.indexOf(spec.missing);
    answer = quads[ask];
    cells = quads.map((c, i) => (i === ask ? MISSING : c));
  } else if (spec.kind === 'odd') {
    const base = asCell(spec.base);
    const choices = spec.figures.map((f, i) => {
      let c = f.reflect ? reflectCell(base, f.reflect) : base;
      if (f.rotate) c = rotateCell(c, f.rotate);
      if (f.edits) c = applyEdits(c, f.edits);
      return { label: LABELS[i], ...compactCell(c) };
    });
    return { figure: { type: 'figures', layout, choices }, answerLabel: LABELS[spec.answer], answer: choices[spec.answer] };
  } else throw new Error(`unknown kind ${spec.kind}`);
  const choices = spec.options.map((o, i) => {
    let c = o.answer ? answer : o.copy !== undefined ? (spec.kind === 'pattern' ? buildPattern(spec.symmetry, Object.fromEntries(Object.entries(spec.quads).map(([k, els]) => [k, asCell(els)])))[o.copy] : cells[o.copy]) : answer;
    if (o.edits) c = applyEdits(c, o.edits);
    return { label: LABELS[i], ...compactCell(c) };
  });
  const answerLabel = LABELS[spec.options.findIndex((o) => o.answer)];
  return { figure: { type: 'figures', layout, ...extra, cells: cells.map(compactCell), choices }, answer, answerLabel };
}
