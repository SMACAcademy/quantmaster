/**
 * Venn diagrams of classes: how a pair of classes sits, which diagram shows
 * three classes, and counting from a labelled diagram.
 *
 * The classes come from the curated lists in utils/reasoning/classes.js (word
 * classes with every kind of member written out, number classes tested on
 * 1 to 1000). Answers come from the pair relations (syllogism.js worlds) and
 * the exact geometry of the standard pictures; `verify` reads the relations
 * again from the region keys directly and from the pictures pixel by pixel,
 * and counts by listing every person in the diagram one at a time.
 */

import {
  PAIRS,
  SHAPE_BY_ID,
  THREE_SHAPES,
  TRIPLES,
  describePanel,
  keyIndexes,
  kindsFor,
  relationShort,
  relationsByKinds,
  relationsByPixels,
  relationsOf,
  reorderKinds,
  shapeForKinds,
  shapeShowsByPixels
} from '../../utils/reasoning/classes.js';

const TOPIC = 'class-venn';
const LABELS = ['(a)', '(b)', '(c)', '(d)'];
const lower = (name) => name.charAt(0).toLowerCase() + name.slice(1);

/** Groups of people a survey can count, every region of which can have members. */
const PEOPLE = [
  ['Doctors', 'Women', 'Mothers'],
  ['Fathers', 'Men', 'Doctors'],
  ['Men', 'Doctors', 'Women'],
  ['Women', 'Doctors', 'Singers'],
  ['Singers', 'Dancers', 'Actors'],
  ['Mothers', 'Women', 'Parents'],
  ['Boys', 'Girls', 'Students'],
  ['Nurses', 'Women', 'Men']
];

const SURVEYS = ['a survey of the people of a ward in Madurai', 'a survey of the people living on one street in Pune', 'a survey of the members of a club in Kochi', 'a survey of the families of a village in Mysuru'];

/** Every way to describe a group of people by the three circles, with the regions it takes in. */
function descriptions(names) {
  const [x, y, z] = [0, 1, 2];
  const n = (i) => lower(names[i]);
  const out = [];
  const perms = [[x, y, z], [x, z, y], [y, x, z], [y, z, x], [z, x, y], [z, y, x]];
  for (const [i, j, k] of perms) {
    out.push({ text: `${n(i)} but not ${n(j)}`, inside: [i], outside: [j] });
    if (i < j) out.push({ text: `both ${n(i)} and ${n(j)}`, inside: [i, j], outside: [] });
    if (i < j) out.push({ text: `both ${n(i)} and ${n(j)} but not ${n(k)}`, inside: [i, j], outside: [k] });
    if (j < k) out.push({ text: `${n(i)} but neither ${n(j)} nor ${n(k)}`, inside: [i], outside: [j, k] });
  }
  out.push({ text: 'in exactly two of the three groups', exactly: 2 });
  out.push({ text: 'in exactly one of the three groups', exactly: 1 });
  return out;
}

/** Does a region (key) fit a description? */
function fits(key, d) {
  const ks = keyIndexes(key);
  if (d.exactly) return ks.length === d.exactly;
  return d.inside.every((i) => ks.includes(i)) && d.outside.every((i) => !ks.includes(i));
}

const sumOf = (counts, d) => Object.entries(counts).reduce((s, [key, v]) => s + (fits(key, d) ? v : 0), 0);

