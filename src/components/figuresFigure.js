/**
 * Figure reasoning questions for `figure.type === 'figures'`: rows of small
 * square cells drawn from the element model in utils/reasoning/figures.js
 * (the same points the solvers compare), in black and white so they print.
 *
 *   layout 'series'   problem figures 1, 2, 3, ... in a row, one of them "?"
 *   layout 'analogy'  A : B :: C : ?
 *   layout 'matrix'   a 3 × 3 (or 2 × 2) grid with one cell "?"
 *   layout 'pattern'  a square pattern in four quarters, one quarter missing
 *   layout 'odd'      only the labelled figures, to find the odd one
 *
 * Under the problem figures, the answer figures (a) to (d) in a labelled
 * strip (`choices`); the question's options are those labels.
 */

import { svgEl } from '../utils/dom.js';
import { elementPrims, figuresFigureProblems, norm, SIZE_ORDER } from '../utils/reasoning/figures.js';

export const CELL = 76;
const GAP = 12;
const LABEL = 20;
const RULE = 18;
let counter = 0;

const pathOf = (pts, x, y, size, closed) => `M ${pts.map(([px, py]) => `${(x + px * size).toFixed(1)} ${(y + py * size).toFixed(1)}`).join(' L ')}${closed ? ' Z' : ''}`;

/** The drawing of one cell's contents at (x, y), `size` pixels square. */
export function cellNodes(c, x, y, size, hatchId) {
  if (c.missing) {
    return [svgEl('text', { x: x + size / 2, y: y + size / 2, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'fig-missing', style: { fontSize: `${Math.round(size * 0.42)}px` }, text: '?' })];
  }
  const nodes = [];
  // Bigger parts first, so a smaller one inside stays on top.
  const parts = c.parts.map(norm).sort((a, b) => SIZE_ORDER.indexOf(b.size) - SIZE_ORDER.indexOf(a.size));
  for (const part of parts) {
    for (const prim of elementPrims(part)) {
      if (prim.kind === 'fill') {
        nodes.push(svgEl('path', { d: pathOf(prim.pts, x, y, size, true), class: prim.style === 'hatch' ? 'fig-hatch' : 'fig-solid', fill: prim.style === 'hatch' ? `url(#${hatchId})` : null }));
      } else {
        nodes.push(svgEl('path', { d: pathOf(prim.pts, x, y, size, prim.closed), class: 'fig-stroke' }));
      }
    }
  }
  return nodes;
}

const frame = (x, y, size, missing) => svgEl('rect', { x, y, width: size, height: size, rx: 3, class: `fig-frame${missing ? ' fig-frame--missing' : ''}` });
const label = (x, y, text, cls = 'fig-label') => svgEl('text', { x, y, 'text-anchor': 'middle', class: cls, text });

/** A row of framed cells, each with an optional label underneath. */
function row(cells, x0, y0, labels, hatchId, cls) {
  return cells.flatMap((c, i) => {
    const x = x0 + i * (CELL + GAP);
    return [frame(x, y0, CELL, c.missing), ...cellNodes(c, x, y0, CELL, hatchId), labels ? label(x + CELL / 2, y0 + CELL + 15, labels[i], cls) : null];
  });
}

const rowWidth = (n, gap = GAP) => n * CELL + (n - 1) * gap;

