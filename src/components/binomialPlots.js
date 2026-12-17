/**
 * Picture for the binomial-builder simulation (simulations/binomialTheorem.js),
 * dispatched from reasoningPlotsFinal.js:
 *
 *   pascalrows  Pascal's triangle down to row n with ⁿCᵣ highlighted and the two
 *               entries above it (which add to it) ringed, and the sum written
 *               underneath: { rows, highlight, ring, caption, summary }
 *
 * The triangle itself is drawn by components/pascalFigure.js, as in questions.
 */

import { el, svgEl } from '../utils/dom.js';
import { pascalNodes } from './pascalFigure.js';

function pascalRowsPlot(plot) {
  const { nodes, width, height } = pascalNodes({ rows: plot.rows, highlight: plot.highlight, ring: plot.ring, labels: true });
  const W = Math.max(width, 260);
  const shift = (W - width) / 2;
  const children = [
    svgEl('g', { transform: `translate(${shift} 0)` }, nodes),
    svgEl('text', { x: W / 2, y: height + 16, 'text-anchor': 'middle', class: 'pascal-caption', text: plot.caption })
  ];
  return el('div.sim-figure', {}, [
    svgEl('svg', { viewBox: `0 0 ${W} ${height + 28}`, class: 'sim-plot pascal-svg pascal-sim', role: 'img', 'aria-label': plot.summary }, children)
  ]);
}

export const binomialPlots = { pascalrows: pascalRowsPlot };
