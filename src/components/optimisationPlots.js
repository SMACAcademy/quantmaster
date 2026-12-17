/**
 * Picture for the objective-line simulation (simulations/maximaMinima.js),
 * dispatched from reasoningPlotsFinal.js:
 *
 *   feasible  a feasible region with its corner points and the dashed
 *             objective line Z = p·x + q·y at the slider's value:
 *             { figure: <a 'feasible' figure, see components/optimisationFigure.js>, summary }
 *
 * Colours come from theme tokens; the summary is the screen-reader text.
 */

import { el } from '../utils/dom.js';
import { renderFeasible } from './optimisationFigure.js';

function feasiblePlot(plot) {
  const svg = renderFeasible(plot.figure);
  svg.setAttribute('class', 'sim-plot lp-svg lp-sim');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', plot.summary);
  svg.removeAttribute?.('aria-hidden');
  return el('div.sim-figure', {}, [svg]);
}

export const optimisationPlots = { feasible: feasiblePlot };
