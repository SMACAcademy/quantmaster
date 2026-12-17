/**
 * The `countgrid` figure (shape and checks in utils/combinatorics/countGrid.js):
 * a board of squares (optionally shaded like a chessboard) or a street map
 * with a dot at every crossing, with highlighted rectangles, a route drawn
 * along the lines, and labelled points (start, end, a required point, a
 * blocked crossing). Drawn for the distributions-derangements topic; the
 * grid-paths simulation picture (reasoningPlotsDistributions.js) uses the
 * same drawing.
 *
 * Black on white so it prints: a shaded square has a hatch over its tint, a
 * blocked crossing is a cross in a ring and a required one a filled ring, so
 * nothing depends on colour.
 */

import { svgEl } from '../utils/dom.js';

const W = 340;
let counter = 0;

/** Layout for a grid: the cell size and the screen position of each crossing. */
export function gridLayout(cols, rows, { width = W, maxCell = 52, maxHeight = 240, top = 26, bottom = 30, side = 30 } = {}) {
  const cell = Math.min((width - 2 * side) / cols, maxHeight / rows, maxCell);
  const x0 = (width - cell * cols) / 2;
  const sx = (x) => Number((x0 + x * cell).toFixed(2));
  const sy = (y) => Number((top + (rows - y) * cell).toFixed(2));
  return { cell, x0, top, sx, sy, width, height: Number((top + rows * cell + bottom).toFixed(2)) };
}

const LABEL_AT = {
  start: { dx: -9, dy: 17, anchor: 'end' },
  end: { dx: 9, dy: -8, anchor: 'start' },
  via: { dx: 9, dy: -9, anchor: 'start' },
  blocked: { dx: 10, dy: -10, anchor: 'start' }
};

/** The SVG children for a countgrid figure, laid out by `layout`. */
export function countGridNodes(figure, layout) {
  const { cols, rows } = figure;
  const { cell, sx, sy } = layout;
  const streets = figure.style === 'streets';
  const nodes = [];
  const hatch = `cg-hatch-${(counter += 1)}`;
  const shades = (figure.rects || []).filter((r) => r.tone === 'shade');
  if (shades.length) {
    nodes.push(
      svgEl('defs', {}, [
        svgEl('pattern', { id: hatch, width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, [
          svgEl('line', { x1: 0, y1: 0, x2: 0, y2: 6, class: 'cg-hatch-line' })
        ])
      ])
    );
  }
  if (!streets) {
    nodes.push(svgEl('rect', { x: sx(0), y: sy(rows), width: cell * cols, height: cell * rows, class: 'cg-board' }));
    if (figure.checker) {
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          // The bottom-left square is dark and the top-left light, as on a chessboard seen from White's side.
          if ((c + r) % 2 === 0) nodes.push(svgEl('rect', { x: sx(c), y: sy(r + 1), width: cell, height: cell, class: 'cg-dark' }));
        }
      }
    }
  }
  for (const r of shades) {
    const box = { x: sx(r.x), y: sy(r.y + r.h), width: r.w * cell, height: r.h * cell };
    nodes.push(svgEl('rect', { ...box, class: 'cg-shade' }), svgEl('rect', { ...box, class: 'cg-shade-hatch', fill: `url(#${hatch})` }));
  }
  for (let x = 0; x <= cols; x++) nodes.push(svgEl('line', { x1: sx(x), x2: sx(x), y1: sy(0), y2: sy(rows), class: streets ? 'cg-street' : 'cg-line' }));
  for (let y = 0; y <= rows; y++) nodes.push(svgEl('line', { x1: sx(0), x2: sx(cols), y1: sy(y), y2: sy(y), class: streets ? 'cg-street' : 'cg-line' }));
  for (const r of (figure.rects || []).filter((rect) => rect.tone !== 'shade')) {
    nodes.push(svgEl('rect', { x: sx(r.x), y: sy(r.y + r.h), width: r.w * cell, height: r.h * cell, class: 'cg-outline' }));
  }
  if (streets) {
    for (let x = 0; x <= cols; x++) for (let y = 0; y <= rows; y++) nodes.push(svgEl('circle', { cx: sx(x), cy: sy(y), r: 2.4, class: 'cg-dot' }));
  }
  if (figure.path && figure.path.length > 1) {
    nodes.push(svgEl('polyline', { points: figure.path.map(([x, y]) => `${sx(x)},${sy(y)}`).join(' '), class: 'cg-path' }));
  }
  if (figure.labels) {
    for (let c = 1; c <= cols; c++) nodes.push(svgEl('text', { x: sx(c - 0.5), y: sy(0) + 17, 'text-anchor': 'middle', class: 'cg-index', text: String(c) }));
    for (let r = 1; r <= rows; r++) nodes.push(svgEl('text', { x: sx(0) - 8, y: sy(rows - r + 0.5) + 4, 'text-anchor': 'end', class: 'cg-index', text: String(r) }));
  }
  for (const p of figure.points || []) {
    const cx = sx(p.x);
    const cy = sy(p.y);
    if (p.mark === 'blocked') {
      const a = 5.5;
      nodes.push(
        svgEl('circle', { cx, cy, r: 9, class: 'cg-blocked-ring' }),
        svgEl('line', { x1: cx - a, y1: cy - a, x2: cx + a, y2: cy + a, class: 'cg-blocked' }),
        svgEl('line', { x1: cx - a, y1: cy + a, x2: cx + a, y2: cy - a, class: 'cg-blocked' })
      );
    } else if (p.mark === 'via') {
      nodes.push(svgEl('circle', { cx, cy, r: 8, class: 'cg-via' }), svgEl('circle', { cx, cy, r: 3.2, class: 'cg-point' }));
    } else {
      nodes.push(svgEl('circle', { cx, cy, r: 6, class: 'cg-point' }));
    }
    const at = LABEL_AT[p.mark] || LABEL_AT.via;
    nodes.push(svgEl('text', { x: cx + at.dx, y: cy + at.dy, 'text-anchor': at.anchor, class: 'cg-label', text: p.label }));
  }
  return nodes;
}

export function renderCountGrid(figure) {
  const layout = gridLayout(figure.cols, figure.rows);
  return svgEl('svg', { viewBox: `0 0 ${layout.width} ${layout.height}`, class: 'chart-svg cg-svg', 'aria-hidden': 'true' }, countGridNodes(figure, layout));
}
