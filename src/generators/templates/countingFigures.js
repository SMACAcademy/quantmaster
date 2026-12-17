/**
 * Counting figures and embedded figures (utils/reasoning/lineFigures.js).
 *
 * The counting templates build a fan (a triangle with lines from its top
 * corner, and lines across) or a grid, and give the answer by formula;
 * `verify` ignores the formula and counts every triangle, square or
 * rectangle by enumeration from the drawn lines. The embedded template hides
 * the figure in one answer figure and changed copies (turned, mirrored,
 * resized, a line short) in the others; `verify` searches all four figures
 * for the target, line by line, and needs exactly one, the keyed one.
 */

import {
  LABELS,
  countShapes,
  describeLines,
  drawingKey,
  embeddedMatches,
  extent,
  fanFigure,
  fanTriangles,
  gridFigure,
  gridRectangles,
  gridSquares,
  lineFigureProblems,
  occurrences,
  place,
  polygon
} from '../../utils/reasoning/lineFigures.js';

const TOPIC = 'counting-figures';
const FOUR = LABELS.slice(0, 4);
const C2 = (n) => (n * (n - 1)) / 2;

/** Base points of k lines from the top corner, spread along the base (0 to 24), at least 3 apart. */
function feetFor(rng, k) {
  for (let tries = 0; tries < 50; tries++) {
    const feet = [...new Set(Array.from({ length: k }, () => rng.int(3, 21)))].sort((a, b) => a - b);
    if (feet.length === k && [0, ...feet, 24].every((f, i, all) => i === 0 || f - all[i - 1] >= 3)) return feet;
  }
  return null;
}

/* ------------------------------ fans ------------------------------ */

function fanTemplate(id, difficulty, withCross) {
  return {
    id,
    version: 1,
    topicId: TOPIC,
    conceptId: 'cf-formulas',
    difficulty,
    learningStage: withCross ? 'challenge' : 'guided',
    type: 'single_choice',
    formulaIds: ['cf-fan-f', 'cf-size-f'],
    optionsAscending: true,
    estimatedSeconds: withCross ? 80 : 50,
    params(rng) {
      const k = withCross ? rng.int(2, 4) : rng.int(2, 5);
      const m = withCross ? rng.int(1, 2) : 0;
      const feet = feetFor(rng, k);
      if (!feet) return null;
      const across = m === 2 ? [4, 8] : m === 1 ? [rng.pick([4, 6, 8])] : [];
      return { k, m, feet, across };
    },
    answer: ({ k, m }) => fanTriangles(k, m),
    distractors({ k, m, feet, across }) {
      const one = fanTriangles(k, 0);
      const { bySize } = countShapes(fanFigure(feet, across), 'triangles');
      const out = [
        { value: bySize[1] || 0, why: 'counted only the smallest triangles' },
        { value: (m + 1) * C2(k + 1), why: 'chose the two sides from k + 1 lines, leaving out one side of the triangle' },
        { value: (m + 1) * (k + 1) * (k + 2), why: 'counted every pair of lines twice (did not halve)' }
      ];
      if (m > 0) {
        out.unshift({ value: one, why: 'ignored the lines across and counted only triangles standing on the base' }, { value: m * one, why: 'forgot that the base is itself one of the lines across' });
      } else {
        out.push({ value: one - 1, why: 'missed the whole triangle' });
      }
      return out;
    },
    verify: ({ feet, across }, value) => countShapes(fanFigure(feet, across), 'triangles').total === value,
    render({ k, m, feet, across }) {
      const lines = fanFigure(feet, across);
      const through = k + 2;
      const per = C2(through);
      const acrossWords = m === 0 ? '' : m === 1 ? ' and one line across it, parallel to the base' : ` and ${m} lines across it, parallel to the base`;
      return {
        question: 'How many triangles are there in the figure?',
        figure: {
          type: 'linefigure',
          layout: 'count',
          lines,
          caption: `A triangle with ${k} lines from its top corner${acrossWords}`,
          ariaSummary: `A triangle with its top corner at the top. ${k} lines run from the top corner down to the base, cutting it into ${k + 1} parts${m ? `, and ${m === 1 ? 'one line crosses' : `${m} lines cross`} the triangle parallel to the base` : ''}.`
        },
        explanation: m
          ? `Every triangle has its top at the top corner, because the lines across are parallel to the base. Through the top corner run ${through} lines (the two sides and ${k} more), so each line across carries ${through} × ${through - 1}/2 = ${per} triangles. There are ${m + 1} lines across (${m} drawn and the base): ${m + 1} × ${per} = ${(m + 1) * per}.`
          : `Every triangle has its top at the top corner and its base on the bottom line. Through the top corner run ${through} lines (the two sides and ${k} more); any two of them make a triangle: ${through} × ${through - 1}/2 = ${per}.`,
        solutionSteps: [
          `Lines through the top corner: 2 sides + ${k} = ${through}.`,
          `Triangles on one line across: ${through} × ${through - 1}/2 = ${per}.`,
          m ? `Lines across, base included: ${m + 1}. Total ${m + 1} × ${per} = ${(m + 1) * per}.` : `Only the base is a line across, so the total is ${per}.`
        ],
        method: 'Fan formula: (m + 1) × (k + 1)(k + 2)/2, with k lines from the top corner and m lines across.',
        hints: ['Does every triangle use the top corner?', `How many lines pass through the top corner, the two sides included? Choose 2 of them${m ? ', for each line across' : ''}.`],
        commonMistakes: ['Counting only the small triangles and forgetting the larger ones made of several pieces.', 'Forgetting that the two sides are lines through the top corner too.']
      };
    }
  };
}

