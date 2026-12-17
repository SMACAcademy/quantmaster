/**
 * Simulation: grow a probability tree, then reverse it with Bayes
 * (expectation-bayes).
 *
 * Three stories share one tree: a screening test (has the condition or not,
 * then positive or negative), a factory (machine A or B, then faulty or
 * good) and a witness (the event happened or not, then the witness says
 * yes or no; a witness who tells the truth t% of the time says yes to a
 * non-event (100 − t)% of the time). Sliders set the first-stage chance and
 * the two evidence chances in whole percents, so every branch, path product
 * and posterior is an exact fraction. The tree grows a stage at a time: the
 * first stage, then the second, then the path products with the evidence
 * marked, then the reversed tree (evidence first, then the cause given the
 * evidence), which is Bayes' theorem drawn as a picture.
 */

import { show } from './core.js';
import { add, div, frac, fracText, mul, sub, value, ONE } from '../utils/probability/fractions.js';

export const BAYES_STORIES = {
  test: {
    label: 'Screening test',
    stages: ['Person', 'Test'],
    causes: ['Has it', 'Does not'],
    outcomes: ['Positive', 'Negative'],
    words: (p, h, f) => `${p}% have the condition; the test finds ${h}% of them and gives a false positive for ${f}% of the rest.`
  },
  factory: {
    label: 'Two machines',
    stages: ['Machine', 'Item'],
    causes: ['Machine A', 'Machine B'],
    outcomes: ['Faulty', 'Good'],
    words: (p, h, f) => `Machine A makes ${p}% of the items, ${h}% of them faulty; machine B makes the rest, ${f}% of them faulty.`
  },
  witness: {
    label: 'A witness',
    stages: ['Event', 'Report'],
    causes: ['Happened', 'Did not'],
    outcomes: ['Says yes', 'Says no'],
    words: (p, h) => `The event has a ${p}% chance; the witness tells the truth ${h}% of the time, so says yes to a non-event ${100 - h}% of the time.`
  }
};

const pct = (n) => frac(n, 100);
const not = (p) => sub(ONE, p);
const percentText = (p) => `${show(value(p) * 100, 2)}%`;

/** The forward tree: cause, then evidence; `products` prints each path's product. */
function forwardTree(story, prior, likely, products) {
  return {
    type: 'probtree',
    stages: story.stages,
    branches: story.causes.map((cause, i) => ({
      label: cause,
      p: fracText(prior[i]),
      children: [
        { label: story.outcomes[0], p: fracText(likely[i]), mark: true },
        { label: story.outcomes[1], p: fracText(not(likely[i])) }
      ]
    })),
    ...(products ? { products: true } : {})
  };
}

export function bayesNumbers({ scenario, prior, hit, false: falseRate }) {
  const evidenceIfNot = scenario === 'witness' ? 100 - hit : falseRate;
  const p = [pct(prior), pct(100 - prior)];
  const likely = [pct(hit), pct(evidenceIfNot)];
  const joint = [mul(p[0], likely[0]), mul(p[1], likely[1])];
  const evidence = add(joint[0], joint[1]);
  const posterior = div(joint[0], evidence);
  // The same tree the other way round: evidence first, then the cause given it.
  const noEvidence = not(evidence);
  const posteriorIfNo = div(mul(p[0], not(likely[0])), noEvidence);
  return { p, likely, joint, evidence, posterior, noEvidence, posteriorIfNo, evidenceIfNot };
}

