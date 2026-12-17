/**
 * Counting figures and embedded figures, for `figure.type === 'linefigure'`
 * (geometry in utils/reasoning/lineFigures.js). Black lines on white, so they
 * print, as in the exam papers.
 *
 *   layout 'count'     one line figure, its corners optionally labelled
 *                      (`labels`: { A: [x, y], ... })
 *   layout 'embedded'  the given figure (X) above four answer figures (a) to
 *                      (d), all drawn to one scale, so sizes can be compared
 *
 * Coordinates are grid units with y pointing down.
 */

import { svgEl } from '../utils/dom.js';
import { extent, lineFigureProblems } from '../utils/reasoning/lineFigures.js';

const CELL = 92;
const CELL_PAD = 9;
const GAP = 14;
const LABEL = 22;

function bounds(lines) {
  const xs = lines.flatMap((l) => [l[0], l[2]]);
  const ys = lines.flatMap((l) => [l[1], l[3]]);
  return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) };
}

/** The figure's lines as one path, mapped to the screen by `at`. */
export function linePath(lines, at, cls = 'lf-line') {
  const d = lines
    .map(([x1, y1, x2, y2]) => {
      const [a, b] = at(x1, y1);
      const [c, e] = at(x2, y2);
      return `M ${a.toFixed(1)} ${b.toFixed(1)} L ${c.toFixed(1)} ${e.toFixed(1)}`;
    })
    .join(' ');
  return svgEl('path', { d, class: cls });
}

/** Fit lines into a box `w` × `h` pixels at (x0, y0), no more than `maxScale` pixels a unit, centred. */
export function fit(lines, x0, y0, w, h, maxScale = 40) {
  const b = bounds(lines);
  const s = Math.min(w / Math.max(b.maxX - b.minX, 1e-9), h / Math.max(b.maxY - b.minY, 1e-9), maxScale);
  const ox = x0 + (w - (b.maxX - b.minX) * s) / 2 - b.minX * s;
  const oy = y0 + (h - (b.maxY - b.minY) * s) / 2 - b.minY * s;
  return { s, at: (x, y) => [ox + x * s, oy + y * s] };
}

const D = Math.SQRT1_2;
const COMPASS = { n: [0, -1], ne: [D, -D], e: [1, 0], se: [D, D], s: [0, 1], sw: [-D, D], w: [-1, 0], nw: [-D, -D] };

/** Corner letters, each pushed out from the figure's middle, or to the side `dir` (a compass point) given as a third value. */
export function labelNodes(labels, lines, at) {
  if (!labels) return [];
  const b = bounds(lines);
  const [cx, cy] = at((b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2);
  return Object.entries(labels).map(([name, [x, y, dir]]) => {
    const [px, py] = at(x, y);
    let dx = px - cx;
    let dy = py - cy;
    const len = Math.hypot(dx, dy);
    if (dir) [dx, dy] = COMPASS[dir];
    else if (len < 1) [dx, dy] = COMPASS.ne;
    else [dx, dy] = [dx / len, dy / len];
    return svgEl('text', { x: px + dx * 13, y: py + dy * 13, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'lf-point-label', text: name });
  });
}

function countLayout(figure) {
  const pad = 24;
  // The box hugs the figure: up to 252 × 220 pixels of drawing, at most 48 a unit.
  const b = bounds(figure.lines);
  const s = Math.min(252 / Math.max(b.maxX - b.minX, 1e-9), 220 / Math.max(b.maxY - b.minY, 1e-9), 48);
  const W = Math.max((b.maxX - b.minX) * s, 120) + 2 * pad;
  const H = (b.maxY - b.minY) * s + 2 * pad;
  const { at } = fit(figure.lines, pad, pad, W - 2 * pad, H - 2 * pad, 48);
  return {
    width: W,
    height: H,
    nodes: [linePath(figure.lines, at), ...labelNodes(figure.labels, figure.lines, at)]
  };
}

function embeddedLayout(figure) {
  const cells = [figure.target, ...figure.choices];
  // One scale for every figure: no resizing is allowed, so sizes must compare truly.
  const span = Math.max(...cells.map((c) => Math.max(...extent(c.lines))));
  const s = (CELL - 2 * CELL_PAD) / span;
  const width = 4 * CELL + 3 * GAP + 8;
  const nodes = [];
  const drawCell = (lines, x, y, label, cls) => {
    const b = bounds(lines);
    const ox = x + (CELL - (b.maxX - b.minX) * s) / 2 - b.minX * s;
    const oy = y + (CELL - (b.maxY - b.minY) * s) / 2 - b.minY * s;
    nodes.push(svgEl('rect', { x, y, width: CELL, height: CELL, rx: 4, class: 'lf-frame' }));
    nodes.push(linePath(lines, (px, py) => [ox + px * s, oy + py * s]));
    nodes.push(svgEl('text', { x: x + CELL / 2, y: y + CELL + 16, 'text-anchor': 'middle', class: cls, text: label }));
  };
  drawCell(figure.target.lines, (width - CELL) / 2, 4, '(X)', 'lf-label');
  const y = 4 + CELL + LABEL + 12;
  nodes.push(svgEl('line', { x1: 4, y1: y - 8, x2: width - 4, y2: y - 8, class: 'lf-divider' }));
  figure.choices.forEach((c, i) => drawCell(c.lines, 4 + i * (CELL + GAP), y, c.label, 'lf-label'));
  return { width, height: y + CELL + LABEL + 2, nodes };
}

export function renderLineFigure(figure) {
  if (lineFigureProblems(figure).length) return null;
  const laid = figure.layout === 'count' ? countLayout(figure) : embeddedLayout(figure);
  // Never wider than drawn (a little more on wide screens), so a tall figure is not blown up.
  const style = figure.layout === 'count' ? { maxWidth: `${Math.round(laid.width * 1.2)}px` } : null;
  return svgEl('svg', { viewBox: `0 0 ${laid.width} ${laid.height}`, class: `chart-svg linefig-svg linefig-svg--${figure.layout}`, style, 'aria-hidden': 'true' }, laid.nodes);
}
