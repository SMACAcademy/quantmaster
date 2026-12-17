/**
 * Mirror and water images of figures, and paper cutting and punching, as
 * question figures.
 *
 * Mirror images use the figure model of utils/reasoning/figures.js: a cell of
 * elements. An upright mirror beside the figure (to its right or its left: the
 * image is the same) swaps left and right; water below it swaps top and
 * bottom; a mirror image then seen in water is both, which is a half turn.
 *
 *   { type: 'mirrorfig', view, cell: { parts }, choices: [{ label, parts }] }
 *   view: 'mirror-right' | 'mirror-left' | 'water' | 'mirror-water'
 *
 * Paper (utils/reasoning/foldPunch.js):
 *
 *   { type: 'punch', layout: 'unfold', folds, punches, choices: [{ label, holes }] }
 *       fold, punch (or cut), and pick the opened sheet
 *   { type: 'punch', layout: 'refold', folds, holes, choices: [{ label, punches }] }
 *       the opened sheet is given: pick the punch on the folded paper that made it
 *
 * Wrong options are the answer with one named mistake (see MIRROR_MISTAKES and
 * unfoldHoles). The solvers here do not use those rules: a mirror image is
 * found by moving every drawn point, and a punched sheet by folding every
 * point of the sheet onto the folded paper.
 */

import { cellKey, cellProblems, compact, describeCell, elementPrims, norm, reflectCell, reflectEl, rotateCell } from './figures.js';
import {
  DIFFERENT,
  SAME,
  compactHole,
  describeHoles,
  editPattern,
  foldShort,
  foldStates,
  holeKey,
  openedByLayers,
  punchProblems,
  rasterDiff,
  rasterHoles,
  sheetHolesProblems,
  unfoldHoles
} from './foldPunch.js';

export const VIEWS = ['mirror-right', 'mirror-left', 'water', 'mirror-water'];
export const LABELS = ['(a)', '(b)', '(c)', '(d)', '(e)'];
const asCell = (els) => ({ parts: els.map(norm) });
const compactCell = (c) => ({ parts: c.parts.map(compact) });

/* ------------------------------ mirror and water ------------------------------ */

/** The axes a view flips: 'v' (left and right swap), 'h' (top and bottom swap). */
export const viewAxes = (view) => (view === 'water' ? ['h'] : view === 'mirror-water' ? ['v', 'h'] : ['v']);

/** The image of a cell in a view. */
export function imageOf(c, view) {
  return viewAxes(view).reduce((acc, axis) => reflectCell(acc, axis), c);
}

/** Where a part goes in a view, keeping its own turn and flip (the "moved but not flipped" slip). */
const moveOnly = (e, axes) => axes.reduce((acc, axis) => ({ ...acc, pos: reflectEl({ ...acc }, axis).pos }), norm(e));
/** A part flipped as the view flips it, but left in its place. */
const flipOnly = (e, axes) => ({ ...axes.reduce((acc, axis) => reflectEl(acc, axis), norm(e)), pos: norm(e).pos });

/**
 * A wrong option for a mirror question, from the original cell:
 *   { as: 'mirror' | 'water' | 'both' }  the image in a different view
 *   { turn: k }       the figure turned k × 45° clockwise instead of mirrored
 *   { keep: true }    the figure copied unchanged
 *   { moveOnly: [i] } parts i moved to their mirrored places but not flipped (all parts when the list is empty)
 *   { flipOnly: [i] } parts i flipped but left in their places
 */
export function mirrorMistake(c, view, o) {
  const axes = viewAxes(view);
  if (o.as) return imageOf(c, { mirror: 'mirror-right', water: 'water', both: 'mirror-water' }[o.as]);
  if (o.turn) return rotateCell(c, o.turn);
  if (o.keep) return { parts: c.parts.map(norm) };
  const answer = imageOf(c, view);
  const pick = (list) => (i) => !list.length || list.includes(i);
  if (o.moveOnly) return { parts: c.parts.map((e, i) => (pick(o.moveOnly)(i) ? moveOnly(e, axes) : answer.parts[i])) };
  if (o.flipOnly) return { parts: c.parts.map((e, i) => (pick(o.flipOnly)(i) ? flipOnly(e, axes) : answer.parts[i])) };
  throw new Error(`unknown mirror mistake ${JSON.stringify(o)}`);
}

/* An independent mirror: move every drawn point, and compare pictures point by point. */
const r4 = (v) => Math.round(v * 1e4);
const primsKey = (prims) =>
  prims
    .map((p) => `${p.kind}${p.style || ''}${p.closed ? 'c' : 'o'}:${[...new Set(p.pts.map(([x, y]) => `${r4(x)},${r4(y)}`))].sort().join(' ')}`)
    .sort()
    .join(';');
