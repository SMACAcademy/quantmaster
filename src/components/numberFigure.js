/**
 * Number matrices and missing-number figures for `figure.type === 'numberfigure'`
 * (the model and the solver are in utils/reasoning/numberFigures.js):
 *
 *   layout 'grid'      a matrix of numbers, one cell "?"
 *   layout 'circle'    a circle cut into sectors, clockwise from 12 o'clock,
 *                      with an optional number in a small inner circle
 *   layout 'triangle'  numbers at the three corners and one in the middle
 *   layout 'square'    numbers at the four corners and one in the middle
 *   layout 'row'       two or three of those figures side by side
 *
 * `numberFigureDrawing` is shared with the simulation picture
 * (reasoningPlotsNumberFigures.js), which can light up some numbers (`focus`)
 * and leave others still to be filled (`blank`).
 */

import { svgEl } from '../utils/dom.js';
import { MISSING, numberFigureProblems } from '../utils/reasoning/numberFigures.js';

const CELL = 54;
const GAP = 22;
const CAPTION = 22;

/** The text of one number at (x, y). */
function value(id, v, x, y, opts, size = 18) {
  if (opts.blank?.has(id)) return svgEl('text', { x, y, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'nf-value nf-value--blank', style: { fontSize: `${size}px` }, text: '·' });
  const missing = v === MISSING;
  const cls = `nf-value${missing ? ' nf-missing' : ''}${opts.focus?.has(id) ? ' nf-value--focus' : ''}`;
  return svgEl('text', { x, y, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: cls, style: { fontSize: `${missing ? size + 4 : size}px` }, text: String(v) });
}

function grid(figure, opts) {
  const rows = figure.grid;
  const width = rows[0].length * CELL;
  const height = rows.length * CELL;
  const nodes = [];
  rows.forEach((row, r) =>
    row.forEach((v, c) => {
      const id = `r${r}c${c}`;
      const cls = `nf-cell${v === MISSING ? ' nf-cell--missing' : ''}${opts.focus?.has(id) ? ' nf-cell--focus' : ''}`;
      nodes.push(svgEl('rect', { x: c * CELL, y: r * CELL, width: CELL, height: CELL, class: cls }));
      nodes.push(value(id, v, c * CELL + CELL / 2, r * CELL + CELL / 2, opts));
    })
  );
  nodes.push(svgEl('rect', { x: 0, y: 0, width, height, class: 'nf-outline' }));
  return { width, height, draw: (dx, dy) => [svgEl('g', { transform: `translate(${dx} ${dy})` }, nodes)] };
}

function circle(fig, prefix, opts) {
  const n = fig.sectors.length;
  const R = n > 6 ? 86 : 74;
  const pad = 6;
  const size = 2 * (R + pad);
  const c = size / 2;
  const inner = fig.centre !== undefined ? R * 0.34 : 0;
  const at = (angle, r) => [c + r * Math.cos(angle), c + r * Math.sin(angle)];
  const step = (2 * Math.PI) / n;
  const start = -Math.PI / 2;
  const nodes = [svgEl('circle', { cx: c, cy: c, r: R, class: 'nf-shape' })];
  for (let i = 0; i < n; i++) {
    const [x1, y1] = at(start + i * step, inner);
    const [x2, y2] = at(start + i * step, R);
    nodes.push(svgEl('line', { x1, y1, x2, y2, class: 'nf-line' }));
  }
  if (inner) nodes.push(svgEl('circle', { cx: c, cy: c, r: inner, class: 'nf-shape nf-inner' }));
  const ring = inner ? (inner + R) / 2 + 2 : R * 0.6;
  const font = n > 6 ? 17 : 20;
  fig.sectors.forEach((v, i) => {
    const [x, y] = at(start + (i + 0.5) * step, ring);
    nodes.push(value(`${prefix}s${i}`, v, x, y, opts, font));
  });
  if (inner) nodes.push(value(`${prefix}m`, fig.centre, c, c, opts, font));
  return { width: size, height: size, nodes };
}

function polygon(fig, shape, prefix, opts) {
  const triangle = shape === 'triangle';
  const width = triangle ? 200 : 190;
  const height = triangle ? 182 : 190;
  const corners = triangle ? [[100, 36], [170, 148], [30, 148]] : [[36, 36], [154, 36], [154, 154], [36, 154]];
  const labels = triangle ? [[100, 18], [180, 166], [20, 166]] : [[19, 19], [171, 19], [171, 171], [19, 171]];
  const middle = triangle ? [100, 112] : [95, 95];
  const nodes = [svgEl('path', { d: `M ${corners.map((p) => p.join(' ')).join(' L ')} Z`, class: 'nf-shape' })];
  fig.corners.forEach((v, i) => nodes.push(value(`${prefix}c${i}`, v, labels[i][0], labels[i][1], opts, 21)));
  nodes.push(value(`${prefix}m`, fig.centre, middle[0], middle[1], opts, 23));
  return { width, height, nodes };
}

const shapePart = (fig, shape, prefix, opts) => (shape === 'circle' ? circle(fig, prefix, opts) : polygon(fig, shape, prefix, opts));

/** Width, height and a draw(dx, dy) for the figure; null if it cannot be drawn. */
export function numberFigureDrawing(figure, opts = {}) {
  if (numberFigureProblems(figure).length) return null;
  if (figure.layout === 'grid') return grid(figure, opts);
  if (figure.layout === 'row') {
    const parts = figure.figures.map((f, i) => shapePart(f, f.shape, `f${i}.`, opts));
    const height = Math.max(...parts.map((p) => p.height)) + CAPTION;
    const width = parts.reduce((s, p) => s + p.width, 0) + GAP * (parts.length - 1);
    return {
      width,
      height,
      draw: (dx, dy) => {
        let x = dx;
        return parts.flatMap((p, i) => {
          const g = svgEl('g', { transform: `translate(${x} ${dy})` }, p.nodes);
          const caption = svgEl('text', { x: x + p.width / 2, y: dy + height - 6, 'text-anchor': 'middle', class: `nf-caption${opts.focusFigure === i ? ' nf-caption--focus' : ''}`, text: `Figure ${i + 1}` });
          x += p.width + GAP;
          return [g, caption];
        });
      }
    };
  }
  const part = shapePart(figure, figure.layout, '', opts);
  return { width: part.width, height: part.height, draw: (dx, dy) => [svgEl('g', { transform: `translate(${dx} ${dy})` }, part.nodes)] };
}

export function renderNumberFigure(figure) {
  const drawing = numberFigureDrawing(figure);
  if (!drawing) return null;
  const pad = 4;
  return svgEl(
    'svg',
    { viewBox: `0 0 ${drawing.width + 2 * pad} ${drawing.height + 2 * pad}`, class: `chart-svg nf-svg nf-svg--${figure.layout}`, 'aria-hidden': 'true' },
    drawing.draw(pad, pad)
  );
}