/* ------------------------------ grids ------------------------------ */

const gridTemplate = {
  id: 'cf-gen-grid',
  version: 1,
  topicId: TOPIC,
  conceptId: 'cf-formulas',
  difficulty: 'medium',
  learningStage: 'independent',
  type: 'single_choice',
  formulaIds: ['cf-grid-rect-f', 'cf-grid-sq-f'],
  optionsAscending: true,
  estimatedSeconds: 60,
  params(rng) {
    const kind = rng.pick(['squares', 'rectangles']);
    const m = rng.int(kind === 'squares' ? 2 : 1, 5);
    const n = rng.int(Math.max(kind === 'squares' ? 3 : 2, m), 6);
    const size = Math.min(4, Math.floor(20 / n));
    return { kind, m, n, size };
  },
  answer: ({ kind, m, n }) => (kind === 'squares' ? gridSquares(m, n) : gridRectangles(m, n)),
  distractors({ kind, m, n }) {
    const out = [{ value: m * n, why: 'counted only the small squares' }];
    if (kind === 'rectangles') {
      out.push({ value: gridSquares(m, n), why: 'counted only the squares' }, { value: C2(m) * C2(n) || null, why: 'chose from the rows and columns of boxes instead of the lines' }, { value: gridRectangles(m, n) - 1, why: 'missed the whole figure' }, { value: C2(m + 1) + C2(n + 1), why: 'added the two choices of lines instead of multiplying them' });
    } else {
      out.push({ value: gridRectangles(m, n), why: 'counted every rectangle, not only the squares' }, { value: m * n + (m - 1) * (n - 1), why: 'stopped after the 2 by 2 squares' });
      out.push(m === n ? { value: gridSquares(m, n) - 1, why: 'missed the whole figure, the largest square' } : { value: gridSquares(m, n) + 1, why: 'counted the whole figure as a square although it is not one' });
    }
    return out;
  },
  verify: ({ kind, m, n, size }, value) => countShapes(gridFigure(m, n, size), kind).total === value,
  render({ kind, m, n, size }) {
    const square = m === n;
    const lines = gridFigure(m, n, size);
    const figure = {
      type: 'linefigure',
      layout: 'count',
      lines,
      caption: `A grid of ${m} row${m > 1 ? 's' : ''} and ${n} columns`,
      ariaSummary: `A ${square ? 'square' : 'rectangle'} divided into a grid of ${m} row${m > 1 ? 's' : ''} and ${n} columns of equal small squares.`
    };
    if (kind === 'rectangles') {
      const a = C2(m + 1);
      const b = C2(n + 1);
      return {
        question: 'How many rectangles are there in the figure? (A square is a rectangle too.)',
        figure,
        explanation: `A rectangle is fixed by 2 of the ${m + 1} lines across (${a} ways) and 2 of the ${n + 1} lines down (${b} ways): ${a} × ${b} = ${a * b}.`,
        solutionSteps: [`Lines across: ${m + 1}; C(${m + 1}, 2) = ${a}.`, `Lines down: ${n + 1}; C(${n + 1}, 2) = ${b}.`, `Rectangles: ${a} × ${b} = ${a * b}.`],
        method: 'Rectangles in an m by n grid: C(m + 1, 2) × C(n + 1, 2).',
        hints: ['A rectangle is set by two lines across and two lines down.', `How many ways can you choose 2 of the ${n + 1} upright lines?`],
        commonMistakes: ['Choosing from the rows of boxes instead of the lines.', 'Counting only the squares.']
      };
    }
    const terms = [];
    for (let k = 1; k <= m; k++) terms.push({ k, count: (m - k + 1) * (n - k + 1) });
    return {
      question: 'How many squares are there in the figure?',
      figure,
      explanation: `Count by size. ${terms.map((t) => `${t.k} by ${t.k}: ${m - t.k + 1} × ${n - t.k + 1} = ${t.count}`).join('; ')}. Total ${terms.map((t) => t.count).join(' + ')} = ${gridSquares(m, n)}.`,
      solutionSteps: [...terms.map((t) => `${t.k} by ${t.k} squares: ${m - t.k + 1} places down × ${n - t.k + 1} across = ${t.count}.`), `Total: ${gridSquares(m, n)}.`],
      method: 'A k by k square can start in (m − k + 1) places down and (n − k + 1) places across; add over every size k.',
      hints: [`The squares come in sizes 1 by 1 up to ${m} by ${m}.`, 'For each size, count the places it can start across and down, and multiply.'],
      commonMistakes: ['Counting only the small squares.', square ? 'Forgetting the whole figure, which is a square too.' : 'Counting the whole figure, which is not a square.']
    };
  }
};

