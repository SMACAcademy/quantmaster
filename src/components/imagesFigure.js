/**
 * Mirror and water images of figures (`type: 'mirrorfig'`) and paper cutting
 * and punching (`type: 'punch'`), drawn from utils/reasoning/figureImages.js
 * and foldPunch.js, black on white so they print.
 *
 *   mirrorfig        the problem figure with its mirror (an upright line with
 *                    hatching behind it) or water (a wavy line below), then
 *                    answer figures (a) to (d)
 *   punch 'unfold'   each fold (the part that moves shaded, the fold line
 *                    dashed, an arrow from where it goes), the folded paper
 *                    punched, then the opened sheets (a) to (d)
 *   punch 'refold'   each fold, the folded paper, the opened sheet; then the
 *                    folded paper punched four ways, (a) to (d)
 *
 * The panels are exported for the simulation's pictures
 * (components/reasoningPlotsImages.js).
 */

import { svgEl } from '../utils/dom.js';
import { CELL, cellNodes, hatchDefs } from './figuresFigure.js';
import { mirrorFigureProblems, punchFigureProblems } from '../utils/reasoning/figureImages.js';
import { clipToConvex, foldStates, holePolygon, reflectPoint, side } from '../utils/reasoning/foldPunch.js';

const GAP = 14;
const LABEL = 20;
const RULE = 18;
let counter = 0;

const pts = (list) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
const at = (x, y, P) => ([u, v]) => [x + u * P, y + v * P];
const label = (x, y, text, cls = 'fig-label') => svgEl('text', { x, y, 'text-anchor': 'middle', class: cls, text });

/* ------------------------------ paper panels ------------------------------ */

/** The ends of a fold line where it crosses the paper. */
function lineEnds(region, line) {
  const out = [];
  for (let i = 0; i < region.length; i++) {
    const a = region[i];
    const b = region[(i + 1) % region.length];
    const fa = side(a, line);
    const fb = side(b, line);
    if (Math.abs(fa) < 1e-9) out.push(a);
    else if (fa * fb < 0) {
      const t = fa / (fa - fb);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    }
  }
  if (out.length < 2) return null;
  // The two points farthest apart.
  let best = [out[0], out[1]];
  let d = -1;
  for (const p of out) for (const q of out) {
    const dd = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (dd > d) [d, best] = [dd, [p, q]];
  }
  return best;
}

const centroid = (poly) => [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length];

/** A curved arrow from the part that moves to where it lands. */
function foldArrow(step, map, P) {
  const a = centroid(step.moving);
  const b = reflectPoint(a, step.line);
  const [ax, ay] = map(a);
  const [bx, by] = map(b);
  const len = Math.hypot(bx - ax, by - ay) || 1;
  // Bow the arrow towards the top (or the left, for an up-down fold).
  let [nx, ny] = [-(by - ay) / len, (bx - ax) / len];
  if (ny > 0.01 || (Math.abs(ny) <= 0.01 && nx > 0)) [nx, ny] = [-nx, -ny];
  const bow = Math.min(0.2 * P, 0.45 * len);
  const [cx, cy] = [(ax + bx) / 2 + nx * bow, (ay + by) / 2 + ny * bow];
  // The head points along the curve's last stretch.
  const [tx, ty] = [bx - cx, by - cy];
  const tl = Math.hypot(tx, ty) || 1;
  const [ux, uy] = [tx / tl, ty / tl];
  const h = 6;
  const head = [[bx, by], [bx - ux * h - uy * h * 0.6, by - uy * h + ux * h * 0.6], [bx - ux * h + uy * h * 0.6, by - uy * h - ux * h * 0.6]];
  return [
    svgEl('path', { d: `M ${ax.toFixed(1)} ${ay.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`, class: 'punch-arrow' }),
    svgEl('polygon', { points: pts(head), class: 'punch-arrow-head' })
  ];
}

