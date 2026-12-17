/**
 * The labelled triangle for `figure.type` 'triangle' (sine-cosine-rules):
 * a triangle drawn to scale from its sides or its corners, with vertex names
 * outside the corners, side labels outside the middle of each side, angle
 * arcs with their labels inside each corner (a square for a right angle), and
 * an optional dashed circumcircle with its radius. The `ssa` mode draws the
 * ambiguous case: angle A, side AC, and side CB swung as an arc that meets the
 * base line in no, one or two points.
 *
 * Shapes and checks are in utils/triangleRules.js. Labels sit a fixed number
 * of pixels from the lines, so they stay clear at phone width; text has a
 * halo in the page colour so it reads over a line. The simulation picture
 * (components/trianglePlots.js) uses the same drawing.
 */

import { svgEl } from '../utils/dom.js';
import { figurePoints, measure, placeBySides, ssaPoints } from '../utils/triangleRules.js';

const W = 340;
const MARGIN = 40;
const MAX_H = 230;
/** Clip-path ids must be unique on the page. */
let counter = 0;

const unit = (v) => {
  const n = Math.hypot(v[0], v[1]) || 1;
  return [v[0] / n, v[1] / n];
};
const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
const fix = (x) => Number(x.toFixed(2));
/** About how wide a label is, in pixels, at the figure's font size. */
const textWidth = (text) => String(text).length * 7.4;

/** Points arranged so side `base` is at the bottom; the drawing order is kept as A, B, C. */
function arranged(figure) {
  if (figure.vertices) return figurePoints(figure);
  const [a, b, c] = figure.sides;
  const base = figure.base ?? [a, b, c].indexOf(Math.max(a, b, c));
  if (base === 2) return placeBySides(a, b, c);
  if (base === 0) {
    const [B, C, A] = placeBySides(b, c, a);
    return [A, B, C];
  }
  const [C, A, B] = placeBySides(c, a, b);
  return [A, B, C];
}

/** A map from figure units (y up) to the SVG box, fitting `extent` points or a fixed frame. */
function screen(extent, frame) {
  const xs = extent.map((p) => p[0]);
  const ys = extent.map((p) => p[1]);
  const box = frame || { xmin: Math.min(...xs), xmax: Math.max(...xs), ymin: Math.min(...ys), ymax: Math.max(...ys) };
  const spanX = Math.max(box.xmax - box.xmin, 1e-6);
  const spanY = Math.max(box.ymax - box.ymin, 1e-6);
  const scale = Math.min((W - 2 * MARGIN) / spanX, MAX_H / spanY);
  const height = spanY * scale + 2 * MARGIN;
  const offsetX = (W - spanX * scale) / 2;
  const to = (p) => [fix(offsetX + (p[0] - box.xmin) * scale), fix(height - MARGIN - (p[1] - box.ymin) * scale)];
  return { to, scale, height: fix(height) };
}

/** An arc of radius r at `at` (screen units) from direction u to direction v, the short way round. */
function arcPath(at, u, v, r) {
  const p1 = [at[0] + u[0] * r, at[1] + u[1] * r];
  const p2 = [at[0] + v[0] * r, at[1] + v[1] * r];
  const cross = u[0] * v[1] - u[1] * v[0];
  return `M ${fix(p1[0])} ${fix(p1[1])} A ${r} ${r} 0 0 ${cross > 0 ? 1 : 0} ${fix(p2[0])} ${fix(p2[1])}`;
}

const label = (x, y, text, cls, anchor = 'middle') =>
  svgEl('text', { x: fix(x), y: fix(y), 'text-anchor': anchor, 'dominant-baseline': 'middle', class: cls, text });

/** Angle mark and label at screen point P between the sides to Q and R; `degrees` decides the right-angle square. */
/** How far the ray from P along `dir` runs before it meets the line through S and T (Infinity if never). */
function rayToLine(P, dir, S, T) {
  const e = sub(T, S);
  const den = dir[0] * e[1] - dir[1] * e[0];
  if (Math.abs(den) < 1e-12) return Infinity;
  const t = ((S[0] - P[0]) * e[1] - (S[1] - P[1]) * e[0]) / den;
  return t > 0 ? t : Infinity;
}

