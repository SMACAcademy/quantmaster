/**
 * Statement reasoning templates (topic statement-reasoning): courses of action,
 * assumptions and arguments drawn from a curated bank of original statements.
 *
 * Verbal items cannot be computed, so the keyed answer is fixed by construction:
 * every statement in the bank lists the items that pass its family's tests and,
 * separately, the items that fail, each failure naming the test it fails and
 * why. A question picks a statement and two items (aimed at one of the four
 * verdicts so all of them come up); `answer` reads the verdict from the items'
 * positions in the bank, and `verify` finds each printed item again by its text
 * and decides from which list it came and whether its failure names a real test.
 * "Either I or II" is shown, as in exam papers, but never correct here: it needs
 * a complementary pair, which these families do not use.
 */

const TESTS = {
  action: { addresses: 'does not address the problem', practical: 'is not practical', extreme: 'is extreme' },
  assumption: { needed: 'is not needed for the statement to make sense', said: 'is already stated, not assumed', extreme: 'is too strong (extreme)' },
  argument: { relevant: 'is not about the question', reason: 'gives no real reason', specific: 'is vague, sweeping or mere imitation' }
};

const ok = (text, why) => ({ text, why });
const bad = (text, test, why) => ({ text, test, why });

/* ------------------------------ the bank ------------------------------ */

const ACTIONS = [
  {
    statement: 'Many commuters at a city\'s main railway station have been hurt in the crush on its one narrow foot overbridge during peak hours.',
    follow: [
      ok('The railway should build a second foot overbridge at the station as early as possible.', 'it removes the cause, a single narrow bridge, and is the kind of work railways carry out'),
      ok('Railway police should be posted on the overbridge during peak hours to control the crowd.', 'it reduces the crush at once and can be done straight away')
    ],
    fail: [
      bad('The station should be closed until a completely new station building is ready.', 'extreme', 'closing a main station for years is far out of proportion to one crowded bridge'),
      bad('The price of platform tickets should be raised on Sundays.', 'addresses', 'the crush is among commuters at peak hours, not Sunday visitors'),
      bad('Every commuter should be given a fixed time at which to arrive at the station.', 'practical', 'no railway could assign and enforce arrival times for every commuter')
    ]
  },
  {
    statement: 'Water-borne diseases have risen in a village after its only well was polluted by waste from a nearby workshop.',
    follow: [
      ok('The district authorities should stop the workshop dumping waste near the well and have the well cleaned.', 'it removes the cause of the pollution'),
      ok('Until the well is clean, the panchayat should supply safe drinking water to the village by tanker.', 'it protects people while the cause is being fixed'),
      ok('Health workers should treat the sick and advise families to boil their drinking water.', 'it limits the harm already done and prevents more cases')
    ],
    fail: [
      bad('All workshops in the district should be shut down permanently.', 'extreme', 'one workshop polluted one well; shutting every workshop for ever is out of proportion'),
      bad('The village school should add a new computer room.', 'addresses', 'it has nothing to do with polluted water or disease'),
      bad('Every family in the village should dig its own well within a week.', 'practical', 'families cannot each dig a safe well in a week')
    ]
  },
  {
    statement: 'Many students of a college reach their 9 am classes late because the only bus on their route arrives at 9.15 am.',
    follow: [
      ok('The college should ask the transport corporation to run an earlier bus on the route.', 'it removes the cause, the bus timing, through the body that sets it'),
      ok('The college could start its first class at 9.30 am until the bus timing changes.', 'it is a simple, temporary way round the problem')
    ],
    fail: [
      bad('Students who arrive late should be expelled from the college.', 'extreme', 'punishing students for a bus timetable they cannot control is out of proportion'),
      bad('The college canteen should start serving breakfast.', 'addresses', 'it does nothing about the bus arriving after classes begin'),
      bad('The college should buy a car for every student on the route.', 'practical', 'no college could afford this')
    ]
  },
  {
    statement: 'Shopkeepers in a market area complain that customers stay away because there is no space to park.',
    follow: [
      ok('The municipality should look for land near the market to set up a parking lot.', 'it creates the missing parking space'),
      ok('The traffic police should stop vehicles being left all day on the market road, so that spaces are freed for shoppers.', 'it frees existing space for customers and is easy to enforce')
    ],
    fail: [
      bad('All private vehicles should be banned from the city.', 'extreme', 'a city-wide ban is out of all proportion to one market\'s parking problem'),
      bad('The market should be painted in bright colours.', 'addresses', 'a coat of paint creates no parking space'),
      bad('Every shop should build its own multi-level car park.', 'practical', 'small shops have neither the land nor the money')
    ]
  },
  {
    statement: 'Several people in a residential area have been bitten by stray dogs in the past month.',
    follow: [
      ok('The municipal corporation should catch the stray dogs in the area and have them vaccinated and sterilised.', 'it deals with the cause and is the corporation\'s usual work'),
      ok('People who are bitten should be given anti-rabies injections free at the nearest health centre.', 'it limits the harm to those bitten')
    ],
    fail: [
      bad('Residents should be told not to leave their homes until every stray dog in the city is caught.', 'extreme', 'shutting people indoors for an open-ended time is out of proportion'),
      bad('A new park should be built in the area for children to play in.', 'addresses', 'it does nothing about the dogs'),
      bad('Every resident should be given a personal guard.', 'practical', 'no corporation could provide this')
    ]
  }
];

