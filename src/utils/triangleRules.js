/**
 * The sine and cosine rules, worked out by placing the triangle on axes
 * (sine-cosine-rules topic). DOM-free; shared by the labelled-triangle figure
 * (components/triangleFigure.js), its checks (validate-data.js), the
 * simulation (simulations/sineCosineRules.js) and the generators
 * (generators/templates/sineCosineRules.js).
 *
 * Conventions: side a is opposite vertex A (a = BC), b = CA, c = AB; angles
 * in degrees. A triangle given by its sides is placed with A at the origin,
 * B on the positive x-axis and C above it, so lengths, angles and areas can be
 * read back from coordinates instead of from the rules being taught.
 *
 * Figure shapes (type 'triangle'):
 *   { sides: [a, b, c] }                   drawn to scale, longest side at the bottom
 *   { vertices: [[x, y], [x, y], [x, y]] }  drawn where the points are (y up)
 *   plus names?: ['A', 'B', 'C'], sideLabels?: [a, b, c], angleLabels?: [A, B, C],
 *   base?: 0 | 1 | 2 (the side to draw at the bottom), circumcircle?: { label? },
 *   frame?: { xmin, xmax, ymin, ymax } (vertices only: a fixed window)
 *   { ssa: { angle, adjacent, opposite, labels?: { angle, adjacent, opposite } } }
 *     the ambiguous case: angle A, the side next to it (AC) and the side
 *     opposite it (CB) swung as an arc to meet the base line in 0, 1 or 2 points.
 * A label that reads as a number ("7", "8√2 cm", "60°") must be the true value.
 */

import { surdValue } from './trigExtras.js';

export const RAD = Math.PI / 180;
const EPS = 1e-9;

export const sinDeg = (d) => Math.sin(d * RAD);
export const cosDeg = (d) => Math.cos(d * RAD);
const tidy = (x) => (Math.abs(x - Math.round(x)) < 1e-9 ? Math.round(x) : x);

export const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);

/** The angle at vertex p between the rays to q and r, in degrees (from atan2, not the cosine rule). */
export function angleAt(p, q, r) {
  const u = [q[0] - p[0], q[1] - p[1]];
  const v = [r[0] - p[0], r[1] - p[1]];
  return Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])) / RAD;
}

/** Shoelace area of a triangle. */
export const shoelace = (p, q, r) => Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1])) / 2;

/** Is there a (non-flat) triangle with these sides? */
export const isTriangle = (a, b, c) => [a, b, c].every((s) => Number.isFinite(s) && s > 0) && a + b > c + EPS && b + c > a + EPS && c + a > b + EPS;

/** A at (0, 0), B at (c, 0), C above AB, from the three sides. */
export function placeBySides(a, b, c) {
  const x = (b * b + c * c - a * a) / (2 * c);
  const y = Math.sqrt(Math.max(0, b * b - x * x));
  return [[0, 0], [c, 0], [x, y]];
}

/** Two sides and the angle between them: A at the origin, AB along the x-axis. */
export function placeBySAS(b, c, angleA) {
  return [[0, 0], [c, 0], [b * cosDeg(angleA), b * sinDeg(angleA)]];
}

/** Two angles and the side between them (c = AB): the rays from A and from B meet at C. */
export function placeByASA(angleA, angleB, c) {
  const tA = Math.tan(angleA * RAD);
  const tB = Math.tan(angleB * RAD);
  // y = x tan A from A, y = (c − x) tan B from B; a right angle at A or B is a vertical ray.
  let x;
  if (Math.abs(angleA - 90) < EPS) x = 0;
  else if (Math.abs(angleB - 90) < EPS) x = c;
  else x = (c * tB) / (tA + tB);
  const y = Math.abs(angleA - 90) < EPS ? c * Math.tan(angleB * RAD) : x * tA;
  return [[0, 0], [c, 0], [x, y]];
}

/** Sides [a, b, c], angles [A, B, C] (degrees, by atan2), area (shoelace) and circumradius (from the circumcentre) of three points. */
export function measure(points) {
  const [P, Q, R] = points;
  const sides = [dist(Q, R), dist(R, P), dist(P, Q)];
  const angles = [angleAt(P, Q, R), angleAt(Q, R, P), angleAt(R, P, Q)];
  const area = shoelace(P, Q, R);
  const centre = circumcentre(P, Q, R);
  return { sides, angles, area, centre, R: centre ? dist(centre, P) : Infinity };
}

