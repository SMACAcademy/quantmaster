/**
 * Probability trees, for `figure.type === 'probtree'` (shape and checks in
 * utils/probability/probTree.js) and for the `probtree` picture of the Bayes
 * tree simulation (simulations/expectationBayes.js), dispatched from
 * reasoningPlotsFinal.js.
 *
 * The tree grows left to right: one column of labels per level, each branch a
 * straight line with its probability printed on it (on a halo, so it reads
 * over the line). Marked leaves (the evidence in a Bayes question) are boxed
 * and their last branch drawn heavier, so they stand out without colour.
 * With `products`, each path's product is printed at its leaf. Column widths
 * follow the longest label, so the tree stays as narrow as it can on a phone.
 */

import { el, svgEl } from '../utils/dom.js';
import { depthOf, leafPaths } from '../utils/probability/probTree.js';
import { fracText } from '../utils/probability/fractions.js';

const ROW = 36;
const GAP = 84;
const ROOT_X = 8;
const CHAR = 7.6;

const textWidth = (text) => String(text).length * CHAR;

/** Lays the tree out: every node with its level, row position and parent. */
function layout(figure) {
  const depth = depthOf(figure.branches);
  const top = figure.stages ? 34 : 12;
  const nodes = [];
  let leaf = 0;
  const place = (branches, level, parent) =>
    branches.map((b) => {
      const node = { label: b.label, p: b.p, mark: Boolean(b.mark), level, parent };
      nodes.push(node);
      if (b.children?.length) {
        const kids = place(b.children, level + 1, node);
        node.y = (kids[0].y + kids[kids.length - 1].y) / 2;
      } else {
        node.y = top + (leaf + 0.5) * ROW;
        leaf += 1;
      }
      return node;
    });
  const firsts = place(figure.branches, 1, null);
  const rootY = (firsts[0].y + firsts[firsts.length - 1].y) / 2;
  // Column k holds the labels of level k; its width is the longest of them.
  const start = [];
  const end = [];
  for (let k = 1; k <= depth; k++) {
    const width = Math.max(...nodes.filter((n) => n.level === k).map((n) => textWidth(n.label))) + 8;
    start[k] = (k === 1 ? ROOT_X : end[k - 1]) + GAP;
    end[k] = start[k] + width;
  }
  const products = figure.products ? leafPaths(figure.branches).map((path) => `= ${fracText(path.product)}`) : [];
  const productWidth = products.length ? Math.max(...products.map(textWidth)) + 14 : 0;
  const width = Math.ceil(Math.max(end[depth] + productWidth + 10, 240));
  const height = Math.ceil(top + leaf * ROW + 8);
  return { depth, top, nodes, rootY, start, end, products, width, height };
}

/** The tree as an SVG element. `extraClass` sizes it for a figure or the simulation. */
export function probTreeSvg(figure, extraClass = '') {
  const { depth, nodes, rootY, start, end, products, width, height } = layout(figure);
  const lines = [];
  const probs = [];
  const labels = [];
  for (const node of nodes) {
    const x1 = node.parent ? end[node.level - 1] - 2 : ROOT_X;
    const y1 = node.parent ? node.parent.y : rootY;
    const x2 = start[node.level] - 4;
    const leafMark = node.mark ? ' pt-line--mark' : '';
    lines.push(svgEl('line', { x1, y1, x2, y2: node.y, class: `pt-line${leafMark}` }));
    // Past the middle of the branch, where siblings have spread apart; above a rising
    // branch and below a falling one, so two siblings' numbers never meet.
    const t = 0.58;
    const side = node.y > y1 ? 11 : -11;
    probs.push(svgEl('text', { x: x1 + t * (x2 - x1), y: y1 + t * (node.y - y1) + side, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: node.p === '?' ? 'pt-prob pt-prob--ask' : 'pt-prob', text: node.p }));
    if (node.mark) {
      labels.push(svgEl('rect', { x: start[node.level] - 3, y: node.y - 12, width: textWidth(node.label) + 6, height: 24, rx: 4, class: 'pt-mark' }));
    }
    labels.push(svgEl('text', { x: start[node.level], y: node.y, 'dominant-baseline': 'central', class: node.mark ? 'pt-label pt-label--mark' : 'pt-label', text: node.label }));
  }
  const leaves = nodes.filter((n) => n.level === depth);
  const productText = products.map((text, i) =>
    svgEl('text', { x: end[depth] + 6, y: leaves[i].y, 'dominant-baseline': 'central', class: leaves[i].mark ? 'pt-product pt-product--mark' : 'pt-product', text })
  );
  const stages = (figure.stages || []).map((stage, i) =>
    svgEl('text', { x: (start[i + 1] + end[i + 1]) / 2, y: 14, 'text-anchor': 'middle', class: 'pt-stage', text: stage })
  );
  return svgEl('svg', { viewBox: `0 0 ${width} ${height}`, class: `chart-svg pt-svg ${extraClass}`.trim(), 'aria-hidden': 'true' }, [
    ...stages,
    ...lines,
    svgEl('circle', { cx: ROOT_X, cy: rootY, r: 4, class: 'pt-root' }),
    ...labels,
    ...probs,
    ...productText
  ]);
}

export function renderProbTree(figure) {
  return probTreeSvg(figure);
}

/**
 * The simulation's picture: one tree, or the tree and its Bayes reversal one
 * above the other, each with a heading:
 *   { kind: 'probtree', trees: [{ title, tree }], summary }
 */
function probTreePlot(plot) {
  return el(
    'div.sim-figure.pt-sim',
    { role: 'img', 'aria-label': plot.summary },
    plot.trees.map(({ title, tree }) => el('div.pt-sim__tree', {}, [el('p.pt-sim__title', { text: title }), probTreeSvg(tree, 'sim-plot')]))
  );
}

export const probTreePlots = { probtree: probTreePlot };
