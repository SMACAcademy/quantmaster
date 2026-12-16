/**
 * Figure series, analogy and odd one out (utils/reasoning/figures.js).
 *
 * Each template draws a question spec (the same kind the hand-written
 * questions use: tests/fixtures/figureSeries.js) and builds its figure with
 * buildQuestionFigure; wrong options are the answer with one named mistake.
 * `verify` does not use the rule that made the question: it hands the
 * pictures to the solver, which finds every rule of its family that fits the
 * problem figures and must predict exactly one figure, shown by exactly the
 * keyed option.
 */

import {
  AROUND,
  CORNERS,
  LABELS,
  applyEdits,
  buildQuestionFigure,
  cellKey,
  describeCell,
  describeFigure,
  figuresFigureProblems,
  reflectCell,
  rotateCell,
  solveAnalogy,
  solveOdd,
  solveSeries
} from '../../utils/reasoning/figures.js';

const TOPIC = 'figure-series';
const FOUR = LABELS.slice(0, 4);
const NEXT = 'Which answer figure comes next in the series of problem figures?';
const GAP = 'Which answer figure fills the gap (?) in the series of problem figures?';
const ANALOGY = 'In the problem figures, figure 1 is related to figure 2 in a certain way. Which answer figure is related to figure 3 in the same way?';
const ODD = 'Three of the figures are alike in a certain way and one is different. Which figure is the odd one out?';

/** Centre shapes whose turn is easy to see, with the turns allowed. */
const TURNERS = [
  { el: { shape: 'arrow' }, steps: [1, -1, 2, -2, 3] },
  { el: { shape: 'flag' }, steps: [1, -1, 2, -2] },
  { el: { shape: 'semicircle' }, steps: [1, -1, 2, -2] },
  { el: { shape: 'circle', fill: 'half' }, steps: [1, -1, 2, -2] },
  { el: { shape: 'triangle' }, steps: [2, -2] }
];
const MOVERS = [{ shape: 'dot' }, { shape: 'square', fill: 'full' }, { shape: 'square' }, { shape: 'circle' }, { shape: 'triangle' }, { shape: 'star' }];
const NAME = { arrow: 'arrow', flag: 'flag', semicircle: 'half-disc', circle: 'half-shaded circle', triangle: 'triangle', dot: 'dot', square: 'square', star: 'star' };

const turnWords = (t) => `${45 * Math.abs(t)}° ${t > 0 ? 'clockwise' : 'anticlockwise'}`;
const moveWords = (m) => `${Math.abs(m)} place${Math.abs(m) > 1 ? 's' : ''} ${m > 0 ? 'clockwise' : 'anticlockwise'}`;
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Answer at a random label; wrong options from the mistakes, each one visibly different. */
function arrange(rng, answerCell, mistakes) {
  const seen = new Set([cellKey(answerCell)]);
  const wrong = [];
  for (const m of rng.shuffle(mistakes)) {
    const c = applyEdits(answerCell, m.edits);
    const k = cellKey(c);
    if (seen.has(k)) continue;
    seen.add(k);
    wrong.push(m);
    if (wrong.length === 3) break;
  }
  if (wrong.length < 3) return null;
  const at = rng.int(0, 3);
  const options = [...wrong];
  options.splice(at, 0, { answer: true });
  return options;
}

const sound = (figure) => !figuresFigureProblems(figure).length;
const withSummary = (figure, caption) => ({ ...figure, caption, ariaSummary: describeFigure(figure) });

/** The keyed label and the label the solver finds, from the pictures alone. */
function solvedLabel(figure, predictions) {
  if (predictions.length !== 1) return null;
  const shows = figure.choices.filter((c) => cellKey(c) === predictions[0]).map((c) => c.label);
  return shows.length === 1 ? shows[0] : null;
}

const mistakesOf = (spec) => spec.options.map((o, i) => (o.answer ? null : { value: FOUR[i], why: o.why })).filter(Boolean);

/* ------------------------------ series ------------------------------ */

