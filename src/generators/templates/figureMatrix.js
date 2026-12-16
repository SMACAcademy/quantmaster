/**
 * Figure matrices and pattern completion (utils/reasoning/figures.js).
 *
 * Each template draws a question spec of the kind the hand-written questions
 * use (tests/fixtures/figureMatrix.js) and builds its figure with
 * buildQuestionFigure. `verify` does not use the rule that made the question:
 * it hands the pictures to the solver (solveMatrix or solvePattern), which
 * finds every rule of its families that fits the cells shown and must
 * predict exactly one figure, shown by exactly the keyed option.
 */

import {
  AROUND,
  CORNERS,
  LABELS,
  applyEdits,
  buildPattern,
  buildQuestionFigure,
  cellKey,
  describeCell,
  describeElement,
  describeFigure,
  figuresFigureProblems,
  moreSides,
  norm,
  solveMatrix,
  solvePattern
} from '../../utils/reasoning/figures.js';

const TOPIC = 'figure-matrix';
const FOUR = LABELS.slice(0, 4);
const MATRIX = 'Which answer figure fits the missing cell (?) of the matrix?';
const PATTERN = 'Which answer figure completes the pattern, filling the missing quarter (?)?';

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const sound = (figure) => !figuresFigureProblems(figure).length;
const withSummary = (figure, caption) => ({ ...figure, caption, ariaSummary: describeFigure(figure) });
const mistakesOf = (spec) => spec.options.map((o, i) => (o.answer ? null : { value: FOUR[i], why: o.why })).filter(Boolean);
const whyNot = (spec) => `Why not the others: ${mistakesOf(spec).map((m) => `${m.value} ${m.why}`).join('; ')}.`;

/** The label of the one choice showing the solver's one prediction, or null. */
function solvedLabel(figure, predictions) {
  if (predictions.length !== 1) return null;
  const shows = figure.choices.filter((c) => cellKey(c) === predictions[0]).map((c) => c.label);
  return shows.length === 1 ? shows[0] : null;
}

/**
 * Answer at a random place among three wrong options, each visibly different.
 * `make(m)` draws a mistake; null if fewer than three distinct ones.
 */
function arrange(rng, answerKey, mistakes, make) {
  const seen = new Set([answerKey]);
  const wrong = [];
  for (const m of rng.shuffle(mistakes)) {
    const c = make(m);
    if (!c) continue;
    const k = cellKey(c);
    if (seen.has(k)) continue;
    seen.add(k);
    wrong.push(m);
    if (wrong.length === 3) break;
  }
  if (wrong.length < 3) return null;
  const options = [...wrong];
  options.splice(rng.int(0, 3), 0, { answer: true });
  return options;
}

/* ------------------------------ distribution of three ------------------------------ */

const OUTERS = ['circle', 'square', 'triangle', 'pentagon', 'hexagon'];
const INNERS = ['dot', 'triangle', 'star', 'square'];
const FILL_WORD = { none: 'white', hatch: 'striped', full: 'black' };
const CORNER_WORD = { ne: 'top-right', se: 'bottom-right', sw: 'bottom-left', nw: 'top-left' };
const COUNT_WORD = ['', 'one dot', 'two dots', 'three dots'];
const A = (shape) => `${/^[aeiou]/.test(shape) ? 'an' : 'a'} ${shape}`;

/** The features a distribution-of-three matrix can share out, and the pairs that fit in one cell. */
const FEATURES = {
  outer: { plural: 'outer shapes', values: (rng) => rng.shuffle(OUTERS).slice(0, 3), word: (v) => A(v) },
  fill: { plural: 'shadings', values: (rng) => rng.shuffle(['none', 'hatch', 'full']), word: (v) => `a ${FILL_WORD[v]} shape` },
  inner: { plural: 'shapes inside', values: (rng) => rng.shuffle(INNERS).slice(0, 3), word: (v) => `${A(v)} inside` },
  count: { plural: 'numbers of dots', values: (rng) => rng.shuffle([1, 2, 3]), word: (v) => COUNT_WORD[v] },
  corner: { plural: 'corners for the small triangle', values: (rng) => rng.shuffle(CORNERS).slice(0, 3), word: (v) => `the small triangle ${CORNER_WORD[v]}` }
};
const PAIRS = [['outer', 'fill'], ['outer', 'inner'], ['outer', 'count'], ['fill', 'count'], ['inner', 'count'], ['outer', 'corner'], ['fill', 'corner'], ['inner', 'corner']];