const drawn = (c) => c.parts.flatMap((e) => elementPrims(e));
const MOVE = { v: ([x, y]) => [1 - x, y], h: ([x, y]) => [x, 1 - y] };
export function pointImageKey(c, view) {
  const axes = viewAxes(view);
  return primsKey(drawn(c).map((p) => ({ ...p, pts: p.pts.map((pt) => axes.reduce((acc, a) => MOVE[a](acc), pt)) })));
}
export const pictureKey = (c) => primsKey(drawn(c));

/** The labels of the answer figures that show the image (from the drawn points alone). */
export function solveMirrorFigure(figure) {
  const want = pointImageKey(figure.cell, figure.view);
  return figure.choices.filter((ch) => pictureKey({ parts: ch.parts.map(norm) }) === want).map((ch) => ch.label);
}

const VIEW_WORDS = {
  'mirror-right': 'An upright mirror stands to the right of the problem figure.',
  'mirror-left': 'An upright mirror stands to the left of the problem figure.',
  water: 'Water lies below the problem figure.',
  'mirror-water': 'An upright mirror stands to the right of the problem figure, and its image is then seen in water below.'
};

export function describeMirrorFigure(figure) {
  const choices = figure.choices.map((ch) => `${ch.label}: ${describeCell({ parts: ch.parts.map(norm) })}`).join('. ');
  return `${VIEW_WORDS[figure.view]} Problem figure: ${describeCell({ parts: figure.cell.parts.map(norm) })}. Answer figures. ${choices}.`;
}

export function mirrorFigureProblems(figure) {
  if (!VIEWS.includes(figure.view)) return [`view must be one of ${VIEWS.join(', ')}`];
  if (!figure.cell || !Array.isArray(figure.cell.parts)) return ['a mirror figure needs a problem cell'];
  const problems = cellProblems(figure.cell).map((p) => `problem figure: ${p}`);
  const choices = figure.choices || [];
  if (choices.length < 4 || choices.length > 5) problems.push('give 4 or 5 answer figures');
  const labels = choices.map((c) => c.label);
  if (labels.some((l) => typeof l !== 'string' || !l) || new Set(labels).size !== labels.length) problems.push('answer figures need different labels');
  choices.forEach((c, i) => {
    if (!Array.isArray(c.parts)) problems.push(`answer figure ${i + 1} needs parts`);
    else cellProblems(c).forEach((p) => problems.push(`answer figure ${c.label}: ${p}`));
  });
  if (!problems.length) {
    const keys = choices.map(cellKey);
    if (new Set(keys).size !== keys.length) problems.push('two answer figures look the same');
    if (cellKey(imageOf(figure.cell, figure.view)) === cellKey(figure.cell)) problems.push('the image looks the same as the figure: nothing to ask');
  }
  return problems;
}

/* ------------------------------ paper ------------------------------ */

const LAYOUTS = ['unfold', 'refold'];

export function punchFigureProblems(figure) {
  if (!LAYOUTS.includes(figure.layout)) return [`layout must be one of ${LAYOUTS.join(', ')}`];
  if (!Array.isArray(figure.folds) || figure.folds.length < 1 || figure.folds.length > 3) return ['fold the paper 1 to 3 times'];
  if (!foldStates(figure.folds)) return ['a fold is not a line of symmetry of the folded paper'];
  const problems = [];
  const choices = figure.choices || [];
  if (choices.length < 4 || choices.length > 5) problems.push('give 4 or 5 answer figures');
  const labels = choices.map((c) => c.label);
  if (labels.some((l) => typeof l !== 'string' || !l) || new Set(labels).size !== labels.length) problems.push('answer figures need different labels');
  let rasters = [];
  if (figure.layout === 'unfold') {
    problems.push(...punchProblems(figure.folds, figure.punches || []));
    choices.forEach((c) => sheetHolesProblems(c.holes || []).forEach((p) => problems.push(`answer figure ${c.label}: ${p}`)));
    if (!problems.length) rasters = choices.map((c) => rasterHoles(c.holes));
  } else {
    problems.push(...sheetHolesProblems(figure.holes || []).map((p) => `opened sheet: ${p}`));
    if (!(figure.holes || []).length) problems.push('the opened sheet needs holes');
    choices.forEach((c) => punchProblems(figure.folds, c.punches || []).forEach((p) => problems.push(`answer figure ${c.label}: ${p}`)));
    if (!problems.length) rasters = choices.map((c) => openedByLayers(figure.folds, c.punches));
  }
  for (let i = 0; i < rasters.length; i++) {
    for (let j = i + 1; j < rasters.length; j++) {
      if (rasterDiff(rasters[i], rasters[j]) < DIFFERENT) problems.push(`answer figures ${labels[i]} and ${labels[j]} look the same`);
    }
  }
  return problems;
}

