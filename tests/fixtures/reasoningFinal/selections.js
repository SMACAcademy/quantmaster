/**
 * The hand-written selections-groupings questions in structured form (see
 * tests/selections-groupings.test.js). Each entry gives
 *   model     the people, their roles, the team size or groups, and the printed
 *             conditions as data (utils/reasoning/selection.js);
 *   intro     phrases that must appear, in order, before the conditions;
 *   ask       phrases that must appear, in order, after them;
 *   extra     conditions the question adds ("if Hema is chosen");
 * and either
 *   count     true: the answer is the number of solutions, or
 *   claim     (optionText, ctx) => boolean, where ctx = { model, sols }:
 *             exactly one option must make it true, and it must be the keyed one.
 * The printed conditions are checked against conditionText() of the model, so
 * the text says exactly what the solver was given.
 */

import { conditionText, holds, holdsByRules, membersOf, parseTeam, solutionsByCounting } from '../../../src/utils/reasoning/selection.js';

const at = (people) => (name) => {
  const p = people.indexOf(name);
  if (p < 0) throw new Error(`no person ${name}`);
  return p;
};
const names = (text) => text.replace(/\.$/, '').split(/, | and /).map((s) => s.trim());
const sameList = (a, b) => [...a].sort().join('|') === [...b].sort().join('|');

/* ------------------------------ claims ------------------------------ */

/** The option is one of the valid teams. */
export const isValidTeam = (text, { model, sols }) => {
  const team = parseTeam(model, text);
  if (!team) throw new Error(`option "${text}" names someone unknown`);
  return sols.some((s) => sameList(s, team));
};
/** The option is the rest of a valid team that also has `given`. */
const restOfTeam = (given) => (text, { model, sols }) => sols.some((s) => sameList(s.map((p) => model.people[p]), [...names(text), given]));
/** "X" or "X is chosen.": the person is in every valid team. */
const alwaysChosen = (text, { model, sols }) => {
  const p = at(model.people)(text.replace(/ is chosen\.$/, ''));
  return sols.length > 0 && sols.every((s) => s.includes(p));
};
/** The option, a condition's printed text, holds in every solution. */
const alwaysHolds = (candidates) => (text, { model, sols }) => {
  const c = candidates.find((d) => conditionText(model, d) === text);
  if (!c) throw new Error(`option "${text}" is not one of the candidate statements`);
  return sols.length > 0 && sols.every((s) => holds(model, s, c));
};
/** Group g has exactly these members in every solution. */
const groupAlways = (g) => (text, { model, sols }) => sols.length > 0 && sols.every((s) => sameList(membersOf(model, s, g), names(text)));
/** Both named people are in group g in every solution. */
const bothAlwaysIn = (g) => (text, { model, sols }) => {
  const ps = names(text).map(at(model.people));
  return sols.length > 0 && sols.every((s) => ps.every((p) => s[p] === g));
};

/**
 * The option, a condition's printed text, means the same as `given`: the two
 * allow exactly the same teams of the people they name (any number chosen).
 */
const sameRule = (people, given, candidates) => (text) => {
  const model = { kind: 'select', people, attrs: {}, size: null, conditions: [] };
  const c = candidates.find((d) => conditionText(model, d) === text);
  if (!c) throw new Error(`option "${text}" is not one of the candidate statements`);
  const all = solutionsByCounting(model);
  return all.every((team) => holdsByRules(model, team, c) === holdsByRules(model, team, given));
};

/* ------------------------------ the puzzles ------------------------------ */

const SET_A_PEOPLE = ['Arun', 'Bala', 'Chitra', 'Deepa', 'Ezhil', 'Farah', 'Gopal', 'Hema'];
const A = at(SET_A_PEOPLE);
const SET_A = {
  kind: 'select',
  people: SET_A_PEOPLE,
  attrs: { job: ['engineer', 'engineer', 'doctor', 'doctor', 'engineer', 'lawyer', 'lawyer', 'doctor'] },
  nouns: { engineer: ['engineer', 'engineers'], doctor: ['doctor', 'doctors'], lawyer: ['lawyer', 'lawyers'] },
  size: 5,
  conditions: [
    { t: 'atLeast', attr: 'job', value: 'engineer', k: 2 },
    { t: 'if', a: A('Arun'), b: A('Farah') },
    { t: 'apart', a: A('Chitra'), b: A('Gopal') },
    { t: 'if', a: A('Deepa'), b: A('Ezhil'), say: 'onlyIf' },
    { t: 'either', a: A('Bala'), b: A('Hema') },
    { t: 'atMost', attr: 'job', value: 'doctor', k: 1 }
  ]
};
const A_INTRO = ['five-member committee', 'eight people', 'Arun, Bala and Ezhil are engineers', 'Chitra, Deepa and Hema are doctors', 'Farah and Gopal are lawyers'];