function latinSpec(rng) {
  const pair = rng.pick(PAIRS);
  const has = (f) => pair.includes(f);
  const big = has('count') ? 'm' : 'l';
  const base = [{ shape: rng.pick(['circle', 'square', 'hexagon']), size: has('inner') && !has('count') ? 'l' : big }];
  const index = { outer: 0, fill: 0 };
  if (has('inner')) index.inner = base.push({ shape: 'dot', size: 's' }) - 1;
  if (has('count')) index.count = base.push({ shape: 'dot', pos: 's', size: 's' }) - 1;
  if (has('corner')) index.corner = base.push({ shape: 'triangle', pos: 'ne', size: 's' }) - 1;
  const ATTR = { outer: 'shape', fill: 'fill', inner: 'shape', count: 'count', corner: 'pos' };
  const shifts = rng.shuffle([1, 2]);
  const features = pair.map((f, k) => ({ name: f, el: index[f], attr: ATTR[f], values: FEATURES[f].values(rng), shift: shifts[k] }));
  return { base, features, ask: rng.int(0, 8) };
}

/** The value index feature f takes in row r, column c. */
const latinAt = (f, r, c) => (c + f.shift * r) % 3;

/** An edit setting feature f of the answer to value index v. */
function setFeature(f, answerIdx, v) {
  if (f.attr === 'count') return { el: f.el, count: f.values[v] - f.values[answerIdx] };
  return { el: f.el, [f.attr]: f.values[v] };
}

const fmLatin = {
  id: 'fm-gen-latin',
  version: 1,
  topicId: TOPIC,
  conceptId: 'fm-three',
  difficulty: 'medium',
  learningStage: 'guided',
  type: 'single_choice',
  formulaIds: ['fm-three-f', 'fm-sc-columns'],
  formatValue: (v) => v,
  optionOrder: FOUR,
  estimatedSeconds: 55,
  params(rng) {
    const s = latinSpec(rng);
    const r = Math.floor(s.ask / 3);
    const c = s.ask % 3;
    const mistakes = [];
    for (const f of s.features) {
      const right = latinAt(f, r, c);
      for (const v of [0, 1, 2]) {
        if (v !== right) mistakes.push({ edits: [setFeature(f, right, v)], why: `has ${FEATURES[f.name].word(f.values[v])}, which row ${r + 1} already has` });
      }
    }
    const nc = c === 0 ? 1 : c - 1;
    mistakes.push({ edits: s.features.map((f) => setFeature(f, latinAt(f, r, c), latinAt(f, r, nc))), why: `copies the figure in column ${nc + 1} of the same row` });
    const specBase = { kind: 'matrix', rule: 'latin', base: s.base, features: s.features.map(({ el, attr, values, shift }) => ({ el, attr, values, shift })), ask: s.ask };
    const answerCell = buildQuestionFigure({ ...specBase, options: [{ answer: true }] }).answer;
    const options = arrange(rng, cellKey(answerCell), mistakes, (m) => applyEdits(answerCell, m.edits));
    if (!options) return null;
    const spec = { ...specBase, options };
    if (!sound(buildQuestionFigure(spec).figure)) return null;
    return { spec, names: s.features.map((f) => f.name) };
  },
  answer: ({ spec }) => buildQuestionFigure(spec).answerLabel,
  distractors: ({ spec }) => mistakesOf(spec),
  verify: ({ spec }, value) => {
    const { figure } = buildQuestionFigure(spec);
    return solvedLabel(figure, solveMatrix(figure.cells, 3).predictions) === value;
  },
  render({ spec, names }) {
    const { figure, answer, answerLabel } = buildQuestionFigure(spec);
    const r = Math.floor(spec.ask / 3);
    const c = spec.ask % 3;
    const steps = spec.features.map((f, k) => {
      const used = [0, 1, 2].filter((col) => col !== c).map((col) => FEATURES[names[k]].word(f.values[latinAt(f, r, col)]));
      return `${cap(FEATURES[names[k]].plural)}: row ${r + 1} has ${used.join(' and ')}, so the missing figure has ${FEATURES[names[k]].word(f.values[latinAt(f, r, c)])}.`;
    });
    return {
      question: MATRIX,
      figure: withSummary(figure, 'The matrix and answer figures (a) to (d)'),
      explanation: `Every row and every column has each of three ${FEATURES[names[0]].plural} once, and each of three ${FEATURES[names[1]].plural} once. ${steps.join(' ')} So the missing figure is ${describeCell(answer)}: option ${answerLabel}.`,
      solutionSteps: [...steps, `The column agrees, so the missing figure is option ${answerLabel}.`, whyNot(spec)],
      method: 'Settle one feature at a time from the row, and check it against the column.',
      hints: [`Look only at the ${FEATURES[names[0]].plural}: which one has row ${r + 1} not used yet?`, `Now the ${FEATURES[names[1]].plural}: which one is missing from row ${r + 1}?`],
      commonMistakes: mistakesOf(spec).slice(0, 2).map((m) => `${m.value}: ${m.why}.`)
    };
  }
};