/** The point equidistant from three points (null when they are in a line). */
export function circumcentre(P, Q, R) {
  const d = 2 * (P[0] * (Q[1] - R[1]) + Q[0] * (R[1] - P[1]) + R[0] * (P[1] - Q[1]));
  if (Math.abs(d) < EPS) return null;
  const s = (p) => p[0] * p[0] + p[1] * p[1];
  return [
    (s(P) * (Q[1] - R[1]) + s(Q) * (R[1] - P[1]) + s(R) * (P[1] - Q[1])) / d,
    (s(P) * (R[0] - Q[0]) + s(Q) * (P[0] - R[0]) + s(R) * (Q[0] - P[0])) / d
  ];
}

/* ------------------------------- the rules ------------------------------- */

/** Cosine rule for a side: the side opposite `angle`, between sides p and q. */
export const cosineSide = (p, q, angle) => Math.sqrt(p * p + q * q - 2 * p * q * cosDeg(angle));
/** Cosine rule for an angle: the angle opposite side `opp`, between sides p and q (degrees). */
export const cosineAngle = (opp, p, q) => Math.acos(Math.max(-1, Math.min(1, (p * p + q * q - opp * opp) / (2 * p * q)))) / RAD;
/** Heron's formula. */
export function heron(a, b, c) {
  const s = (a + b + c) / 2;
  return Math.sqrt(Math.max(0, s * (s - a) * (s - b) * (s - c)));
}

/**
 * The ambiguous case: angle A, the side b next to it and the side a opposite it.
 * Returns { count: 0 | 1 | 2, right: boolean (one triangle, right-angled at B),
 * cs: the possible lengths of the third side c }. Decided by comparing a with
 * b sin A and with b, the rule as taught.
 */
export function ssaCase(angleA, b, a) {
  const h = b * sinDeg(angleA);
  const root = Math.sqrt(Math.max(0, a * a - h * h));
  const foot = b * cosDeg(angleA);
  if (angleA >= 90 - EPS) {
    return a > b + EPS ? { count: 1, right: false, cs: [foot + root] } : { count: 0, right: false, cs: [] };
  }
  if (a < h - EPS) return { count: 0, right: false, cs: [] };
  if (Math.abs(a - h) <= EPS) return { count: 1, right: true, cs: [foot] };
  if (a < b - EPS) return { count: 2, right: false, cs: [foot - root, foot + root] };
  return { count: 1, right: false, cs: [foot + root] };
}

/* ------------------------------ exact surds ------------------------------ */

const gcd = (x, y) => {
  let [p, q] = [Math.abs(x), Math.abs(y)];
  while (q) [p, q] = [q, p % q];
  return p || 1;
};

/** √n as [outside, inside] with inside square-free: 12 → [2, 3]. */
export function simplifyRoot(n) {
  let out = 1;
  let inside = n;
  for (let k = 2; k * k <= inside; k++) {
    while (inside % (k * k) === 0) {
      inside /= k * k;
      out *= k;
    }
  }
  return [out, inside];
}

/** (p/q)√r in lowest terms as the questions write it: "8√2", "7√3/3", "√129", "5/2", "20". */
export function surdText(p, q = 1, r = 1) {
  const [o, inside] = simplifyRoot(r);
  let top = p * o;
  let bottom = q;
  const g = gcd(top, bottom);
  top /= g;
  bottom /= g;
  if (bottom < 0) {
    top = -top;
    bottom = -bottom;
  }
  const sign = top < 0 ? '−' : '';
  const t = Math.abs(top);
  const head = inside === 1 ? String(t) : `${t === 1 ? '' : t}√${inside}`;
  return `${sign}${head}${bottom === 1 ? '' : `/${bottom}`}`;
}

/** √(n) written simply: 49 → "7", 76 → "2√19". */
export const rootText = (n) => surdText(1, 1, n);

/** The standard angles' sines as √x/2: sin θ = √SIN_SQ4[θ] / 2 (so 4 sin²θ is a whole number). */
export const SIN_SQ4 = { 30: 1, 45: 2, 60: 3, 90: 4, 120: 3, 135: 2, 150: 1 };
/** 2 cos θ, where it is whole or √2: cos 45° = √2/2 is stored as null. */
export const COS2 = { 30: null, 45: null, 60: 1, 90: 0, 120: -1, 135: null, 150: null };

/* --------------------------- the figure's checks --------------------------- */