function cornerNodes(P, Q, R, degrees, text, maxReach, opposite = null) {
  const u = unit(sub(Q, P));
  const v = unit(sub(R, P));
  const bis = unit([u[0] + v[0], u[1] + v[1]]);
  const half = (degrees * Math.PI) / 360;
  const nodes = [];
  if (Math.abs(degrees - 90) < 1e-6) {
    const s = 11;
    const a = [P[0] + u[0] * s, P[1] + u[1] * s];
    const b = [a[0] + v[0] * s, a[1] + v[1] * s];
    const c = [P[0] + v[0] * s, P[1] + v[1] * s];
    nodes.push(svgEl('path', { d: `M ${fix(a[0])} ${fix(a[1])} L ${fix(b[0])} ${fix(b[1])} L ${fix(c[0])} ${fix(c[1])}`, class: 'tri-mark' }));
  }
  if (!text) return nodes;
  // Far enough along the bisector to clear both sides, but not so far that a wide, flat corner pushes it onto the opposite side.
  let reach = Math.min(Math.max(28, (textWidth(text) / 2 + 5) / Math.sin(Math.max(half, 0.08))), maxReach);
  if (opposite) {
    const room = rayToLine(P, bis, opposite[0], opposite[1]);
    const halfExtent = 7 * Math.abs(bis[1]) + (textWidth(text) / 2) * Math.abs(bis[0]) + 3;
    reach = Math.max(17, Math.min(reach, room - halfExtent));
  }
  if (Math.abs(degrees - 90) >= 1e-6) nodes.push(svgEl('path', { d: arcPath(P, u, v, Math.max(8, Math.min(18, reach - 11))), class: 'tri-mark' }));
  nodes.push(label(P[0] + bis[0] * reach, P[1] + bis[1] * reach, text, 'tri-label tri-label--angle'));
  return nodes;
}

/** A side label just outside the middle of side PQ, away from the third corner O. */
function sideNode(P, Q, O, text) {
  const mid = [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2];
  const d = unit(sub(Q, P));
  let n = [-d[1], d[0]];
  if ((O[0] - mid[0]) * n[0] + (O[1] - mid[1]) * n[1] > 0) n = [-n[0], -n[1]];
  const anchor = n[0] > 0.35 ? 'start' : n[0] < -0.35 ? 'end' : 'middle';
  const gap = 9 + 4 * Math.abs(n[1]);
  return label(mid[0] + n[0] * gap, mid[1] + n[1] * gap, text, 'tri-label tri-label--side', anchor);
}

function vertexNode(P, Q, R, name) {
  const u = unit(sub(Q, P));
  const v = unit(sub(R, P));
  const out = unit([-(u[0] + v[0]), -(u[1] + v[1])]);
  return label(P[0] + out[0] * 15, P[1] + out[1] * 15, name, 'tri-label tri-label--vertex');
}

