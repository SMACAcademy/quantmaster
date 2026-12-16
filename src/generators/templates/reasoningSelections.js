/**
 * Selections and groupings templates: a committee of k from 7 or 8 named
 * people under random conditions (if-then, only if, unless, cannot be
 * together, together or not at all, exactly one, quotas), and two named teams
 * of three under random clues.
 *
 * Conditions are added at random, each kept only if it rules something out,
 * until the number of valid committees is small; any condition the others
 * already imply is dropped. Answers come from solutions() in
 * utils/reasoning/selection.js (teams built seat by seat, conditions read
 * directly); `verify` re-solves with solutionsByCounting() (every subset,
 * conditions checked through their if-then rules) and needs the answer to
 * hold there too, and every wrong option to fail.
 */

import { defineSet } from '../sets.js';
import { FEMALE_NAMES, MALE_NAMES, pickClues, pickNames } from './reasoningShared.js';
import {
  brokenBy,
  conditionLines,
  conditionText,
  forcedPeople,
  holds,
  holdsByRules,
  listNames,
  membersOf,
  parseTeam,
  rulesOf,
  solutions,
  solutionsByCounting,
  teamText
} from '../../utils/reasoning/selection.js';

const TOPIC = 'selections-groupings';

const ROLES = [
  { attr: 'job', values: ['engineer', 'doctor', 'lawyer'], nouns: { engineer: ['engineer', 'engineers'], doctor: ['doctor', 'doctors'], lawyer: ['lawyer', 'lawyers'] } },
  { attr: 'dept', values: ['manager', 'analyst'], nouns: { manager: ['manager', 'managers'], analyst: ['analyst', 'analysts'] } },
  { attr: 'sex', values: ['man', 'woman'], nouns: { man: ['man', 'men'], woman: ['woman', 'women'] } }
];
const BODIES = ['committee', 'project team', 'panel', 'delegation'];

const sameSet = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const keyOf = (team) => team.join(',');

/** Values of a role for n people, every value used at least twice. */
function roleValues(rng, role, n) {
  const out = [];
  role.values.forEach((v) => out.push(v, v));
  while (out.length < n) out.push(rng.pick(role.values));
  return rng.shuffle(out.slice(0, n));
}

/**
 * n people with a role value each, sorted by name. Men and women get names
 * from the matching list; every first letter is different.
 */
function castPeople(rng, role, n) {
  const values = roleValues(rng, role, n);
  let names;
  if (role.attr === 'sex') {
    const pools = { man: rng.shuffle(MALE_NAMES), woman: rng.shuffle(FEMALE_NAMES) };
    const used = new Set();
    names = values.map((v) => {
      const name = pools[v].find((x) => !used.has(x[0]));
      if (name) used.add(name[0]);
      return name;
    });
    if (names.includes(undefined)) return null;
  } else {
    names = pickNames(rng, n);
  }
  const order = names.map((_, p) => p).sort((x, y) => names[x].localeCompare(names[y]));
  return { names: order.map((p) => names[p]), values: order.map((p) => values[p]) };
}

/** One random condition on the people of `model`. */
function randomCondition(rng, model, role) {
  const n = model.people.length;
  const a = rng.int(0, n - 1);
  let b = rng.int(0, n - 2);
  if (b >= a) b += 1;
  const kind = rng.int(0, 9);
  if (kind <= 2) {
    const aIn = rng.chance(0.8);
    const bIn = rng.chance(0.65);
    const say = aIn && rng.chance(0.35) ? 'onlyIf' : aIn && bIn && rng.chance(0.2) ? 'without' : undefined;
    return { t: 'if', a, b, ...(aIn ? {} : { aIn }), ...(bIn ? {} : { bIn }), ...(say ? { say } : {}) };
  }
  if (kind === 3 || kind === 4) return { t: 'apart', a, b, ...(rng.chance(0.25) ? { say: 'refuse' } : {}) };
  if (kind === 5) return { t: 'together', a, b };
  if (kind === 6) return { t: 'either', a, b };
  if (kind === 7) return { t: 'oneOf', a, b, ...(rng.chance(0.5) ? { say: 'unless' } : {}) };
  const value = rng.pick(role.values);
  const have = model.attrs[role.attr].filter((v) => v === value).length;
  if (kind === 8) return { t: 'atLeast', attr: role.attr, value, k: rng.int(1, Math.min(have, model.size) - 1) || 1 };
  return { t: 'atMost', attr: role.attr, value, k: rng.int(1, Math.max(1, Math.min(have, model.size) - 1)) };
}