/* ------------------------------ embedded figures ------------------------------ */

const SHAPES = [
  { name: 'a right-angled triangle', lines: polygon([0, 0], [0, 3], [3, 3]) },
  { name: 'a flag on a pole', lines: [[0, 0, 0, 4], [0, 0, 2, 1], [2, 1, 0, 2]] },
  { name: 'a square with one diagonal', lines: [...polygon([0, 0], [3, 0], [3, 3], [0, 3]), [0, 0, 3, 3]] },
  { name: 'a four-sided shape with one slanting side', lines: polygon([0, 0], [2, 0], [3, 2], [0, 2]) },
  { name: 'a triangle with a short line inside', lines: [[0, 0, 4, 0], [0, 0, 0, 2], [0, 2, 4, 0], [2, 0, 2, 1]] },
  { name: 'an envelope', lines: [...polygon([0, 0], [4, 0], [4, 2], [0, 2]), [0, 0, 2, 2], [4, 0, 2, 2]] },
  { name: 'an arrow', lines: [[0, 1, 3, 1], [3, 1, 2, 0], [3, 1, 2, 2]] },
  { name: 'a hook', lines: [[0, 0, 2, 0], [2, 0, 2, 3], [2, 3, 1, 2]] }
];
const CHANGES = [
  { T: { turn: 1 }, why: 'hides it turned a quarter turn clockwise' },
  { T: { turn: 2 }, why: 'hides it upside down (a half turn)' },
  { T: { turn: 3 }, why: 'hides it turned a quarter turn anticlockwise' },
  { T: { reflect: 'v' }, why: 'hides its mirror image (left and right swapped)' },
  { T: { reflect: 'h' }, why: 'hides its mirror image (top and bottom swapped)' },
  { T: { scale: 2 }, why: 'hides the same shape twice as big, and no resizing is allowed' },
  { T: { scale: 1.5 }, why: 'hides the same shape half as big again, and no resizing is allowed' },
  { T: { drop: true }, why: 'hides it with one of its lines missing' }
];
/** Extra lines that hide the figure among others. */
const EXTRAS = [[0, 3, 6, 3], [3, 0, 3, 6], [0, 0, 6, 6], [6, 0, 0, 6], [0, 2, 6, 2], [0, 4, 6, 4], [2, 0, 2, 6], [4, 0, 4, 6], [0, 6, 3, 3], [3, 0, 6, 3]];
const FRAME = 6;
const frame = polygon([0, 0], [FRAME, 0], [FRAME, FRAME], [0, FRAME]);