/* ------------------------------ pattern completion ------------------------------ */

const QUAD_NAME = { tl: 'top-left', tr: 'top-right', bl: 'bottom-left', br: 'bottom-right' };
const QUAD_ORDER = ['tl', 'tr', 'bl', 'br'];
const CHANGE = {
  v: { edits: [{ cell: 'reflect', axis: 'v' }], words: 'mirrored left to right' },
  h: { edits: [{ cell: 'reflect', axis: 'h' }], words: 'mirrored top to bottom' },
  q: { edits: [{ cell: 'rotate', steps: 2 }], words: 'turned a quarter turn clockwise' },
  qa: { edits: [{ cell: 'rotate', steps: -2 }], words: 'turned a quarter turn anticlockwise' },
  half: { edits: [{ cell: 'rotate', steps: 4 }], words: 'turned half a turn' }
};
/** For each symmetry: the quarters given, and for a missing quarter the quarter it is made from and how. */
const PATTERNS = {
  mirrorLeftRight: { given: ['tl', 'bl'], name: 'mirrored left to right', source: { tl: 'tr', tr: 'tl', bl: 'br', br: 'bl' }, change: 'v' },
  mirrorTopBottom: { given: ['tl', 'tr'], name: 'mirrored top to bottom', source: { tl: 'bl', bl: 'tl', tr: 'br', br: 'tr' }, change: 'h' },
  quarterTurn: { given: ['tl'], name: 'the same after a quarter turn', source: { tr: 'tl', br: 'tr', bl: 'br', tl: 'bl' }, change: 'q' },
  halfTurn: { given: ['tl', 'tr'], name: 'the same after a half turn', source: { tl: 'br', br: 'tl', tr: 'bl', bl: 'tr' }, change: 'half' }
};
const PIECES = [{ shape: 'flag' }, { shape: 'arrow' }, { shape: 'semicircle', fill: 'full' }, { shape: 'triangle', fill: 'full' }];
const SMALLS = [{ shape: 'dot' }, { shape: 'square' }, { shape: 'circle' }, { shape: 'star' }, { shape: 'square', fill: 'full' }];