const ASSUMPTIONS = [
  {
    statement: 'A shop\'s board: "Buy any two shirts this week and get a third one free."',
    follow: [
      ok('Some customers will buy more shirts because of the offer.', 'an offer is made because it is expected to draw buyers'),
      ok('The shop has enough shirts in stock to honour the offer.', 'the shop would not promise free shirts it cannot give')
    ],
    fail: [
      bad('Customers will buy only shirts from this shop and nothing else.', 'extreme', '"only" goes far beyond what the offer needs'),
      bad('The shop\'s shirts are the best in the town.', 'needed', 'the offer makes sense whatever the quality of the shirts'),
      bad('Shirt prices will go up after this week.', 'needed', 'the board says nothing that depends on later prices')
    ]
  },
  {
    statement: 'The principal announced: "The annual sports day will be held on the school ground on 15 January, and parents are invited."',
    follow: [
      ok('The ground will be available and fit for use on 15 January.', 'the event cannot be held on the ground otherwise'),
      ok('Some parents will be able to attend.', 'an invitation assumes that at least some can come')
    ],
    fail: [
      bad('Every parent will attend the sports day.', 'extreme', '"every" is more than an invitation needs'),
      bad('The sports day will be held on the school ground.', 'said', 'the announcement says so; it is stated, not assumed'),
      bad('Students care more about sports than about studies.', 'needed', 'a sports day makes sense without any such comparison')
    ]
  },
  {
    statement: 'Mother to daughter: "Leave for the exam centre an hour early; the roads near the centre are being repaired."',
    follow: [
      ok('The road repairs may slow down traffic near the exam centre.', 'that is the only reason the repairs are mentioned'),
      ok('Reaching the exam centre late would cause a problem.', 'there is no point leaving early otherwise')
    ],
    fail: [
      bad('The daughter is always late for everything.', 'extreme', '"always ... everything" is a sweeping claim the advice does not need'),
      bad('Leaving an hour early guarantees that she will reach on time.', 'extreme', 'the advice improves her chances; it needs no guarantee'),
      bad('The repairs will be finished before the exam.', 'needed', 'the advice assumes the opposite, that the repairs will still be going on')
    ]
  },
  {
    statement: 'A notice in an office: "Staff must switch off the lights and fans when they leave their rooms."',
    follow: [
      ok('Lights and fans are sometimes left on in empty rooms.', 'the notice would be pointless if this never happened'),
      ok('At least some of the staff will follow the notice.', 'a notice is put up on the assumption that it will be followed')
    ],
    fail: [
      bad('The office has the highest electricity bill in the city.', 'extreme', 'the notice needs waste, not a record bill'),
      bad('The staff are careless in every part of their work.', 'extreme', 'one habit says nothing about all their work'),
      bad('Electricity charges will fall next year.', 'needed', 'nothing in the notice depends on future charges')
    ]
  },
  {
    statement: 'A government advertisement: "Get your child vaccinated against measles at the nearest health centre, free of cost."',
    follow: [
      ok('Vaccination helps protect children against measles.', 'otherwise there is no reason to urge it'),
      ok('The health centres have the vaccine available.', 'the advertisement sends parents there to get it')
    ],
    fail: [
      bad('No child in the country has been vaccinated against measles yet.', 'extreme', 'the campaign makes sense even if many children are already vaccinated'),
      bad('Parents cannot afford to pay for any vaccine.', 'extreme', 'making it free removes one barrier; it does not assume no parent can pay'),
      bad('Measles is the only disease that affects children.', 'extreme', '"the only disease" is absurdly strong and not needed')
    ]
  }
];