const SET_B_PEOPLE = ['Anil', 'Bhavya', 'Charan', 'Divya', 'Eshwar', 'Fathima', 'Ganesh', 'Hamsa'];
const B = at(SET_B_PEOPLE);
const SET_B = {
  kind: 'group',
  people: SET_B_PEOPLE,
  attrs: { role: ['batter', 'bowler', 'batter', 'bowler', 'bowler', 'batter', 'batter', 'bowler'] },
  nouns: { bowler: ['bowler', 'bowlers'] },
  groupWord: 'team',
  groups: [
    { name: 'Team Red', size: 4 },
    { name: 'Team Blue', size: 4 }
  ],
  conditions: [
    { t: 'count', g: 'each', attr: 'role', value: 'bowler', op: '=', k: 2 },
    { t: 'diff', a: B('Anil'), b: B('Bhavya') },
    { t: 'same', a: B('Charan'), b: B('Divya') },
    { t: 'if', a: B('Eshwar'), g: 0, b: B('Ganesh'), h: 1 },
    { t: 'diff', a: B('Fathima'), b: B('Charan') },
    { t: 'in', a: B('Hamsa'), g: 1 }
  ]
};
const B_INTRO = ['Eight players', 'two teams of four, Team Red and Team Blue', 'Bhavya, Divya, Eshwar and Hamsa are bowlers', 'the other four are batters'];

const SET_C_PEOPLE = ['Kavin', 'Latha', 'Mohan', 'Nila', 'Oviya', 'Prabhu', 'Revathi', 'Selvam', 'Tara'];
const C = at(SET_C_PEOPLE);
const SET_C = {
  kind: 'select',
  people: SET_C_PEOPLE,
  attrs: { sex: ['man', 'woman', 'man', 'woman', 'woman', 'man', 'woman', 'man', 'woman'] },
  nouns: { man: ['man', 'men'], woman: ['woman', 'women'] },
  size: 5,
  conditions: [
    { t: 'atLeast', attr: 'sex', value: 'man', k: 2 },
    { t: 'if', a: C('Kavin'), b: C('Latha'), bIn: false },
    { t: 'together', a: C('Mohan'), b: C('Nila') },
    { t: 'oneOf', a: C('Oviya'), b: C('Prabhu'), say: 'unless' },
    { t: 'if', a: C('Revathi'), b: C('Selvam'), say: 'without' },
    { t: 'if', a: C('Tara'), b: C('Mohan'), bIn: false, say: 'onlyIf' },
    { t: 'atMost', attr: 'sex', value: 'woman', k: 2 }
  ]
};
const C_INTRO = ['five-member project team', 'nine employees', 'Kavin, Mohan, Prabhu and Selvam are men', 'Latha, Nila, Oviya, Revathi and Tara are women'];

/* Two-person rule questions (easy). */
const pair = (x, y) => ({ kind: 'select', people: [x, y], attrs: {}, size: null, conditions: [] });

const Q2_GIVEN = { t: 'if', a: 0, b: 1 };
const Q2_CANDIDATES = [
  { t: 'if', a: 1, b: 0 },
  { t: 'if', a: 1, aIn: false, b: 0, bIn: false },
  { t: 'if', a: 0, aIn: false, b: 1, bIn: false },
  { t: 'together', a: 0, b: 1 }
];
const Q3_GIVEN = { t: 'if', a: 0, b: 1, say: 'onlyIf' };
const Q3_CANDIDATES = [{ t: 'if', a: 0, b: 1 }, { t: 'if', a: 1, b: 0 }, { t: 'apart', a: 0, b: 1 }, { t: 'oneOf', a: 0, b: 1 }];
const Q4_GIVEN = { t: 'oneOf', a: 0, b: 1, say: 'unless' };
const Q4_CANDIDATES = [{ t: 'either', a: 0, b: 1 }, { t: 'oneOf', a: 0, b: 1 }, { t: 'apart', a: 0, b: 1 }, { t: 'if', a: 0, aIn: false, b: 1, bIn: false }];

