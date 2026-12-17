/**
 * Picture for the matrix simulation (simulations/matrices.js), dispatched from
 * reasoningPlotsFinal.js:
 *
 *   matrixmap  a grid from −8 to 8 with the unit square (dashed) and its image
 *              under A, the parallelogram on the columns of A, each column
 *              drawn as an arrow; beside it the matrix in brackets and its
 *              determinant: { matrix: [[a, b], [c, d]], det, summary }
 *
 * A flipped image (det A < 0) is drawn in the warning colour, a flattened one
 * (det A = 0) as a thick line. Colours come from theme tokens.
 */

import { el, svgEl } from '../utils/dom.js';
import { show } from '../simulations/core.js';
import { matrixNodes } from './matrixFigure.js';

const SIZE = 280;
const R = 8;
const W = 460;

function arrow(x1, y1, x2, y2) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 1) return [];
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const hx = x2 - 9 * ux;
  const hy = y2 - 9 * uy;
  return [
    svgEl('line', { x1, y1, x2: hx, y2: hy, class: 'mxp-arrow' }),
    svgEl('path', { d: `M ${x2} ${y2} L ${hx - 4.5 * uy} ${hy + 4.5 * ux} L ${hx + 4.5 * uy} ${hy - 4.5 * ux} Z`, class: 'mxp-head' })
  ];
}

function matrixMapPlot(plot) {
  const [[a, b], [c, d]] = plot.matrix;
  const ox = 10;
  const oy = 10;
  const unit = SIZE / (2 * R);
  const sx = (x) => ox + (x + R) * unit;
  const sy = (y) => oy + (R - y) * unit;
  const nodes = [];
  for (let v = -R; v <= R; v++) {
    nodes.push(svgEl('line', { x1: sx(v), x2: sx(v), y1: sy(-R), y2: sy(R), class: 'mxp-grid' }));
    nodes.push(svgEl('line', { x1: sx(-R), x2: sx(R), y1: sy(v), y2: sy(v), class: 'mxp-grid' }));
  }
  nodes.push(svgEl('line', { x1: sx(-R), x2: sx(R), y1: sy(0), y2: sy(0), class: 'mxp-axis' }));
  nodes.push(svgEl('line', { x1: sx(0), x2: sx(0), y1: sy(-R), y2: sy(R), class: 'mxp-axis' }));
  for (const v of [-R, -4, 4, R]) {
    nodes.push(svgEl('text', { x: sx(v), y: sy(0) + 14, 'text-anchor': 'middle', class: 'mxp-tick', text: show(v) }));
    nodes.push(svgEl('text', { x: sx(0) - 5, y: sy(v) + 4, 'text-anchor': 'end', class: 'mxp-tick', text: show(v) }));
  }
  const corners = (pts) => pts.map(([x, y]) => `${sx(x)},${sy(y)}`).join(' ');
  nodes.push(svgEl('polygon', { points: corners([[0, 0], [1, 0], [1, 1], [0, 1]]), class: 'mxp-square' }));
  const shapeClass = plot.det === 0 ? 'mxp-shape mxp-shape--flat' : plot.det < 0 ? 'mxp-shape mxp-shape--flipped' : 'mxp-shape';
  nodes.push(svgEl('polygon', { points: corners([[0, 0], [a, c], [a + b, c + d], [b, d]]), class: shapeClass }));
  nodes.push(...arrow(sx(0), sy(0), sx(a), sy(c)), ...arrow(sx(0), sy(0), sx(b), sy(d)));
  const tag = (x, y, text) => {
    const len = Math.hypot(x, y) || 1;
    return svgEl('text', { x: sx(x) + (10 * x) / len, y: sy(y) - (10 * y) / len + 4, 'text-anchor': 'middle', class: 'mxp-label', text });
  };
  if (a !== 0 || c !== 0) nodes.push(tag(a, c, 'col 1'));
  if (b !== 0 || d !== 0) nodes.push(tag(b, d, 'col 2'));

  // The matrix and its determinant beside the plane.
  const right = ox + SIZE + 24;
  const m = matrixNodes({ label: 'A', rows: plot.matrix });
  nodes.push(...m.draw(right, 70));
  const lines = [`det A = ${show(plot.det)}`, `Area = ${show(Math.abs(plot.det))}`, plot.det === 0 ? 'Singular' : plot.det < 0 ? 'Flipped' : 'Same way round'];
  lines.forEach((text, i) => nodes.push(svgEl('text', { x: right, y: 70 + m.height + 30 + i * 22, class: i ? 'mxp-note' : 'mxp-label', text })));

  return el('div.sim-figure', {}, [
    svgEl('svg', { viewBox: `0 0 ${W} ${SIZE + 20}`, class: 'sim-plot mxp-svg', role: 'img', 'aria-label': plot.summary }, nodes)
  ]);
}

export const matrixPlots = { matrixmap: matrixMapPlot };