const people = (c) => [c.a, c.b].filter((p) => p !== undefined);

/**
 * A random selection puzzle with between `lo` and `hi` valid teams, every
 * condition needed (dropping any one lets in another team).
 */
export function makeSelection(rng, { lo = 1, hi = 8, minConditions = 4, maxConditions = 6 } = {}) {
  const n = rng.pick([7, 8]);
  const size = n === 7 ? 4 : rng.pick([4, 5]);
  const role = rng.pick(ROLES);
  const cast = castPeople(rng, role, n);
  if (!cast) return null;
  const model = { kind: 'select', people: cast.names, attrs: { [role.attr]: cast.values }, nouns: role.nouns, size, conditions: [] };
  let count = solutions(model).length;
  for (let tries = 0; tries < 40 && model.conditions.length < maxConditions; tries++) {
    const c = randomCondition(rng, model, role);
    if (c.t === 'atLeast' && c.k < 1) continue;
    // Two conditions on the same pair read badly; at most one quota.
    if (people(c).length && model.conditions.some((d) => people(d).length && sameSet([...people(c)].sort(), [...people(d)].sort()))) continue;
    if (!people(c).length && model.conditions.some((d) => !people(d).length)) continue;
    const next = solutions({ ...model, conditions: [...model.conditions, c] }).length;
    if (next === 0 || next === count) continue;
    model.conditions.push(c);
    count = next;
    if (count <= hi && model.conditions.length >= minConditions) break;
  }
  if (count < lo || count > hi || model.conditions.length < minConditions) return null;
  // Every condition must matter.
  for (let i = 0; i < model.conditions.length; i++) {
    if (solutions({ ...model, conditions: model.conditions.filter((_, j) => j !== i) }).length === count) return null;
  }
  // Quota first, as printed puzzles put it, then the pair conditions in the order drawn.
  model.conditions.sort((x, y) => Number(people(x).length > 0) - Number(people(y).length > 0));
  return { model, role };
}

/** "Asha, Bala and Chetan are engineers; Divya is a doctor; …" */
function rolesLine(model) {
  const [attr] = Object.keys(model.attrs);
  const values = [...new Set(model.attrs[attr])];
  const parts = values.map((v) => {
    const who = model.people.filter((_, p) => model.attrs[attr][p] === v);
    const [one, many] = model.nouns[v];
    return who.length === 1 ? `${who[0]} is ${/^[aeiou]/.test(one) ? 'an' : 'a'} ${one}` : `${listNames(who)} are ${many}`;
  });
  return `${parts.join('; ')}.`;
}

const selectionContext = (model, body) =>
  `A ${body} of ${model.size} is to be chosen from ${model.people.length} people: ${listNames(model.people)}. ${rolesLine(model)} The ${body} must meet these conditions:\n${conditionLines(model)}`;

/** Every team of the right size, with the conditions it breaks. */
function allTeams(model) {
  return solutions({ ...model, conditions: [] }).map((team) => ({ team, broken: brokenBy(model, team) }));
}

/** Three teams that each break exactly one condition, different conditions where possible. */
function wrongTeams(rng, model) {
  const near = rng.shuffle(allTeams(model).filter((t) => t.broken.length === 1));
  const out = [];
  const used = new Set();
  for (const pass of [0, 1]) {
    for (const t of near) {
      if (out.length === 3) break;
      if (out.includes(t)) continue;
      if (pass === 0 && used.has(t.broken[0])) continue;
      out.push(t);
      used.add(t.broken[0]);
    }
  }
  return out.length === 3 ? out : null;
}

const keepsAllByRules = (model, team, extra = []) => team.length === model.size && [...model.conditions, ...extra].every((c) => holdsByRules(model, team, c));

/** The person in the most conditions (ties: the first listed). */
function busiest(model) {
  const tally = model.people.map((_, p) => model.conditions.filter((c) => people(c).includes(p)).length);
  return tally.indexOf(Math.max(...tally));
}

/** Arrows of the pair conditions, for the first solution step. */
function arrowsStep(model) {
  const arrows = model.conditions.flatMap((c) => rulesOf(model, c) || []).filter((r) => r.from);
  const lit = (l) => `${model.people[l.a]} ${l.in ? 'in' : 'out'}`;
  return `As arrows: ${arrows.map((r) => `${lit(r.from)} → ${lit(r.to)}`).join('; ')}. Each also runs backwards as its contrapositive.`;
}