const Q1 = { kind: 'select', people: ['Ravi', 'Sana'], attrs: {}, size: null, conditions: [{ t: 'if', a: 0, b: 1 }] };
const Q1_CLAIMS = {
  'Ravi is not chosen.': (sols) => sols.every((s) => !s.includes(0)),
  'Ravi is chosen.': (sols) => sols.every((s) => s.includes(0)),
  'Ravi may or may not be chosen.': (sols) => sols.some((s) => s.includes(0)) && sols.some((s) => !s.includes(0))
};

const Q5 = { kind: 'select', people: ['Asha', 'Babu', 'Charu', 'Dev', 'Esha'], attrs: {}, size: 3, conditions: [{ t: 'apart', a: 0, b: 1 }] };
const Q6_PEOPLE = ['Uma', 'Vani', 'Wasim', 'Xavier', 'Yash', 'Zara'];
const Q6 = { kind: 'select', people: Q6_PEOPLE, attrs: {}, size: 4, conditions: [{ t: 'must', a: 2 }, { t: 'apart', a: 0, b: 4 }, { t: 'if', a: 1, b: 5 }] };
const Q7_PEOPLE = ['Pari', 'Qasim', 'Rani', 'Sunil'];
const Q7 = {
  kind: 'group',
  people: Q7_PEOPLE,
  attrs: {},
  groupWord: 'car',
  groups: [
    { name: 'Car 1', size: 2 },
    { name: 'Car 2', size: 2 }
  ],
  conditions: [{ t: 'diff', a: 0, b: 1 }, { t: 'in', a: 2, g: 1 }, { t: 'diff', a: 3, b: 1 }]
};
const withPari = (text, { model, sols }) => {
  if (text === 'Cannot be determined') return !['Qasim', 'Rani', 'Sunil'].some((x) => sols.every((s) => s[0] === s[model.people.indexOf(x)]));
  const p = model.people.indexOf(text);
  return sols.length > 0 && sols.every((s) => s[0] === s[p]);
};

const Q13 = {
  kind: 'select',
  people: ['Priya', 'Qadir', 'Ram', 'Sita', 'Tarun'],
  attrs: {},
  size: 3,
  conditions: [{ t: 'if', a: 0, b: 1 }, { t: 'if', a: 1, b: 2, bIn: false }, { t: 'if', a: 3, b: 2, say: 'onlyIf' }]
};
const Q14 = {
  kind: 'select',
  people: ['Aditi', 'Bharat', 'Chandra', 'Deepika', 'Elango', 'Fiza'],
  attrs: { sex: ['woman', 'man', 'man', 'woman', 'man', 'woman'] },
  nouns: { man: ['man', 'men'], woman: ['woman', 'women'] },
  size: 4,
  conditions: [{ t: 'atLeast', attr: 'sex', value: 'woman', k: 2 }, { t: 'apart', a: 1, b: 5 }]
};
const Q15 = {
  kind: 'group',
  people: ['Gita', 'Hari', 'Indu', 'Jai', 'Kala', 'Lal'],
  attrs: {},
  groupWord: 'room',
  groups: [
    { name: 'Room 1', size: 2 },
    { name: 'Room 2', size: 2 },
    { name: 'Room 3', size: 2 }
  ],
  conditions: [{ t: 'in', a: 0, g: 1 }, { t: 'diff', a: 1, b: 3 }, { t: 'notIn', a: 2, g: 0 }, { t: 'if', a: 3, g: 0, b: 4, h: 2 }, { t: 'same', a: 5, b: 1 }]
};

const B20_CANDIDATES = [
  { t: 'diff', a: B('Anil'), b: B('Ganesh') },
  { t: 'same', a: B('Eshwar'), b: B('Fathima') },
  { t: 'in', a: B('Anil'), g: 0 },
  { t: 'diff', a: B('Fathima'), b: B('Ganesh') }
];

const id = (n) => `selections-groupings-q-${String(n).padStart(3, '0')}`;
const rule = (people, given, candidates) => ({ model: pair(...people), printed: [], claim: sameRule(people, given, candidates), given });