function compute(values) {
  const story = BAYES_STORIES[values.scenario];
  const n = bayesNumbers(values);
  const [cause, other] = story.causes;
  const [seen, unseen] = story.outcomes;
  const forward = forwardTree(story, n.p, n.likely, values.grow === 'paths' || values.grow === 'reverse');
  const firstOnly = { type: 'probtree', stages: [story.stages[0]], branches: story.causes.map((c, i) => ({ label: c, p: fracText(n.p[i]) })) };
  const reversed = {
    type: 'probtree',
    stages: [story.stages[1], story.stages[0]],
    branches: [
      { label: seen, p: fracText(n.evidence), children: [{ label: cause, p: fracText(n.posterior), mark: true }, { label: other, p: fracText(not(n.posterior)) }] },
      { label: unseen, p: fracText(n.noEvidence), children: [{ label: cause, p: fracText(n.posteriorIfNo) }, { label: other, p: fracText(not(n.posteriorIfNo)) }] }
    ]
  };
  const trees =
    values.grow === 'one'
      ? [{ title: `Stage 1: ${story.stages[0].toLowerCase()}`, tree: firstOnly }]
      : values.grow === 'reverse'
        ? [
            { title: 'Forward: cause, then evidence', tree: forward },
            { title: 'Reversed: evidence, then cause (Bayes)', tree: reversed }
          ]
        : [{ title: values.grow === 'paths' ? 'Path products (evidence marked)' : 'Stage 2: the evidence, given the cause', tree: forward }];
  // Natural frequencies out of 10,000 (whole numbers, as the sliders are whole percents).
  const causeSeen = values.prior * values.hit;
  const otherSeen = (100 - values.prior) * n.evidenceIfNot;
  const insight = {
    one: `The first stage splits everything into ${cause.toLowerCase()} (${fracText(n.p[0])}) and ${other.toLowerCase()} (${fracText(n.p[1])}). Branches out of one point always add up to 1.`,
    two: `Each second-stage branch is a conditional chance: P(${seen.toLowerCase()} | ${cause.toLowerCase()}) = ${fracText(n.likely[0])} and P(${seen.toLowerCase()} | ${other.toLowerCase()}) = ${fracText(n.likely[1])}.`,
    paths: `Multiply along each path. The two marked paths end in "${seen.toLowerCase()}", so P(${seen.toLowerCase()}) = ${fracText(n.joint[0])} + ${fracText(n.joint[1])} = ${fracText(n.evidence)}: total probability.`,
    reverse: `Bayes reverses the tree: P(${cause.toLowerCase()} | ${seen.toLowerCase()}) = ${fracText(n.joint[0])} ÷ ${fracText(n.evidence)} = ${fracText(n.posterior)}, about ${percentText(n.posterior)}, against ${fracText(n.likely[0])} the other way round.`
  }[values.grow];
  return {
    numbers: {
      scenario: values.scenario,
      grow: values.grow,
      evidence: value(n.evidence),
      posterior: value(n.posterior),
      posteriorText: fracText(n.posterior),
      causeSeen,
      otherSeen
    },
    readouts: [
      { label: 'The story', value: story.words(values.prior, values.hit, values.false) },
      { label: `P(${seen.toLowerCase()})`, value: `${fracText(n.joint[0])} + ${fracText(n.joint[1])} = ${fracText(n.evidence)}` },
      { label: `P(${cause.toLowerCase()} | ${seen.toLowerCase()})`, value: `${fracText(n.posterior)} (${percentText(n.posterior)})` },
      { label: 'Out of 10,000', value: `${show(causeSeen)} (${cause.toLowerCase()}) and ${show(otherSeen)} (${other.toLowerCase()}) end in "${seen.toLowerCase()}", so ${show(causeSeen)} of ${show(causeSeen + otherSeen)}` }
    ],
    plot: {
      kind: 'probtree',
      trees,
      summary: `${trees.map((t) => t.title).join('; ')}. P(${seen.toLowerCase()}) = ${fracText(n.evidence)}; P(${cause.toLowerCase()} | ${seen.toLowerCase()}) = ${fracText(n.posterior)}.`
    },
    insight
  };
}

export const bayesTree = {
  id: 'bayes-tree',
  topicId: 'expectation-bayes',
  title: 'Grow a probability tree, then reverse it',
  summary: 'Pick a story (a screening test, two machines or a witness), set the chances, and grow the tree a stage at a time: branches, path products, then the reversed tree that is Bayes\' theorem.',
  controls: [
    {
      id: 'scenario',
      label: 'Story',
      type: 'choice',
      options: Object.entries(BAYES_STORIES).map(([id, story]) => ({ id, label: story.label })),
      default: 'test'
    },
    { id: 'prior', label: 'First-stage chance (has it, machine A, happened)', type: 'range', min: 1, max: 99, step: 1, default: 30, unit: '%' },
    { id: 'hit', label: 'Evidence chance given the first (finds it, faulty, truthful)', type: 'range', min: 1, max: 99, step: 1, default: 80, unit: '%' },
    { id: 'false', label: 'Evidence chance given the other (false positive, B faulty)', type: 'range', min: 1, max: 99, step: 1, default: 10, unit: '%', showWhen: { scenario: ['test', 'factory'] } },
    {
      id: 'grow',
      label: 'Grow the tree',
      type: 'choice',
      options: [
        { id: 'one', label: 'Stage 1' },
        { id: 'two', label: 'Stage 2' },
        { id: 'paths', label: 'Path products' },
        { id: 'reverse', label: 'Reverse (Bayes)' }
      ],
      default: 'two'
    }
  ],
  compute,
  tasks: [
    {
      id: 'rare-positive',
      prompt: 'Screening test: let the test find at least 90% of cases, yet make a positive result less than 1 chance in 3 of having the condition. Show the reversed tree.',
      check: (values, n) => n.scenario === 'test' && values.hit >= 90 && n.posterior < 1 / 3 && n.grow === 'reverse',
      solution: { scenario: 'test', prior: 2, hit: 90, false: 10, grow: 'reverse' }
    },
    {
      id: 'even-split',
      prompt: 'Two machines: make a faulty item exactly as likely to come from machine A as from machine B, with A making less than half of the items.',
      check: (values, n) => n.scenario === 'factory' && values.prior < 50 && n.causeSeen === n.otherSeen,
      solution: { scenario: 'factory', prior: 40, hit: 3, false: 2 }
    },
    {
      id: 'half-sure',
      prompt: 'A witness: the event has a 20% chance. How truthful must the witness be for a "yes" to make the event exactly as likely as not?',
      check: (values, n) => n.scenario === 'witness' && values.prior === 20 && n.causeSeen === n.otherSeen,
      solution: { scenario: 'witness', prior: 20, hit: 80 }
    }
  ]
};

export const expectationBayesSims = [bayesTree];
