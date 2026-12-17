/**
 * Mirror and water images of figures, and paper folded, punched and opened
 * (utils/reasoning/figureImages.js, foldPunch.js).
 *
 * Each template draws a question spec of the same kind the hand-written
 * questions use (tests/fixtures/figureImages.js) and builds its figure with
 * buildImagesQuestion; wrong options are the answer with one named mistake.
 * `verify` does not use the rules that built the question: a mirror image is
 * found by moving every drawn point of the figure, and a punched sheet by
 * folding every point of the open sheet onto the folded paper and asking
 * whether a punch went through it. Exactly the keyed option must match.
 */

import { AROUND, cellKey, cellProblems, describeCell, norm } from '../../utils/reasoning/figures.js';
import { LABELS, buildImagesQuestion, describeMirrorFigure, describePunchFigure, imageOf, mirrorFigureProblems, mirrorMistake, punchFigureProblems, solveMirrorFigure, solvePunchFigure } from '../../utils/reasoning/figureImages.js';
import { DIFFERENT, describeHole, editPattern, foldShort, foldStates, inside, punchProblems, rasterDiff, rasterHoles, sheetHolesProblems, unfoldHoles } from '../../utils/reasoning/foldPunch.js';

const TOPIC = 'figure-images-cutting';
const FOUR = LABELS.slice(0, 4);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** The answer at a random place among three of the mistakes, each looking different. */
function arrange(rng, mistakes, keyOf) {
  const seen = new Set([keyOf({ answer: true })]);
  const wrong = [];
  for (const m of rng.shuffle(mistakes)) {
    const k = keyOf(m);
    if (k === null || [...seen].some((s) => s === k || (Array.isArray(k) && Array.isArray(s) && rasterDiff(k, s) < DIFFERENT))) continue;
    seen.add(k);
    wrong.push(m);
    if (wrong.length === 3) break;
  }
  if (wrong.length < 3) return null;
  const options = [...wrong];
  options.splice(rng.int(0, 3), 0, { answer: true });
  return options;
}
const mistakesOf = (spec) => spec.options.map((o, i) => (o.answer ? null : { value: FOUR[i], why: o.why })).filter(Boolean);
const whyNot = (spec) => `Why not the others: ${mistakesOf(spec).map((m) => `${m.value} ${m.why}`).join('; ')}.`;

/* ------------------------------ mirror and water ------------------------------ */

const CENTRES = [
  { el: { shape: 'flag' }, rots: [0, 45, 90, 135, 180, 225, 270, 315], name: 'flag' },
  { el: { shape: 'arrow' }, rots: [45, 90, 135, 225, 270, 315], name: 'arrow' },
  { el: { shape: 'semicircle' }, rots: [45, 90, 135, 225, 270, 315], name: 'half-disc' },
  { el: { shape: 'circle', fill: 'half' }, rots: [45, 135, 225, 315], name: 'half-black circle' }
];
const SMALLS = [
  { el: { shape: 'dot' }, name: 'dot' },
  { el: { shape: 'square', fill: 'full' }, name: 'black square' },
  { el: { shape: 'triangle', fill: 'full' }, rots: [90, 270], name: 'black triangle' },
  { el: { shape: 'triangle' }, rots: [0, 180], name: 'triangle' },
  { el: { shape: 'star' }, name: 'star' },
  { el: { shape: 'flag' }, rots: [0, 90, 180, 270], name: 'small flag' }
];
const RULES = {
  'mirror-right': 'A mirror beside the figure swaps left and right and keeps top and bottom',
  'mirror-left': 'A mirror beside the figure (on either side) swaps left and right and keeps top and bottom',
  water: 'Water below the figure swaps top and bottom and keeps left and right',
  'mirror-water': 'A mirror image seen in water is flipped both ways: the figure turned half a turn'
};

function mirrorMistakes(view, names) {
  const list = [
    { turn: 2, why: 'turns the figure a quarter turn instead of reflecting it' },
    { moveOnly: [], why: 'moves each part to its new place but does not flip it' },
    { flipOnly: [], why: 'flips each part but leaves it in its place' }
  ];
  if (view === 'water') list.push({ as: 'mirror', why: 'is the mirror image: left and right swapped instead of top and bottom' }, { turn: 4, why: 'turns the figure half a turn: water keeps left and right' }, { keep: true, why: 'is the figure unchanged' });
  else if (view === 'mirror-water') list.push({ as: 'mirror', why: 'stops after the mirror: the water step is missing' }, { as: 'water', why: 'is only the water image: the mirror step is missing' }, { keep: true, why: 'is the figure unchanged: two flips make a half turn, they do not cancel' });
  else list.push({ as: 'water', why: 'is the water image: top and bottom swapped instead of left and right' }, { turn: 4, why: 'turns the figure half a turn: a mirror keeps top and bottom' }, { keep: true, why: 'is the figure unchanged' });
  names.forEach((name, i) => list.push({ moveOnly: [i], why: `moves the ${name} but does not flip it` }));
  return list;
}