function quarter(rng) {
  const places = rng.shuffle([...AROUND]).slice(0, 2);
  const piece = rng.pick(PIECES);
  const turnable = piece.shape === 'triangle' ? 90 * rng.int(0, 3) : 45 * rng.int(0, 7);
  return [
    { ...piece, pos: rng.pick(['c', places[0]]), size: 's', rot: turnable },
    { ...rng.pick(SMALLS), pos: places[1], size: 's' }
  ].filter((e, i, all) => i === 0 || e.pos !== all[0].pos);
}

const fmPattern = {
  id: 'fm-gen-pattern',
  version: 1,
  topicId: TOPIC,
  conceptId: 'fm-pattern',
  difficulty: 'medium',
  learningStage: 'guided',
  type: 'single_choice',
  formulaIds: ['fm-mirror-f', 'fm-turn-f', 'fm-sc-pieces'],
  formatValue: (v) => v,
  optionOrder: FOUR,
  estimatedSeconds: 50,
  params(rng) {
    const symmetry = rng.pick(Object.keys(PATTERNS));
    const P = PATTERNS[symmetry];
    const quads = Object.fromEntries(P.given.map((k) => [k, quarter(rng)]));
    if (quads.tl.length < 2 || (quads.tr || quads.bl || quads.tl).length < 2) return null;
    const missing = rng.pick(QUAD_ORDER);
    const src = P.source[missing];
    const srcIndex = QUAD_ORDER.indexOf(src);
    const all = buildPattern(symmetry, Object.fromEntries(Object.entries(quads).map(([k, els]) => [k, { parts: els.map(norm) }])));
    const answerKey = cellKey(all[QUAD_ORDER.indexOf(missing)]);
    const mistakes = [{ copy: srcIndex, why: `copies the ${QUAD_NAME[src]} quarter unchanged` }];
    for (const [id, ch] of Object.entries(CHANGE)) {
      if (id !== P.change) mistakes.push({ copy: srcIndex, edits: ch.edits, why: `is the ${QUAD_NAME[src]} quarter ${ch.words}` });
    }
    for (const k of QUAD_ORDER) if (k !== missing && k !== src) mistakes.push({ copy: QUAD_ORDER.indexOf(k), why: `copies the ${QUAD_NAME[k]} quarter` });
    const options = arrange(rng, answerKey, mistakes, (m) => applyEdits(all[m.copy], m.edits || []));
    if (!options) return null;
    const spec = { kind: 'pattern', symmetry, quads, missing, options };
    if (!sound(buildQuestionFigure(spec).figure)) return null;
    return { spec };
  },
  answer: ({ spec }) => buildQuestionFigure(spec).answerLabel,
  distractors: ({ spec }) => mistakesOf(spec),
  verify: ({ spec }, value) => {
    const { figure } = buildQuestionFigure(spec);
    return solvedLabel(figure, solvePattern(figure.cells).predictions) === value;
  },
  render({ spec }) {
    const { figure, answer, answerLabel } = buildQuestionFigure(spec);
    const P = PATTERNS[spec.symmetry];
    const src = P.source[spec.missing];
    const how = CHANGE[P.change].words;
    return {
      question: PATTERN,
      figure: withSummary(figure, 'The pattern with one quarter missing, and answer figures (a) to (d)'),
      explanation: `The three quarters shown are ${P.name}. So the missing ${QUAD_NAME[spec.missing]} quarter is the ${QUAD_NAME[src]} quarter ${how}: ${describeCell(answer)}, option ${answerLabel}.`,
      solutionSteps: [
        `Compare the quarters shown: the pattern is ${P.name}.`,
        `The missing ${QUAD_NAME[spec.missing]} quarter comes from the ${QUAD_NAME[src]} quarter, ${how}.`,
        `That gives ${describeCell(answer)}: option ${answerLabel}.`,
        whyNot(spec)
      ],
      method: 'Find the symmetry from the quarters shown, then build the missing quarter from the one that matches it.',
      hints: ['Compare two quarters you can see: is one a mirror image of the other, or a turn?', `Which quarter does the ${QUAD_NAME[spec.missing]} one copy, and how is it changed?`],
      commonMistakes: mistakesOf(spec).slice(0, 2).map((m) => `${m.value}: ${m.why}.`)
    };
  }
};