const ARGUMENTS = [
  {
    statement: 'Should it be compulsory for every school in the state to have a trained counsellor?',
    follow: [
      ok('Yes. A trained counsellor can spot students under stress early and help them before problems grow.', 'it names a real, important benefit for students'),
      ok('No. Many small rural schools can neither find nor pay a trained counsellor, so they could not meet the rule.', 'it names a real, important difficulty with making it compulsory')
    ],
    fail: [
      bad('Yes. Every school should have everything that might be useful.', 'specific', 'a sweeping claim that would justify anything'),
      bad('No. Schools have managed without counsellors for many years.', 'reason', 'habit alone is no reason'),
      bad('Yes. Some other states have already done it.', 'specific', 'what others did is no reason it suits here')
    ]
  },
  {
    statement: 'Should newspapers be allowed to publish opinion-poll results in the week before an election?',
    follow: [
      ok('No. Polls printed just before voting can sway undecided voters, though they rest on small samples.', 'it names a real risk to a fair vote'),
      ok('Yes. Readers have a right to information, and polls are one way of judging the public mood.', 'it rests on an important principle tied directly to the question')
    ],
    fail: [
      bad('No. Why should anyone trust opinion polls?', 'reason', 'a question, not a reason'),
      bad('Yes. Newspapers have always printed whatever they like.', 'reason', 'habit, and a vague one, is no reason'),
      bad('No. Allowing it would mean poll results appear in that week.', 'reason', 'it only restates the proposal')
    ]
  },
  {
    statement: 'Should cities charge a fee for driving private cars into crowded central areas at peak hours?',
    follow: [
      ok('Yes. A fee would cut the number of cars in the busiest areas, easing traffic jams and pollution.', 'it names a direct, important benefit'),
      ok('No. Without enough buses and metro services, people who must go to the centre would pay more with no real alternative.', 'it names a direct, important cost')
    ],
    fail: [
      bad('Yes. A few big cities abroad do it.', 'specific', 'imitation is no reason by itself'),
      bad('No. Cars are a sign of progress.', 'specific', 'vague, and says nothing about the fee'),
      bad('Yes. Then drivers will have to pay to enter those areas.', 'reason', 'it only restates what the fee is')
    ]
  },
  {
    statement: 'Should government services be offered only online, closing the counters at government offices?',
    follow: [
      ok('No. Many elderly people, and people in villages without good internet, would be left unable to use the services.', 'it names a serious, direct harm of closing the counters'),
      ok('Yes. It would end long queues and cut the cost of running counters in every office.', 'it names real, direct gains')
    ],
    fail: [
      bad('Yes. Everything is online these days.', 'specific', 'a sweeping claim, and untrue for many people'),
      bad('No. Government offices have always had counters.', 'reason', 'tradition is no reason'),
      bad('Yes. Then the services will be available only on the internet.', 'reason', 'it only restates the proposal')
    ]
  },
  {
    statement: 'Should school examinations give students grades instead of exact marks?',
    follow: [
      ok('Yes. Grades would ease the race for every single mark and the stress it causes.', 'it names a real, important benefit'),
      ok('No. Exact marks help colleges choose between students with close scores when seats are few.', 'it names a real, important use of marks')
    ],
    fail: [
      bad('Yes. Who needs marks anyway?', 'reason', 'a question, not a reason'),
      bad('No. Marks have been used for a hundred years.', 'reason', 'tradition is no reason'),
      bad('Yes. Grades are letters, while marks are numbers.', 'reason', 'a trivial difference in form, not a reason')
    ]
  }
];

