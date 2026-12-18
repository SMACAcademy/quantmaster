/**
 * Network figures for `figure.type === 'network'`: lettered nodes joined by
 * one-way links, each with an arrowhead and its capacity, cost or amount in a
 * pill at the middle; optional arrows into or out of the network at a node.
 *
 *   { type: 'network',
 *     nodes: [{ id: 'S', x: 0, y: 1, ext?: { dir: 'in', label: '40', side: 'left' } }, ...],
 *     links: [{ from: 'S', to: 'A', label: '12', state?: 'path' | 'cut' | 'off' | 'full' }, ...] }
 *
 * Grid positions, the pixel layout and the checks are in
 * utils/reasoning/networks.js. A link's `state` marks it: `path` (a chosen
 * route, accent), `full` (running at capacity), `cut` (a bottleneck cut,
 * dashed in red), `off` (closed, faint and dashed). Colours come from theme
 * tokens (components.css, .net-*).
 */

import { svgEl } from '../utils/dom.js';
import { NET, networkFigureProblems, networkLayout } from '../utils/reasoning/networks.js';

/** Arrowhead triangle with its tip at (x, y), pointing along (ux, uy). */
function arrowHead(x, y, ux, uy, cls) {
  const len = 10;
  const half = 5;
  const bx = x - ux * len;
  const by = y - uy * len;
  const points = [
    [x, y],
    [bx - uy * half, by + ux * half],
    [bx + uy * half, by - ux * half]
  ]
    .map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`)
    .join(' ');
  return svgEl('polygon', { points, class: cls });
}

function pillNodes(pill, text, cls) {
  return [
    svgEl('rect', { x: pill.x - pill.w / 2, y: pill.y - pill.h / 2, width: pill.w, height: pill.h, rx: pill.h / 2, class: `net-pill${cls ? ` ${cls}` : ''}` }),
    svgEl('text', {
      x: pill.x,
      y: pill.y,
      'text-anchor': 'middle',
      'dominant-baseline': 'central',
      class: `net-pill-text${text === '?' || /^[a-z]$/.test(text) ? ' net-pill-text--unknown' : ''}`,
      style: { fontSize: `${NET.font}px` },
      text
    })
  ];
}

/** SVG children for a laid-out network (shared with the simulation's picture). */
export function networkNodes(lay) {
  const out = [];
  for (const l of lay.links) {
    const state = l.state ? ` net-link--${l.state}` : '';
    out.push(svgEl('line', { x1: l.x1, y1: l.y1, x2: l.x2, y2: l.y2, class: `net-link${state}` }));
    out.push(arrowHead(l.x2, l.y2, l.ux, l.uy, `net-arrow${l.state ? ` net-arrow--${l.state}` : ''}`));
  }
  for (const e of lay.exts) {
    out.push(svgEl('line', { x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2, class: 'net-link net-link--ext' }));
    out.push(arrowHead(e.x2, e.y2, e.ux, e.uy, 'net-arrow'));
  }
  for (const l of lay.links) if (l.pill) out.push(...pillNodes(l.pill, l.label, l.state ? `net-pill--${l.state}` : ''));
  for (const e of lay.exts) out.push(...pillNodes(e.pill, e.label, 'net-pill--ext'));
  for (const n of lay.nodes) {
    out.push(svgEl('circle', { cx: n.x, cy: n.y, r: NET.r, class: `net-node${n.mark ? ` net-node--${n.mark}` : ''}` }));
    out.push(svgEl('text', { x: n.x, y: n.y, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'net-node-label', text: n.label }));
  }
  return out;
}

export function renderNetwork(figure) {
  if (networkFigureProblems(figure).length) return null;
  const lay = networkLayout(figure);
  const { minX, minY, width, height } = lay.frame;
  return svgEl(
    'svg',
    { viewBox: `${minX.toFixed(1)} ${minY.toFixed(1)} ${width.toFixed(1)} ${height.toFixed(1)}`, class: 'chart-svg net-svg', 'aria-hidden': 'true', style: { maxWidth: `${Math.round(width * 1.15)}px` } },
    networkNodes(lay)
  );
}
