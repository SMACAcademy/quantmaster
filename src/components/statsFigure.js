/**
 * Statistics figures for `figure.type` 'boxplot', 'scatter' and 'normal'
 * (shapes and checks in utils/stats/statsFigures.js): box plots on a shared
 * axis, scatter plots with an optional trend line or as small labelled panels,
 * and a bell curve with shaded regions. Black on white so they print; shading
 * is a light tint with a hatch over it, so it reads without colour.
 *
 * `boxRowNodes` and `axisNodes` are shared with the box-plot builder
 * simulation (components/statsPlots.js).
 */

import { svgEl } from '../utils/dom.js';
import { formatNumber } from '../utils/format.js';
import { normalDensity } from '../utils/stats/quartiles.js';

let counter = 0;
const tidy = (x) => Number(x.toFixed(10));

function hatchDefs(id) {
  return svgEl('defs', {}, [
    svgEl('pattern', { id, width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, [
      svgEl('line', { x1: 0, y1: 0, x2: 0, y2: 6, class: 'stat-hatch-line' })
    ])
  ]);
}

/** Values from min to max in steps of `step`. */
function stepsOf(min, max, step) {
  const out = [];
  for (let k = 0; min + k * step <= max + 1e-9; k++) out.push(tidy(min + k * step));
  return out;
}

/**
 * A horizontal number axis at height y: gridlines up to `top` at every minor
 * step (darker at the labelled steps), the axis line, labels and an optional title.
 */
export function axisNodes({ axis, sx, y, top, left, right, title = axis.label }) {
  const nodes = [];
  for (const v of stepsOf(axis.min, axis.max, axis.minor || axis.step)) {
    const major = Math.abs((v - axis.min) / axis.step - Math.round((v - axis.min) / axis.step)) < 1e-9;
    nodes.push(svgEl('line', { x1: sx(v), x2: sx(v), y1: top, y2: y, class: major ? 'stat-grid stat-grid--major' : 'stat-grid' }));
  }
  nodes.push(svgEl('line', { x1: left, x2: right, y1: y, y2: y, class: 'stat-axis' }));
  for (const v of stepsOf(axis.min, axis.max, axis.step)) {
    nodes.push(svgEl('line', { x1: sx(v), x2: sx(v), y1: y, y2: y + 5, class: 'stat-axis' }));
    nodes.push(svgEl('text', { x: sx(v), y: y + 18, 'text-anchor': 'middle', class: 'stat-tick', text: formatNumber(v) }));
  }
  if (title) nodes.push(svgEl('text', { x: (left + right) / 2, y: y + 36, 'text-anchor': 'middle', class: 'stat-title', text: title }));
  return nodes;
}

/** One box plot centred on height y: whiskers with end caps, the box, the median, and outliers as rings. */
export function boxRowNodes({ sx, y, plot, half = 14, left }) {
  const nodes = [
    svgEl('line', { x1: sx(plot.min), x2: sx(plot.q1), y1: y, y2: y, class: 'stat-whisker' }),
    svgEl('line', { x1: sx(plot.q3), x2: sx(plot.max), y1: y, y2: y, class: 'stat-whisker' }),
    svgEl('line', { x1: sx(plot.min), x2: sx(plot.min), y1: y - half / 2, y2: y + half / 2, class: 'stat-whisker' }),
    svgEl('line', { x1: sx(plot.max), x2: sx(plot.max), y1: y - half / 2, y2: y + half / 2, class: 'stat-whisker' }),
    svgEl('rect', { x: sx(plot.q1), y: y - half, width: Math.max(sx(plot.q3) - sx(plot.q1), 1), height: 2 * half, class: 'stat-box' }),
    svgEl('line', { x1: sx(plot.median), x2: sx(plot.median), y1: y - half, y2: y + half, class: 'stat-median' }),
    ...(plot.outliers || []).map((v) => svgEl('circle', { cx: sx(v), cy: y, r: 4.5, class: 'stat-outlier' }))
  ];
  if (plot.label && left !== undefined) {
    nodes.push(svgEl('text', { x: left - 10, y, 'text-anchor': 'end', 'dominant-baseline': 'middle', class: 'stat-label', text: plot.label }));
  }
  return nodes;
}

export function renderBoxplot(figure) {
  const W = 420;
  const labelled = figure.plots.some((p) => p.label);
  const left = labelled ? 58 : 22;
  const right = W - 22;
  const row = 58;
  const top = 10;
  const axisY = top + figure.plots.length * row;
  const height = axisY + (figure.axis.label ? 46 : 28);
  const { min, max } = figure.axis;
  const sx = (v) => left + ((v - min) / (max - min)) * (right - left);
  const children = [
    ...axisNodes({ axis: figure.axis, sx, y: axisY, top, left, right }),
    ...figure.plots.flatMap((plot, i) => boxRowNodes({ sx, y: top + row * i + row / 2, plot, left }))
  ];
  return svgEl('svg', { viewBox: `0 0 ${W} ${height}`, class: 'chart-svg stat-svg stat-svg--box', 'aria-hidden': 'true' }, children);
}

/** The ends of the line y = a + bx inside the box [x.min, x.max] × [y.min, y.max], or null. */
function clipLine({ intercept: a, slope: b }, x, y) {
  let x0 = x.min;
  let x1 = x.max;
  if (b !== 0) {
    const xa = (y.min - a) / b;
    const xb = (y.max - a) / b;
    x0 = Math.max(x0, Math.min(xa, xb));
    x1 = Math.min(x1, Math.max(xa, xb));
  } else if (a < y.min || a > y.max) return null;
  if (x0 >= x1) return null;
  return [[x0, a + b * x0], [x1, a + b * x1]];
}

function scatterPanels(figure) {
  const cols = figure.panels.length === 3 ? 3 : 2;
  const rows = Math.ceil(figure.panels.length / cols);
  const cw = cols === 3 ? 140 : 180;
  const ch = 140;
  const gap = 16;
  const W = cols * cw + (cols - 1) * gap;
  const H = rows * (ch + 24) + (rows - 1) * 8;
  const children = figure.panels.flatMap((panel, i) => {
    const ox = (i % cols) * (cw + gap);
    const oy = Math.floor(i / cols) * (ch + 32);
    const xs = panel.points.map((p) => p[0]);
    const ys = panel.points.map((p) => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const pad = 14;
    const sx = (v) => ox + 10 + pad + ((v - x0) / (x1 - x0 || 1)) * (cw - 10 - 2 * pad);
    const sy = (v) => oy + ch - 10 - pad - ((v - y0) / (y1 - y0 || 1)) * (ch - 10 - 2 * pad);
    return [
      svgEl('rect', { x: ox + 0.5, y: oy + 0.5, width: cw - 1, height: ch - 1, rx: 4, class: 'stat-panel' }),
      svgEl('path', { d: `M ${ox + 10} ${oy + 8} V ${oy + ch - 10} H ${ox + cw - 8}`, class: 'stat-axis stat-axis--open' }),
      ...panel.points.map(([x, y]) => svgEl('circle', { cx: sx(x), cy: sy(y), r: 3.4, class: 'stat-point' })),
      svgEl('text', { x: ox + cw / 2, y: oy + ch + 18, 'text-anchor': 'middle', class: 'stat-label', text: panel.label })
    ];
  });
  return svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart-svg stat-svg stat-svg--panels', 'aria-hidden': 'true' }, children);
}

export function renderScatter(figure) {
  if (figure.panels) return scatterPanels(figure);
  const W = 380;
  const H = 300;
  const left = 54;
  const right = W - 14;
  const top = 12;
  const bottom = H - 48;
  const { x, y } = figure;
  const sx = (v) => left + ((v - x.min) / (x.max - x.min)) * (right - left);
  const sy = (v) => bottom - ((v - y.min) / (y.max - y.min)) * (bottom - top);
  const children = [];
  for (const v of stepsOf(x.min, x.max, x.step)) {
    children.push(svgEl('line', { x1: sx(v), x2: sx(v), y1: top, y2: bottom, class: 'stat-grid' }));
    children.push(svgEl('text', { x: sx(v), y: bottom + 17, 'text-anchor': 'middle', class: 'stat-tick', text: formatNumber(v) }));
  }
  for (const v of stepsOf(y.min, y.max, y.step)) {
    children.push(svgEl('line', { x1: left, x2: right, y1: sy(v), y2: sy(v), class: 'stat-grid' }));
    children.push(svgEl('text', { x: left - 7, y: sy(v), 'text-anchor': 'end', 'dominant-baseline': 'middle', class: 'stat-tick', text: formatNumber(v) }));
  }
  children.push(
    svgEl('path', { d: `M ${left} ${top} V ${bottom} H ${right}`, class: 'stat-axis stat-axis--open' }),
    svgEl('text', { x: (left + right) / 2, y: H - 10, 'text-anchor': 'middle', class: 'stat-title', text: x.label }),
    svgEl('text', { x: 14, y: (top + bottom) / 2, 'text-anchor': 'middle', transform: `rotate(-90 14 ${(top + bottom) / 2})`, class: 'stat-title', text: y.label })
  );
  const ends = figure.line ? clipLine(figure.line, x, y) : null;
  if (ends) {
    children.push(svgEl('line', { x1: sx(ends[0][0]), y1: sy(ends[0][1]), x2: sx(ends[1][0]), y2: sy(ends[1][1]), class: 'stat-trend' }));
    // The label sits in the corner the line leaves empty: bottom right for a rising line, top right for a falling one.
    if (figure.line.label) {
      children.push(svgEl('text', { x: right - 6, y: figure.line.slope >= 0 ? bottom - 8 : top + 14, 'text-anchor': 'end', class: 'stat-line-label', text: figure.line.label }));
    }
  }
  for (const [px, py] of figure.points) children.push(svgEl('circle', { cx: sx(px), cy: sy(py), r: 4, class: 'stat-point' }));
  for (const mark of figure.marks || []) {
    const mx = sx(mark.x);
    const onRight = mark.side ? mark.side === 'right' : mx < right - 60;
    children.push(
      svgEl('circle', { cx: mx, cy: sy(mark.y), r: 8, class: 'stat-ring' }),
      svgEl('text', { x: mx + (onRight ? 12 : -12), y: sy(mark.y) - 8, 'text-anchor': onRight ? 'start' : 'end', class: 'stat-label', text: mark.label })
    );
  }
  return svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart-svg stat-svg stat-svg--scatter', 'aria-hidden': 'true' }, children);
}

const zText = (z) => (z === 0 ? 'μ' : `μ ${z < 0 ? '−' : '+'} ${Math.abs(z) === 1 ? '' : formatNumber(Math.abs(z))}σ`);

/** Band labels of the 68–95–99.7 rule: z range and its percent. */
const BANDS = [
  [0, 1, '34%'],
  [1, 2, '13.5%'],
  [2, 3, '2.35%']
];

export function renderNormal(figure) {
  const W = 440;
  const left = 20;
  const right = W - 20;
  const base = 168;
  const peak = 140;
  const zmax = 3.5;
  const sx = (z) => left + ((z + zmax) / (2 * zmax)) * (right - left);
  const sy = (z) => base - (normalDensity(z) / normalDensity(0)) * peak;
  const curve = (a, b) => {
    const pts = [];
    const n = Math.max(2, Math.ceil((b - a) * 24));
    for (let i = 0; i <= n; i++) {
      const z = a + ((b - a) * i) / n;
      pts.push(`${sx(z).toFixed(1)} ${sy(z).toFixed(1)}`);
    }
    return pts;
  };
  const id = `stat-hatch-${(counter += 1)}`;
  const children = [hatchDefs(id)];
  for (const s of figure.shade || []) {
    const a = s.from === null ? -zmax : s.from;
    const b = s.to === null ? zmax : s.to;
    const d = `M ${sx(a).toFixed(1)} ${base} L ${curve(a, b).join(' L ')} L ${sx(b).toFixed(1)} ${base} Z`;
    children.push(svgEl('path', { d, class: 'stat-shade' }), svgEl('path', { d, class: 'stat-shade-hatch', fill: `url(#${id})` }));
  }
  for (let z = -3; z <= 3; z++) {
    children.push(svgEl('line', { x1: sx(z), x2: sx(z), y1: z === 0 ? sy(0) : sy(z) - 4, y2: base + 5, class: z === 0 ? 'stat-grid stat-grid--major' : 'stat-grid' }));
  }
  children.push(
    svgEl('path', { d: `M ${curve(-zmax, zmax).join(' L ')}`, class: 'stat-curve' }),
    svgEl('line', { x1: left, x2: right, y1: base, y2: base, class: 'stat-axis' })
  );
  const withValues = figure.mean !== undefined;
  for (let z = -3; z <= 3; z++) {
    if (withValues) {
      children.push(svgEl('text', { x: sx(z), y: base + 19, 'text-anchor': 'middle', class: 'stat-tick stat-tick--value', text: formatNumber(tidy(figure.mean + z * figure.sd)) }));
    }
    children.push(svgEl('text', { x: sx(z), y: base + (withValues ? 35 : 19), 'text-anchor': 'middle', class: 'stat-tick', text: zText(z) }));
  }
  if (figure.bandLabels) {
    for (const [a, b, text] of BANDS) {
      for (const sign of [-1, 1]) {
        const mid = (sign * (a + b)) / 2;
        const inside = a < 2;
        children.push(svgEl('text', { x: sx(mid), y: inside ? base - 14 : sy(mid) - 14, 'text-anchor': 'middle', class: 'stat-band', text }));
      }
    }
  }
  for (const m of figure.marks || []) {
    children.push(
      svgEl('line', { x1: sx(m.z), x2: sx(m.z), y1: 14, y2: base, class: 'stat-mark' }),
      svgEl('text', { x: sx(m.z), y: 10, 'text-anchor': 'middle', class: 'stat-label', text: m.label })
    );
  }
  const height = base + (withValues ? 44 : 28);
  return svgEl('svg', { viewBox: `0 0 ${W} ${height}`, class: 'chart-svg stat-svg stat-svg--normal', 'aria-hidden': 'true' }, children);
}
