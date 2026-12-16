/**
 * Statement reasoning (topic statement-reasoning): one statement per family
 * (assumption, conclusion, course of action, argument) with five candidate
 * items, each run through the family's own decision tests. Pick any two as I
 * and II and the standard answer (Only I, Only II, Both, Neither) follows from
 * the tests. A fifth family, cause and effect, puts a pair of events through
 * the three questions that decide their relation.
 *
 * The verdicts are worked out from the tests each item passes or fails, never
 * stored separately, so a change to a test shows up in the answer.
 * Plot kind: verdicts (components/reasoningPlotsStatements.js).
 */

/** The decision tests of each I/II family, and its words for pass and fail. */
export const STATEMENT_FAMILIES = {
  assumption: {
    label: 'Assumption',
    rule: 'Implicit if the speaker must take it for granted: needed for the statement to make sense, not already said, and not extreme.',
    tests: ['Needed for the statement to make sense', 'Not already said in the statement', 'Not extreme (only, all, most, guarantees)'],
    yes: 'implicit',
    no: 'not implicit',
    head: 'Statement',
    statement: 'Notice from a municipal school: "A free evening coding class for Class 9 students starts next month. Parents may register at the school office."',
    items: [
      { text: 'Some parents will want their children to join the class.', fails: {} },
      {
        text: 'Coding is the most important skill for Class 9 students.',
        fails: { 0: 'The class makes sense even if coding is just one useful skill.', 2: '"The most important" is far stronger than the notice needs.' }
      },
      { text: 'The school can arrange someone to teach coding in the evenings.', fails: {} },
      { text: 'The class will be held in the evening.', fails: { 1: 'The notice says so in as many words; an assumption is unstated.' } },
      { text: 'Students who do not join will fall behind in their studies.', fails: { 0: 'A free, optional class needs no such fear behind it.' } }
    ]
  },
  conclusion: {
    label: 'Conclusion',
    rule: 'Follows only if it must be true whenever the statement is true: the facts given, nothing from outside, nothing merely likely.',
    tests: ['Uses only the facts given', 'Must be true, not just likely', 'Says what is, not what should be done'],
    yes: 'follows',
    no: 'does not follow',
    head: 'Statement',
    statement: 'Of 400 students who took a mock test, all 120 who attended every weekend revision session scored above 70%. Only 35 of the other 280 students scored above 70%.',
    items: [
      { text: 'More than 150 students scored above 70%.', fails: {} },
      { text: 'The weekend sessions caused the higher scores.', fails: { 1: 'Stronger students may simply have attended more; the data shows a link, not a cause.' } },
      { text: 'Some students who missed at least one weekend session scored above 70%.', fails: {} },
      { text: 'The weekend sessions should be made compulsory.', fails: { 2: 'A recommendation: the data cannot force a decision.' } },
      {
        text: 'Students who attended every session are cleverer than the others.',
        fails: { 0: 'Cleverness is never measured; only test scores are.', 1: 'Even as a guess it is not certain.' }
      }
    ]
  },
  action: {
    label: 'Course of action',
    rule: 'Follows if it addresses the problem (cause, harm or repeat), can actually be done, and is in proportion.',
    tests: ['Addresses the problem', 'Practical: can be done', 'Not extreme: in proportion'],
    yes: 'follows',
    no: 'does not follow',
    head: 'Problem',
    statement: 'Several students in a district hostel fell ill after eating the evening meal on Tuesday.',
    items: [
      { text: 'The district health officer should send a team to treat the students and test samples of the food.', fails: {} },
      { text: 'All government hostels in the state should be closed until further notice.', fails: { 2: 'Closing every hostel in the state for one kitchen\'s failure is out of all proportion.' } },
      { text: 'The hostel should hold a sports day to lift the students\' spirits.', fails: { 0: 'Pleasant, but it does nothing about the illness or its cause.' } },
      { text: 'The hostel kitchen should be inspected and its cooks trained in safe food handling.', fails: {} },
      { text: 'Every student in the hostel should be given a personal cook.', fails: { 1: 'No hostel could staff or pay for this.' } }
    ]
  },
  argument: {
    label: 'Argument',
    rule: 'Strong if it is about the question, gives a real reason, and is specific and important. Judge the reason, not the side.',
    tests: ['Directly about the question', 'Gives a reason, not a restatement or a question', 'Specific and important, not vague or "others do it"'],
    yes: 'strong',
    no: 'weak',
    head: 'Question',
    statement: 'Should the minimum age for a two-wheeler driving licence be raised from 18 to 21?',
    items: [
      { text: 'Yes. Riders aged 18 to 20 are involved in a far higher share of serious crashes than older riders.', fails: {} },
      { text: 'Yes. Raising the age means only people aged 21 or above will get a licence.', fails: { 1: 'This only says what the proposal means; it gives no reason for it.' } },
      { text: 'No. Why should young people be told what to do?', fails: { 1: 'A question, not a reason.', 2: 'It names no effect of the change.' } },
      { text: 'No. Many students aged 18 to 20 depend on two-wheelers to reach college and part-time work where buses are scarce.', fails: {} },
      { text: 'Yes. Several other countries have already done it.', fails: { 2: 'Imitation: what others did is no reason it suits here.' } }
    ]
  }
};

