/**
 * Probability trees (`figure.type === 'probtree'`, drawn by
 * components/probTreeFigure.js): the shape, its checks and the path products.
 *
 *   { type: 'probtree',
 *     stages?: ['Urn', 'Ball'],          one heading per level of branches
 *     branches: [{ label, p, mark?, children?: [...] }],
 *     products?: true,                   print each path's product at its leaf
 *     caption, ariaSummary }
 *
 * `p` is a fraction as text ("3/5", "1") or "?" for the one branch a question
 * asks for. Branches out of one point must add up to 1 (or to less than 1 when
 * one of them is "?"). Every path has the same number of levels (one to
 * three), a point has two to four branches, and there are at most nine leaves,
 * so the tree stays readable on a phone. `mark` picks out leaves (the paths
 * that make up the evidence in a Bayes question); it goes on leaves only.
 */

import { ONE, equal, frac, fracText, mul, parseFrac, sum, value } from './fractions.js';

export const MAX_LEAVES = 9;
export const MAX_DEPTH = 3;
export const MAX_LABEL = 14;

/** The depth of a branch list (1 for a list of leaves). */
export function depthOf(branches) {
  return 1 + Math.max(0, ...branches.map((b) => (b.children?.length ? depthOf(b.children) : 0)));
}

/** Every root-to-leaf path: the labels, the probabilities as text, the product (null if a "?" is on it) and the leaf's mark. */
export function leafPaths(branches, before = { labels: [], probs: [] }) {
  return branches.flatMap((b) => {
    const here = { labels: [...before.labels, b.label], probs: [...before.probs, b.p] };
    if (b.children?.length) return leafPaths(b.children, here);
    const parsed = here.probs.map(parseFrac);
    const product = parsed.every(Boolean) ? parsed.reduce(mul, ONE) : null;
    return [{ ...here, product, mark: Boolean(b.mark) }];
  });
}

/** The sum of the marked paths' products, as a fraction (null if any is unknown). */
export function markedTotal(figure) {
  const marked = leafPaths(figure.branches).filter((path) => path.mark);
  if (!marked.length || marked.some((path) => !path.product)) return null;
  return sum(marked.map((path) => path.product));
}

function levelProblems(branches, where, depth, out) {
  if (!Array.isArray(branches) || branches.length < 2 || branches.length > 4) {
    out.push(`${where}: a point needs two to four branches`);
    return;
  }
  const known = [];
  let unknown = 0;
  for (const b of branches) {
    const at = `${where} → ${b?.label ?? '?'}`;
    if (typeof b?.label !== 'string' || !b.label.trim()) out.push(`${at}: every branch needs a label`);
    else if (b.label.length > MAX_LABEL) out.push(`${at}: labels are at most ${MAX_LABEL} characters, so they fit on a phone`);
    if (b.p === '?') unknown += 1;
    else {
      const p = parseFrac(b.p);
      if (!p || value(p) <= 0 || value(p) > 1) out.push(`${at}: p must be a fraction such as "3/5", above 0 and at most 1, or "?"`);
      else known.push(p);
    }
    if (b.children?.length) {
      if (b.mark) out.push(`${at}: only leaves can be marked`);
      levelProblems(b.children, at, depth + 1, out);
    }
  }
  if (unknown > 1) out.push(`${where}: at most one branch from a point can be "?"`);
  if (known.length === branches.length) {
    if (!equal(sum(known), ONE)) out.push(`${where}: the branches add up to ${fracText(sum(known))}, not 1`);
  } else if (unknown === 1 && known.length === branches.length - 1 && value(sum(known)) >= 1) {
    out.push(`${where}: the known branches already add up to 1 or more`);
  }
}

/** Problems with a probtree figure, as text; empty if it can be drawn. */
export function probTreeProblems(figure) {
  const out = [];
  if (!figure || !Array.isArray(figure.branches)) return ['a probability tree needs branches'];
  levelProblems(figure.branches, 'tree', 1, out);
  if (out.length) return out;
  const depth = depthOf(figure.branches);
  const paths = leafPaths(figure.branches);
  if (depth > MAX_DEPTH) out.push(`a probability tree has at most ${MAX_DEPTH} levels`);
  if (paths.some((path) => path.labels.length !== depth)) out.push('every path of a probability tree must have the same number of levels');
  if (paths.length > MAX_LEAVES) out.push(`a probability tree has at most ${MAX_LEAVES} leaves`);
  if (figure.stages !== undefined && (!Array.isArray(figure.stages) || figure.stages.length !== depth || figure.stages.some((s) => typeof s !== 'string' || !s.trim()))) {
    out.push('stages must name each level of the tree');
  }
  if (figure.products && paths.some((path) => !path.product)) out.push('path products need every probability on the path');
  return out;
}

/** A tree for a two-cause, two-outcome Bayes question, with the evidence leaves marked. */
export function bayesTree({ causes, outcomes, priors, likelihoods, stages, products = false }) {
  return {
    type: 'probtree',
    ...(stages ? { stages } : {}),
    branches: causes.map((cause, i) => ({
      label: cause,
      p: fracText(priors[i]),
      children: outcomes.map((outcome, j) => ({
        label: outcome,
        p: fracText(j === 0 ? likelihoods[i] : frac(likelihoods[i].d - likelihoods[i].n, likelihoods[i].d)),
        ...(j === 0 ? { mark: true } : {})
      }))
    })),
    ...(products ? { products: true } : {})
  };
}