/** Everything the triangle drawing needs, for a figure or for the simulation (points in figure units, y up). */
export function triangleSvgParts(points, { names = ['A', 'B', 'C'], sideLabels = [], angleLabels = [], circumcircle = null, frame = null }) {
  const m = measure(points);
  const extent = [...points];
  if (circumcircle && m.centre && !frame) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) extent.push([m.centre[0] + dx * m.R, m.centre[1] + dy * m.R]);
  }
  const { to, scale, height } = screen(extent, frame);
  const S = points.map(to);
  const children = [];
  const clipId = `tri-clip-${(counter += 1)}`;
  if (circumcircle && m.centre && Number.isFinite(m.R)) {
    const O = to(m.centre);
    const r = fix(m.R * scale);
    // The radius goes to the middle of the widest arc between corners, clear of the triangle's sides.
    const bearings = S.map((P) => Math.atan2(P[1] - O[1], P[0] - O[0])).sort((x, y) => x - y);
    let gapMid = 0;
    let gap = -1;
    bearings.forEach((t, i) => {
      const next = i === 2 ? bearings[0] + 2 * Math.PI : bearings[i + 1];
      if (next - t > gap) {
        gap = next - t;
        // A quarter of the way into the gap: the middle would run down the perpendicular bisector of a side, through its label.
        gapMid = t + (next - t) * 0.3;
      }
    });
    const end = [fix(O[0] + r * Math.cos(gapMid)), fix(O[1] + r * Math.sin(gapMid))];
    const circle = [
      svgEl('circle', { cx: O[0], cy: O[1], r, class: 'tri-circum' }),
      svgEl('line', { x1: O[0], y1: O[1], x2: end[0], y2: end[1], class: 'tri-radius' }),
      svgEl('circle', { cx: O[0], cy: O[1], r: 2.5, class: 'tri-dot' })
    ];
    if (frame) {
      children.push(svgEl('defs', {}, [svgEl('clipPath', { id: clipId }, [svgEl('rect', { x: 0, y: 0, width: W, height })])]));
      children.push(svgEl('g', { 'clip-path': `url(#${clipId})` }, circle));
    } else children.push(...circle);
    const inView = O[0] > 8 && O[0] < W - 8 && O[1] > 8 && O[1] < height - 8;
    if (inView) {
      children.push(label(O[0] + 9, O[1] - 9, 'O', 'tri-label tri-label--vertex', 'start'));
      if (circumcircle.label) {
        // Beside the middle of the radius.
        const mid = [O[0] + 0.7 * (end[0] - O[0]), O[1] + 0.7 * (end[1] - O[1])];
        const n = [-Math.sin(gapMid), Math.cos(gapMid)];
        children.push(label(mid[0] + n[0] * 11, mid[1] + n[1] * 11, circumcircle.label, 'tri-label tri-label--side'));
      }
    }
  }
  children.push(svgEl('path', { d: `M ${S[0][0]} ${S[0][1]} L ${S[1][0]} ${S[1][1]} L ${S[2][0]} ${S[2][1]} Z`, class: 'tri-shape' }));
  const sidesPx = [Math.hypot(...sub(S[1], S[2])), Math.hypot(...sub(S[2], S[0])), Math.hypot(...sub(S[0], S[1]))];
  for (let i = 0; i < 3; i++) {
    const P = S[i];
    const Q = S[(i + 1) % 3];
    const R = S[(i + 2) % 3];
    // The two sides at corner i are the ones opposite the other two corners.
    const reach = 0.48 * Math.min(sidesPx[(i + 1) % 3], sidesPx[(i + 2) % 3]);
    children.push(...cornerNodes(P, Q, R, m.angles[i], angleLabels[i], reach, [Q, R]));
    if (sideLabels[i]) children.push(sideNode(Q, R, P, sideLabels[i]));
  }
  for (let i = 0; i < 3; i++) {
    children.push(svgEl('circle', { cx: S[i][0], cy: S[i][1], r: 3, class: 'tri-dot' }));
    children.push(vertexNode(S[i], S[(i + 1) % 3], S[(i + 2) % 3], names[i]));
  }
  return { children, height, measures: m };
}

