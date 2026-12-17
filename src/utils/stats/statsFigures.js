/**
 * Checks for the three statistics figure types (drawn by
 * components/statsFigure.js), run by scripts/validate-data.js on every
 * hand-written and generated figure:
 *
 *   boxplot  one to four box plots on a shared axis:
 *            { axis: { min, max, step, minor?, label? },
 *              plots: [{ label?, min, q1, median, q3, max, outliers? }] }
 *            min and max are the whisker ends; outliers are drawn as rings beyond them.
 *   scatter  one scatter plot with optional trend line and labelled points:
 *            { x: { min, max, step, label }, y: { … }, points: [[x, y]],
 *              line?: { intercept, slope, label? }, marks?: [{ x, y, label, side? }] }
 *            or two to four small unnumbered panels labelled (a)–(d):
 *            { panels: [{ label, points }] }
 *   normal   a bell curve with whole or half standard deviations marked:
 *            { mean?, sd?, shade?: [{ from, to }], bandLabels?, marks?: [{ z, label }] }
 *            shade runs in z units; null means the curve's end (−∞ or ∞).
 */

const finite = (x) => typeof x === 'number' && Number.isFinite(x);

function axisProblems(axis, name) {
  const out = [];
  if (!axis || !finite(axis.min) || !finite(axis.max) || !(axis.min < axis.max)) {
    out.push(`${name} axis needs finite min < max`);
    return out;
  }
  if (!finite(axis.step) || axis.step <= 0) out.push(`${name} axis needs a positive step`);
  else {
    const ticks = (axis.max - axis.min) / axis.step;
    if (Math.abs(ticks - Math.round(ticks)) > 1e-9) out.push(`${name} axis step must divide max − min`);
    if (ticks > 14) out.push(`${name} axis has more than 14 labelled steps; use a bigger step`);
  }
  if (axis.minor !== undefined && (!finite(axis.minor) || axis.minor <= 0 || Math.abs(axis.step / axis.minor - Math.round(axis.step / axis.minor)) > 1e-9)) {
    out.push(`${name} axis minor step must divide the step`);
  }
  return out;
}

function boxplotProblems(figure) {
  const out = axisProblems(figure.axis, 'box plot');
  const plots = figure.plots || [];
  if (plots.length < 1 || plots.length > 4) out.push('a box plot figure needs one to four plots');
  if (plots.length > 1 && plots.some((p) => !p.label)) out.push('several box plots each need a label');
  for (const [i, p] of plots.entries()) {
    const where = `box plot ${p.label || i + 1}`;
    const five = [p.min, p.q1, p.median, p.q3, p.max];
    if (!five.every(finite)) {
      out.push(`${where} needs finite min, q1, median, q3 and max`);
      continue;
    }
    for (let k = 1; k < 5; k++) if (five[k] < five[k - 1]) out.push(`${where} must have min ≤ q1 ≤ median ≤ q3 ≤ max`);
    const outliers = p.outliers || [];
    if (!outliers.every(finite)) out.push(`${where} outliers must be numbers`);
    if (outliers.some((v) => v >= p.min && v <= p.max)) out.push(`${where} outliers must lie beyond the whiskers`);
    if (figure.axis && [...five, ...outliers].some((v) => v < figure.axis.min || v > figure.axis.max)) out.push(`${where} runs off the axis`);
  }
  return out;
}

function pointsInside(points, x, y, where) {
  if (!Array.isArray(points) || points.length < 3) return [`${where} needs at least three points`];
  if (!points.every((p) => Array.isArray(p) && p.length === 2 && p.every(finite))) return [`${where} points must be [x, y] number pairs`];
  if (x && y && points.some(([px, py]) => px < x.min || px > x.max || py < y.min || py > y.max)) return [`${where} has a point outside its axes`];
  return [];
}

function scatterProblems(figure) {
  if (figure.panels) {
    const out = [];
    if (figure.panels.length < 2 || figure.panels.length > 4) out.push('a scatter figure has two to four panels');
    for (const panel of figure.panels) {
      if (!panel.label) out.push('every scatter panel needs a label such as (a)');
      out.push(...pointsInside(panel.points, null, null, `scatter panel ${panel.label}`));
    }
    return out;
  }
  const out = [...axisProblems(figure.x, 'x'), ...axisProblems(figure.y, 'y')];
  if (!figure.x?.label || !figure.y?.label) out.push('a scatter plot needs a label on each axis');
  out.push(...pointsInside(figure.points, figure.x, figure.y, 'scatter plot'));
  if (figure.line && !(finite(figure.line.intercept) && finite(figure.line.slope))) out.push('a trend line needs a finite intercept and slope');
  for (const mark of figure.marks || []) {
    if (!finite(mark.x) || !finite(mark.y) || !mark.label) out.push('a marked point needs x, y and a label');
    if (mark.side !== undefined && !['left', 'right'].includes(mark.side)) out.push('a marked point\'s side is left or right');
  }
  return out;
}

function normalProblems(figure) {
  const out = [];
  if (figure.sd !== undefined && !(finite(figure.sd) && figure.sd > 0)) out.push('a normal curve needs a positive sd');
  if (figure.mean !== undefined && !finite(figure.mean)) out.push('a normal curve needs a finite mean');
  if ((figure.mean === undefined) !== (figure.sd === undefined)) out.push('give a normal curve both mean and sd, or neither');
  const inRange = (z) => z === null || (finite(z) && Math.abs(z) <= 3.5);
  for (const s of figure.shade || []) {
    if (!inRange(s.from) || !inRange(s.to)) out.push('shade ends must be z from −3.5 to 3.5, or null for the end of the curve');
    else if (s.from !== null && s.to !== null && !(s.from < s.to)) out.push('a shaded region needs from < to');
  }
  for (const m of figure.marks || []) if (!inRange(m.z) || m.z === null || !m.label) out.push('a mark needs a z from −3.5 to 3.5 and a label');
  return out;
}

export function statsFigureProblems(figure) {
  if (figure.type === 'boxplot') return boxplotProblems(figure);
  if (figure.type === 'scatter') return scatterProblems(figure);
  if (figure.type === 'normal') return normalProblems(figure);
  return [`unknown statistics figure type ${figure.type}`];
}