/** One fold: the paper before it, the part that moves shaded, the fold line and the arrow. */
export function foldPanel(step, x, y, P) {
  const map = at(x, y, P);
  const ends = lineEnds(step.region, step.line);
  return [
    svgEl('rect', { x, y, width: P, height: P, class: 'paper-ghost' }),
    svgEl('polygon', { points: pts(step.region.map(map)), class: 'paper-sheet' }),
    svgEl('polygon', { points: pts(step.moving.map(map)), class: 'paper-moving' }),
    ends ? svgEl('line', { x1: map(ends[0])[0], y1: map(ends[0])[1], x2: map(ends[1])[0], y2: map(ends[1])[1], class: 'paper-fold-line' }) : null,
    ...foldArrow(step, map, P)
  ];
}

const holeNodes = (holes, map, cls, region) =>
  holes.map((h) => {
    const poly = region ? clipToConvex(holePolygon(h), region) : holePolygon(h);
    return poly.length >= 3 ? svgEl('polygon', { points: pts(poly.map(map)), class: cls }) : null;
  });

/** The folded paper where it lies on the sheet, with any punches through it (a cut shows only its part on the paper). */
export function foldedPanel(region, punches, x, y, P, cls = 'punch-hole') {
  const map = at(x, y, P);
  return [
    svgEl('rect', { x, y, width: P, height: P, class: 'paper-ghost' }),
    svgEl('polygon', { points: pts(region.map(map)), class: 'paper-sheet' }),
    ...holeNodes(punches, map, cls, region)
  ];
}

/** An open sheet with its holes; `fresh` holes (just added) take the accent. */
export function sheetPanel(holes, x, y, P, { fresh = [], region = null } = {}) {
  const map = at(x, y, P);
  const isFresh = new Set(fresh.map((h) => JSON.stringify(h)));
  return [
    region ? svgEl('rect', { x, y, width: P, height: P, class: 'paper-ghost' }) : null,
    svgEl('polygon', { points: pts((region || [[0, 0], [1, 0], [1, 1], [0, 1]]).map(map)), class: 'paper-sheet' }),
    ...holes.map((h) => {
      const poly = region ? clipToConvex(holePolygon(h), region) : holePolygon(h);
      if (poly.length < 3) return null;
      return svgEl('polygon', { points: pts(poly.map(map)), class: isFresh.has(JSON.stringify(h)) ? 'punch-hole punch-hole--new' : 'punch-hole' });
    })
  ];
}

const rowWidth = (n, size, gap = GAP) => n * size + (n - 1) * gap;
const isCut = (figure, states) => (figure.punches || []).some((h) => holePolygon(h).some((p) => states.steps.some((s) => (s.fold === 'right' || s.fold === 'bottom' ? -1 : 1) * side(p, s.line) < -1e-6)));

export function renderPunch(figure) {
  if (punchFigureProblems(figure).length) return null;
  const states = foldStates(figure.folds);
  const n = figure.folds.length;
  const P = n >= 3 ? 64 : 76;
  const A = 80;
  const top = [];
  states.steps.forEach((step, i) => top.push({ draw: (x, y) => foldPanel(step, x, y, P), title: `Fold ${i + 1}` }));
  if (figure.layout === 'unfold') {
    top.push({ draw: (x, y) => foldedPanel(states.region, figure.punches, x, y, P), title: isCut(figure, states) ? 'Cut' : 'Punch' });
  } else {
    top.push({ draw: (x, y) => foldedPanel(states.region, [], x, y, P), title: 'Folded' });
    top.push({ draw: (x, y) => sheetPanel(figure.holes, x, y, P), title: 'Opened' });
  }
  const topW = rowWidth(top.length, P);
  const answerW = rowWidth(figure.choices.length, A);
  const width = Math.max(topW, answerW) + 8;
  const nodes = [];
  let y = 4;
  const x0 = (width - topW) / 2;
  top.forEach((panel, i) => {
    const x = x0 + i * (P + GAP);
    nodes.push(...panel.draw(x, y));
    nodes.push(label(x + P / 2, y + P + 15, panel.title, 'fig-number'));
    if (i) nodes.push(label(x - GAP / 2, y + P / 2 + 5, '›', 'punch-step'));
  });
  y += P + LABEL + RULE;
  nodes.push(svgEl('line', { x1: 4, y1: y - RULE / 2, x2: width - 4, y2: y - RULE / 2, class: 'fig-divider' }));
  const ax0 = (width - answerW) / 2;
  figure.choices.forEach((c, i) => {
    const x = ax0 + i * (A + GAP);
    nodes.push(...(figure.layout === 'unfold' ? sheetPanel(c.holes, x, y, A) : foldedPanel(states.region, c.punches, x, y, A)));
    nodes.push(label(x + A / 2, y + A + 16, c.label));
  });
  y += A + LABEL + 2;
  return svgEl('svg', { viewBox: `0 0 ${width.toFixed(1)} ${y}`, class: 'chart-svg punch-svg', 'aria-hidden': 'true' }, nodes);
}