/* ------------------------------ one change along each row ------------------------------ */

const ROW_CHANGES = [
  { T: { rotate: 2 }, words: 'the whole figure turns a quarter turn clockwise', kind: 'turn' },
  { T: { rotate: -2 }, words: 'the whole figure turns a quarter turn anticlockwise', kind: 'turn' },
  { T: { rotate: 2, fill: 'invert' }, words: 'the whole figure turns a quarter turn clockwise and black and white swap', kind: 'invert' },
  { T: { sides: 1, count: 1 }, words: 'the shape gains a side and one more dot is added', kind: 'grow' }
];
const TURNERS = [{ shape: 'arrow' }, { shape: 'flag' }, { shape: 'semicircle' }, { shape: 'triangle' }];

function rowFirst(rng, kind) {
  if (kind === 'grow') return [{ shape: rng.pick(['triangle', 'square']), fill: rng.pick(['none', 'hatch', 'full']) }, { shape: 'dot', pos: 's', size: 's', count: rng.int(1, 2) }];
  const centre = rng.pick(kind === 'invert' ? TURNERS.filter((t) => t.shape !== 'arrow') : TURNERS);
  const rot = centre.shape === 'triangle' ? 90 * rng.int(0, 3) : 45 * rng.int(0, 7);
  const mark = rng.pick([{ shape: 'circle' }, { shape: 'square' }, { shape: 'dot' }].filter((m) => kind !== 'invert' || m.shape !== 'dot'));
  const bigFill = kind === 'invert' ? rng.pick(['none', 'full']) : 'none';
  const markFill = kind === 'invert' ? rng.pick(['none', 'full']) : mark.shape === 'dot' ? undefined : rng.pick(['none', 'full']);
  return [{ ...centre, rot, ...(centre.shape === 'arrow' ? {} : { fill: bigFill }) }, { ...mark, pos: rng.pick(AROUND), size: 's', ...(markFill ? { fill: markFill } : {}) }];
}

const SWAP = { none: 'full', full: 'none' };