function mirrorParams(rng, views) {
  const view = rng.pick(views);
  const centre = rng.pick(CENTRES);
  const count = rng.int(1, 2);
  const places = rng.shuffle([...AROUND]).slice(0, count);
  const smalls = rng.shuffle([...SMALLS]).slice(0, count);
  const cell = [{ ...centre.el, rot: rng.pick(centre.rots) }, ...smalls.map((s, i) => ({ ...s.el, ...(s.rots ? { rot: rng.pick(s.rots) } : {}), pos: places[i], size: 's' }))];
  const names = [centre.name, ...smalls.map((s) => s.name)];
  const c = { parts: cell.map(norm) };
  if (cellProblems(c).length) return null;
  const keyOf = (o) => {
    const shown = o.answer ? imageOf(c, view) : mirrorMistake(c, view, o);
    return cellProblems(shown).length ? null : cellKey(shown);
  };
  const options = arrange(rng, mirrorMistakes(view, names), keyOf);
  if (!options) return null;
  const spec = { kind: 'mirror', view, cell, options };
  if (mirrorFigureProblems(buildImagesQuestion(spec).figure).length) return null;
  return { spec };
}

function mirrorTemplate(id, conceptId, views, formulaIds) {
  return {
    id,
    version: 1,
    topicId: TOPIC,
    conceptId,
    difficulty: 'medium',
    learningStage: 'guided',
    type: 'single_choice',
    formulaIds,
    formatValue: (v) => v,
    optionOrder: FOUR,
    estimatedSeconds: 45,
    params: (rng) => mirrorParams(rng, views),
    answer: ({ spec }) => buildImagesQuestion(spec).answerLabel,
    distractors: ({ spec }) => mistakesOf(spec),
    verify: ({ spec }, value) => {
      const found = solveMirrorFigure(buildImagesQuestion(spec).figure);
      return found.length === 1 && found[0] === value;
    },
    render({ spec }) {
      const { figure, answer, answerLabel } = buildImagesQuestion(spec);
      const question = {
        'mirror-right': 'An upright mirror is placed to the right of the problem figure, as shown. Which answer figure is its mirror image?',
        'mirror-left': 'An upright mirror is placed to the left of the problem figure, as shown. Which answer figure is its mirror image?',
        water: 'The problem figure is seen in water lying below it, as shown. Which answer figure is its water image?',
        'mirror-water': 'The problem figure is seen in an upright mirror on its right, and that mirror image is then seen in water lying below it. Which answer figure shows what is finally seen?'
      }[spec.view];
      const words = describeCell(answer);
      return {
        question,
        figure: { ...figure, caption: 'Problem figure and answer figures (a) to (d)', ariaSummary: describeMirrorFigure(figure) },
        explanation: `${RULES[spec.view]}. Doing that to every part, both its place and the way it faces, gives ${words}: option ${answerLabel}.`,
        solutionSteps: [`${RULES[spec.view]}.`, `Every part moves and flips: ${words}.`, `That is option ${answerLabel}.`, whyNot(spec)],
        method: 'Check one part at a time, its place and its direction, and strike out the options that get it wrong.',
        hints: [spec.view === 'water' ? 'In water, which pair of directions swaps: left and right, or top and bottom?' : spec.view === 'mirror-water' ? 'A mirror flip and then a water flip: what single turn is that?' : 'With a mirror beside the figure, which pair of directions swaps?', 'Pick the part that shows the change best and check where it goes and which way it faces.'],
        commonMistakes: mistakesOf(spec).slice(0, 2).map((m) => `${m.value}: ${m.why}.`)
      };
    }
  };
}

/* ------------------------------ paper ------------------------------ */