/* ------------------------------ verdicts ------------------------------ */

const verdictsFor = (noun, yes, yesPlural) => [
  `Only ${noun}I ${yes}`,
  `Only ${noun}II ${yes}`,
  `Either I or II ${yes}`,
  `Neither I nor II ${yes}`,
  `Both I and II ${yesPlural}`
];

const FAMILIES = {
  action: { bank: ACTIONS, verdicts: verdictsFor('', 'follows', 'follow'), head: 'Statement', items: 'Courses of action', pass: 'follows', fail: 'does not follow' },
  assumption: { bank: ASSUMPTIONS, verdicts: verdictsFor('assumption ', 'is implicit', 'are implicit'), head: 'Statement', items: 'Assumptions', pass: 'is implicit', fail: 'is not implicit' },
  argument: { bank: ARGUMENTS, verdicts: verdictsFor('argument ', 'is strong', 'are strong'), head: 'Statement', items: 'Arguments', pass: 'is strong', fail: 'is weak' }
};

/** All items of a statement, those that pass first. */
const itemsOf = (entry) => [...entry.follow, ...entry.fail];

/** The verdict from where the two items sit in the bank. */
function verdictByPosition(family, { s, i, j }) {
  const passes = FAMILIES[family].bank[s].follow.length;
  const one = i < passes;
  const two = j < passes;
  const v = FAMILIES[family].verdicts;
  return one && two ? v[4] : one ? v[0] : two ? v[1] : v[3];
}

/** The verdict again, finding each item by its text and reading which list it is in. */
function verdictByLookup(family, entry, textI, textII) {
  const judge = (text) => {
    if (entry.follow.some((item) => item.text === text)) return true;
    const failed = entry.fail.find((item) => item.text === text);
    if (!failed || !(failed.test in TESTS[family])) return null;
    return false;
  };
  const one = judge(textI);
  const two = judge(textII);
  if (one === null || two === null) return null;
  const v = FAMILIES[family].verdicts;
  if (one && two) return v[4];
  if (one) return v[0];
  if (two) return v[1];
  return v[3];
}

const QUESTION = {
  action: 'A course of action is a step that, if taken, removes, reduces or helps deal with the problem. Which of the courses of action follow(s)?',
  assumption: 'Which of the assumptions is/are implicit in the statement? (An assumption is something supposed or taken for granted.)',
  argument: 'Which of the arguments is/are strong? A strong argument is important and directly related to the question; a weak one is minor, not directly related, or deals with a trivial aspect.'
};

const FAMILY_TEXT = {
  action: {
    steps: ['Test each course of action on its own: does it deal with the problem, can it be done, and is it in proportion?'],
    method: 'Addresses the problem + practical + not extreme.',
    hints: ['Judge I and II separately: does each one deal with the problem stated?', 'Look for steps that cannot be done, or that are far out of proportion (bans, shutdowns, "all", "permanently").'],
    mistakes: ['Accepting a drastic step because it would certainly end the problem.', 'Rejecting a sensible step because it does not solve everything at once.']
  },
  assumption: {
    steps: ['Test each assumption on its own: would the speaker still say this if the assumption were false?'],
    method: 'An assumption is the minimum the speaker must take for granted.',
    hints: ['Ask of each: if it were false, would the statement still make sense?', 'Drop anything already said in the statement, and anything stronger than it needs ("all", "only", "guarantees").'],
    mistakes: ['Marking a strong or sweeping claim as implicit.', 'Treating what the statement says outright as an assumption.']
  },
  argument: {
    steps: ['Test each argument on its own: is it about the question, does it give a real reason, and is it specific and important?'],
    method: 'Judge the reason, not the side: relevant + important + specific = strong.',
    hints: ['Judge each argument separately; a "Yes" and a "No" argument can both be strong.', 'Questions, restatements, tradition, imitation and sweeping claims are weak.'],
    mistakes: ['Calling an argument strong because you agree with its side.', 'Thinking only one of the two can be strong.']
  }
};

