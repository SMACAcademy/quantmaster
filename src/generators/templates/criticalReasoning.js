/**
 * Critical-reasoning templates: a curated bank of original cause-and-effect
 * arguments ("after X, Y changed, so X caused Y"), each written with five
 * statements of known role:
 *
 *   strengthen   a fair comparison or evidence that ties Y to X     effect +2
 *   weaken       another cause at the same time, big enough for Y   effect −2
 *   assumption   no such other cause exists (negated, it breaks)    effect +1, needed
 *   restate      the premise again, in other words                  effect 0
 *   scope        a true-sounding fact that never touches the gap    effect 0
 *
 * The keyed answer is fixed by construction: the template asks to strengthen,
 * weaken or find the assumption, takes the statement of that role, and fills the
 * other options with roles that cannot also be right (the assumption is never
 * offered on a strengthen question, nor the strengthener on an assumption
 * question, since each helps the argument). `verify` checks the answer from the
 * statements' effects instead of their roles: on a strengthen question it must
 * be the only option with a positive effect, on a weaken question the only one
 * with a negative effect, and on an assumption question the only one the
 * argument needs. Place names and the size of the change vary; the wording of
 * each argument is fixed.
 */

const TOPIC = 'critical-reasoning';
const TOWNS = ['Alur', 'Belur', 'Chandur', 'Dharur', 'Gokak', 'Hosur', 'Itarsi', 'Jalna', 'Karur', 'Latur', 'Malur', 'Palani', 'Ramnad', 'Sirsi', 'Tumkur', 'Udupi'];

const s = (role, text) => ({ role, text, effect: { strengthen: 2, weaken: -2, assumption: 1, restate: 0, scope: 0 }[role], needed: role === 'assumption' });