/** Steps that list the valid teams, split on the busiest person. */
function countSteps(model, sols) {
  const p = busiest(model);
  const name = model.people[p];
  const withP = sols.filter((s) => s.includes(p));
  const without = sols.filter((s) => !s.includes(p));
  const list = (teams) => (teams.length ? teams.map((t) => `{${teamText(model, t)}}`).join(', ') : 'none');
  return [
    arrowsStep(model),
    `Split on ${name}, who is in the most conditions.`,
    `${name} chosen: ${list(withP)} (${withP.length}).`,
    `${name} left out: ${list(without)} (${without.length}).`,
    `Total: ${withP.length} + ${without.length} = ${sols.length}.`
  ];
}

const why = (model, i) => `breaks condition ${i + 1} ("${conditionText(model, model.conditions[i]).replace(/\.$/, '')}")`;

/* ------------------------------ the parts, shared by the templates and the set ------------------------------ */

const teamPart = {
  type: 'single_choice',
  formulaIds: ['sg-sc-options', 'sg-pairs-f'],
  formatValue: (v) => v,
  estimatedSeconds: 70,
  pick({ model }, rng) {
    const sols = solutions(model);
    const right = rng.pick(sols);
    const wrong = wrongTeams(rng, model);
    return wrong ? { right, wrong: wrong.map((w) => ({ team: w.team, broken: w.broken[0] })) } : null;
  },
  answer: ({ model, right }) => teamText(model, right),
  distractors: ({ model, wrong }) => wrong.map((w) => ({ value: teamText(model, w.team), why: why(model, w.broken) })),
  verify: ({ model, wrong }, value) => {
    const team = parseTeam(model, value);
    return Boolean(team) && keepsAllByRules(model, team) && wrong.every((w) => !keepsAllByRules(model, w.team));
  },
  render({ model, right, wrong, body }) {
    return {
      question: `Which of the following can be the ${body}?`,
      explanation: `Strike out the options one condition at a time. ${wrong.map((w) => `${teamText(model, w.team)} ${why(model, w.broken)}`).join('. ')}. ${teamText(model, right)} keeps every condition.`,
      solutionSteps: [...wrong.map((w) => `${teamText(model, w.team)} ${why(model, w.broken)}.`), `${teamText(model, right)} keeps all ${model.conditions.length} conditions.`],
      method: 'Take one condition at a time and strike out every option that breaks it.',
      hints: ['Start with the count condition if there is one: tally that kind of person in each option.', 'Then check each pair condition against every option: who is in without the person they need, or with the person they cannot be with?'],
      commonMistakes: ['Reading an "if" condition backwards and striking out a team that keeps it.', 'Stopping at an option that keeps the first two conditions without checking the rest.']
    };
  }
};

const countPart = {
  type: 'numerical_input',
  formulaIds: ['sg-sc-count', 'sg-cases-f'],
  estimatedSeconds: 140,
  answer: ({ model }) => solutions(model).length,
  verify: ({ model }, value) => solutionsByCounting(model).length === value,
  render({ model, body }) {
    const sols = solutions(model);
    return {
      question: `How many different ${body}s can be chosen?`,
      explanation: `Splitting on ${model.people[busiest(model)]} and listing what each case allows gives ${sols.length}: ${sols.map((t) => `{${teamText(model, t)}}`).join(', ')}.`,
      solutionSteps: countSteps(model, sols),
      method: 'Split on the person in the most conditions; in each case let the arrows and the count settle the seats, and list what is left.',
      hints: [`${model.people[busiest(model)]} appears in the most conditions: take the cases chosen and left out.`, 'In each case, follow the arrows (and their contrapositives) before you list teams.'],
      commonMistakes: ['Counting a team that keeps the pair conditions but not the count condition.', 'Missing a case because an arrow was followed backwards.']
    };
  }
};

/** Someone not forced in at the start whose choice forces another person in, with three people it does not force. */
function pickIf({ model }, rng) {
  const base = forcedPeople(model, solutions(model));
  for (const x of rng.shuffle(model.people.map((_, p) => p))) {
    if (base.always.includes(x) || base.never.includes(x)) continue;
    const sols = solutions(model, [{ t: 'must', a: x }]);
    const { always } = forcedPeople(model, sols);
    const forced = always.filter((p) => p !== x && !base.always.includes(p));
    const free = model.people.map((_, p) => p).filter((p) => p !== x && !always.includes(p));
    if (!forced.length || free.length < 3) continue;
    return { x, y: rng.pick(forced), others: rng.shuffle(free).slice(0, 3) };
  }
  return null;
}