function seriesSpec(rng, hard) {
  const turner = rng.pick(TURNERS);
  const t = rng.pick(turner.steps);
  const mover = rng.pick(hard ? MOVERS.filter((x) => x.shape !== 'dot') : MOVERS);
  const m = rng.pick([1, -1, 2, -2, 3]);
  const start = [{ ...turner.el, rot: turner.el.shape === 'triangle' ? 0 : 45 * rng.int(0, 7) }, { ...mover, pos: rng.pick(AROUND), size: 's' }];
  const rules = [{ turn: t }, { move: m }];
  const describe = [`the ${NAME[turner.el.shape]} turns ${turnWords(t)}`, `the ${NAME[mover.shape]} moves ${moveWords(m)}`];
  if (hard) {
    // Harder: the turn may grow by 45° each time, and the small shape's shading cycles.
    if (rng.int(0, 1) && Math.abs(t) === 1) {
      rules[0] = { turn: t, turnAcc: t };
      describe[0] = `the ${NAME[turner.el.shape]} turns ${turnWords(t)}, then ${turnWords(2 * t)}, then ${turnWords(3 * t)}: 45° more each time`;
    }
    const fills = rng.pick([['none', 'full'], ['full', 'hatch'], ['none', 'hatch', 'full']]);
    start[1].fill = fills[0];
    rules[1] = { ...rules[1], fills };
    describe[1] += `, and its shading repeats ${fills.map((f) => ({ none: 'white', full: 'black', hatch: 'striped' })[f]).join(', ')}`;
  }
  const length = hard ? 5 : rng.pick([4, 5]);
  const ask = rng.int(0, 2) === 0 ? rng.int(1, length - 2) : length - 1;
  const lastTurnStep = (rules[0].turn || 0) + (rules[0].turnAcc || 0) * (ask - 1);
  const mistakes = [
    { edits: [{ el: 0, turn: -2 * lastTurnStep }], why: `turned the ${NAME[turner.el.shape]} the wrong way` },
    { edits: [{ el: 0, turn: -lastTurnStep }], why: `forgot the last turn of the ${NAME[turner.el.shape]}` },
    { edits: [{ el: 0, flip: true }], why: `the ${NAME[turner.el.shape]} is a mirror image, not a turn` },
    { edits: [{ el: 1, move: -2 * m }], why: `moved the ${NAME[mover.shape]} the wrong way round` },
    { edits: [{ el: 1, move: -m }], why: `left the ${NAME[mover.shape]} where it was` },
    { edits: [{ el: 1, move: m > 0 ? 1 : -1 }], why: `moved the ${NAME[mover.shape]} one place too far` }
  ];
  if (rules[1].fills) mistakes.push({ edits: [{ el: 1, fill: rules[1].fills[(ask + 1) % rules[1].fills.length] }], why: `gave the ${NAME[mover.shape]} the wrong shading` });
  return { start, rules, length, ask, mistakes, describe };
}

function seriesTemplate(id, difficulty, hard) {
  return {
    id,
    version: 1,
    topicId: TOPIC,
    conceptId: hard ? 'fs-tracking' : 'fs-motion',
    difficulty,
    learningStage: hard ? 'challenge' : 'guided',
    type: 'single_choice',
    formulaIds: hard ? ['fs-track-f', 'fs-turn-f', 'fs-move-f', 'fs-repeat-f'] : ['fs-turn-f', 'fs-move-f', 'fs-track-f'],
    formatValue: (v) => v,
    optionOrder: FOUR,
    estimatedSeconds: hard ? 75 : 50,
    params(rng) {
      const s = seriesSpec(rng, hard);
      const answerCell = buildQuestionFigure({ kind: 'series', start: s.start, rules: s.rules, length: s.length, ask: s.ask, options: [{ answer: true }, { answer: true }, { answer: true }, { answer: true }] }).answer;
      const options = arrange(rng, answerCell, s.mistakes);
      if (!options) return null;
      const spec = { kind: 'series', start: s.start, rules: s.rules, length: s.length, ask: s.ask, options };
      const built = buildQuestionFigure(spec);
      if (!sound(built.figure)) return null;
      return { spec, describe: s.describe };
    },
    answer: ({ spec }) => buildQuestionFigure(spec).answerLabel,
    distractors: ({ spec }) => mistakesOf(spec),
    verify: ({ spec }, value) => {
      const { figure } = buildQuestionFigure(spec);
      return solvedLabel(figure, solveSeries(figure.cells).predictions) === value;
    },
    render({ spec, describe }) {
      const { figure, answer, answerLabel } = buildQuestionFigure(spec);
      const gap = spec.ask < spec.length - 1;
      return {
        question: gap ? GAP : NEXT,
        figure: withSummary(figure, `Problem figures 1 to ${spec.length} and answer figures (a) to (d)`),
        explanation: `${cap(describe[0])}, and ${describe[1]}. So figure ${spec.ask + 1} shows ${describeCell(answer)}: option ${answerLabel}.`,
        solutionSteps: [`${cap(describe[0])}.`, `${cap(describe[1])}.`, `Figure ${spec.ask + 1}: ${describeCell(answer)}, which is option ${answerLabel}.`],
        method: 'Give each element its own rule, then strike out options one element at a time.',
        hints: [`Follow the ${NAME[spec.start[0].shape]} alone from figure to figure: how far does it turn each time?`, `Now follow the small ${NAME[spec.start[1].shape]}: how many places does it move, and which way?`],
        commonMistakes: mistakesOf(spec).map((m) => `${m.value}: ${m.why}.`)
      };
    }
  };
}

