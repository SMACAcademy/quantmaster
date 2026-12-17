/**
 * The number-figure-builder picture (simulations/numberFigures.js), plot kind
 * `numberfig`: the matrix or the triangles drawn like the question figures
 * (components/numberFigure.js), with the row being filled lit up and the rows
 * still to come left blank; below it the working of each row, marked fits or
 * fails when a rule is being tried.
 */

import { el, svgEl } from '../utils/dom.js';
import { numberFigureDrawing } from './numberFigure.js';

function numberFig(plot) {
  const drawing = numberFigureDrawing(plot.figure, { focus: new Set(plot.focus || []), blank: new Set(plot.blank || []) });
  const pad = 6;
  const svg = drawing
    ? svgEl('svg', { viewBox: `0 0 ${drawing.width + 2 * pad} ${drawing.height + 2 * pad}`, class: `sim-plot rp-svg nf-svg nf-sim nf-svg--${plot.figure.layout}`, role: 'img', 'aria-label': plot.summary }, drawing.draw(pad, pad))
    : null;
  return el('div.sim-figure.rp-figure', {}, [
    svg,
    el(
      'ul.rp-statements',
      {},
      (plot.lines || []).map((line) =>
        el('li', { class: `rp-statement${line.ok === true ? ' is-ok' : line.ok === false ? ' is-conflict' : ''}` }, [
          el('span', { text: line.text }),
          line.ok === null ? null : el('span.rp-badge', { text: line.ok ? 'fits' : 'fails' })
        ])
      )
    )
  ]);
}

export const numberFigurePlots = { numberfig: numberFig };