/* ------------------------------ mirror and water ------------------------------ */

/** An upright mirror at x, from y1 to y2, hatched on its back (`back` = +1 for the right, -1 for the left). */
export function mirrorNodes(x, y1, y2, back) {
  const nodes = [svgEl('line', { x1: x, y1, x2: x, y2, class: 'img-mirror' })];
  for (let y = y1 + 4; y < y2 - 2; y += 8) nodes.push(svgEl('line', { x1: x, y1: y, x2: x + back * 6, y2: y + 6, class: 'img-mirror-hatch' }));
  return nodes;
}

/** A level water line at y, from x1 to x2. */
export function waterNodes(x1, x2, y) {
  let d = `M ${x1} ${y}`;
  for (let x = x1; x < x2; x += 12) d += ` q 3 -4 6 0 t 6 0`;
  return [svgEl('path', { d, class: 'img-water' }), svgEl('path', { d: d.replace(`M ${x1} ${y}`, `M ${x1} ${y + 6}`), class: 'img-water img-water--faint' })];
}

export function renderMirrorFig(figure) {
  if (mirrorFigureProblems(figure).length) return null;
  const hatchId = `img-hatch-${(counter += 1)}`;
  const S = 96;
  const A = CELL;
  const answerW = rowWidth(figure.choices.length, A, 12);
  const width = Math.max(answerW, S + 80) + 8;
  const nodes = [];
  const x = (width - S) / 2;
  let y = 6;
  nodes.push(svgEl('rect', { x, y, width: S, height: S, rx: 3, class: 'fig-frame' }), ...cellNodes(figure.cell, x, y, S, hatchId));
  const water = figure.view === 'water' || figure.view === 'mirror-water';
  if (figure.view !== 'water') {
    const left = figure.view === 'mirror-left';
    const mx = left ? x - 14 : x + S + 14;
    nodes.push(...mirrorNodes(mx, y - 2, y + S + 2, left ? -1 : 1));
    nodes.push(svgEl('text', { x: mx + (left ? -16 : 16), y: y + S / 2 + 4, 'text-anchor': 'middle', class: 'img-tag', text: 'M' }));
  }
  y += S;
  if (water) {
    nodes.push(...waterNodes(x - 6, x + S + 6, y + 12));
    y += 22;
  }
  y += RULE;
  nodes.push(svgEl('line', { x1: 4, y1: y - RULE / 2, x2: width - 4, y2: y - RULE / 2, class: 'fig-divider' }));
  const ax0 = (width - answerW) / 2;
  figure.choices.forEach((c, i) => {
    const cx = ax0 + i * (A + 12);
    nodes.push(svgEl('rect', { x: cx, y, width: A, height: A, rx: 3, class: 'fig-frame' }), ...cellNodes(c, cx, y, A, hatchId), label(cx + A / 2, y + A + 15, c.label));
  });
  y += A + LABEL + 2;
  return svgEl('svg', { viewBox: `0 0 ${width} ${y}`, class: 'chart-svg figures-svg', 'aria-hidden': 'true' }, [hatchDefs(hatchId), ...nodes]);
}