/** Cause and effect: the three questions, answered for four pairs of events. */
export const CAUSE_PAIRS = {
  p1: {
    one: 'A cyclone crossed the coast near the town on Sunday night.',
    two: 'Power supply to the town was cut for most of Monday.',
    first: 'one',
    explains: 'one',
    common: null,
    why: 'A cyclone brings down lines and poles; the cut on Monday follows from Sunday night\'s storm.'
  },
  p2: {
    one: 'Vegetable prices in the city doubled this month.',
    two: 'A truckers\' strike earlier this month stopped supplies reaching the city\'s wholesale market for ten days.',
    first: 'two',
    explains: 'two',
    common: null,
    why: 'Ten days without supplies means a shortage, and a shortage pushes prices up.'
  },
  p3: {
    one: 'Several trains reached the city hours late on Wednesday morning.',
    two: 'Many road accidents were reported on the city\'s highways on Wednesday morning.',
    first: null,
    explains: null,
    common: 'Dense fog over the city on Wednesday morning',
    why: 'Late trains do not cause road accidents, nor the other way round; thick fog explains both.'
  },
  p4: {
    one: 'The state board announced the Class 12 results on Thursday.',
    two: 'Gold prices rose by ₹500 per 10 grams on Thursday.',
    first: null,
    explains: null,
    common: null,
    why: 'Neither explains the other, and no one event explains both: their causes are independent.'
  }
};

export const RELATIONS = {
  'one-causes': 'Statement I is the cause and statement II is its effect',
  'two-causes': 'Statement II is the cause and statement I is its effect',
  common: 'Both statements are effects of a common cause',
  independent: 'Both statements are effects of independent causes'
};

/** The relation, read off the three answers. */
export function causeRelation(pair) {
  if (pair.explains === 'one' && pair.first !== 'two') return 'one-causes';
  if (pair.explains === 'two' && pair.first !== 'one') return 'two-causes';
  return pair.common ? 'common' : 'independent';
}

/** An item passes when it fails none of its family's tests. */
export const itemPasses = (item) => Object.keys(item.fails).length === 0;

export const ANSWER_WORDS = { 'only-i': 'Only I', 'only-ii': 'Only II', both: 'Both I and II', neither: 'Neither I nor II' };
export function pairAnswer(okI, okII) {
  if (okI && okII) return 'both';
  if (okI) return 'only-i';
  if (okII) return 'only-ii';
  return 'neither';
}

const FAMILY_OPTIONS = [
  { id: 'assumption', label: 'Assumption' },
  { id: 'conclusion', label: 'Conclusion' },
  { id: 'action', label: 'Course of action' },
  { id: 'argument', label: 'Argument' },
  { id: 'cause', label: 'Cause and effect' }
];
const ITEM_OPTIONS = [1, 2, 3, 4, 5].map((k) => ({ id: String(k), label: `Candidate ${k}` }));
const TWO_ITEM_FAMILIES = ['assumption', 'conclusion', 'action', 'argument'];

