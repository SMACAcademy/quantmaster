/**
 * Picture for the box-plot builder simulation (simulations/quartilesPercentiles.js),
 * dispatched from reasoningPlotsFinal.js:
 *
 *   boxdots  a dot plot of the data with its box plot underneath, Q1, the
 *            median and Q3 labelled, the 1.5 × IQR fences dashed, and any
 *            outlier drawn hollow in both rows:
 *            { axis: { min, max, step, minor?, label }, values,
 *              box: { min, q1, median, q3, max, outliers }, fences: { lower, upper }, summary }
 *
 * The normal-curve mode of the same simulation uses the ordinary `xy` plot.
 * Colours come from theme tokens; the summary is the screen-reader text.
 */

import { el, svgEl } from '../utils/dom.js';
import { show } from '../simulations/core.js';
import { axisNodes, boxRowNodes } from './statsFigure.js';

const W = 400;

function boxDotsPlot(plot) {
  const left = 24;
  const right = W - 24;
  const { min, max } = plot.axis;
  const sx = (v) => left + ((v - min) / (max - min)) * (right - left);
  const counts = new Map();
  for (const v of plot.values) counts.set(v, (counts.get(v) || 0) + 1);
  const stack = Math.max(...counts.values());
  const top = 26;
  const dotBase = top + 12 + 13 * stack;
  const boxY = dotBase + 40;
  const axisY = boxY + 52;
  const height = axisY + 46;
  const outside = new Set(plot.box.outliers);
  const seen = new Map();
  const dots = [...plot.values]
    .sort((a, b) => a - b)
    .map((v) => {
      const k = seen.get(v) || 0;
      seen.set(v, k + 1);
      return svgEl('circle', { cx: sx(v), cy: dotBase - 13 * k, r: 5.5, class: outside.has(v) ? 'stat-dot stat-dot--out' : 'stat-dot' });
    });
  const fences = [
    ['lower', plot.fences.lower],
    ['upper', plot.fences.upper]
  ]
    .filter(([, v]) => v >= min && v <= max)
    .flatMap(([side, v]) => [
      svgEl('line', { x1: sx(v), x2: sx(v), y1: top - 4, y2: axisY, class: 'stat-fence' }),
      svgEl('text', { x: sx(v) + (side === 'lower' ? 4 : -4), y: top - 8, 'text-anchor': side === 'lower' ? 'start' : 'end', class: 'stat-q-label', text: `${side === 'lower' ? 'Lower' : 'Upper'} fence ${show(v, 2)}` })
    ]);
  // Q labels under the box, nudged apart when two would touch.
  const labels = [
    ['Q1', plot.box.q1],
    ['M', plot.box.median],
    ['Q3', plot.box.q3]
  ].map(([name, v]) => ({ name, v, x: sx(v) }));
  for (let i = 1; i < labels.length; i++) labels[i].x = Math.max(labels[i].x, labels[i - 1].x + 58);
  const qText = labels.map(({ name, v, x }) => svgEl('text', { x, y: boxY + 34, 'text-anchor': 'middle', class: 'stat-q-label', text: `${name} ${show(v, 2)}` }));
  const children = [
    ...axisNodes({ axis: plot.axis, sx, y: axisY, top: top - 4, left, right }),
    ...fences,
    ...dots,
    ...boxRowNodes({ sx, y: boxY, plot: plot.box, half: 15 }),
    ...qText
  ];
  return el('div.sim-figure', {}, [
    svgEl('svg', { viewBox: `0 0 ${W} ${height}`, class: 'sim-plot stat-sim', role: 'img', 'aria-label': plot.summary }, children)
  ]);
}

export const statsPlots = { boxdots: boxDotsPlot };