const fmRows = {
  id: 'fm-gen-rows',
  version: 1,
  topicId: TOPIC,
  conceptId: 'fm-rows',
  difficulty: 'complex',
  learningStage: 'challenge',
  type: 'single_choice',
  formulaIds: ['fm-row-f', 'fm-sc-columns'],
  formatValue: (v) => v,
  optionOrder: FOUR,
  estimatedSeconds: 75,
  params(rng) {
    const change = rng.int(0, ROW_CHANGES.length - 1);
    const { T, kind } = ROW_CHANGES[change];
    const rule = rng.pick(['rows', 'cols']);
    const first = [0, 1, 2].map(() => rowFirst(rng, kind));
    if (kind === 'grow' && new Set(first.map((f) => `${f[0].shape}${f[0].fill}${f[1].count}`)).size < 3) return null;
    const specBase = { kind: 'matrix', rule, T, first };
    const built = buildQuestionFigure({ ...specBase, options: [{ answer: true }] });
    if (built.figure.cells.some((c) => !c.missing && !c.parts)) return null;
    const answerCell = built.answer;
    if (!answerCell) return null;
    const line = rule === 'rows' ? 'row' : 'column';
    const before = rule === 'rows' ? 'the figure before it in row 3' : 'the figure above it in column 3';
    const mistakes = [];
    if (kind === 'grow') {
      const p = answerCell.parts.map(norm);
      mistakes.push({ edits: [{ el: 1, count: -1 }], why: `adds a side but no dot` });
      mistakes.push({ edits: [{ el: 0, shape: moreSides(p[0].shape, -1) }], why: `adds a dot but no side` });
      if (moreSides(p[0].shape, 1)) mistakes.push({ edits: [{ el: 0, shape: moreSides(p[0].shape, 1) }], why: `adds two sides` });
      mistakes.push({ edits: [{ el: 1, count: 1 }], why: `adds two dots` });
      mistakes.push({ edits: [{ el: 0, fill: p[0].fill === 'full' ? 'none' : 'full' }], why: `changes the shading, which stays the same along a ${line}` });
    } else {
      const s = T.rotate;
      const inv = kind === 'invert' ? answerCell.parts.map((e, i) => (SWAP[norm(e).fill] ? { el: i, fill: SWAP[norm(e).fill] } : null)).filter(Boolean) : [];
      mistakes.push({ edits: [{ cell: 'rotate', steps: -s }, ...inv], why: `copies ${before}` });
      mistakes.push({ edits: [{ cell: 'rotate', steps: s }], why: 'turns one quarter turn too far' });
      mistakes.push({ edits: [{ cell: 'rotate', steps: -2 * s }], why: 'turns the other way' });
      mistakes.push({ edits: [{ cell: 'reflect', axis: 'v' }], why: 'is the right figure mirrored, not turned' });
      if (inv.length) mistakes.push({ edits: inv, why: 'turns correctly but does not swap black and white' });
    }
    const options = arrange(rng, cellKey(answerCell), mistakes, (m) => applyEdits(answerCell, m.edits));
    if (!options) return null;
    const spec = { ...specBase, options };
    if (!sound(buildQuestionFigure(spec).figure)) return null;
    return { spec, change };
  },
  answer: ({ spec }) => buildQuestionFigure(spec).answerLabel,
  distractors: ({ spec }) => mistakesOf(spec),
  verify: ({ spec }, value) => {
    const { figure } = buildQuestionFigure(spec);
    return solvedLabel(figure, solveMatrix(figure.cells, 3).predictions) === value;
  },
  render({ spec, change }) {
    const { figure, answer, answerLabel } = buildQuestionFigure(spec);
    const { words } = ROW_CHANGES[change];
    const along = spec.rule === 'rows' ? 'along each row' : 'down each column';
    const last = spec.rule === 'rows' ? 'row 3' : 'column 3';
    const prev = describeCell(figure.cells[spec.rule === 'rows' ? 7 : 5]);
    return {
      question: MATRIX,
      figure: withSummary(figure, 'The matrix and answer figures (a) to (d)'),
      explanation: `${cap(along)}, ${words}. In ${last} the figure before the gap is ${prev}; making the same change gives ${describeCell(answer)}: option ${answerLabel}.`,
      solutionSteps: [
        `${cap(along)}: ${words}. The other two ${spec.rule === 'rows' ? 'rows' : 'columns'} confirm it.`,
        `The figure before the gap in ${last}: ${prev}.`,
        `Make the change: ${describeCell(answer)}, option ${answerLabel}.`,
        whyNot(spec)
      ],
      method: `Name the change ${along} in a complete ${spec.rule === 'rows' ? 'row' : 'column'}, check it on another, and apply it once.`,
      hints: [`Compare the first two figures ${spec.rule === 'rows' ? 'of row 1' : 'of column 1'}: what changes?`, `Does the same change carry the second figure to the third?`],
      commonMistakes: mistakesOf(spec).slice(0, 2).map((m) => `${m.value}: ${m.why}.`)
    };
  }
};

/* ------------------------------ superimposition, common parts cancel ------------------------------ */

const MARKS = [{ shape: 'dot' }, { shape: 'square' }, { shape: 'triangle' }, { shape: 'star' }, { shape: 'circle' }, { shape: 'square', fill: 'full' }];

