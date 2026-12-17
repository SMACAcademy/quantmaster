/**
 * Pictures for the fold-punch-open simulation, drawn with the same panels as
 * the question figures (components/imagesFigure.js):
 *
 *   punchsteps  the folds one by one and the folded paper punched; below it
 *               the paper opened one fold at a time, the twins each opening
 *               adds shown in the accent (they fade in)
 *   mirrorview  a figure with its mirror or water, and the image seen
 *
 * Black and white like the questions; the accent marks what is new.
 */

import { el, svgEl } from '../utils/dom.js';
import { CELL, cellNodes, hatchDefs } from './figuresFigure.js';
import { foldPanel, foldedPanel, mirrorNodes, sheetPanel, waterNodes } from './imagesFigure.js';
import { foldStates, unfoldStages } from '../utils/reasoning/foldPunch.js';

let counter = 0;
const GAP = 14;
const label = (x, y, text, cls = 'fig-number') => svgEl('text', { x, y, 'text-anchor': 'middle', class: cls, text });

function punchSteps(plot) {
  const states = foldStates(plot.folds);
  const stages = unfoldStages(plot.folds, plot.punches);
  const n = plot.folds.length;
  const P = 56;
  const B = 92;
  const top = [...states.steps.map((step, i) => ({ draw: (x, y) => foldPanel(step, x, y, P), title: `Fold ${i + 1}` })), { draw: (x, y) => foldedPanel(states.region, plot.punches, x, y, P), title: 'Punched' }];
  const shown = stages.slice(0, plot.opened + 1);
  const topW = top.length * P + (top.length - 1) * GAP;
  const botW = (n + 1) * B + n * GAP;
  // Always as wide as four stages, so one fold is drawn at the same scale as three.
  const width = Math.max(topW, 4 * B + 3 * GAP) + 8;
  const nodes = [];
  const tx = (width - topW) / 2;
  top.forEach((panel, i) => {
    const x = tx + i * (P + GAP);
    nodes.push(...panel.draw(x, 4), label(x + P / 2, P + 18, panel.title));
    if (i) nodes.push(label(x - GAP / 2, 4 + P / 2 + 5, '›', 'punch-step'));
  });
  const y = P + 36;
  nodes.push(svgEl('line', { x1: 4, y1: y - 8, x2: width - 4, y2: y - 8, class: 'fig-divider' }));
  const bx = (width - botW) / 2;
  stages.forEach((stage, j) => {
    const x = bx + j * (B + GAP);
    if (j >= shown.length) {
      nodes.push(svgEl('rect', { x, y, width: B, height: B, rx: 3, class: 'fig-frame fig-frame--missing' }));
    } else {
      nodes.push(...sheetPanel(stage.holes, x, y, B, { fresh: j === plot.opened ? stage.added : [], region: j === n ? null : stage.region }));
      if (j === plot.opened) nodes.push(svgEl('rect', { x: x - 3, y: y - 3, width: B + 6, height: B + 6, rx: 4, class: 'punch-focus' }));
    }
    nodes.push(label(x + B / 2, y + B + 16, j === 0 ? 'Folded' : j === n ? 'Fully open' : `${j} opened`, j === plot.opened ? 'fig-label' : 'fig-number'));
    if (j) nodes.push(label(x - GAP / 2, y + B / 2 + 5, '›', 'punch-step'));
  });
  const height = y + B + 24;
  return el('div.sim-figure.rp-figure', {}, [
    svgEl('svg', { viewBox: `0 0 ${width.toFixed(1)} ${height}`, class: 'sim-plot rp-svg punch-svg punch-sim', role: 'img', 'aria-label': plot.summary }, nodes)
  ]);
}

function mirrorView(plot) {
  const hatchId = `img-sim-hatch-${(counter += 1)}`;
  const S = CELL + 14;
  const gap = 70;
  const width = 2 * S + gap + 16;
  const water = plot.view === 'water' || plot.view === 'mirror-water';
  const x1 = 8;
  const x2 = x1 + S + gap;
  const y = 6;
  const nodes = [svgEl('rect', { x: x1, y, width: S, height: S, rx: 3, class: 'fig-frame' }), ...cellNodes(plot.cell, x1, y, S, hatchId)];
  if (plot.view !== 'water') nodes.push(...mirrorNodes(x1 + S + 12, y - 2, y + S + 2, 1));
  if (water) nodes.push(...waterNodes(x1 - 4, x1 + S + 4, y + S + 12));
  nodes.push(label(x1 + S + gap / 2 + 6, y + S / 2 + 6, '→', 'punch-step'));
  nodes.push(svgEl('rect', { x: x2, y, width: S, height: S, rx: 3, class: 'fig-frame fig-frame--focus' }), ...cellNodes(plot.image, x2, y, S, hatchId));
  const ly = y + S + (water ? 40 : 20);
  nodes.push(label(x1 + S / 2, ly, 'Figure'), label(x2 + S / 2, ly, 'Image', 'fig-label'));
  return el('div.sim-figure.rp-figure', {}, [
    svgEl('svg', { viewBox: `0 0 ${width} ${ly + 8}`, class: 'sim-plot rp-svg figures-svg img-sim', role: 'img', 'aria-label': plot.summary }, [hatchDefs(hatchId), ...nodes])
  ]);
}

export const imagePlots = { punchsteps: punchSteps, mirrorview: mirrorView };
