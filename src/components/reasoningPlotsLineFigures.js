/**
 * Picture for the counting-figures simulation, drawn like the question
 * figures (components/lineFigure.js):
 *
 *   linecount  a line figure with one triangle, square or rectangle filled in
 *              the accent colour: the shape being counted now
 *
 * Black lines like the questions; the accent marks the shape in focus.
 */

import { el, svgEl } from '../utils/dom.js';
import { fit, labelNodes, linePath } from './lineFigure.js';

function lineCount(plot) {
  const W = 320;
  const H = 260;
  const pad = 22;
  const { at } = fit(plot.lines, pad, pad, W - 2 * pad, H - 2 * pad, 48);
  const nodes = [];
  if (plot.shape) {
    const d = `M ${plot.shape.map(([x, y]) => at(x, y).map((v) => v.toFixed(1)).join(' ')).join(' L ')} Z`;
    nodes.push(svgEl('path', { d, class: 'lf-shape' }));
  }
  nodes.push(linePath(plot.lines, at), ...labelNodes(plot.labels, plot.lines, at));
  return el('div.sim-figure.rp-figure', {}, [
    svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'sim-plot rp-svg linefig-svg linefig-sim', role: 'img', 'aria-label': plot.summary }, nodes)
  ]);
}

export const lineFigurePlots = { linecount: lineCount };
