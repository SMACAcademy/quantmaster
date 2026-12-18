/**
 * The network-flow-lab picture (simulations/networksFlows.js), plot kind `network`:
 * the pipeline or road map drawn as the question figures are
 * (components/networkFigure.js), each link labelled "flow/capacity" or with its
 * time, marked by state (bottleneck cut, running full, quickest route, shut),
 * with a small legend of those marks underneath.
 *
 *   { kind: 'network', nodes, links: [{ from, to, label, state }], legend: [{ state, text }], summary }
 *
 * Colours come from theme tokens (components.css, .net-*).
 */

import { el, svgEl } from '../utils/dom.js';
import { networkLayout } from '../utils/reasoning/networks.js';
import { networkNodes } from './networkFigure.js';

function networkPlot(plot) {
  const lay = networkLayout({ nodes: plot.nodes, links: plot.links });
  const { minX, minY, width, height } = lay.frame;
  return el('div.sim-figure.rp-figure', {}, [
    svgEl(
      'svg',
      { viewBox: `${minX.toFixed(1)} ${minY.toFixed(1)} ${width.toFixed(1)} ${height.toFixed(1)}`, class: 'sim-plot net-svg net-sim', role: 'img', 'aria-label': plot.summary },
      networkNodes(lay)
    ),
    plot.legend?.length
      ? el(
          'ul.net-legend',
          {},
          plot.legend.map((item) => el('li.net-legend__item', {}, [el('span', { class: `net-legend__swatch net-legend__swatch--${item.state}`, attrs: { 'aria-hidden': 'true' } }), el('span', { text: item.text })]))
        )
      : null
  ]);
}

export const networkPlots = { network: networkPlot };