/** The problem part of the figure: its nodes, width and height. */
function problemPart(figure, hatchId) {
  const cells = figure.cells || [];
  if (figure.layout === 'series') {
    const labels = cells.map((c, i) => String(i + 1));
    return { width: rowWidth(cells.length), height: CELL + LABEL, draw: (x, y) => row(cells, x, y, labels, hatchId, 'fig-number') };
  }
  if (figure.layout === 'analogy') {
    const wide = 30;
    const pos = [0, CELL + GAP, 2 * CELL + GAP + wide, 3 * CELL + 2 * GAP + wide];
    const width = 4 * CELL + 2 * GAP + wide;
    return {
      width,
      height: CELL,
      draw: (x, y) => [
        ...cells.flatMap((c, i) => [frame(x + pos[i], y, CELL, c.missing), ...cellNodes(c, x + pos[i], y, CELL, hatchId)]),
        label(x + CELL + GAP / 2, y + CELL / 2 + 6, ':', 'fig-sep'),
        label(x + 2 * CELL + GAP + wide / 2, y + CELL / 2 + 6, '::', 'fig-sep'),
        label(x + 3 * CELL + 1.5 * GAP + wide, y + CELL / 2 + 6, ':', 'fig-sep')
      ]
    };
  }
  if (figure.layout === 'matrix') {
    const cols = figure.cols || 3;
    const rows = cells.length / cols;
    return {
      width: cols * CELL,
      height: rows * CELL,
      draw: (x, y) => [
        ...cells.flatMap((c, i) => {
          const cx = x + (i % cols) * CELL;
          const cy = y + Math.floor(i / cols) * CELL;
          return [frame(cx, cy, CELL, c.missing), ...cellNodes(c, cx, cy, CELL, hatchId)];
        }),
        svgEl('rect', { x, y, width: cols * CELL, height: rows * CELL, class: 'fig-outline' })
      ]
    };
  }
  if (figure.layout === 'pattern') {
    const Q = CELL;
    return {
      width: 2 * Q,
      height: 2 * Q,
      draw: (x, y) => [
        ...cells.map((c, i) => (c.missing ? svgEl('rect', { x: x + (i % 2) * Q, y: y + Math.floor(i / 2) * Q, width: Q, height: Q, class: 'fig-frame fig-frame--missing' }) : null)),
        svgEl('line', { x1: x + Q, y1: y, x2: x + Q, y2: y + 2 * Q, class: 'fig-guide' }),
        svgEl('line', { x1: x, y1: y + Q, x2: x + 2 * Q, y2: y + Q, class: 'fig-guide' }),
        ...cells.flatMap((c, i) => cellNodes(c, x + (i % 2) * Q, y + Math.floor(i / 2) * Q, Q, hatchId)),
        svgEl('rect', { x, y, width: 2 * Q, height: 2 * Q, class: 'fig-outline' })
      ]
    };
  }
  return null;
}

/** Lay the figure out; null if it cannot be drawn. */
export function figuresLayout(figure) {
  if (figuresFigureProblems(figure).length) return null;
  const hatchId = `fig-hatch-${(counter += 1)}`;
  const choices = figure.choices || [];
  const problem = problemPart(figure, hatchId);
  const answerWidth = rowWidth(choices.length);
  const width = Math.max(problem ? problem.width : 0, answerWidth) + 8;
  const nodes = [];
  let y = 4;
  if (problem) {
    nodes.push(...problem.draw((width - problem.width) / 2, y));
    y += problem.height + RULE;
    nodes.push(svgEl('line', { x1: 4, y1: y - RULE / 2, x2: width - 4, y2: y - RULE / 2, class: 'fig-divider' }));
  }
  nodes.push(...row(choices, (width - answerWidth) / 2, y, choices.map((c) => c.label), hatchId, 'fig-label'));
  y += CELL + LABEL + 2;
  return { width, height: y, nodes, hatchId };
}

export function hatchDefs(hatchId) {
  return svgEl('defs', {}, [
    svgEl('pattern', { id: hatchId, width: 5, height: 5, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, [svgEl('line', { x1: 0, y1: 0, x2: 0, y2: 5, class: 'fig-hatch-line' })])
  ]);
}

export function renderFigures(figure) {
  const laid = figuresLayout(figure);
  if (!laid) return null;
  return svgEl('svg', { viewBox: `0 0 ${laid.width} ${laid.height}`, class: 'chart-svg figures-svg', 'aria-hidden': 'true' }, [hatchDefs(laid.hatchId), ...laid.nodes]);
}
