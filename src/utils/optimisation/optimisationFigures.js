/**
 * Checks for the two maxima-minima figure types (drawn by
 * components/optimisationFigure.js), run by scripts/validate-data.js on every
 * hand-written and generated figure:
 *
 *   feasible  { x: { max, step, label? }, y: { max, step, label? },
 *               constraints: [{ a, b, op: '<=' | '>=', c, label? }],   one to five; x, y ≥ 0 are implied
 *               objective?: { p, q, value, label? },   a dashed line p·x + q·y = value
 *               highlight?: [x, y],                     a corner to ring
 *               points?: [[x, y]] }                     whole-number points to dot
 *             The region must be non-empty and every corner inside the frame.
 *   parabola  { a, b, c, x: { min, max, step }, y: { min, max, step },
 *               range?: [lo, hi], vertex?: false, marks?: [{ x, label, side? }], label? }
 */

import { cornerPoints, feasible } from './lp.js';

const finite = (v) => typeof v === 'number' && Number.isFinite(v);

function axisProblems(axis, name, needMin) {
  const out = [];
  const min = needMin ? axis?.min : 0;
  if (!axis || !finite(min) || !finite(axis.max) || !(min < axis.max)) return [`${name} axis needs finite ${needMin ? 'min < max' : 'max > 0'}`];
  if (!finite(axis.step) || axis.step <= 0) out.push(`${name} axis needs a positive step`);
  else {
    const n = (axis.max - min) / axis.step;
    if (Math.abs(n - Math.round(n)) > 1e-9) out.push(`${name} axis step must divide its length`);
    if (n > 14) out.push(`${name} axis has more than 14 steps; use a bigger step`);
  }
  return out;
}

function feasibleProblems(figure) {
  const out = [...axisProblems(figure.x, 'x', false), ...axisProblems(figure.y, 'y', false)];
  const cons = figure.constraints || [];
  if (cons.length < 1 || cons.length > 5) out.push('a feasible figure needs one to five constraints');
  for (const [i, c] of cons.entries()) {
    if (![c.a, c.b, c.c].every(finite) || (c.a === 0 && c.b === 0)) out.push(`constraint ${i + 1} needs numbers a, b, c with a or b non-zero`);
    if (c.op !== '<=' && c.op !== '>=') out.push(`constraint ${i + 1} op must be <= or >=`);
  }
  if (out.length) return out;
  const corners = cornerPoints(cons);
  if (!corners.length) return ['the feasible region is empty'];
  for (const [px, py] of corners) {
    if (px > figure.x.max + 1e-9 || py > figure.y.max + 1e-9) out.push(`corner (${px}, ${py}) is outside the frame`);
  }
  if (figure.highlight && !corners.some(([px, py]) => Math.abs(px - figure.highlight[0]) < 1e-9 && Math.abs(py - figure.highlight[1]) < 1e-9)) {
    out.push('highlight must be a corner of the region');
  }
  if (figure.objective) {
    const { p, q, value } = figure.objective;
    if (![p, q, value].every(finite) || (p === 0 && q === 0)) out.push('objective needs finite p, q and value, not both p and q zero');
  }
  for (const pt of figure.points || []) if (!feasible(cons, pt)) out.push(`point (${pt}) is outside the region`);
  return out;
}

function parabolaProblems(figure) {
  const out = [...axisProblems(figure.x, 'x', true), ...axisProblems(figure.y, 'y', true)];
  if (![figure.a, figure.b, figure.c].every(finite) || figure.a === 0) out.push('a parabola needs finite a (non-zero), b and c');
  if (out.length) return out;
  if (figure.range) {
    const [lo, hi] = figure.range;
    if (!finite(lo) || !finite(hi) || !(lo < hi) || lo < figure.x.min || hi > figure.x.max) out.push('range must be [lo, hi] inside the x axis');
  }
  for (const m of figure.marks || []) {
    if (!finite(m.x) || m.x < figure.x.min || m.x > figure.x.max || !m.label) out.push('each mark needs an x on the axis and a label');
  }
  const f = (v) => figure.a * v * v + figure.b * v + figure.c;
  const xs = [...(figure.range || []), ...(figure.marks || []).map((m) => m.x)];
  const vx = -figure.b / (2 * figure.a);
  if (figure.vertex !== false && vx >= figure.x.min && vx <= figure.x.max) xs.push(vx);
  for (const v of xs) if (f(v) < figure.y.min - 1e-9 || f(v) > figure.y.max + 1e-9) out.push(`the curve at x = ${v} is off the y axis`);
  return out;
}

export function optimisationFigureProblems(figure) {
  if (figure.type === 'feasible') return feasibleProblems(figure);
  if (figure.type === 'parabola') return parabolaProblems(figure);
  return [`not a maxima-minima figure: ${figure.type}`];
}