const PLANS = [['left'], ['top'], ['right'], ['bottom'], ['diag'], ['anti'], ['left', 'top'], ['top', 'right'], ['bottom', 'left'], ['diag', 'anti'], ['left', 'top', 'diag'], ['right', 'bottom', 'anti'], ['diag', 'anti', 'left'], ['anti', 'diag', 'right']].filter((f) => foldStates(f));

/** A punch somewhere on the folded paper, clear of the folds and the sheet's edges. */
function randomPunch(rng, folds, shape) {
  const { region } = foldStates(folds);
  const xs = region.map((p) => p[0]);
  const ys = region.map((p) => p[1]);
  for (let tries = 0; tries < 40; tries++) {
    const x = Math.round((Math.min(...xs) + rng.int(1, 19) * ((Math.max(...xs) - Math.min(...xs)) / 20)) * 100) / 100;
    const y = Math.round((Math.min(...ys) + rng.int(1, 19) * ((Math.max(...ys) - Math.min(...ys)) / 20)) * 100) / 100;
    if (!inside([x, y], region)) continue;
    const punch = shape === 'triangle' ? { shape, x, y, rot: 90 * rng.int(0, 3), size: 's' } : { shape, x, y, size: 's' };
    if (!punchProblems(folds, [punch]).length) return punch;
  }
  return null;
}

function unfoldMistakes(folds, triangle) {
  const list = [{ skip: folds.map((_, i) => i), why: 'shows only the punched hole: the punch went through every layer' }];
  folds.forEach((f, i) => {
    list.push({ skip: [i], why: `never opens fold ${i + 1} (${foldShort(f)}): its twins are missing` });
    list.push({ cross: [i], why: `opens fold ${i + 1} across the wrong line, at right angles to the fold` });
    if (triangle) list.push({ slide: [i], why: `slides the twins of fold ${i + 1} across without flipping them` });
  });
  list.push({ mirror: 'v', why: 'mirrors the whole sheet left to right: the punch was on the other side' }, { mirror: 'h', why: 'mirrors the whole sheet top to bottom: the punch was in the other half' });
  if (triangle) list.push({ turn: 2, why: 'turns every triangle round' });
  return list;
}

const holesOfOption = (folds, punches, o) => editPattern(unfoldHoles(folds, punches, { skip: o.skip, slide: o.slide, cross: o.cross }), o);