/** Each scenario: the argument for a town and a size of change, and its five statements. */
const SCENARIOS = [
  {
    id: 'lights',
    range: [20, 45],
    who: 'council',
    argument: (t, p) => `Last year ${t} put up bright LED street lights in its old market area. In the six months since, night-time thefts reported in the market area have fallen by ${p} percent. The town council concludes that the new lights caused the fall in thefts.`,
    statements: (t, p) => [
      s('strengthen', `In neighbouring areas of ${t} where no new lights were put up, night-time thefts did not fall over the same months.`),
      s('weaken', `During the same months, ${t}’s police doubled their night patrols in the very streets that got the new lights.`),
      s('assumption', 'Nothing else that began in those months, such as extra police patrols, did most of the work of cutting night-time thefts.'),
      s('restate', `Night-time thefts in the market area are ${p} percent lower than before the lights went up.`),
      s('scope', 'LED street lights use less electricity than the older sodium lamps.')
    ]
  },
  {
    id: 'canteen',
    range: [15, 35],
    who: 'company’s HR head',
    argument: (t, p) => `A company in ${t} replaced the fried snacks in its staff canteen with fruit and salads. Over the next year, the sick leave taken by its staff fell by ${p} percent. The company’s HR head concludes that the healthier canteen food reduced illness among the staff.`,
    statements: (t, p) => [
      s('strengthen', 'At the company’s other office, whose canteen menu did not change, sick leave stayed at its old level that year.'),
      s('weaken', 'That year the company began cutting a day’s bonus for every sick day taken without a doctor’s note.'),
      s('assumption', 'Staff did not take fewer sick days mainly because of some other change that year, such as a stricter rule on sick leave.'),
      s('restate', `Staff took ${p} percent less sick leave in the year after the menu changed.`),
      s('scope', 'Fruit and salads cost the canteen more per plate than fried snacks did.')
    ]
  },
  {
    id: 'buslane',
    range: [10, 30],
    who: 'transport department',
    argument: (t, p) => `Six months ago ${t} kept one lane of its main road for buses only. Since then, the average bus journey along that road has become ${p} percent shorter. The town’s transport department concludes that the bus lane has sped up the buses.`,
    statements: (t, p) => [
      s('strengthen', `On a parallel road in ${t} with similar traffic and no bus lane, bus journey times did not change over those months.`),
      s('weaken', 'In the same month the bus lane opened, a flyover replaced the road’s busiest junction, where buses used to queue for a long time.'),
      s('assumption', 'No other change to the road at that time, such as a new flyover at a busy junction, explains most of the shorter journeys.'),
      s('restate', `Bus journeys along the main road now take ${p} percent less time, on average, than before.`),
      s('scope', 'Most bus passengers on the main road travel to offices in the town centre.')
    ]
  },
  {
    id: 'museum',
    range: [30, 80],
    who: 'museum’s director',
    argument: (t, p) => `The district museum in ${t} halved its entry fee for students. Over the next six months, the number of student visitors rose by ${p} percent. The museum’s director concludes that the lower fee brought in the extra students.`,
    statements: (t, p) => [
      s('strengthen', 'Student visits to a similar museum in the same district, which kept its old fee, did not rise over those months.'),
      s('weaken', 'Over the same six months, the state made a visit to the district museum part of the syllabus for every Class 7 pupil.'),
      s('assumption', 'The rise in student visitors was not mainly the result of some other change in those months, such as school trips being made compulsory.'),
      s('restate', `The museum had ${p} percent more student visitors in the six months after the fee was cut.`),
      s('scope', 'The museum’s café sells snacks at lower prices than the shops outside.')
    ]
  },
  {
    id: 'bank',
    range: [25, 60],
    who: 'bank’s regional manager',
    argument: (t, p) => `A bank trained the cashiers at its ${t} branch to use a new note-counting machine. Since the training, mistakes found in the cash counted at the end of each day have fallen by ${p} percent. The bank’s regional manager concludes that the training reduced the cashiers’ mistakes.`,
    statements: (t, p) => [
      s('strengthen', 'At the bank’s other branches, where cashiers had not yet been trained, the mistakes did not fall over the same period.'),
      s('weaken', 'At the same time, the branch began closing its cash counters an hour earlier, so the cashiers now count far fewer notes each day.'),
      s('assumption', 'The fall in mistakes was not mainly caused by some other change, such as the cashiers handling far fewer notes than before.'),
      s('restate', `End-of-day counting mistakes at the branch are ${p} percent fewer than before the training.`),
      s('scope', 'The note-counting machines are made by a company based abroad.')
    ]
  },
  {
    id: 'water',
    range: [20, 50],
    who: 'municipal health officer',
    argument: (t, p) => `${t} installed coin-operated drinking-water machines near its markets. In the following year, the number of stomach-infection cases treated at the town’s health centre fell by ${p} percent. The municipal health officer concludes that the clean drinking water reduced stomach infections.`,
    statements: (t, p) => [
      s('strengthen', 'Most of the fall in stomach infections was among families who live near the markets and use the machines.'),
      s('weaken', `That year a new private hospital opened in ${t}, and many families now take sick children there instead of to the health centre.`),
      s('assumption', 'People with stomach infections did not simply start going somewhere other than the health centre for treatment.'),
      s('restate', `The health centre treated ${p} percent fewer stomach-infection cases in the year after the machines were installed.`),
      s('scope', 'The machines accept mobile payments as well as coins.')
    ]
  },
  {
    id: 'fertiliser',
    range: [10, 30],
    who: 'agriculture officer',
    argument: (t, p) => `Farmers around ${t} switched to a new organic fertiliser last year. In the following season, their average wheat yield rose by ${p} percent. The district agriculture officer concludes that the new fertiliser raised the yield.`,
    statements: (t, p) => [
      s('strengthen', 'In nearby villages that kept the old fertiliser, yields stayed the same that season, although the rainfall there was much the same.'),
      s('weaken', 'That season had the best rainfall the region had seen in ten years, and yields rose by about as much in villages that kept the old fertiliser.'),
      s('assumption', 'Some other factor in that season, such as unusually good rainfall, does not explain most of the higher yield.'),
      s('restate', `Average wheat yields around ${t} were ${p} percent higher in the season after the switch.`),
      s('scope', 'The new fertiliser is made from cattle dung and crop waste.')
    ]
  },
  {
    id: 'bookshop',
    range: [15, 40],
    who: 'bookshop’s owner',
    argument: (t, p) => `A bookshop in ${t} that sells mostly online redesigned its website at the end of March. In the April-to-June quarter, its sales were ${p} percent higher than in the quarter before. The owner concludes that the new website increased sales.`,
    statements: (t, p) => [
      s('strengthen', 'In the April-to-June quarter of earlier years, the bookshop’s sales were no higher than in the quarter before.'),
      s('weaken', 'The April-to-June quarter is when the school year starts, and the bookshop’s sales rise by about that much in that quarter every year.'),
      s('assumption', 'The rise in sales was not simply the usual rise that the bookshop sees in the April-to-June quarter every year.'),
      s('restate', `The bookshop’s sales were ${p} percent higher in April to June than in January to March.`),
      s('scope', 'The new website shows larger pictures of the book covers.')
    ]
  },
  {
    id: 'carfree',
    range: [15, 40],
    who: 'town council',
    argument: (t, p) => `${t} banned private cars from its town centre on Sundays. Over the next three months, the average Sunday level of fine dust in the centre fell by ${p} percent. The town council concludes that the Sunday ban on cars cleaned the air.`,
    statements: (t, p) => [
      s('strengthen', 'On weekdays, when cars were still allowed in the centre, the level of fine dust did not fall over the same three months.'),
      s('weaken', 'In the same three months, the brick kilns just outside the town, upwind of the centre, were shut down for good.'),
      s('assumption', 'Nothing else in those months, such as the closing of a large source of smoke nearby, explains most of the fall in dust.'),
      s('restate', `Sunday levels of fine dust in the centre are now ${p} percent lower than before the ban.`),
      s('scope', 'Most private cars in the town run on petrol rather than diesel.')
    ]
  },
  {
    id: 'app',
    range: [8, 20],
    who: 'district education officer',
    argument: (t, p) => `Last year every Class 10 student in ${t} was given a free mathematics practice app. That year the share of students in ${t} passing the board mathematics exam rose by ${p} percentage points. The district education officer concludes that the app improved students’ mathematics.`,
    statements: (t, p) => [
      s('strengthen', `In neighbouring towns without the app, the share of students passing the same mathematics exam did not rise that year.`),
      s('weaken', 'That year the board changed the mathematics exam so that a third of the marks came from much easier multiple-choice questions.'),
      s('assumption', 'The board’s mathematics exam was not made much easier in the year the app was given out.'),
      s('restate', `The share of students in ${t} passing the mathematics exam rose by ${p} percentage points that year.`),
      s('scope', 'The app also offers practice in English and science.')
    ]
  }
];