/** A label's numeric value ("8√2 cm" → 11.31…, "60°" → 60), or null when it is not a number. */
export function labelValue(text) {
  if (typeof text !== 'string') return null;
  const stripped = text.replace(/\s*(cm|mm|km|m|units?|°)\s*$/u, '').trim();
  if (!stripped || /[a-zA-Z?θ]/.test(stripped)) return null;
  const value = surdValue(stripped);
  return Number.isFinite(value) ? value : null;
}

/** The three corners of a side- or vertex-given figure (null for the ssa mode or a bad figure). */
export function figurePoints(figure) {
  if (Array.isArray(figure.vertices)) return figure.vertices.map((p) => [p[0], p[1]]);
  if (Array.isArray(figure.sides)) {
    const [a, b, c] = figure.sides;
    return isTriangle(a, b, c) ? placeBySides(a, b, c) : null;
  }
  return null;
}

/** The ambiguous-case picture: A, C and the base-line points B₁, B₂ where the swung side lands. */
export function ssaPoints({ angle, adjacent, opposite }) {
  const C = [adjacent * cosDeg(angle), adjacent * sinDeg(angle)];
  const { count, cs } = ssaCase(angle, adjacent, opposite);
  return { A: [0, 0], C, Bs: cs.slice(0, count).map((x) => [tidy(x), 0]) };
}

/** Problems with a 'triangle' figure, for validate-data.js. Empty when it is fine. */
export function triangleFigureProblems(figure) {
  const out = [];
  const finite = (x) => typeof x === 'number' && Number.isFinite(x);
  if (figure.ssa) {
    const { angle, adjacent, opposite, labels = {} } = figure.ssa;
    if (!finite(angle) || angle <= 0 || angle >= 180) out.push('ssa angle must be between 0° and 180°');
    if (!finite(adjacent) || adjacent <= 0 || !finite(opposite) || opposite <= 0) out.push('ssa sides must be positive numbers');
    if (out.length) return out;
    const checks = [
      ['angle', angle],
      ['adjacent', adjacent],
      ['opposite', opposite]
    ];
    for (const [key, truth] of checks) {
      const v = labelValue(labels[key]);
      if (v !== null && Math.abs(v - truth) > 1e-6 * Math.max(1, truth)) out.push(`ssa ${key} label "${labels[key]}" is not ${truth}`);
    }
    return out;
  }
  if (Array.isArray(figure.vertices)) {
    if (figure.vertices.length !== 3 || !figure.vertices.every((p) => Array.isArray(p) && finite(p[0]) && finite(p[1]))) {
      out.push('vertices must be three [x, y] pairs');
      return out;
    }
  } else if (Array.isArray(figure.sides)) {
    if (figure.sides.length !== 3 || !figure.sides.every(finite)) {
      out.push('sides must be three numbers [a, b, c]');
      return out;
    }
  } else {
    out.push('a triangle figure needs sides, vertices or ssa');
    return out;
  }
  const points = figurePoints(figure);
  if (!points || shoelace(...points) < 1e-6) {
    out.push('the sides do not make a triangle (each side must be shorter than the other two together)');
    return out;
  }
  const { sides, angles } = measure(points);
  for (const [key, list, truth] of [
    ['sideLabels', figure.sideLabels, sides],
    ['angleLabels', figure.angleLabels, angles]
  ]) {
    if (list === undefined) continue;
    if (!Array.isArray(list) || list.length !== 3) {
      out.push(`${key} must list three labels (use "" for none)`);
      continue;
    }
    list.forEach((text, i) => {
      if (text !== null && typeof text !== 'string') out.push(`${key}[${i}] must be text`);
      const v = labelValue(text);
      if (v !== null && Math.abs(v - truth[i]) > 1e-6 * Math.max(1, truth[i])) out.push(`${key}[${i}] "${text}" does not match the drawing (${truth[i].toFixed(4)})`);
    });
  }
  if (figure.names && (!Array.isArray(figure.names) || figure.names.length !== 3)) out.push('names must list three vertex names');
  if (figure.base !== undefined && ![0, 1, 2].includes(figure.base)) out.push('base must be 0, 1 or 2');
  if (figure.frame) {
    const f = figure.frame;
    if (![f.xmin, f.xmax, f.ymin, f.ymax].every(finite) || f.xmin >= f.xmax || f.ymin >= f.ymax) out.push('frame needs xmin < xmax and ymin < ymax');
  }
  return out;
}