const fmOverlay = {
  id: 'fm-gen-overlay',
  version: 1,
  topicId: TOPIC,
  conceptId: 'fm-overlay',
  difficulty: 'complex',
  learningStage: 'challenge',
  type: 'single_choice',
  formulaIds: ['fm-overlay-f', 'fm-union-f'],
  formatValue: (v) => v,
  optionOrder: FOUR,
  estimatedSeconds: 70,
  params(rng) {
    const byCols = rng.int(0, 1) === 1;
    const pairs = [0, 1, 2].map(() => {
      const [p1, p2, p3] = rng.shuffle([...AROUND]).slice(0, 3);
      const [x, s, y] = rng.shuffle([...MARKS]).slice(0, 3);
      return [[{ ...x, pos: p1, size: 's' }, { ...s, pos: p2, size: 's' }], [{ ...s, pos: p2, size: 's' }, { ...y, pos: p3, size: 's' }]];
    });
    const specBase = { kind: 'matrix', rule: 'xor', byCols, pairs };
    const answerCell = buildQuestionFigure({ ...specBase, options: [{ answer: true }] }).answer;
    const [, shared] = pairs[2][0];
    const free = AROUND.filter((p) => !answerCell.parts.some((e) => norm(e).pos === p) && p !== shared.pos);
    const line = byCols ? 'column' : 'row';
    const mistakes = [
      { edits: [{ add: shared }], why: `keeps the part the first two figures of the ${line} share; common parts cancel` },
      { edits: [{ remove: 1 }, { remove: 0 }, { add: shared }], why: 'keeps only the common part' },
      { edits: [{ remove: 0 }], why: `drops ${describeElement(answerCell.parts[0])}` },
      { edits: [{ remove: 1 }], why: `drops ${describeElement(answerCell.parts[1])}` },
      { edits: [{ el: 0, pos: rng.pick(free) }], why: `has ${describeElement({ ...answerCell.parts[0], pos: 'c' }).replace(/ in the centre$/, '')} in the wrong place` },
      { edits: [{ el: 1, pos: rng.pick(free) }], why: `has ${describeElement({ ...answerCell.parts[1], pos: 'c' }).replace(/ in the centre$/, '')} in the wrong place` }
    ];
    const options = arrange(rng, cellKey(answerCell), mistakes, (m) => applyEdits(answerCell, m.edits));
    if (!options) return null;
    const spec = { ...specBase, options };
    if (!sound(buildQuestionFigure(spec).figure)) return null;
    return { spec };
  },
  answer: ({ spec }) => buildQuestionFigure(spec).answerLabel,
  distractors: ({ spec }) => mistakesOf(spec),
  verify: ({ spec }, value) => {
    const { figure } = buildQuestionFigure(spec);
    return solvedLabel(figure, solveMatrix(figure.cells, 3).predictions) === value;
  },
  render({ spec }) {
    const { figure, answer, answerLabel } = buildQuestionFigure(spec);
    const line = spec.byCols ? 'column' : 'row';
    const [a, b] = spec.pairs[2];
    const shared = describeElement(a[1]);
    return {
      question: MATRIX,
      figure: withSummary(figure, 'The matrix and answer figures (a) to (d)'),
      explanation: `In each ${line} the third figure is the first two laid on top of each other, with the parts they share removed. In ${line} 3 both figures have ${shared}, so it cancels; what remains is ${describeCell(answer)}: option ${answerLabel}.`,
      solutionSteps: [
        `${cap(line)} 1: lay the first two figures on top of each other; the part they share is missing from the third.`,
        `${cap(line)} 3: the first figure is ${describeCell({ parts: a })}; the second is ${describeCell({ parts: b })}.`,
        `${cap(shared)} is in both and cancels: ${describeCell(answer)}, option ${answerLabel}.`,
        whyNot(spec)
      ],
      method: 'Superimpose the first two figures and remove what they share.',
      hints: [`In ${line} 1, which part of the first two figures is missing from the third?`, `Which part do the first two figures of ${line} 3 share?`],
      commonMistakes: mistakesOf(spec).slice(0, 2).map((m) => `${m.value}: ${m.why}.`)
    };
  }
};

export const figureMatrixTemplates = [fmLatin, fmPattern, fmRows, fmOverlay];
