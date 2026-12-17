/**
 * Pictures for the distribution explorer (simulations/distributions.js),
 * dispatched from reasoningPlotsFinal.js:
 *
 *   ballboxes  boxes side by side with what is in each: lettered chips for
 *              different objects, plain dots for identical ones, named boxes
 *              or unnamed ones (dashed), and in the envelopes mode each letter
 *              marked right (its own envelope) or wrong:
 *              { boxes: [{ label, items: [{ label, mark? }] }], identicalItems,
 *                identicalBoxes, note, summary }
 *   gridwalk   a street grid with A, B, a required or closed crossing and one
 *              shortest route drawn, using the countgrid figure's drawing
 *              (countGridFigure.js): { cols, rows, path, points, summary }
 *
 * Colours come from theme tokens (components.css, .dd-*); right and wrong
 * letters also differ by a tick or a cross, so nothing depends on colour.
 */

import { el, svgEl } from '../utils/dom.js';
import { countGridNodes, gridLayout } from './countGridFigure.js';

function ballBoxesPlot(plot) {
  const boxes = plot.boxes.map((box) =>
    el(`div.dd-box${plot.identicalBoxes ? '.is-unnamed' : ''}`, {}, [
      el(
        'div.dd-box__items',
        {},
        box.items.map((item) =>
          el(`span.dd-item${plot.identicalItems ? '.is-plain' : ''}${item.mark ? `.is-${item.mark}` : ''}`, {
            text: item.mark ? `${item.label} ${item.mark === 'right' ? '✓' : '✗'}` : item.label
          })
        )
      ),
      el('div.dd-box__label', { text: box.label || 'box' })
    ])
  );
  return el('div.sim-figure.dd-figure', { role: 'img', 'aria-label': plot.summary }, [
    el('div.dd-boxes', {}, boxes),
    plot.note ? el('p.dd-note', { text: plot.note }) : null
  ]);
}

function gridWalkPlot(plot) {
  const layout = gridLayout(plot.cols, plot.rows, { width: 360, maxCell: 56, maxHeight: 250 });
  const figure = { cols: plot.cols, rows: plot.rows, style: 'streets', path: plot.path.length > 1 ? plot.path : undefined, points: plot.points };
  return el('div.sim-figure', {}, [
    svgEl('svg', { viewBox: `0 0 ${layout.width} ${layout.height}`, class: 'sim-plot cg-svg cg-sim', role: 'img', 'aria-label': plot.summary }, countGridNodes(figure, layout))
  ]);
}

export const distributionPlots = { ballboxes: ballBoxesPlot, gridwalk: gridWalkPlot };
