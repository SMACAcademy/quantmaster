/**
 * The time-line explorer's picture (simulations/timeSequence.js), plot kind
 * `timeline`: a `timeline` figure (components/timelineFigure.js) with a line
 * of working under it.
 *
 *   { kind: 'timeline', figure: { type: 'timeline', scale, … }, summary, message }
 *
 * Colours come from theme tokens (components.css, .tl-*).
 */

import { el, svgEl } from '../utils/dom.js';
import { timelineNodes, W } from './timelineFigure.js';

function timelinePlot(plot) {
  const { height, children } = timelineNodes(plot.figure);
  return el('div.sim-figure.tl-sim', {}, [
    svgEl('svg', { viewBox: `0 0 ${W} ${height}`, class: `sim-plot tl-svg tl-svg--${plot.figure.scale}`, role: 'img', 'aria-label': plot.summary }, children),
    plot.message ? el('p.tl-message', { text: plot.message }) : null
  ]);
}

export const timePlots = { timeline: timelinePlot };