export const sets = [
  { id: id(1), model: Q1, ask: ['Sana is not chosen', 'Ravi'], claim: (text, { sols }) => Q1_CLAIMS[text](sols), extra: [{ t: 'not', a: 1 }] },
  { id: id(2), ...rule(['Arun', 'Bala'], Q2_GIVEN, Q2_CANDIDATES), ask: ['"If Arun is chosen, Bala must also be chosen."'] },
  { id: id(3), ...rule(['Deepa', 'Ezhil'], Q3_GIVEN, Q3_CANDIDATES), ask: ['"Deepa can be chosen only if Ezhil is chosen."'] },
  { id: id(4), ...rule(['Kiran', 'Latha'], Q4_GIVEN, Q4_CANDIDATES), ask: ['"Kiran must be chosen unless Latha is chosen."'] },
  { id: id(5), model: Q5, ask: ['team of 3', 'Asha, Babu, Charu, Dev and Esha', 'Asha and Babu cannot be chosen together.', 'How many'], printed: [], count: true },
  { id: id(6), model: Q6, intro: ['team of 4', 'Uma, Vani, Wasim, Xavier, Yash and Zara'], ask: ['can be the team'], claim: isValidTeam },
  { id: id(7), model: Q7, intro: ['Pari, Qasim, Rani and Sunil', 'two cars, Car 1 and Car 2, two in each'], ask: ['Who travels with Pari?'], claim: withPari },

  { id: id(8), model: SET_A, intro: A_INTRO, ask: ['can be the committee'], claim: isValidTeam },
  { id: id(9), model: SET_A, intro: A_INTRO, ask: ['How many different committees'], count: true },
  { id: id(10), model: SET_A, intro: A_INTRO, ask: ['must be on every committee'], claim: alwaysChosen },
  { id: id(11), model: SET_A, intro: A_INTRO, ask: ['If Hema is chosen', 'other four'], extra: [{ t: 'must', a: A('Hema') }], claim: restOfTeam('Hema') },
  { id: id(12), model: SET_A, intro: A_INTRO, ask: ['If Deepa is chosen', 'must be true'], extra: [{ t: 'must', a: A('Deepa') }], claim: alwaysChosen },
  { id: id(13), model: Q13, intro: ['team of 3', 'Priya, Qadir, Ram, Sita and Tarun'], ask: ['If Priya is chosen', 'other two'], extra: [{ t: 'must', a: 0 }], claim: restOfTeam('Priya') },
  { id: id(14), model: Q14, intro: ['team of 4', 'three women, Aditi, Deepika and Fiza', 'three men, Bharat, Chandra and Elango'], ask: ['How many different teams'], count: true },
  { id: id(15), model: Q15, intro: ['Gita, Hari, Indu, Jai, Kala and Lal', 'three rooms, Room 1, Room 2 and Room 3, two to a room'], ask: ['Who are in Room 1?'], claim: groupAlways(0) },

  { id: id(16), model: SET_B, intro: B_INTRO, ask: ['In how many ways'], count: true },
  { id: id(17), model: SET_B, intro: B_INTRO, ask: ['must be in Team Red'], claim: bothAlwaysIn(0) },
  { id: id(18), model: SET_B, intro: B_INTRO, ask: ['If Eshwar is in Team Red', 'who are in Team Blue'], extra: [{ t: 'in', a: B('Eshwar'), g: 0 }], claim: groupAlways(1) },
  { id: id(19), model: SET_B, intro: B_INTRO, ask: ['can be Team Red'], claim: (text, { model, sols }) => sols.some((s) => sameList(membersOf(model, s, 0), names(text))) },
  { id: id(20), model: SET_B, intro: B_INTRO, ask: ['must be true'], claim: alwaysHolds(B20_CANDIDATES) },

  { id: id(21), model: SET_C, intro: C_INTRO, ask: ['How many different teams'], count: true },
  { id: id(22), model: SET_C, intro: C_INTRO, ask: ['If Prabhu is not chosen', 'is the team'], extra: [{ t: 'not', a: C('Prabhu') }], claim: isValidTeam },
  { id: id(23), model: SET_C, intro: C_INTRO, ask: ['If Mohan is not chosen', 'must be true'], extra: [{ t: 'not', a: C('Mohan') }], claim: alwaysChosen },
  {
    id: id(24),
    model: { ...SET_C, conditions: SET_C.conditions.filter((_, i) => i !== 4) },
    printedModel: SET_C,
    intro: C_INTRO,
    ask: ['condition 5 is dropped', 'becomes possible'],
    claim: isValidTeam,
    // "Becomes" possible: no option is a valid team while condition 5 stands.
    noneBefore: true
  }
];
