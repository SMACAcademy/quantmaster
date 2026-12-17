/**
 * Matrices and determinants for `figure.type === 'matrix'` (checks in
 * utils/matrices.js): one to four matrices side by side, each in square
 * brackets (or between vertical bars for a determinant), optionally named
 * ("A =") and with a scalar in front ("1/5"). Columns are sized to their widest
 * entry and the numbers are right-aligned, as they are printed in textbooks.
 *
 * `matrixNodes` is shared with the simulation picture (matrixPlots.js).
 */

import { svgEl } from '../utils/dom.js';

const CHAR = 9.2;
const ROW = 30;
const PAD_X = 12;
const GAP = 30;
const MAX_WIDTH = 460;

const entryText = (x) => (typeof x === 'number' ? String(x).replace('-', '−') : x);
const textWidth = (text) => [...String(text)].length * CHAR;

/** The size of one item and a function drawing it with its top-left corner at (x, y). */
export function matrixNodes(item, { cls = 'mx' } = {}) {
  const rows = item.rows.map((row) => row.map(entryText));
  const cols = rows[0].length;
  const colW = Array.from({ length: cols }, (_, j) => Math.max(...rows.map((row) => textWidth(row[j]))) + 2 * PAD_X);
  const bodyW = colW.reduce((s, w) => s + w, 0) + 8;
  const bodyH = rows.length * ROW + 8;
  const labelText = item.label ? `${item.label} =` : '';
  const labelW = labelText ? textWidth(labelText) + 10 : 0;
  const scaleW = item.scale ? textWidth(item.scale) + 6 : 0;
  const width = labelW + scaleW + bodyW;
  const draw = (x, y) => {
    const nodes = [];
    const mid = y + bodyH / 2;
    if (labelText) nodes.push(svgEl('text', { x, y: mid, 'dominant-baseline': 'central', class: `${cls}-label`, text: labelText }));
    if (item.scale) nodes.push(svgEl('text', { x: x + labelW, y: mid, 'dominant-baseline': 'central', class: `${cls}-scale`, text: item.scale }));
    const left = x + labelW + scaleW;
    const right = left + bodyW;
    if (item.det) {
      nodes.push(svgEl('line', { x1: left + 1.5, x2: left + 1.5, y1: y, y2: y + bodyH, class: `${cls}-bracket` }));
      nodes.push(svgEl('line', { x1: right - 1.5, x2: right - 1.5, y1: y, y2: y + bodyH, class: `${cls}-bracket` }));
    } else {
      nodes.push(svgEl('path', { d: `M ${left + 7} ${y} H ${left + 1.5} V ${y + bodyH} H ${left + 7}`, class: `${cls}-bracket` }));
      nodes.push(svgEl('path', { d: `M ${right - 7} ${y} H ${right - 1.5} V ${y + bodyH} H ${right - 7}`, class: `${cls}-bracket` }));
    }
    let cx = left + 4;
    for (let j = 0; j < cols; j++) {
      rows.forEach((row, i) => {
        nodes.push(svgEl('text', { x: cx + colW[j] - PAD_X, y: y + 4 + i * ROW + ROW / 2, 'text-anchor': 'end', 'dominant-baseline': 'central', class: `${cls}-entry`, text: row[j] }));
      });
      cx += colW[j];
    }
    return nodes;
  };
  return { width, height: bodyH, draw };
}

export function renderMatrix(figure) {
  const items = figure.items.map((item) => matrixNodes(item));
  // Lay the items out left to right, starting a new line when one would not fit.
  const lines = [[]];
  let used = 0;
  for (const item of items) {
    const need = (lines[lines.length - 1].length ? GAP : 0) + item.width;
    if (lines[lines.length - 1].length && used + need > MAX_WIDTH) {
      lines.push([]);
      used = 0;
    }
    used += (lines[lines.length - 1].length ? GAP : 0) + item.width;
    lines[lines.length - 1].push(item);
  }
  const lineW = lines.map((line) => line.reduce((s, it) => s + it.width, 0) + GAP * (line.length - 1));
  const W = Math.max(...lineW) + 16;
  const nodes = [];
  let y = 8;
  lines.forEach((line, k) => {
    const h = Math.max(...line.map((it) => it.height));
    let x = (W - lineW[k]) / 2;
    for (const it of line) {
      nodes.push(...it.draw(x, y + (h - it.height) / 2));
      x += it.width + GAP;
    }
    y += h + 18;
  });
  const H = y - 10;
  return svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart-svg mx-svg', style: { maxWidth: `${Math.round(W * 1.15)}px` }, 'aria-hidden': 'true' }, nodes);
}