const ifPart = {
  type: 'single_choice',
  formulaIds: ['sg-cases-f', 'sg-contra-f'],
  formatValue: (v) => v,
  estimatedSeconds: 75,
  pick: pickIf,
  answer: ({ model, y }) => model.people[y],
  distractors: ({ model, others }) => others.map((p) => ({ value: model.people[p], why: 'left out of at least one valid team' })),
  verify: ({ model, x }, value) => {
    const sols = solutionsByCounting(model, [{ t: 'must', a: x }]);
    const p = model.people.indexOf(value);
    return sols.length > 0 && p >= 0 && sols.every((s) => s.includes(p));
  },
  render({ model, x, y, others, body }) {
    const sols = solutions(model, [{ t: 'must', a: x }]);
    const X = model.people[x];
    const Y = model.people[y];
    const missing = others.map((p) => `${model.people[p]} is not in {${teamText(model, sols.find((s) => !s.includes(p)))}}`);
    return {
      question: `If ${X} is chosen, which of the following must also be chosen?`,
      explanation: `With ${X} in, the valid ${body}s are ${sols.map((t) => `{${teamText(model, t)}}`).join(', ')}. ${Y} is in every one of them; ${missing.join('; ')}.`,
      solutionSteps: [arrowsStep(model), `Put ${X} in and fire every arrow that starts from ${X}; then fill the seats under the remaining conditions.`, `Valid ${body}s with ${X}: ${sols.map((t) => `{${teamText(model, t)}}`).join(', ')}.`, `Only ${Y} is in all of them.`],
      method: '"Must" means in every valid team once the given person is in.',
      hints: [`Which conditions mention ${X}? Fire them first.`, 'Then list the few teams left and look for the person common to all of them.'],
      commonMistakes: ['Choosing someone who is allowed with the given person but not forced.', 'Following an arrow from its "then" side.']
    };
  }
};

/** Someone in every valid team, or (if nobody is) someone in none. */
function pickForced({ model }, rng) {
  const sols = solutions(model);
  const { always, never } = forcedPeople(model, sols);
  const stated = new Set(model.conditions.filter((c) => c.t === 'must' || c.t === 'not').map((c) => c.a));
  const mode = always.some((p) => !stated.has(p)) ? 'always' : never.some((p) => !stated.has(p)) ? 'never' : null;
  if (!mode) return null;
  const pool = (mode === 'always' ? always : never).filter((p) => !stated.has(p));
  const free = model.people.map((_, p) => p).filter((p) => !always.includes(p) && !never.includes(p));
  if (free.length < 3) return null;
  return { mode, who: rng.pick(pool), others: rng.shuffle(free).slice(0, 3) };
}

const forcedPart = {
  type: 'single_choice',
  formulaIds: ['sg-cases-f', 'sg-contra-f'],
  formatValue: (v) => v,
  estimatedSeconds: 80,
  pick: pickForced,
  answer: ({ model, who }) => model.people[who],
  distractors: ({ model, others, mode }) => others.map((p) => ({ value: model.people[p], why: mode === 'always' ? 'left out of some valid team' : 'in some valid team' })),
  verify: ({ model, mode }, value) => {
    const sols = solutionsByCounting(model);
    const p = model.people.indexOf(value);
    return sols.length > 0 && p >= 0 && sols.every((s) => s.includes(p) === (mode === 'always'));
  },
  render({ model, who, others, mode, body }) {
    const sols = solutions(model);
    const W = model.people[who];
    const witness = (p) => sols.find((s) => s.includes(p) !== (mode === 'always'));
    return {
      question: mode === 'always' ? `Who must be in every possible ${body}?` : `Who cannot be in any possible ${body}?`,
      explanation: `The valid ${body}s are ${sols.map((t) => `{${teamText(model, t)}}`).join(', ')}. ${W} is ${mode === 'always' ? 'in every one' : 'in none'} of them, while ${others.map((p) => `${model.people[p]} is ${mode === 'always' ? 'missing from' : 'in'} {${teamText(model, witness(p))}}`).join('; ')}.`,
      solutionSteps: [arrowsStep(model), mode === 'always' ? `Try leaving ${W} out: follow the contrapositives and the count, and the seats cannot be filled.` : `Try putting ${W} in: the arrows it fires break a condition or leave too few people.`, `Check: the valid ${body}s are ${sols.map((t) => `{${teamText(model, t)}}`).join(', ')}.`],
      method: mode === 'always' ? 'To show someone must be in, leave them out and run into a contradiction.' : 'To show someone can never be in, put them in and run into a contradiction.',
      hints: [`Suppose ${W} is ${mode === 'always' ? 'left out' : 'chosen'}. What do the conditions then force?`, 'Count the people still available against the seats to fill.'],
      commonMistakes: ['Choosing someone who is in most teams, but not all.', 'Treating "allowed" as "forced".']
    };
  }
};

