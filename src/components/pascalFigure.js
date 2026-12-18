/**
 * Pascal's triangle, for `figure.type` 'pascal' (checks in utils/binomial.js)
 * and for the binomial-builder simulation (components/binomialPlots.js):
 * rows 0..N centred under one another, with chosen entries tinted
 * (`highlight`), given a dashed ring (`ring`) or printed as "?" (`hidden`).
 * Black on white so it prints; a highlight is a tint plus a solid ring, so it
 * reads without colour.
 */

import { svgEl } from '../utils/dom.js';
import { pascalRows } from '../utils/binomial.js';

const DX = 36;
const DY = 30;
const R = 14;

const key = ([n, r]) => `${n}:${r}`;

/** The triangle's SVG children and its size. `labels` adds "n = k" at the left of each row. */
export function pascalNodes({ rows, highlight = [], ring = [], hidden = [], labels = false }) {
  const left = labels ? 50 : 6;
  const top = 6;
  const width = left + 2 * (R + 4) + rows * DX;
  const height = top + 2 * (R + 4) + rows * DY;
  const cx = (n, r) => left + R + 4 + (r + (rows - n) / 2) * DX;
  const cy = (n) => top + R + 4 + n * DY;
  const hi = new Set(highlight.map(key));
  const ringed = new Set(ring.map(key));
  const hide = new Set(hidden.map(key));
  const nodes = [];
  pascalRows(rows).forEach((row, n) => {
    if (labels) nodes.push(svgEl('text', { x: 4, y: cy(n), 'dominant-baseline': 'central', class: 'pascal-row', text: `n = ${n}` }));
    row.forEach((value, r) => {
      const k = key([n, r]);
      const x = cx(n, r);
      const y = cy(n);
      if (hi.has(k)) nodes.push(svgEl('circle', { cx: x, cy: y, r: R, class: 'pascal-hi' }));
      if (ringed.has(k)) nodes.push(svgEl('circle', { cx: x, cy: y, r: R, class: 'pascal-ring' }));
      if (hide.has(k)) nodes.push(svgEl('circle', { cx: x, cy: y, r: R, class: 'pascal-hidden' }));
      nodes.push(
        svgEl('text', {
          x,
          y,
          'text-anchor': 'middle',
          'dominant-baseline': 'central',
          class: hide.has(k) ? 'pascal-num pascal-num--q' : hi.has(k) ? 'pascal-num pascal-num--hi' : 'pascal-num',
          text: hide.has(k) ? '?' : String(value)
        })
      );
    });
  });
  return { nodes, width, height };
}

export function renderPascal(figure) {
  const { nodes, width, height } = pascalNodes(figure);
  return svgEl('svg', { viewBox: `0 0 ${width} ${height}`, class: 'chart-svg pascal-svg', 'aria-hidden': 'true' }, nodes);
}