export const figureImagesTemplates = [
  mirrorTemplate('fic-gen-mirror', 'fic-mirror', ['mirror-right', 'mirror-left'], ['fic-mirror-f', 'fic-sc-one-part']),
  mirrorTemplate('fic-gen-water', 'fic-water', ['water', 'water', 'mirror-water'], ['fic-water-f', 'fic-both-f']),
  {
    id: 'fic-gen-punch',
    version: 1,
    topicId: TOPIC,
    conceptId: 'fic-punch',
    difficulty: 'medium',
    learningStage: 'guided',
    type: 'single_choice',
    formulaIds: ['fic-unfold-f', 'fic-count-f'],
    formatValue: (v) => v,
    optionOrder: FOUR,
    estimatedSeconds: 60,
    params(rng) {
      const folds = rng.pick(PLANS);
      const shape = rng.pick(['triangle', 'circle', 'triangle']);
      const punch = randomPunch(rng, folds, shape);
      if (!punch) return null;
      const punches = [punch];
      const keyOf = (o) => {
        const holes = o.answer ? unfoldHoles(folds, punches) : holesOfOption(folds, punches, o);
        return sheetHolesProblems(holes).length ? null : rasterHoles(holes);
      };
      const options = arrange(rng, unfoldMistakes(folds, shape === 'triangle'), keyOf);
      if (!options) return null;
      const spec = { kind: 'unfold', folds, punches, options };
      if (punchFigureProblems(buildImagesQuestion(spec).figure).length) return null;
      return { spec };
    },
    answer: ({ spec }) => buildImagesQuestion(spec).answerLabel,
    distractors: ({ spec }) => mistakesOf(spec),
    verify: ({ spec }, value) => {
      const found = solvePunchFigure(buildImagesQuestion(spec).figure);
      return found.length === 1 && found[0] === value;
    },
    render({ spec }) {
      const { figure, answer, answerLabel } = buildImagesQuestion(spec);
      const n = spec.folds.length;
      const undo = [...spec.folds].map((f, i) => `Undo fold ${i + 1} (${foldShort(f)}): every hole gets a mirror-image twin across that fold line.`).reverse();
      return {
        question: 'A square sheet of paper is folded as shown (the shaded part moves along the arrow), then punched through every layer. Which answer figure shows the sheet when it is opened out?',
        figure: { ...figure, caption: 'The folds, the folded paper punched, and answer figures (a) to (d): the sheet opened out', ariaSummary: describePunchFigure(figure) },
        explanation: `${n === 1 ? 'One fold makes' : `${n} folds make`} ${2 ** n} layers, so the punch makes ${answer.length} holes. Opening the folds last first, each hole gets a twin that is its mirror image in the fold line, flipped as well as moved. The opened sheet shows ${answer.length} holes: option ${answerLabel}.`,
        solutionSteps: [`${n} fold${n > 1 ? 's' : ''}: ${2 ** n} layers, so ${answer.length} holes.`, ...undo, `Opened: ${answer.map(describeHole).join('; ')}. That is option ${answerLabel}.`, whyNot(spec)],
        method: 'Count the layers, then open the folds last first, reflecting every hole in each fold line.',
        hints: ['How many layers does the punch go through?', 'Open the last fold first. Where does the twin of the punched hole go, and which way does it face?'],
        commonMistakes: mistakesOf(spec).slice(0, 2).map((m) => `${m.value}: ${m.why}.`)
      };
    }
  },
  {
    id: 'fic-gen-refold',
    version: 1,
    topicId: TOPIC,
    conceptId: 'fic-cut',
    difficulty: 'complex',
    learningStage: 'challenge',
    type: 'single_choice',
    formulaIds: ['fic-sc-refold', 'fic-unfold-f'],
    formatValue: (v) => v,
    optionOrder: FOUR,
    estimatedSeconds: 75,
    params(rng) {
      const folds = rng.pick(PLANS.filter((f) => f.length > 1));
      const punch = randomPunch(rng, folds, 'triangle');
      if (!punch) return null;
      const others = [
        { punches: [{ ...punch, rot: (punch.rot + 180) % 360 }], why: 'points the other way: every opened triangle would point the opposite way' },
        { punches: [{ ...punch, rot: (punch.rot + 90) % 360 }], why: 'is turned a quarter turn: the opened triangles would face sideways to the ones shown' }
      ];
      for (let k = 0; k < 6; k++) {
        const p = randomPunch(rng, folds, 'triangle');
        if (p) others.push({ punches: [{ ...p, rot: punch.rot }], why: `is in the wrong place on the folded paper: its twins would not land on the holes shown` });
      }
      const keyOf = (o) => {
        const punches = o.answer ? [punch] : o.punches;
        return punchProblems(folds, punches).length ? null : rasterHoles(unfoldHoles(folds, punches));
      };
      const options = arrange(rng, others, keyOf);
      if (!options) return null;
      const spec = { kind: 'refold', folds, punches: [punch], options };
      if (punchFigureProblems(buildImagesQuestion(spec).figure).length) return null;
      return { spec };
    },
    answer: ({ spec }) => buildImagesQuestion(spec).answerLabel,
    distractors: ({ spec }) => mistakesOf(spec),
    verify: ({ spec }, value) => {
      const found = solvePunchFigure(buildImagesQuestion(spec).figure);
      return found.length === 1 && found[0] === value;
    },
    render({ spec }) {
      const { figure, answerLabel } = buildImagesQuestion(spec);
      const where = describeHole(spec.punches[0]);
      return {
        question: 'A square sheet of paper is folded as shown and punched once through every layer. Opened out, it looks like the figure marked "Opened". Which answer figure shows where the punch was made on the folded paper?',
        figure: { ...figure, caption: 'The folds, the folded paper, the opened sheet, and answer figures (a) to (d)', ariaSummary: describePunchFigure(figure) },
        explanation: `The top layer of the folded paper never moves, so the punch is the hole of the opened sheet that lies where the folded paper lies, pointing the same way: ${where}. Opening the folds copies it as mirror images onto every other hole shown. That is option ${answerLabel}.`,
        solutionSteps: ['Find where the folded paper lies on the open sheet.', `The opened hole there: ${where}.`, `Its mirror-image twins make the opened sheet: option ${answerLabel}.`, whyNot(spec)],
        method: 'Find the part of the sheet the folded paper covers; the punch is the hole there.',
        hints: ['Which part of the sheet does the folded paper cover?', 'Which hole of the opened sheet is in that part, and which way does it point?'],
        commonMistakes: mistakesOf(spec).slice(0, 2).map((m) => `${m.value}: ${m.why}.`)
      };
    }
  }
];