const selectionShared = (opts) => (rng) => {
  const made = makeSelection(rng, opts);
  return made && { model: made.model, body: rng.pick(BODIES) };
};

/** A standalone template from a part (the context printed with the question). */
function standalone(id, part, extra) {
  const { pick, render, ...rest } = part;
  const shared = selectionShared(extra.shape);
  return {
    ...rest,
    id,
    version: 1,
    topicId: TOPIC,
    conceptId: extra.conceptId,
    difficulty: extra.difficulty,
    params(rng) {
      const s = shared(rng);
      if (!s) return null;
      if (!pick) return s;
      const more = pick(s, rng);
      return more && { ...s, ...more };
    },
    render(params, helpers) {
      return { context: selectionContext(params.model, params.body), ...render.call(this, params, helpers) };
    }
  };
}

/* ------------------------------ two teams of three ------------------------------ */

const TEAM_PAIRS = [
  ['Team Red', 'Team Blue'],
  ['Group A', 'Group B'],
  ['the morning shift', 'the evening shift']
];

/** Every clue that is true of the hidden split `truth`. */
function trueClues(model, truth) {
  const n = model.people.length;
  const out = [];
  const add = (c) => {
    if (holds(model, truth, c)) out.push(c);
  };
  for (let a = 0; a < n; a++) {
    add({ t: 'in', a, g: truth[a] });
    for (let b = a + 1; b < n; b++) {
      add({ t: 'same', a, b });
      add({ t: 'diff', a, b });
    }
    for (let b = 0; b < n; b++) {
      if (a === b) continue;
      for (const g of [0, 1]) for (const h of [0, 1]) for (const neg of [false, true]) if (truth[a] === g) add({ t: 'if', a, g, b, h, neg });
    }
  }
  const [attr] = Object.keys(model.attrs);
  for (const value of [...new Set(model.attrs[attr])]) add({ t: 'count', g: 'each', attr, value, op: '>=', k: 1 });
  return out;
}

function makeGrouping(rng) {
  const role = ROLES[2];
  const cast = castPeople(rng, role, 6);
  if (!cast) return null;
  const [red, blue] = rng.pick(TEAM_PAIRS);
  const model = {
    kind: 'group',
    people: cast.names,
    attrs: { sex: cast.values },
    nouns: role.nouns,
    groupWord: red.startsWith('the') ? 'shift' : red.startsWith('Team') ? 'team' : 'group',
    groups: [
      { name: red, size: 3 },
      { name: blue, size: 3 }
    ],
    conditions: []
  };
  const truth = rng.pick(solutions(model));
  // Clues that name a fixed place are rarer in printed sets: put them last.
  const candidates = rng.shuffle(trueClues(model, truth)).sort((x, y) => Number(x.t === 'in') - Number(y.t === 'in'));
  const clues = pickClues(candidates, solutions(model), (list, c) => list.filter((s) => holds(model, s, c)), (cs) => solutions({ ...model, conditions: cs }), { maxClues: 5 });
  if (!clues || clues.length < 3) return null;
  return { model: { ...model, conditions: clues }, truth };
}

const groupingContext = (model) =>
  `Six friends, ${listNames(model.people)}, are split into two groups of three, ${model.groups[0].name} and ${model.groups[1].name}. ${rolesLine(model)}\n${conditionLines(model)}`;

const pairText = (model, ps) => listNames([...ps].sort((x, y) => x - y).map((p) => model.people[p]));