/** The ambiguous case: angle A, side AC, and CB swung to meet the base line. */
function ssaParts(spec) {
  const { angle, adjacent, opposite, labels = {}, names = {} } = spec;
  const { A, C, Bs } = ssaPoints(spec);
  const h = C[1];
  const arcPts = [];
  const [from, to] =
    h <= opposite + 1e-9
      ? [Math.PI + Math.asin(Math.min(1, h / opposite)) - 0.22, 2 * Math.PI - Math.asin(Math.min(1, h / opposite)) + 0.22]
      : [(230 * Math.PI) / 180, (310 * Math.PI) / 180];
  for (let k = 0; k <= 48; k++) {
    const t = from + ((to - from) * k) / 48;
    arcPts.push([C[0] + opposite * Math.cos(t), C[1] + opposite * Math.sin(t)]);
  }
  const reachX = Math.max(C[0], ...Bs.map((b) => b[0]), ...arcPts.map((p) => p[0])) + 0.12 * adjacent;
  // An obtuse angle at A puts C behind A: the base line then runs back under C.
  const reachLeft = Math.min(0, C[0] - 0.12 * adjacent);
  const extent = [A, C, [reachX, 0], [reachLeft, 0], ...arcPts, ...Bs];
  const { to: toS, height } = screen(extent, null);
  const SA = toS(A);
  const SC = toS(C);
  const foot = toS([C[0], 0]);
  const children = [
    svgEl('line', { x1: SA[0], y1: SA[1], x2: toS([reachX, 0])[0], y2: SA[1], class: 'tri-line' }),
    reachLeft < 0 ? svgEl('line', { x1: toS([reachLeft, 0])[0], y1: SA[1], x2: SA[0], y2: SA[1], class: 'tri-height' }) : null,
    svgEl('path', { d: `M ${arcPts.map((p) => toS(p).join(' ')).join(' L ')}`, class: 'tri-swing' }),
    svgEl('line', { x1: SC[0], y1: SC[1], x2: foot[0], y2: foot[1], class: 'tri-height' }),
    svgEl('line', { x1: SA[0], y1: SA[1], x2: SC[0], y2: SC[1], class: 'tri-line' })
  ];
  // Right of the height when side a lands on the base; left of it (clear of the arc) when it does not.
  const touches = Bs.length === 1 && Math.abs(Bs[0][0] - C[0]) < 1e-9;
  if (labels.height && !touches) children.push(label(foot[0] + (Bs.length ? 5 : -5), Bs.length ? (SC[1] + 3 * foot[1]) / 4 : (2 * SC[1] + foot[1]) / 3, labels.height, 'tri-label tri-label--note', Bs.length ? 'start' : 'end'));
  if (!Bs.length && labels.opposite) {
    const low = toS([C[0], C[1] - opposite]);
    children.push(label(low[0] + 8, low[1] + 10, labels.opposite, 'tri-label tri-label--side', 'start'));
  }
  const SBs = Bs.map(toS);
  SBs.forEach((B, k) => {
    children.push(svgEl('line', { x1: SC[0], y1: SC[1], x2: B[0], y2: B[1], class: k === 1 ? 'tri-line tri-line--second' : 'tri-line' }));
    if (labels.opposite) children.push(sideNode(SC, B, k === 0 && SBs.length === 2 ? SBs[1] : SA, labels.opposite));
  });
  if (labels.adjacent) children.push(sideNode(SA, SC, SBs.length ? SBs[SBs.length - 1] : toS([reachX, 0]), labels.adjacent));
  const baseDir = toS([1, 0]);
  const reach = 0.45 * Math.hypot(...sub(SC, SA));
  children.push(...cornerNodes(SA, [SA[0] + (baseDir[0] - SA[0]), SA[1]], SC, angle, labels.angle, reach));
  const right = Bs.length === 1 && Math.abs(Bs[0][0] - C[0]) < 1e-9;
  if (right) children.push(...cornerNodes(SBs[0], SC, SA, 90, '', 20));
  const bNames = Bs.length === 2 ? [names.B1 || 'B₁', names.B2 || 'B₂'] : [names.B || 'B'];
  for (const [P, name, place] of [
    [SA, names.A || 'A', [-14, 2]],
    [SC, names.C || 'C', [0, -15]],
    ...SBs.map((B, k) => [B, bNames[k], [0, 16]])
  ]) {
    children.push(svgEl('circle', { cx: P[0], cy: P[1], r: 3, class: 'tri-dot' }));
    children.push(label(P[0] + place[0], P[1] + place[1], name, 'tri-label tri-label--vertex'));
  }
  return { children, height };
}

/** The figure: an SVG sized to the triangle, at most 340 wide. */
export function renderTriangle(figure) {
  const { children, height } = figure.ssa ? ssaParts(figure.ssa) : triangleSvgParts(arranged(figure), figure);
  return svgEl('svg', { viewBox: `0 0 ${W} ${height}`, class: 'chart-svg tri-svg', 'aria-hidden': 'true' }, children);
}