const ASK = {
  strengthen: {
    stem: (who) => `Which of the following, if true, most strengthens the ${who}’s conclusion?`,
    others: ['weaken', 'restate', 'scope'],
    /** The only shown option that helps the argument. */
    check: (shown, chosen) => chosen.effect > 0 && shown.filter((x) => x.effect > 0).length === 1
  },
  weaken: {
    stem: (who) => `Which of the following, if true, most seriously weakens the ${who}’s conclusion?`,
    others: ['strengthen', 'restate', 'scope'],
    check: (shown, chosen) => chosen.effect < 0 && shown.filter((x) => x.effect < 0).length === 1
  },
  assumption: {
    stem: (who) => `The ${who}’s conclusion depends on which of the following assumptions?`,
    others: ['weaken', 'restate', 'scope'],
    check: (shown, chosen) => chosen.needed && shown.filter((x) => x.needed).length === 1
  }
};

const TRAP = {
  weaken: 'pushes the opposite way: it gives another cause',
  strengthen: 'pushes the opposite way: it supports the conclusion',
  restate: 'only restates the premise and adds nothing',
  scope: 'is out of scope: it never touches the gap'
};

function build({ scenario, town, pct }) {
  const sc = SCENARIOS.find((x) => x.id === scenario);
  return { sc, argument: sc.argument(town, pct), statements: sc.statements(town, pct) };
}
const byRole = (statements, role) => statements.find((x) => x.role === role);

