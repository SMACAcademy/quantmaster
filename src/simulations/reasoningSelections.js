/**
 * Selections and groupings: pick a committee of four from seven people and
 * watch each condition, written as its arrow and contrapositive, stay kept or
 * break. The readouts count every valid committee (by enumeration,
 * utils/reasoning/selection.js), the valid committees that still contain
 * everyone picked so far, and mark who is in every valid committee and who is
 * in none. Two condition lists: the second adds an either-or and a quota.
 * Plot kind: committee (components/reasoningPlotsSelections.js).
 */

import { brokenBy, conditionText, contrapositive, forcedPeople, literalText, rulesOf, solutions } from '../utils/reasoning/selection.js';

const PEOPLE = ['Anu', 'Bhanu', 'Charu', 'Dinesh', 'Elan', 'Fazil', 'Gita'];
const JOBS = ['engineer', 'engineer', 'doctor', 'doctor', 'lawyer', 'lawyer', 'engineer'];
const KEYS = PEOPLE.map((name) => name.toLowerCase());
const SIZE = 4;
const [ANU, BHANU, CHARU, DINESH, ELAN, FAZIL, GITA] = PEOPLE.map((_, p) => p);

const FIRST = [
  { t: 'if', a: ANU, b: ELAN },
  { t: 'apart', a: CHARU, b: FAZIL },
  { t: 'if', a: DINESH, b: BHANU, say: 'onlyIf' },
  { t: 'atLeast', attr: 'job', value: 'engineer', k: 2 }
];
const SECOND = [...FIRST, { t: 'either', a: GITA, b: ELAN }, { t: 'atMost', attr: 'job', value: 'doctor', k: 1 }];

const modelFor = (list) => ({
  kind: 'select',
  people: PEOPLE,
  attrs: { job: JOBS },
  nouns: { engineer: ['engineer', 'engineers'], doctor: ['doctor', 'doctors'] },
  size: SIZE,
  conditions: list === 'second' ? SECOND : FIRST
});
const MODELS = { first: modelFor('first'), second: modelFor('second') };
const SOLUTIONS = { first: solutions(MODELS.first), second: solutions(MODELS.second) };

/** The arrows of a condition and their contrapositives, in words (none for a quota). */
function arrowText(model, c) {
  const rules = rulesOf(model, c);
  if (!rules) return 'A count: tally the chosen people of that kind.';
  const short = (lit) => `${model.people[lit.a]} ${lit.in ? 'in' : 'out'}`;
  return rules.map((r) => `${short(r.from)} → ${short(r.to)}  (so ${short(contrapositive(r).from)} → ${short(contrapositive(r).to)})`).join(';  ');
}

