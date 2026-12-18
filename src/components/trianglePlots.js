/**
 * Picture for the sine and cosine rules explorer (simulations/sineCosineRules.js),
 * dispatched from reasoningPlotsFinal.js:
 *
 *   trirules  the triangle with corner C where the sliders put it, every side
 *             and angle labelled and the circumcircle dashed in a fixed window:
 *             { vertices, sideLabels, angleLabels, circumcircle, frame, summary }
 *             or the ambiguous case, side a swung about C to meet the base:
 *             { ssa: { angle, adjacent, opposite, labels }, summary }
 *
 * Drawn by components/triangleFigure.js, the same code as the question figures.
 * Colours come from theme tokens; the summary is the screen-reader text.
 */

import { el } from '../utils/dom.js';
import { renderTriangle } from './triangleFigure.js';

function trirulesPlot(plot) {
  const { kind, summary, ...figure } = plot;
  const svg = renderTriangle({ type: 'triangle', ...figure });
  svg.setAttribute('class', 'sim-plot tri-svg tri-sim');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', summary);
  svg.removeAttribute?.('aria-hidden');
  return el('div.sim-figure', {}, [svg]);
}

export const trianglePlots = { trirules: trirulesPlot };