/** Place a figure at a random spot inside the frame; null if it does not fit. */
function inFrame(rng, lines) {
  const [w, h] = extent(lines);
  if (w > FRAME || h > FRAME) return null;
  return place(lines, { x: rng.int(0, FRAME - w), y: rng.int(0, FRAME - h) });
}

function changed(shape, change, rng) {
  if (change.T.drop) {
    const lines = [...shape.lines];
    lines.splice(rng.int(0, lines.length - 1), 1);
    return lines;
  }
  return place(shape.lines, change.T);
}

export const countingFiguresTemplates = [
  fanTemplate('cf-gen-fan', 'easy', false),
  fanTemplate('cf-gen-fan-cross', 'complex', true),
  gridTemplate,
  {
    id: 'cf-gen-embedded',
    version: 1,
    topicId: TOPIC,
    conceptId: 'cf-embedded',
    difficulty: 'medium',
    learningStage: 'independent',
    type: 'single_choice',
    formulaIds: ['cf-embedded-f', 'cf-sc-anchor'],
    formatValue: (v) => v,
    optionOrder: FOUR,
    estimatedSeconds: 60,
    params(rng) {
      const shape = rng.pick(SHAPES);
      const plain = drawingKey(place(shape.lines));
      // Changes that really change the picture (a symmetric shape may look the same mirrored).
      const usable = CHANGES.filter((c) => {
        const lines = changed(shape, c, rng);
        const [w, h] = extent(lines);
        return w <= FRAME && h <= FRAME && drawingKey(place(lines)) !== plain;
      });
      if (usable.length < 3) return null;
      const picked = rng.shuffle(usable).slice(0, 3);
      const at = rng.int(0, 3);
      const host = () => rng.shuffle(EXTRAS).slice(0, rng.int(1, 2));
      const wrong = picked.map((c) => {
        const hidden = changed(shape, c, rng);
        return { lines: [...frame, ...host(), ...inFrame(rng, hidden)], why: c.why, hidden: place(hidden) };
      });
      const right = { lines: [...frame, ...host(), ...inFrame(rng, shape.lines)], answer: true };
      const options = [...wrong];
      options.splice(at, 0, right);
      const figure = { type: 'linefigure', layout: 'embedded', target: { lines: place(shape.lines) }, choices: options.map((o, i) => ({ label: FOUR[i], lines: o.lines })) };
      if (lineFigureProblems(figure).length) return null;
      return { name: shape.name, figure, at, whys: options.map((o) => o.why || null), hidden: options.map((o) => o.hidden || null) };
    },
    answer: ({ at }) => FOUR[at],
    distractors: ({ whys }) => whys.map((why, i) => (why ? { value: FOUR[i], why } : null)).filter(Boolean),
    verify: ({ figure }, value) => {
      const found = figure.choices.filter((c) => occurrences(figure.target.lines, c.lines).length > 0).map((c) => c.label);
      return found.length === 1 && found[0] === value && embeddedMatches(figure)[0] === value;
    },
    render({ name, figure, at, whys }) {
      const label = FOUR[at];
      const why = whys.map((w, i) => (w ? `${FOUR[i]} ${w}` : null)).filter(Boolean);
      return {
        question: 'Figure (X) is hidden in one of the answer figures. In which one is it embedded, the same way up and the same size (it may not be turned, mirrored or resized)?',
        figure: {
          ...figure,
          caption: 'Figure (X) and answer figures (a) to (d)',
          ariaSummary: `Grid units, measured from the top left. Figure (X), ${name}: ${describeLines(figure.target.lines)}. ${figure.choices.map((c) => `${c.label}: a square frame ${FRAME} units wide with ${describeLines(c.lines)}`).join('. ')}.`
        },
        explanation: `Figure (X) is ${name}. Every one of its lines appears in ${label}, the same length, the same way up and in the same places relative to each other: option ${label}.`,
        solutionSteps: [`Pick a telling corner of figure (X) and look for it, the same way round, in each answer figure.`, `${label} has every line of figure (X), the same size.`, `Why not the others: ${why.join('; ')}.`],
        method: 'Look for the figure exactly: same way up, same size, every line present. Extra lines may cross it.',
        hints: ['Find the most unusual corner or slant of figure (X) first.', 'Check that the copy you find is not turned, mirrored, larger or missing a line.'],
        commonMistakes: why.slice(0, 2).map((w) => `${w}.`)
      };
    }
  }
];
