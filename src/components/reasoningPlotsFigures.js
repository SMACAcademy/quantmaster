/**
 * Pictures for the figure-reasoning simulations, drawn with the same cells as
 * the question figures (components/figuresFigure.js, utils/reasoning/figures.js):
 *
 *   figurerow  a series of figures in a row; `highlight` marks the next one
 *   figuregrid a 3 × 3 matrix with one cell hidden, and the candidate figures
 *              below it, each marked right or wrong with its reason
 *
 * Black and white like the questions; the accent marks the figure in focus.
 */

import { el, svgEl } from '../utils/dom.js';
import { CELL, cellNodes, hatchDefs } from './figuresFigure.js';

let counter = 0;
const GAP = 12;

function figureRow(plot) {
  const hatchId = `fig-sim-hatch-${(counter += 1)}`;
  const n = plot.cells.length;
  const width = n * CELL + (n - 1) * GAP + 8;
  const height = CELL + 26;
  const nodes = plot.cells.flatMap((c, i) => {
    const x = 4 + i * (CELL + GAP);
    return [
      svgEl('rect', { x, y: 4, width: CELL, height: CELL, rx: 3, class: `fig-frame${i === plot.highlight ? ' fig-frame--focus' : ''}` }),
      ...cellNodes(c, x, 4, CELL, hatchId),
      svgEl('text', { x: x + CELL / 2, y: CELL + 20, 'text-anchor': 'middle', class: i === plot.highlight ? 'fig-label' : 'fig-number', text: i === plot.highlight ? `${i + 1}: next` : String(i + 1) })
    ];
  });
  return el('div.sim-figure.rp-figure', {}, [
    svgEl('svg', { viewBox: `0 0 ${width} ${height}`, class: 'sim-plot rp-svg figures-svg figures-sim', role: 'img', 'aria-label': plot.summary }, [hatchDefs(hatchId), ...nodes])
  ]);
}

function figureGrid(plot) {
  const hatchId = `fig-sim-hatch-${(counter += 1)}`;
  const gridW = 3 * CELL;
  const cand = plot.candidates || [];
  const candW = cand.length * CELL + (cand.length - 1) * GAP;
  const width = Math.max(gridW, candW) + 8;
  const gx = (width - gridW) / 2;
  const nodes = plot.cells.flatMap((c, i) => {
    const x = gx + (i % 3) * CELL;
    const y = 4 + Math.floor(i / 3) * CELL;
    const hidden = i === plot.hidden;
    return [
      svgEl('rect', { x, y, width: CELL, height: CELL, class: `fig-frame${hidden ? ' fig-frame--missing' : ''}` }),
      ...(hidden ? cellNodes({ missing: true }, x, y, CELL, hatchId) : cellNodes(c, x, y, CELL, hatchId))
    ];
  });
  nodes.push(svgEl('rect', { x: gx, y: 4, width: gridW, height: 3 * CELL, class: 'fig-outline' }));
  const cy = 3 * CELL + 22;
  const cx0 = (width - candW) / 2;
  cand.forEach((c, i) => {
    const x = cx0 + i * (CELL + GAP);
    nodes.push(svgEl('rect', { x, y: cy, width: CELL, height: CELL, rx: 3, class: `fig-frame${c.right ? ' fig-frame--focus' : ''}` }));
    nodes.push(...cellNodes(c.cell, x, cy, CELL, hatchId));
    nodes.push(svgEl('text', { x: x + CELL / 2, y: cy + CELL + 16, 'text-anchor': 'middle', class: 'fig-label', text: c.label }));
  });
  const height = cy + CELL + 24;
  return el('div.sim-figure.rp-figure', {}, [
    svgEl('svg', { viewBox: `0 0 ${width} ${height}`, class: 'sim-plot rp-svg figures-svg figures-sim', role: 'img', 'aria-label': plot.summary }, [hatchDefs(hatchId), ...nodes]),
    el(
      'ul.rp-statements',
      {},
      cand.map((c) => el('li', { class: `rp-statement${c.right ? ' is-ok' : ' is-conflict'}` }, [el('span', { text: `${c.label} ${c.reason}` }), el('span.rp-badge', { text: c.right ? 'right' : 'wrong' })]))
    )
  ]);
}

export const figurePlots = { figurerow: figureRow, figuregrid: figureGrid };