export const classVennTemplates = [
  {
    id: 'cv-gen-pair',
    version: 1,
    topicId: TOPIC,
    conceptId: 'cv-pairs',
    difficulty: 'easy',
    type: 'single_choice',
    formulaIds: ['cv-pair-f'],
    formatValue: (v) => v,
    estimatedSeconds: 30,
    params(rng) {
      const item = rng.pick(PAIRS);
      return { names: item.names, kinds: item.kinds, numbers: Boolean(item.numbers) };
    },
    answer: ({ names, kinds }) => relationShort(names[0], names[1], relationsOf(kinds, 2).ab),
    distractors: ({ names, kinds }) => {
      const right = relationsOf(kinds, 2).ab;
      return ['inside', 'around', 'overlap', 'apart'].filter((r) => r !== right).map((r) => ({ value: relationShort(names[0], names[1], r), why: `took the pair as ${r}` }));
    },
    verify: ({ names, kinds }, value) => {
      const byKeys = relationsByKinds(kinds, 2).ab;
      const match = shapeForKinds(kinds, 2);
      const drawn = relationsByPixels(match.perm.map((p) => SHAPE_BY_ID[match.shapeId].circles[p])).ab;
      return byKeys === drawn && relationShort(names[0], names[1], byKeys) === value;
    },
    render({ names, kinds, numbers }, { fmt }) {
      const [x, y] = names;
      const has = (key) => kinds.includes(key);
      const facts = [
        has('ab') ? `Something can be both ${lower(x)} and ${lower(y)}.` : `Nothing is both ${lower(x)} and ${lower(y)}.`,
        has('a') ? `Some ${lower(x)} are not ${lower(y)}.` : `Every one of the ${lower(x)} is one of the ${lower(y)}.`,
        has('b') ? `Some ${lower(y)} are not ${lower(x)}.` : `Every one of the ${lower(y)} is one of the ${lower(x)}.`
      ];
      return {
        question: `Which of these describes how the classes ${x} and ${y} are related?`,
        explanation: `${facts.join(' ')} So: ${fmt(relationShort(x, y, relationsOf(kinds, 2).ab))}.${numbers ? ' Testing small numbers is enough to find a member of each part.' : ''}`,
        solutionSteps: facts,
        method: 'Ask: can something be both? Can a member of either be outside the other?',
        hints: [`Can anything be both ${lower(x)} and ${lower(y)}?`, `Is every one of the ${lower(x)} one of the ${lower(y)}, or the other way round?`],
        commonMistakes: ['Calling two classes separate because the words are of different kinds.', 'Saying "overlap" when one class lies wholly inside the other.']
      };
    }
  },
  {
    id: 'cv-gen-diagram',
    version: 1,
    topicId: TOPIC,
    conceptId: 'cv-shapes',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['cv-pair-f', 'cv-three-f'],
    formatValue: (v) => v,
    optionOrder: LABELS,
    estimatedSeconds: 50,
    params(rng) {
      const item = rng.pick(TRIPLES);
      const order = rng.shuffle([0, 1, 2]);
      const names = order.map((i) => item.names[i]);
      const kinds = reorderKinds(item.kinds, order);
      const right = shapeForKinds(kinds, 3).shapeId;
      const others = rng.shuffle(THREE_SHAPES.filter((s) => s !== right)).slice(0, 3);
      return { names, kinds, shapes: rng.shuffle([right, ...others]) };
    },
    answer: ({ kinds, shapes }) => LABELS[shapes.indexOf(shapeForKinds(kinds, 3).shapeId)],
    distractors: ({ kinds, shapes }) => shapes.filter((s) => s !== shapeForKinds(kinds, 3).shapeId).map((s) => ({ value: LABELS[shapes.indexOf(s)], why: SHAPE_BY_ID[s].title })),
    verify: ({ kinds, shapes }, value) => {
      const showing = shapes.filter((s) => shapeShowsByPixels(s, kinds, 3));
      return showing.length === 1 && LABELS[shapes.indexOf(showing[0])] === value;
    },
    render({ names, kinds, shapes }) {
      const rel = relationsOf(kinds, 3);
      const right = shapeForKinds(kinds, 3).shapeId;
      const label = LABELS[shapes.indexOf(right)];
      const title = SHAPE_BY_ID[right].title.toLowerCase();
      const pairs = [
        `${relationShort(names[0], names[1], rel.ab)}.`,
        `${relationShort(names[0], names[2], rel.ac)}.`,
        `${relationShort(names[1], names[2], rel.bc)}.`
      ];
      const panels = shapes.map((shape, i) => ({ label: LABELS[i], shape }));
      return {
        question: `Which diagram best represents the relation among ${names.join(', ')}?`,
        figure: { type: 'classes', panels, caption: 'Diagrams (a) to (d)', ariaSummary: panels.map((p) => describePanel(p)).join(' ') },
        explanation: `Settle the three pairs: ${pairs.join(' ')} The only diagram with all three is ${title}: ${label}.`,
        solutionSteps: [...pairs, `The picture with these three relations: ${title}, diagram ${label}.`],
        method: 'Settle each of the three pairs, then find the diagram whose circles sit the same way.',
        hints: [`Start with the pair you are surest of. Is every one of the ${lower(names[0])} one of the ${lower(names[1])}?`, 'Write inside, overlap or apart for each of the three pairs, then look for that picture.'],
        commonMistakes: ['Checking only two of the three pairs.', 'Drawing crossing circles out of habit when one class lies wholly inside another.']
      };
    }
  },
  {
    id: 'cv-gen-count',
    version: 1,
    topicId: TOPIC,
    conceptId: 'cv-counting',
    difficulty: 'complex',
    type: 'numerical_input',
    formulaIds: ['cv-count-f', 'cv-region-f'],
    estimatedSeconds: 75,
    params(rng) {
      const names = rng.shuffle(rng.pick(PEOPLE));
      const kinds = kindsFor(names);
      const counts = Object.fromEntries(kinds.map((key) => [key, rng.int(2, 30)]));
      const all = descriptions(names);
      const worth = all
        .map((d, index) => ({ index, regions: kinds.filter((key) => fits(key, d)), d }))
        // Worth asking: more than one region, or one region that is not a whole circle.
        .filter(({ regions, d }) => regions.length > 1 || (regions.length === 1 && (d.outside?.length || d.exactly)));
      return { names, kinds, counts, ask: rng.pick(worth).index, survey: rng.pick(SURVEYS) };
    },
    answer: ({ names, counts, ask }) => sumOf(counts, descriptions(names)[ask]),
    verify: ({ names, counts, ask }, value) => {
      // List every person, with the groups they belong to, and count those who fit.
      const people = [];
      for (const [key, v] of Object.entries(counts)) for (let k = 0; k < v; k++) people.push(new Set(keyIndexes(key).map((i) => names[i])));
      const d = descriptions(names)[ask];
      const fit = people.filter((groups) => {
        if (d.exactly) return groups.size === d.exactly;
        return d.inside.every((i) => groups.has(names[i])) && d.outside.every((i) => !groups.has(names[i]));
      });
      return fit.length === value && value > 0;
    },
    render({ names, kinds, counts, ask, survey }) {
      const d = descriptions(names)[ask];
      const panel = { names, relations: relationsOf(kinds, 3), regions: counts };
      const regions = kinds.filter((key) => fits(key, d));
      const total = regions.reduce((s, key) => s + counts[key], 0);
      const where = d.exactly
        ? `inside exactly ${d.exactly === 2 ? 'two circles' : 'one circle'}`
        : `inside ${d.inside.map((i) => names[i]).join(' and ')}${d.outside.length ? ` and outside ${d.outside.length > 1 ? 'both ' : ''}${d.outside.map((i) => names[i]).join(' and ')}` : ''}`;
      const sum = `${regions.length > 1 ? `${regions.map((key) => counts[key]).join(' + ')} = ` : ''}${total}`;
      return {
        context: `In ${survey}, the diagram shows how many people fall in each part.`,
        question: `How many of the people counted are ${d.text}?`,
        figure: { type: 'classes', panels: [panel], caption: 'People counted in each part', ariaSummary: describePanel(panel) },
        explanation: `The people who are ${d.text} ${regions.length > 1 ? 'are the regions' : 'are the region'} ${where}: ${sum}.`,
        solutionSteps: [`Turn the description into circles: ${where}.`, `${regions.length > 1 ? 'Those regions hold' : 'That region holds'} ${regions.map((key) => counts[key]).join(', ')}.`, regions.length > 1 ? `Add them: ${sum}.` : `That one region is the answer: ${total}.`],
        method: 'Add the numbers of every region that fits the description.',
        hints: ['Which circles must the people be inside, and which outside?', 'List the regions that fit, then add their numbers.'],
        commonMistakes: ['Leaving out the centre region when it fits, or adding it when it does not.', 'Counting a whole circle when the description says "but not".']
      };
    }
  }
];