export const committeePicker = {
  id: 'committee-picker',
  topicId: 'selections-groupings',
  title: 'Pick a committee, watch the conditions',
  summary: 'Choose four of seven people for a committee. Each condition is shown as its arrow and contrapositive and turns red the moment your pick breaks it. A count shows how many committees keep every condition, how many still contain everyone you picked, and who is in every valid committee or in none.',
  controls: [
    {
      id: 'conditions',
      label: 'Conditions',
      type: 'choice',
      options: [
        { id: 'first', label: 'Four conditions' },
        { id: 'second', label: 'Six conditions (adds an either-or and a quota)' }
      ],
      default: 'first'
    },
    ...PEOPLE.map((name, p) => ({
      id: KEYS[p],
      label: `${name} (${JOBS[p]})`,
      type: 'choice',
      options: [
        { id: 'in', label: 'Chosen' },
        { id: 'out', label: 'Left out' }
      ],
      default: [ANU, BHANU, CHARU, FAZIL].includes(p) ? 'in' : 'out'
    }))
  ],
  compute(values) {
    const model = MODELS[values.conditions];
    const all = SOLUTIONS[values.conditions];
    const team = PEOPLE.map((_, p) => p).filter((p) => values[KEYS[p]] === 'in');
    const broken = brokenBy(model, team);
    const sizeOk = team.length === SIZE;
    const valid = sizeOk && broken.length === 0;
    const containing = all.filter((s) => team.every((p) => s.includes(p))).length;
    const { always, never } = forcedPeople(model, all);
    const names = (list) => (list.length ? list.map((p) => PEOPLE[p]).join(', ') : 'nobody');
    const conditions = model.conditions.map((c, i) => ({ number: i + 1, text: conditionText(model, c), arrows: arrowText(model, c), ok: !broken.includes(i) }));
    const firstBroken = broken.length ? model.conditions[broken[0]] : null;
    const firstRule = firstBroken && rulesOf(model, firstBroken)?.find((r) => r.from !== null);
    let insight;
    if (!sizeOk) insight = `A committee has exactly ${SIZE} members; you have chosen ${team.length}. ${containing ? `${containing} valid committee${containing === 1 ? '' : 's'} still contain${containing === 1 ? 's' : ''} everyone you picked.` : 'No valid committee contains everyone you picked: drop someone.'}`;
    else if (valid) insight = `A valid committee: one of the ${all.length} that keep every condition.`;
    else if (firstRule) insight = `Condition ${broken[0] + 1} breaks: the only way to break "${literalText(model, firstRule.from)} → ${literalText(model, firstRule.to)}" is the "if" true and the "then" false. Its contrapositive says the same rule from the other end.`;
    else insight = `Condition ${broken[0] + 1} breaks: count the ${firstBroken.value}s in your committee.`;
    return {
      numbers: { team, size: team.length, broken, valid, total: all.length, containing, always, never },
      readouts: [
        { label: 'Chosen', value: `${names(team)} (${team.length} of ${SIZE})` },
        { label: 'Conditions kept', value: `${conditions.length - broken.length} of ${conditions.length}` },
        { label: 'Valid committees in all', value: String(all.length) },
        { label: 'Valid committees with everyone you picked', value: String(containing) },
        { label: 'In every valid committee', value: names(always) },
        { label: 'In no valid committee', value: names(never) }
      ],
      plot: {
        kind: 'committee',
        need: SIZE,
        people: PEOPLE.map((name, p) => ({ name, tag: JOBS[p], chosen: team.includes(p), mark: always.includes(p) ? 'always' : never.includes(p) ? 'never' : null })),
        conditions,
        total: all.length,
        containing,
        summary: `Chosen: ${names(team)}. ${valid ? 'Every condition is kept.' : sizeOk ? `Broken: condition${broken.length === 1 ? '' : 's'} ${broken.map((i) => i + 1).join(', ')}.` : `${team.length} of ${SIZE} chosen.`} ${all.length} valid committees in all; ${containing} contain everyone chosen.`
      },
      insight
    };
  },
  tasks: [
    {
      id: 'valid',
      prompt: 'Make a committee of four that keeps all four conditions.',
      check: (values, n) => values.conditions === 'first' && n.valid,
      solution: { conditions: 'first', anu: 'in', bhanu: 'in', charu: 'in', dinesh: 'out', elan: 'in', fazil: 'out', gita: 'out' }
    },
    {
      id: 'no-elan',
      prompt: 'With the four conditions, find a valid committee without Elan. Who else has to go, and why?',
      check: (values, n) => values.conditions === 'first' && n.valid && !n.team.includes(ELAN),
      solution: { conditions: 'first', anu: 'out', bhanu: 'in', charu: 'in', dinesh: 'in', elan: 'out', fazil: 'out', gita: 'in' }
    },
    {
      id: 'one-broken',
      prompt: 'Choose four people who break exactly one condition, and read its contrapositive.',
      check: (values, n) => n.size === SIZE && n.broken.length === 1,
      solution: { conditions: 'first', anu: 'in', bhanu: 'in', charu: 'out', dinesh: 'out', elan: 'out', fazil: 'in', gita: 'in' }
    },
    {
      id: 'dinesh',
      prompt: 'With all six conditions, find a valid committee that includes Dinesh.',
      check: (values, n) => values.conditions === 'second' && n.valid && n.team.includes(DINESH),
      solution: { conditions: 'second', anu: 'out', bhanu: 'in', charu: 'out', dinesh: 'in', elan: 'out', fazil: 'in', gita: 'in' }
    }
  ]
};

export const selectionSims = [committeePicker];