const TARGETS = ['only-i', 'only-ii', 'both', 'neither'];

function statementTemplate({ id, family, conceptId, difficulty, formulaIds, estimatedSeconds }) {
  const fam = FAMILIES[family];
  return {
    id,
    version: 1,
    topicId: 'statement-reasoning',
    conceptId,
    difficulty,
    type: 'single_choice',
    formulaIds,
    formatValue: (v) => v,
    optionOrder: fam.verdicts,
    optionCount: 5,
    estimatedSeconds,
    params(rng) {
      const s = rng.int(0, fam.bank.length - 1);
      const passes = fam.bank[s].follow.length;
      const total = itemsOf(fam.bank[s]).length;
      const pass = () => rng.int(0, passes - 1);
      const failIdx = () => rng.int(passes, total - 1);
      const target = rng.pick(TARGETS);
      let i;
      let j;
      if (target === 'only-i') [i, j] = [pass(), failIdx()];
      else if (target === 'only-ii') [i, j] = [failIdx(), pass()];
      else if (target === 'both') [i, j] = [pass(), pass()];
      else [i, j] = [failIdx(), failIdx()];
      if (i === j) return null;
      return { s, i, j };
    },
    answer: (p) => verdictByPosition(family, p),
    distractors: (p) => fam.verdicts.filter((v) => v !== verdictByPosition(family, p)).map((value) => ({ value, why: 'another verdict' })),
    verify: ({ s, i, j }, value) => {
      const entry = fam.bank[s];
      const all = itemsOf(entry);
      return verdictByLookup(family, entry, all[i].text, all[j].text) === value;
    },
    render({ s, i, j }, { fmt }) {
      const entry = fam.bank[s];
      const all = itemsOf(entry);
      const passes = entry.follow.length;
      const answer = verdictByPosition(family, { s, i, j });
      const judge = (label, k) => {
        const item = all[k];
        return k < passes ? `${label} ${fam.pass}: ${item.why}.` : `${label} ${fam.fail}: it ${TESTS[family][item.test]}; ${item.why}.`;
      };
      const text = FAMILY_TEXT[family];
      return {
        context: `${fam.head}: ${entry.statement}\n${fam.items}:\nI. ${all[i].text}\nII. ${all[j].text}`,
        question: QUESTION[family],
        explanation: `${judge('I', i)} ${judge('II', j)} Answer: ${fmt(answer)}.`,
        solutionSteps: [...text.steps, judge('I', i), judge('II', j), `Combine the two verdicts: ${answer}.`],
        method: text.method,
        hints: text.hints,
        commonMistakes: text.mistakes
      };
    }
  };
}

export const statementTemplates = [
  statementTemplate({ id: 'str-gen-action', family: 'action', conceptId: 'str-action', difficulty: 'easy', formulaIds: ['str-action-f', 'str-extreme-sc'], estimatedSeconds: 45 }),
  statementTemplate({ id: 'str-gen-assumption', family: 'assumption', conceptId: 'str-assumption', difficulty: 'easy', formulaIds: ['str-assumption-f', 'str-extreme-sc'], estimatedSeconds: 45 }),
  statementTemplate({ id: 'str-gen-argument', family: 'argument', conceptId: 'str-argument', difficulty: 'medium', formulaIds: ['str-argument-f'], estimatedSeconds: 60 })
];

/** For tests: the bank, so every item can be checked. */
export const STATEMENT_BANK = { action: ACTIONS, assumption: ASSUMPTIONS, argument: ARGUMENTS, tests: TESTS };
