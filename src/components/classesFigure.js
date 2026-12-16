/**
 * Venn diagrams of classes for `figure.type === 'classes'`: circles one inside
 * another, overlapping or apart, as in "Which diagram best represents Doctors,
 * Women, Mothers?". The pictures and the maths are in utils/reasoning/classes.js.
 *
 *   { type: 'classes', panels: [{ label: '(a)', shape: 'nested' }, ...] }
 *       candidate pictures, unlabelled, in a grid (two to a row), each with
 *       its letter underneath; the options of the question are the letters
 *   { type: 'classes', panels: [{ names: ['Women', 'Mothers', 'Doctors'],
 *       relations: { ab: 'around', ac: 'overlap', bc: 'overlap' },
 *       regions: { a: 1, ab: 2, ... } }] }
 *       one labelled picture: the classes are placed by their relations, each
 *       name written in its own circle, and a number (or count, or "?") in
 *       each region listed; `none` is outside every circle (a box is drawn)
 *
 * Relations are of the first class of a pair to the second: inside, around,
 * overlap or apart. Region keys use the letters of the classes (a = first).
 */

import { svgEl } from '../utils/dom.js';
import { classesFigureProblems, layoutPanel } from '../utils/reasoning/classes.js';

const SINGLE = { scale: 1.7, fontSize: 13, valueSize: 15 };
const GRID = { scale: 0.8, fontSize: 10, valueSize: 12 };
const LABEL_ROW = 22;

function panelNodes(panel, layout, dx, dy, settings) {
  const nodes = [];
  if (layout.box) nodes.push(svgEl('rect', { x: dx + 3, y: dy + 3, width: layout.width - 6, height: layout.height - 6, rx: 8, class: 'classes-universe' }));
  // Bigger circles first, so a smaller one inside stays visible.
  const order = layout.circles.map((c, i) => i).sort((i, j) => layout.circles[j].r - layout.circles[i].r);
  for (const i of order) {
    const c = layout.circles[i];
    nodes.push(svgEl('circle', { cx: dx + c.x, cy: dy + c.y, r: c.r, class: `classes-circle classes-circle--${i + 1}${panel.names ? '' : ' classes-circle--plain'}` }));
  }
  for (const name of layout.names) {
    nodes.push(svgEl('text', { x: dx + name.x, y: dy + name.y, class: 'classes-name', 'text-anchor': 'middle', 'dominant-baseline': 'central', style: { fontSize: `${settings.fontSize}px` }, text: name.text }));
  }
  for (const value of layout.values) {
    nodes.push(
      svgEl('text', {
        x: dx + value.x,
        y: dy + value.y,
        class: `classes-value${value.text === '?' ? ' classes-value--unknown' : ''}`,
        'text-anchor': 'middle',
        'dominant-baseline': 'central',
        style: { fontSize: `${settings.valueSize}px` },
        text: value.text
      })
    );
  }
  if (panel.label) {
    nodes.push(svgEl('text', { x: dx + layout.width / 2, y: dy + layout.height + 15, class: 'classes-label', 'text-anchor': 'middle', text: panel.label }));
  }
  return nodes;
}

/** Lay out every panel; null if any panel cannot be drawn. */
export function classesLayout(figure) {
  if (classesFigureProblems(figure).length) return null;
  const panels = figure.panels;
  const settings = panels.length === 1 ? SINGLE : GRID;
  const layouts = panels.map((panel) => layoutPanel(panel, settings));
  if (layouts.some((l) => !l)) return null;
  const columns = panels.length === 1 ? 1 : 2;
  const cellW = layouts[0].width;
  const cellH = layouts[0].height + (panels.some((p) => p.label) ? LABEL_ROW : 0);
  const rows = Math.ceil(panels.length / columns);
  const gap = columns > 1 ? 12 : 0;
  return { settings, layouts, columns, cellW, cellH, gap, width: columns * cellW + (columns - 1) * gap, height: rows * cellH };
}

export function renderClasses(figure) {
  const laid = classesLayout(figure);
  if (!laid) return null;
  const { settings, layouts, columns, cellW, cellH, gap, width, height } = laid;
  const children = figure.panels.flatMap((panel, k) => {
    const dx = (k % columns) * (cellW + gap);
    const dy = Math.floor(k / columns) * cellH;
    return panelNodes(panel, layouts[k], dx, dy, settings);
  });
  return svgEl('svg', { viewBox: `0 0 ${width} ${height}`, class: 'chart-svg classes-svg', 'aria-hidden': 'true' }, children);
}