/* ------------------------------ analogy ------------------------------ */

const CHANGES = [
  { T: { rotate: 2 }, words: 'the whole figure turns a quarter turn clockwise' },
  { T: { rotate: -2 }, words: 'the whole figure turns a quarter turn anticlockwise' },
  { T: { rotate: 4 }, words: 'the whole figure turns half a turn' },
  { T: { reflect: 'v' }, words: 'the figure is mirrored left to right (an upright mirror)' },
  { T: { reflect: 'h' }, words: 'the figure is mirrored top to bottom (a level mirror)' }
];
const C_CENTRES = [{ shape: 'arrow', rot: 45 }, { shape: 'arrow', rot: 90 }, { shape: 'semicircle', rot: 45 }, { shape: 'circle', fill: 'half', rot: 45 }, { shape: 'triangle', rot: 90 }];
const C_MARKS = [{ shape: 'square' }, { shape: 'triangle' }, { shape: 'star' }, { shape: 'circle' }];

export const figureSeriesTemplates = [
  seriesTemplate('fs-gen-series', 'medium', false),
  seriesTemplate('fs-gen-series-hard', 'complex', true),
  {
    id: 'fs-gen-analogy',
    version: 1,
    topicId: TOPIC,
    conceptId: 'fs-analogy',
    difficulty: 'medium',
    learningStage: 'guided',
    type: 'single_choice',
    formulaIds: ['fs-analogy-f', 'fs-mirror-f'],
    formatValue: (v) => v,
    optionOrder: FOUR,
    estimatedSeconds: 50,
    params(rng) {
      const change = rng.int(0, CHANGES.length - 1);
      const { T } = CHANGES[change];
      const a = [{ shape: 'flag', rot: 45 * rng.int(0, 7) }, { shape: 'dot', pos: rng.pick(CORNERS), size: 's' }];
      const c = [{ ...rng.pick(C_CENTRES) }, { ...rng.pick(C_MARKS), pos: rng.pick(AROUND), size: 's' }];
      const others = CHANGES.filter((x, i) => i !== change).map((x) => ({ edits: [...undo(T), ...asEdits(x.T)], why: `${x.words} instead` }));
      others.push({ edits: undo(T), why: 'figure 3 copied unchanged' }, { edits: [{ el: 1, pos: c[1].pos }], why: 'changed the big shape but left the small one where it was' });
      const answerCell = buildQuestionFigure({ kind: 'analogy', a, c, T, options: [] }).answer;
      const options = arrange(rng, answerCell, others);
      if (!options) return null;
      const spec = { kind: 'analogy', a, c, T, options };
      if (!sound(buildQuestionFigure(spec).figure)) return null;
      return { spec, change };
    },
    answer: ({ spec }) => buildQuestionFigure(spec).answerLabel,
    distractors: ({ spec }) => mistakesOf(spec),
    verify: ({ spec }, value) => {
      const { figure } = buildQuestionFigure(spec);
      const [a, b, c] = figure.cells;
      return solvedLabel(figure, solveAnalogy(a, b, c).predictions) === value;
    },
    render({ spec, change }) {
      const { figure, answer, answerLabel } = buildQuestionFigure(spec);
      const words = CHANGES[change].words;
      return {
        question: ANALOGY,
        figure: withSummary(figure, 'Problem figures 1 : 2 :: 3 : ? and answer figures (a) to (d)'),
        explanation: `From figure 1 to figure 2, ${words}: look at where the flag's tip points and which side its cloth is on, and where the dot goes. Doing the same to figure 3 gives ${describeCell(answer)}: option ${answerLabel}.`,
        solutionSteps: [`Figure 1 → 2: ${words}.`, `Do the same to every part of figure 3.`, `Result: ${describeCell(answer)}, option ${answerLabel}.`],
        method: 'Name the change from figure 1 to figure 2 in words, then apply it to figure 3.',
        hints: ['Where does the dot go between figures 1 and 2?', 'Is the flag only turned, or does it now fly on the other side of its pole (a mirror)?'],
        commonMistakes: mistakesOf(spec).map((m) => `${m.value}: ${m.why}.`)
      };
    }
  },
  {
    id: 'fs-gen-odd',
    version: 1,
    topicId: TOPIC,
    conceptId: 'fs-odd',
    difficulty: 'complex',
    learningStage: 'challenge',
    type: 'single_choice',
    formulaIds: ['fs-mirror-f'],
    formatValue: (v) => v,
    optionOrder: FOUR,
    estimatedSeconds: 60,
    params(rng) {
      const centre = rng.pick([{ shape: 'arrow' }, { shape: 'flag' }, { shape: 'semicircle' }, { shape: 'triangle' }]);
      const rot = centre.shape === 'triangle' ? 90 * rng.int(0, 3) : 45 * rng.int(0, 7);
      const places = rng.shuffle([...AROUND]).slice(0, 2);
      const base = [{ ...centre, rot }, { shape: 'dot', pos: places[0], size: 's' }, { ...rng.pick([{ shape: 'square', fill: 'full' }, { shape: 'circle' }, { shape: 'star' }]), pos: places[1], size: 's' }];
      const turns = rng.shuffle([0, 2, 4, 6]);
      const odd = rng.int(0, 3);
      const figures = turns.map((k, i) => (i === odd ? { reflect: 'v', rotate: k } : { rotate: k }));
      const spec = { kind: 'odd', base, figures, answer: odd };
      const { figure } = buildQuestionFigure(spec);
      if (!sound(figure)) return null;
      return { spec };
    },
    answer: ({ spec }) => LABELS[spec.answer],
    distractors: ({ spec }) => spec.figures.map((f, i) => (i === spec.answer ? null : { value: LABELS[i], why: 'one of the three figures that are the same figure turned' })).filter(Boolean),
    verify: ({ spec }, value) => {
      const { figure } = buildQuestionFigure(spec);
      const { answers } = solveOdd(figure.choices);
      if (answers.length !== 1) return false;
      // The odd figure must also really be a mirror image: no turn of another figure gives it.
      const odd = figure.choices[answers[0]];
      const other = figure.choices[(answers[0] + 1) % 4];
      const isMirror = [0, 2, 4, 6].every((k) => cellKey(rotateCell(other, k)) !== cellKey(odd)) && [0, 2, 4, 6].some((k) => cellKey(rotateCell(reflectCell(other, 'v'), k)) === cellKey(odd));
      return answers.length === 1 && isMirror && LABELS[answers[0]] === value;
    },
    render({ spec }) {
      const { figure } = buildQuestionFigure(spec);
      const label = LABELS[spec.answer];
      const alike = LABELS.slice(0, 4).filter((l) => l !== label);
      return {
        question: ODD,
        figure: withSummary(figure, 'Figures (a) to (d)'),
        explanation: `Figures ${alike.join(', ')} are one figure turned by quarter turns: going clockwise from the big shape, the dot and the other small shape come in the same order in each. In ${label} that order is reversed, so it is the mirror image and the odd one out: option ${label}.`,
        solutionSteps: [`Turn ${alike[0]} a quarter turn at a time: it becomes each of ${alike.slice(1).join(' and ')}.`, `No turn gives ${label}: going clockwise, its parts come in the reverse order.`, `So ${label} is the mirror image: option ${label}.`],
        method: 'Fix one part and read the others clockwise from it; a mirror image reverses the order.',
        hints: ['Three figures are the same figure turned. Which one can no turn produce?', 'Go clockwise from the big shape: which small shape do you meet first?'],
        commonMistakes: alike.map((l) => `${l}: the same figure as the others, only turned.`)
      };
    }
  }
];

/* edits that undo a change (so wrong options can be built from the answer) */
function undo(T) {
  if (T.reflect) return [{ cell: 'reflect', axis: T.reflect }];
  return [{ cell: 'rotate', steps: -T.rotate }];
}
function asEdits(T) {
  if (T.reflect) return [{ cell: 'reflect', axis: T.reflect }];
  return [{ cell: 'rotate', steps: T.rotate }];
}