const groupTemplate = {
  id: 'sg-gen-groups',
  version: 1,
  topicId: TOPIC,
  conceptId: 'sg-groups',
  difficulty: 'complex',
  type: 'single_choice',
  formulaIds: ['sg-groups-f', 'sg-cases-f'],
  formatValue: (v) => v,
  estimatedSeconds: 100,
  params(rng) {
    const made = makeGrouping(rng);
    if (!made) return null;
    const { model, truth } = made;
    // Ask about someone whose partners no single clue names outright.
    const x = rng.int(0, 5);
    const mates = model.people.map((_, p) => p).filter((p) => p !== x && truth[p] === truth[x]);
    if (model.conditions.some((c) => c.t === 'same' && [c.a, c.b].includes(x))) return null;
    return { model, truth, x, mates };
  },
  answer: ({ model, mates }) => pairText(model, mates),
  distractors({ model, truth, x, mates }) {
    const others = model.people.map((_, p) => p).filter((p) => p !== x);
    const pairs = others.flatMap((p) => others.filter((q) => q > p).map((q) => [p, q]));
    // Pairs sharing one of the true partners first: the near misses.
    const near = pairs.filter(([p, q]) => !sameSet([p, q], mates)).sort((u, v) => Number(!u.some((p) => mates.includes(p))) - Number(!v.some((p) => mates.includes(p))));
    return near.map((pair) => ({ value: pairText(model, pair), why: pair.some((p) => truth[p] !== truth[x]) ? 'one of them is in the other group' : 'not this pair' }));
  },
  verify: ({ model, x }, value) => {
    const sols = solutionsByCounting(model);
    return sols.length === 1 && pairText(model, model.people.map((_, p) => p).filter((p) => p !== x && sols[0][p] === sols[0][x])) === value;
  },
  render({ model, truth, x }, { fmt }) {
    const g = truth[x];
    return {
      context: groupingContext(model),
      question: `Who are in the same ${model.groupWord} as ${model.people[x]}?`,
      explanation: `Only one split keeps every condition: ${model.groups[0].name}: ${listNames(membersOf(model, truth, 0))}; ${model.groups[1].name}: ${listNames(membersOf(model, truth, 1))}. So ${model.people[x]} is in ${model.groups[g].name} with ${fmt(this.answer({ model, mates: model.people.map((_, p) => p).filter((p) => p !== x && truth[p] === g) }))}.`,
      solutionSteps: [
        'Place anyone whose group is stated, and treat each "same group" pair as one block.',
        'With two groups, "different groups" means one placed fixes the other; an "if" fires only when its first part holds.',
        'Use the group sizes (three each) and the count condition to place the rest, ruling out any case that breaks a condition.',
        `The only split: ${model.groups[0].name}: ${listNames(membersOf(model, truth, 0))}; ${model.groups[1].name}: ${listNames(membersOf(model, truth, 1))}.`
      ],
      method: 'Place the fixed people, move pairs as blocks, and use the group sizes.',
      hints: ['Which conditions place someone outright, or tie two people together?', 'Two groups of three: once three people are together, the other three form the other group.'],
      commonMistakes: ['Reading "If A is in one group, B is in the other" as also working backwards.', 'Forgetting that each group has exactly three people.']
    };
  }
};

/* ------------------------------ the set ------------------------------ */

const committeeSet = defineSet({
  id: 'set-sg-committee',
  version: 1,
  topicId: TOPIC,
  conceptId: 'sg-cases',
  difficulty: 'medium',
  name: 'Selection: a committee under conditions',
  shared: selectionShared({ lo: 2, hi: 8 }),
  stimulus: ({ model, body }) => ({ context: `Read the information and answer the questions that follow.\n${selectionContext(model, body)}` }),
  parts: [
    { key: 'team', ...teamPart },
    { key: 'count', ...countPart, difficulty: 'complex' },
    { key: 'if-chosen', ...ifPart },
    { key: 'forced', ...forcedPart }
  ]
});

export const SELECTION_SETS = [committeeSet];

export const selectionTemplates = [
  standalone('sg-gen-team', teamPart, { conceptId: 'sg-cases', difficulty: 'medium', shape: { lo: 1, hi: 10, minConditions: 3, maxConditions: 5 } }),
  standalone('sg-gen-count', countPart, { conceptId: 'sg-quotas', difficulty: 'complex', shape: { lo: 2, hi: 9 } }),
  standalone('sg-gen-if', ifPart, { conceptId: 'sg-cases', difficulty: 'medium', shape: { lo: 2, hi: 10 } }),
  groupTemplate,
  ...committeeSet.parts
];
