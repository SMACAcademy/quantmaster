/**
 * Venn diagrams of classes: pick three classes and say how each pair sits
 * (overlapping, one inside the other, or apart); the picture redraws to match,
 * or says that no picture can show those three relations together, and each
 * pair is marked against the classes' real relation
 * (utils/reasoning/classes.js).
 * Plot kind: classes (components/reasoningPlotsClasses.js).
 */

import { SHAPE_BY_ID, TRIPLES, matchShape, relationShort, relationsOf } from '../utils/reasoning/classes.js';

const PRESETS = [
  { id: 'dwm', names: ['Doctors', 'Women', 'Mothers'] },
  { id: 'mwp', names: ['Mothers', 'Women', 'Parents'] },
  { id: 'mdw', names: ['Men', 'Doctors', 'Women'] },
  { id: 'tcb', names: ['Tea', 'Coffee', 'Beverages'] },
  { id: 'm4', names: ['Multiples of 4', 'Even numbers', 'Prime numbers'] }
].map((p) => ({ ...p, kinds: TRIPLES.find((t) => t.names.join() === p.names.join()).kinds }));

const PAIRS = [
  ['ab', 0, 1, 'A', 'B'],
  ['ac', 0, 2, 'A', 'C'],
  ['bc', 1, 2, 'B', 'C']
];

const relOptions = (x, y) => [
  { id: 'overlap', label: 'Overlap' },
  { id: 'inside', label: `${x} inside ${y}` },
  { id: 'around', label: `${y} inside ${x}` },
  { id: 'apart', label: 'Apart' }
];

export const classArranger = {
  id: 'class-arranger',
  topicId: 'class-venn',
  title: 'Three classes, three pairs, one picture',
  summary: 'Choose three classes and set how each pair sits: overlapping, one inside the other, or apart. The circles redraw to match (or the app tells you no picture can do it), and each pair is checked against the real classes.',
  controls: [
    { id: 'classes', label: 'Classes (A, B, C)', type: 'choice', options: PRESETS.map((p) => ({ id: p.id, label: p.names.join(', ') })), default: 'dwm' },
    { id: 'ab', label: 'A and B', type: 'choice', options: relOptions('A', 'B'), default: 'overlap' },
    { id: 'ac', label: 'A and C', type: 'choice', options: relOptions('A', 'C'), default: 'overlap' },
    { id: 'bc', label: 'B and C', type: 'choice', options: relOptions('B', 'C'), default: 'overlap' }
  ],
  compute(values) {
    const preset = PRESETS.find((p) => p.id === values.classes) || PRESETS[0];
    const names = preset.names;
    const chosen = { ab: values.ab, ac: values.ac, bc: values.bc };
    const truth = relationsOf(preset.kinds, 3);
    const match = matchShape(chosen, 3);
    const trueMatch = matchShape(truth, 3);
    const pairs = PAIRS.map(([key, i, j]) => ({
      key,
      text: relationShort(names[i], names[j], chosen[key]),
      truth: relationShort(names[i], names[j], truth[key]),
      ok: chosen[key] === truth[key]
    }));
    const right = pairs.filter((p) => p.ok).length;
    const allRight = right === 3;
    const shapeTitle = match ? SHAPE_BY_ID[match.shapeId].title : null;
    const message = !match
      ? 'No picture can show these three relations together.'
      : allRight
        ? `This is the picture of ${names.join(', ')}.`
        : `${right} of the 3 pairs match the real classes.`;
    return {
      numbers: { classes: preset.id, drawable: Boolean(match), shapeId: match ? match.shapeId : null, right, allRight, trueShapeId: trueMatch.shapeId },
      readouts: [
        { label: 'Picture', value: shapeTitle || 'Cannot be drawn' },
        ...pairs.map((p, k) => ({ label: `${PAIRS[k][3]} and ${PAIRS[k][4]}`, value: p.ok ? `${p.text}: right` : `${p.text}: in fact, ${p.truth.charAt(0).toLowerCase()}${p.truth.slice(1)}` })),
        { label: 'Pairs right', value: `${right} of 3` }
      ],
      plot: {
        kind: 'classes',
        panel: match ? { names, relations: chosen } : null,
        pairs: pairs.map((p) => ({ text: p.text, ok: p.ok })),
        message,
        summary: `${names.map((n, i) => `${'ABC'[i]} = ${n}`).join(', ')}. ${pairs.map((p) => `${p.text}${p.ok ? ' (right)' : ' (wrong)'}`).join('. ')}. ${shapeTitle ? `Picture: ${shapeTitle.toLowerCase()}.` : message}`
      },
      insight: !match
        ? 'Two of the pairs force the third: if A is inside B and B is inside C, then A must be inside C too. Change one pair.'
        : allRight
          ? `All three pairs are right, so the picture is decided: ${SHAPE_BY_ID[match.shapeId].title.toLowerCase()}. In an exam, find this shape among the options.`
          : 'Decide each pair on its own: can a member of one be outside the other? Can something be in both? Those two questions settle inside, overlap or apart.'
    };
  },
  tasks: [
    {
      id: 'true-dwm',
      prompt: 'For Doctors, Women and Mothers, set all three pairs to their real relations. Which picture do you get?',
      check: (values, n) => n.classes === 'dwm' && n.allRight,
      solution: { classes: 'dwm', ab: 'overlap', ac: 'overlap', bc: 'around' }
    },
    {
      id: 'impossible',
      prompt: 'Choose three relations that no picture can show together.',
      check: (values, n) => !n.drawable,
      solution: { ab: 'inside', bc: 'inside', ac: 'apart' }
    },
    {
      id: 'common-part',
      prompt: 'Find the classes whose real picture puts one circle inside the common part of the other two, and set it up.',
      check: (values, n) => n.allRight && n.shapeId === 'inside-common',
      solution: { classes: 'mwp', ab: 'inside', ac: 'inside', bc: 'overlap' }
    },
    {
      id: 'numbers',
      prompt: 'Multiples of 4, Even numbers, Prime numbers: set the real relations. Which single number lives where Even numbers and Prime numbers meet?',
      check: (values, n) => n.classes === 'm4' && n.allRight,
      solution: { classes: 'm4', ab: 'inside', ac: 'apart', bc: 'overlap' }
    }
  ]
};

export const classVennSims = [classArranger];