function card(family, label, item) {
  const ok = itemPasses(item);
  return {
    label,
    text: item.text,
    checks: family.tests.map((name, t) => ({ name, pass: !(t in item.fails), note: item.fails[t] || '' })),
    ok,
    verdict: ok ? family.yes : family.no
  };
}

function computeTwo(familyId, one, two) {
  const family = STATEMENT_FAMILIES[familyId];
  const itemI = family.items[Number(one) - 1];
  const itemII = family.items[Number(two) - 1];
  const cardI = card(family, 'I', itemI);
  const cardII = card(family, 'II', itemII);
  const answer = pairAnswer(cardI.ok, cardII.ok);
  const same = one === two;
  const answerText = `${ANSWER_WORDS[answer]} ${answer === 'both' ? (family.yes === 'follows' ? 'follow' : `are ${family.yes}`) : family.yes === 'follows' ? 'follows' : `is ${family.yes}`}`;
  const failed = (c) => c.checks.filter((k) => !k.pass).map((k) => k.name.split(/[:(,]/)[0].trim().toLowerCase());
  const why = (c) => (c.ok ? `${c.label} passes all three tests` : `${c.label} fails "${failed(c).join('" and "')}"`);
  return {
    numbers: {
      family: familyId,
      okI: cardI.ok,
      okII: cardII.ok,
      failsI: Object.keys(itemI.fails).map(Number),
      failsII: Object.keys(itemII.fails).map(Number),
      answer,
      same,
      relation: null
    },
    readouts: [
      { label: 'Family', value: family.label },
      { label: `${family.label} I`, value: cardI.verdict },
      { label: `${family.label} II`, value: cardII.verdict },
      { label: 'Answer', value: same ? 'Pick two different candidates' : answerText }
    ],
    plot: {
      kind: 'verdicts',
      heading: family.label,
      rule: family.rule,
      statementHead: family.head,
      statement: family.statement,
      cards: [cardI, cardII],
      checks: [],
      answer: same ? 'Pick two different candidates for I and II.' : `Answer: ${answerText}.`,
      summary: `${family.head}: ${family.statement} ${family.label} I: ${cardI.text} ${cardI.verdict}. ${family.label} II: ${cardII.text} ${cardII.verdict}. ${same ? 'The same candidate is chosen twice.' : `Answer: ${answerText}.`}`
    },
    insight: same
      ? 'I and II are the same candidate. Choose two different ones to see how the answer is built from two separate verdicts.'
      : `${why(cardI)}; ${why(cardII)}. Each item is judged on its own first; only then are the two verdicts combined into ${ANSWER_WORDS[answer]}.`
  };
}

function computeCause(pairId) {
  const pair = CAUSE_PAIRS[pairId];
  const relation = causeRelation(pair);
  const firstText = pair.first === 'one' ? 'I' : pair.first === 'two' ? 'II' : 'Neither (same time)';
  const checks = [
    { name: 'Which happened first?', pass: pair.first !== null, neutral: true, note: firstText },
    {
      name: 'Does the earlier one explain the later one?',
      pass: pair.explains !== null,
      neutral: true,
      note: pair.explains === 'one' ? 'Yes: I explains II' : pair.explains === 'two' ? 'Yes: II explains I' : 'No'
    },
    {
      name: 'Does one outside event explain both?',
      pass: pair.common !== null,
      neutral: true,
      note: pair.explains ? 'Not needed: one explains the other' : pair.common ? `Yes: ${pair.common}` : 'No'
    }
  ];
  return {
    numbers: { family: 'cause', okI: false, okII: false, failsI: [], failsII: [], answer: null, same: false, relation },
    readouts: [
      { label: 'Family', value: 'Cause and effect' },
      { label: 'First event', value: firstText },
      { label: 'Link', value: pair.explains ? 'One explains the other' : pair.common ? 'A common cause' : 'None' },
      { label: 'Answer', value: RELATIONS[relation] }
    ],
    plot: {
      kind: 'verdicts',
      heading: 'Cause and effect',
      rule: 'The cause comes first and explains the effect. If neither explains the other, look for one outside event behind both; if there is none, the causes are independent.',
      statementHead: null,
      statement: null,
      cards: [
        { label: 'I', text: pair.one, checks: [], ok: pair.explains === 'one', verdict: pair.explains === 'one' ? 'cause' : pair.explains === 'two' ? 'effect' : 'effect' },
        { label: 'II', text: pair.two, checks: [], ok: pair.explains === 'two', verdict: pair.explains === 'two' ? 'cause' : pair.explains === 'one' ? 'effect' : 'effect' }
      ],
      checks,
      answer: `Answer: ${RELATIONS[relation]}.`,
      summary: `Cause and effect. I: ${pair.one} II: ${pair.two} ${checks.map((c) => `${c.name} ${c.note}.`).join(' ')} Answer: ${RELATIONS[relation]}.`
    },
    insight: `${pair.why} ${relation === 'two-causes' ? 'The cause is printed second: the time words, not the order on the page, decide.' : relation === 'common' ? 'Neither event explains the other, but one event explains both.' : relation === 'independent' ? 'Being on the same day is not a link.' : 'The earlier event is enough to explain the later one.'}`
  };
}

export const statementTests = {
  id: 'statement-tests',
  topicId: 'statement-reasoning',
  title: 'Put each statement through its tests',
  summary: 'Choose a family (assumption, conclusion, course of action, argument, or cause and effect), pick two candidates as I and II, and watch each one go through that family\'s tests. The answer, Only I, Only II, Both or Neither, is built from the two separate verdicts.',
  controls: [
    { id: 'family', label: 'Family', type: 'choice', options: FAMILY_OPTIONS, default: 'assumption' },
    { id: 'one', label: 'Item I', type: 'choice', options: ITEM_OPTIONS, default: '1', showWhen: { family: TWO_ITEM_FAMILIES } },
    { id: 'two', label: 'Item II', type: 'choice', options: ITEM_OPTIONS, default: '2', showWhen: { family: TWO_ITEM_FAMILIES } },
    {
      id: 'pair',
      label: 'Pair of events',
      type: 'choice',
      options: Object.keys(CAUSE_PAIRS).map((id, i) => ({ id, label: `Pair ${i + 1}` })),
      default: 'p1',
      showWhen: { family: 'cause' }
    }
  ],
  compute({ family, one, two, pair }) {
    return family === 'cause' ? computeCause(pair) : computeTwo(family, one, two);
  },
  tasks: [
    {
      id: 'both-implicit',
      prompt: 'Choose two different assumptions that are both implicit, so the answer is "Both I and II are implicit".',
      check: (values, n) => n.family === 'assumption' && !n.same && n.answer === 'both',
      solution: { family: 'assumption', one: '1', two: '3' }
    },
    {
      id: 'only-extreme',
      prompt: 'Find a course of action that deals with the problem and can be done, yet does not follow because it is extreme. Put it in as I or II.',
      check: (values, n) => n.family === 'action' && [n.failsI, n.failsII].some((f) => f.length === 1 && f[0] === 2),
      solution: { family: 'action', one: '2', two: '1' }
    },
    {
      id: 'opposite-strong',
      prompt: 'Find two strong arguments on opposite sides (one "Yes", one "No").',
      check: (values, n) => n.family === 'argument' && !n.same && n.answer === 'both',
      solution: { family: 'argument', one: '1', two: '4' }
    },
    {
      id: 'common-cause',
      prompt: 'Find the pair of events that are effects of a common cause.',
      check: (values, n) => n.family === 'cause' && n.relation === 'common',
      solution: { family: 'cause', pair: 'p3' }
    }
  ]
};

export const statementSims = [statementTests];
