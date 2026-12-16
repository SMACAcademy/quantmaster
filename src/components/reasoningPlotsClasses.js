/**
 * The class-arranger picture (simulations/classVenn.js), plot kind `classes`:
 * three labelled circles placed as the chosen relations say (drawn like the
 * question figures, utils/reasoning/classes.js), or a note when no picture can
 * show them; and below it the three pairs, each marked right or wrong against
 * the real classes, as an HTML list.
 *
 * Colours come from theme tokens (components.css, .classes-*).
 */

import { el, svgEl } from '../utils/dom.js';
import { layoutPanel } from '../utils/reasoning/classes.js';

const W = 560;
const H = 320;
const SETTINGS = { scale: 1.9, fontSize: 14, valueSize: 15 };

function picture(plot) {
  const children = [];
  const layout = plot.panel ? layoutPanel(plot.panel, SETTINGS) : null;
  if (layout) {
    const dx = (W - layout.width) / 2;
    const dy = (H - layout.height) / 2;
    const order = layout.circles.map((c, i) => i).sort((i, j) => layout.circles[j].r - layout.circles[i].r);
    for (const i of order) {
      const c = layout.circles[i];
      children.push(svgEl('circle', { cx: dx + c.x, cy: dy + c.y, r: c.r, class: `classes-circle classes-circle--${i + 1} is-fresh` }));
    }
    for (const name of layout.names) {
      children.push(svgEl('text', { x: dx + name.x, y: dy + name.y, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'classes-name', style: { fontSize: `${SETTINGS.fontSize}px` }, text: name.text }));
    }
  } else {
    children.push(svgEl('text', { x: W / 2, y: H / 2, 'text-anchor': 'middle', class: 'rp-caption', text: plot.message }));
  }
  return svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'sim-plot rp-svg classes-sim', role: 'img', 'aria-label': plot.summary }, children);
}

function pairList(plot) {
  return el(
    'ul.rp-statements',
    {},
    plot.pairs.map((p) =>
      el('li', { class: `rp-statement${p.ok ? ' is-ok' : ' is-conflict'}` }, [el('span', { text: p.text }), el('span.rp-badge', { text: p.ok ? 'right' : 'not so' })])
    )
  );
}

function classesPlot(plot) {
  return el('div.sim-figure.rp-figure', {}, [picture(plot), el('p.text-muted', { text: plot.message }), pairList(plot)]);
}

export const classesPlots = { classes: classesPlot };