/** The labels of the answer figures that are right, found by folding every point of the sheet (not by unfolding the holes). */
export function solvePunchFigure(figure) {
  if (figure.layout === 'unfold') {
    const target = openedByLayers(figure.folds, figure.punches);
    return figure.choices.filter((c) => rasterDiff(rasterHoles(c.holes), target) <= SAME).map((c) => c.label);
  }
  const target = rasterHoles(figure.holes);
  return figure.choices.filter((c) => rasterDiff(openedByLayers(figure.folds, c.punches), target) <= SAME).map((c) => c.label);
}

const foldList = (folds) => folds.map((f, i) => `${i + 1}: ${foldShort(f)}`).join('; ');

export function describePunchFigure(figure) {
  const folds = `A square sheet is folded ${figure.folds.length === 1 ? 'once' : `${figure.folds.length} times`} (${foldList(figure.folds)}).`;
  if (figure.layout === 'unfold') {
    return `${folds} Then it is punched through every layer: ${describeHoles(figure.punches)}. Answer figures, the opened sheet. ${figure.choices.map((c) => `${c.label}: ${describeHoles(c.holes)}`).join('. ')}.`;
  }
  return `${folds} Opened, the sheet shows ${describeHoles(figure.holes)}. Answer figures, the folded paper punched. ${figure.choices.map((c) => `${c.label}: ${describeHoles(c.punches)}`).join('. ')}.`;
}

/* ------------------------------ question specs ------------------------------ */

/**
 * Build a question's figure from its spec (tests/fixtures/figureImages.js
 * lists the kinds). Returns the figure (without caption and summary), the
 * answer and the label of the option that shows it.
 *
 *   mirror  view, cell (elements); options { answer: true } or a mirror mistake
 *   unfold  folds, punches; options { answer: true }, or the answer with
 *           mistakes { skip, slide, cross } (fold indices) and pattern edits
 *           { mirror, turn, drop, add }, or explicit { holes }
 *   refold  folds, punches (the answer); options { answer: true } or
 *           { punches } (another punch on the folded paper)
 */
export function buildImagesQuestion(spec) {
  const answerLabel = LABELS[spec.options.findIndex((o) => o.answer)];
  if (spec.kind === 'mirror') {
    const c = asCell(spec.cell);
    const answer = imageOf(c, spec.view);
    const choices = spec.options.map((o, i) => ({ label: LABELS[i], ...compactCell(o.answer ? answer : mirrorMistake(c, spec.view, o)) }));
    return { figure: { type: 'mirrorfig', view: spec.view, cell: compactCell(c), choices }, answer, answerLabel };
  }
  if (spec.kind === 'unfold') {
    const answer = unfoldHoles(spec.folds, spec.punches);
    const choices = spec.options.map((o, i) => {
      let holes = answer;
      if (o.holes) holes = o.holes;
      else if (o.punchesAs) holes = unfoldHoles(spec.folds, o.punchesAs);
      else if (!o.answer) holes = editPattern(unfoldHoles(spec.folds, spec.punches, { skip: o.skip, slide: o.slide, cross: o.cross }), o);
      return { label: LABELS[i], holes: holes.map(compactHole) };
    });
    return { figure: { type: 'punch', layout: 'unfold', folds: [...spec.folds], punches: spec.punches.map(compactHole), choices }, answer, answerLabel };
  }
  if (spec.kind === 'refold') {
    const holes = unfoldHoles(spec.folds, spec.punches);
    const choices = spec.options.map((o, i) => ({ label: LABELS[i], punches: (o.answer ? spec.punches : o.punches).map(compactHole) }));
    return { figure: { type: 'punch', layout: 'refold', folds: [...spec.folds], holes: holes.map(compactHole), choices }, answer: spec.punches, answerLabel };
  }
  throw new Error(`unknown kind ${spec.kind}`);
}

/** Answer figures that show the same picture as `answer` (for tests and generators). */
export function sameHoles(a, b) {
  return rasterDiff(rasterHoles(a), rasterHoles(b)) <= SAME && a.length === b.length && a.every((h) => b.some((g) => holeKey(g) === holeKey(h)));
}