function template(ask, difficulty, formulaIds, seconds) {
  const spec = ASK[ask];
  return {
    id: `cr-gen-${ask}`,
    version: 1,
    topicId: TOPIC,
    conceptId: ask === 'assumption' ? 'cr-assumption' : 'cr-strengthen-weaken',
    difficulty,
    type: 'single_choice',
    formulaIds,
    estimatedSeconds: seconds,
    formatValue: (v) => v,
    params(rng) {
      const sc = rng.pick(SCENARIOS);
      return { scenario: sc.id, town: rng.pick(TOWNS), pct: rng.int(sc.range[0], sc.range[1]) };
    },
    answer: (p) => byRole(build(p).statements, ask).text,
    distractors: (p) => {
      const { statements } = build(p);
      return spec.others.map((role) => ({ value: byRole(statements, role).text, why: TRAP[role] }));
    },
    verify: (p, value) => {
      const { statements } = build(p);
      const shown = [ask, ...spec.others].map((role) => byRole(statements, role));
      const chosen = statements.find((x) => x.text === value);
      return Boolean(chosen) && spec.check(shown, chosen);
    },
    render(p) {
      const { sc, argument, statements } = build(p);
      const right = byRole(statements, ask);
      const quoted = `“${right.text.replace(/\.$/, '')}”`;
      const gap = 'nothing else that changed at the same time caused the change';
      const why = {
        strengthen: `${quoted} supplies a fair comparison (or ties the change to the cause), so another cause becomes less likely: the gap narrows.`,
        weaken: `${quoted} is another cause at the same time, big enough to explain the change on its own: the gap widens.`,
        assumption: `Negate ${quoted}: then another cause explains the change, and the conclusion collapses. So the argument needs it.`
      }[ask];
      return {
        context: argument,
        question: spec.stem(sc.who),
        explanation: `The argument moves from “this changed after X” to “X caused it”. The gap: ${gap}. ${why} Of the others, one ${TRAP[spec.others[0]]}, one ${TRAP.restate}, and one ${TRAP.scope}.`,
        solutionSteps: [
          'Map it: a change followed X → X caused the change.',
          `Gap: ${gap}.`,
          ask === 'assumption' ? 'Negate each option; only one, turned false, breaks the argument.' : `Look for the option that ${ask === 'strengthen' ? 'rules out another cause or gives a fair comparison' : 'offers another cause at the same time'}.`,
          'Name the trap in each of the others: opposite direction, restated premise, out of scope.'
        ],
        method: ask === 'assumption' ? 'Use the negation test on each option.' : 'Judge each option against the gap, not the topic.',
        hints: [
          'What, besides the change the speaker names, could have produced the result?',
          ask === 'strengthen' ? 'Which option shows the result did not happen where the change did not?' : ask === 'weaken' ? 'Which option names another change at the same time?' : 'Negate each option. Which one, if false, leaves another cause in charge?'
        ],
        commonMistakes: ['Choosing the option that repeats the premise: it adds no evidence.', ask === 'weaken' ? 'Choosing the strengthener: it points the opposite way.' : 'Choosing the option with another cause: it points the opposite way.']
      };
    }
  };
}

export const criticalReasoningTemplates = [
  template('strengthen', 'easy', ['cr-strengthen-f', 'cr-sc-causal'], 50),
  template('weaken', 'easy', ['cr-weaken-f', 'cr-sc-causal'], 50),
  template('assumption', 'medium', ['cr-negation-f', 'cr-sc-traps'], 60)
];

export { SCENARIOS as CR_SCENARIOS };
