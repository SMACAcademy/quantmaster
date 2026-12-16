/**
 * Selections and groupings (bank mains, CAT DILR and campus puzzles): choose a
 * team of k from named people under conditions, or split people into named
 * groups under conditions.
 *
 * A selection model is
 *   { kind: 'select', people: [names], attrs: { key: [value per person] },
 *     nouns: { value: [singular, plural] }, size: k | null, conditions }
 * and a team is a sorted array of person indices.
 *
 * A grouping model is
 *   { kind: 'group', people, attrs, nouns, groupWord: 'team',
 *     groups: [{ name, size }], conditions }
 * and an arrangement is an array: arrangement[p] = the group person p is in.
 *
 * Conditions are plain objects (see conditionText for the wording of each):
 *   selection  must a · not a · if a(aIn) → b(bIn) · apart a b · together a b ·
 *              either a b (exactly one) · oneOf a b (at least one) ·
 *              atLeast / atMost / exactly { attr, value, k }
 *   grouping   in a g · notIn a g · same a b · diff a b · if a g → b h (neg) ·
 *              count { g (or 'each'), attr, value, op: '>=' | '<=' | '=', k }
 *
 * Every condition is checked two independent ways, and
 * tests/selections-groupings.test.js holds them to each other:
 *   holds              reads the condition directly
 *   holdsByRules       turns it into "if … then …" rules (the method the lesson
 *                      teaches) and checks that no rule is broken
 * and the solutions are found two ways: solutions() builds teams of the right
 * size (or fills groups person by person), solutionsByCounting() runs through
 * every subset (every assignment) and keeps those of the right sizes.
 */

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export const numberWord = (k) => WORDS[k] ?? String(k);
const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/** "A", "A and B", "A, B and C". */
export function listNames(names) {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** A team as printed in options: names in the order the people were listed, joined by commas. */
export const teamText = (model, team) => [...team].sort((x, y) => x - y).map((p) => model.people[p]).join(', ');

/** Person indices from a printed team ("Arun, Bala, Chitra"). */
export function parseTeam(model, text) {
  const team = text.split(',').map((name) => model.people.indexOf(name.trim()));
  return team.includes(-1) ? null : team.sort((x, y) => x - y);
}

const noun = (model, value, k) => {
  const [one, many] = model.nouns?.[value] || [value, `${value}s`];
  return k === 1 ? one : many;
};
const attrOf = (model, attr, p) => model.attrs[attr][p];

/* ------------------------------ checking a condition directly ------------------------------ */

function countIn(model, team, { attr, value }) {
  return team.filter((p) => attrOf(model, attr, p) === value).length;
}

function compare(n, op, k) {
  if (op === '>=') return n >= k;
  if (op === '<=') return n <= k;
  return n === k;
}

/** Whether a team (selection) or an arrangement (grouping) keeps condition c. */
export function holds(model, solution, c) {
  if (model.kind === 'group') return holdsGroup(model, solution, c);
  const on = (p) => solution.includes(p);
  switch (c.t) {
    case 'must':
      return on(c.a);
    case 'not':
      return !on(c.a);
    case 'if':
      return on(c.a) !== (c.aIn ?? true) || on(c.b) === (c.bIn ?? true);
    case 'apart':
      return !(on(c.a) && on(c.b));
    case 'together':
      return on(c.a) === on(c.b);
    case 'either':
      return on(c.a) !== on(c.b);
    case 'oneOf':
      return on(c.a) || on(c.b);
    case 'atLeast':
      return countIn(model, solution, c) >= c.k;
    case 'atMost':
      return countIn(model, solution, c) <= c.k;
    case 'exactly':
      return countIn(model, solution, c) === c.k;
    default:
      throw new Error(`unknown selection condition ${c.t}`);
  }
}

function holdsGroup(model, at, c) {
  switch (c.t) {
    case 'in':
      return at[c.a] === c.g;
    case 'notIn':
      return at[c.a] !== c.g;
    case 'same':
      return at[c.a] === at[c.b];
    case 'diff':
      return at[c.a] !== at[c.b];
    case 'if':
      return at[c.a] !== c.g || (at[c.b] === c.h) !== Boolean(c.neg);
    case 'count': {
      const groups = c.g === 'each' ? model.groups.map((_, g) => g) : [c.g];
      return groups.every((g) => compare(model.people.filter((_, p) => at[p] === g && attrOf(model, c.attr, p) === c.value).length, c.op, c.k));
    }
    default:
      throw new Error(`unknown grouping condition ${c.t}`);
  }
}

/* ------------------------------ the same condition as rules ------------------------------ */

/**
 * The "if … then …" rules a condition stands for. A literal is
 * { a, in } (selection: a is or is not chosen) or { a, g, in } (grouping: a is
 * or is not in group g). `from: null` is a rule with no "if": the literal
 * always holds. Count conditions are not rules: null.
 */
export function rulesOf(model, c) {
  const L = (a, isIn, g) => (g === undefined ? { a, in: isIn } : { a, g, in: isIn });
  if (model.kind === 'group') {
    const every = (fn) => model.groups.map((_, g) => fn(g));
    switch (c.t) {
      case 'in':
        return [{ from: null, to: L(c.a, true, c.g) }];
      case 'notIn':
        return [{ from: null, to: L(c.a, false, c.g) }];
      case 'same':
        return every((g) => ({ from: L(c.a, true, g), to: L(c.b, true, g) }));
      case 'diff':
        return every((g) => ({ from: L(c.a, true, g), to: L(c.b, false, g) }));
      case 'if':
        return [{ from: L(c.a, true, c.g), to: L(c.b, !c.neg, c.h) }];
      default:
        return null;
    }
  }
  switch (c.t) {
    case 'must':
      return [{ from: null, to: L(c.a, true) }];
    case 'not':
      return [{ from: null, to: L(c.a, false) }];
    case 'if':
      return [{ from: L(c.a, c.aIn ?? true), to: L(c.b, c.bIn ?? true) }];
    case 'apart':
      return [{ from: L(c.a, true), to: L(c.b, false) }];
    case 'together':
      return [
        { from: L(c.a, true), to: L(c.b, true) },
        { from: L(c.b, true), to: L(c.a, true) }
      ];
    case 'either':
      return [
        { from: L(c.a, true), to: L(c.b, false) },
        { from: L(c.a, false), to: L(c.b, true) }
      ];
    case 'oneOf':
      return [{ from: L(c.a, false), to: L(c.b, true) }];
    default:
      return null;
  }
}

/** The contrapositive: if A then B is the same rule as if not B then not A. */
export const contrapositive = (rule) => ({ from: { ...rule.to, in: !rule.to.in }, to: { ...rule.from, in: !rule.from.in } });

function litTrue(model, solution, lit) {
  if (model.kind === 'group') return (solution[lit.a] === lit.g) === lit.in;
  return solution.indexOf(lit.a) !== -1 === lit.in;
}

/** Condition c checked through its rules (counts by tallying person by person). */
export function holdsByRules(model, solution, c) {
  const rules = rulesOf(model, c);
  if (rules) return rules.every((r) => (r.from !== null && !litTrue(model, solution, r.from)) || litTrue(model, solution, r.to));
  const tally = (g) => {
    let n = 0;
    for (let p = 0; p < model.people.length; p++) {
      const inside = model.kind === 'group' ? solution[p] === g : solution.indexOf(p) !== -1;
      if (inside && model.attrs[c.attr][p] === c.value) n += 1;
    }
    return n;
  };
  if (model.kind === 'group') {
    const op = c.op;
    const groups = c.g === 'each' ? model.groups.map((_, g) => g) : [c.g];
    return groups.every((g) => (op === '>=' ? tally(g) >= c.k : op === '<=' ? tally(g) <= c.k : tally(g) === c.k));
  }
  const n = tally();
  return c.t === 'atLeast' ? n >= c.k : c.t === 'atMost' ? n <= c.k : n === c.k;
}

/** A rule's literal in words: "Arun is chosen", "Bala is not in Team Red". */
export function literalText(model, lit) {
  const name = model.people[lit.a];
  if (model.kind === 'group') return `${name} is ${lit.in ? '' : 'not '}in ${model.groups[lit.g].name}`;
  return `${name} is ${lit.in ? '' : 'not '}chosen`;
}

/** A rule in words, with its contrapositive when it has an "if". */
export function ruleText(model, rule) {
  if (rule.from === null) return `${cap(literalText(model, rule.to))}.`;
  return `If ${literalText(model, rule.from)}, ${literalText(model, rule.to)}.`;
}

/* ------------------------------ wording ------------------------------ */

/** The printed wording of a condition. `c.say` picks another standard phrasing. */
export function conditionText(model, c) {
  const P = (p) => model.people[p];
  if (model.kind === 'group') {
    const G = (g) => model.groups[g].name;
    const word = model.groupWord || 'group';
    switch (c.t) {
      case 'in':
        return `${P(c.a)} is in ${G(c.g)}.`;
      case 'notIn':
        return `${P(c.a)} is not in ${G(c.g)}.`;
      case 'same':
        return `${P(c.a)} and ${P(c.b)} are in the same ${word}.`;
      case 'diff':
        return c.say === 'refuse' ? `${P(c.a)} refuses to be in the same ${word} as ${P(c.b)}.` : `${P(c.a)} and ${P(c.b)} are in different ${word}s.`;
      case 'if':
        return `If ${P(c.a)} is in ${G(c.g)}, ${P(c.b)} is ${c.neg ? 'not ' : ''}in ${G(c.h)}.`;
      case 'count': {
        const amount = { '>=': 'at least', '<=': 'at most', '=': 'exactly' }[c.op];
        const what = `${amount} ${numberWord(c.k)} ${noun(model, c.value, c.k)}`;
        return c.g === 'each' ? `Each ${word} has ${what}.` : `${G(c.g)} has ${what}.`;
      }
      default:
        throw new Error(`unknown grouping condition ${c.t}`);
    }
  }
  const aIn = c.aIn ?? true;
  const bIn = c.bIn ?? true;
  switch (c.t) {
    case 'must':
      return `${P(c.a)} must be chosen.`;
    case 'not':
      return `${P(c.a)} cannot be chosen.`;
    case 'if':
      if (c.say === 'onlyIf' && aIn) return `${P(c.a)} can be chosen only if ${P(c.b)} is ${bIn ? '' : 'not '}chosen.`;
      if (c.say === 'without' && aIn && bIn) return `${P(c.a)} will not join without ${P(c.b)}.`;
      return `If ${P(c.a)} is ${aIn ? '' : 'not '}chosen, ${P(c.b)} ${bIn ? 'must also be chosen' : 'cannot be chosen'}.`;
    case 'apart':
      return c.say === 'refuse' ? `${P(c.a)} refuses to work with ${P(c.b)}.` : `${P(c.a)} and ${P(c.b)} cannot be chosen together.`;
    case 'together':
      return `${P(c.a)} and ${P(c.b)} must be chosen together or not at all.`;
    case 'either':
      return `Exactly one of ${P(c.a)} and ${P(c.b)} must be chosen.`;
    case 'oneOf':
      return c.say === 'unless' ? `${P(c.a)} must be chosen unless ${P(c.b)} is chosen.` : `At least one of ${P(c.a)} and ${P(c.b)} must be chosen.`;
    case 'atLeast':
      return `At least ${numberWord(c.k)} ${noun(model, c.value, c.k)} must be chosen.`;
    case 'atMost':
      return `At most ${numberWord(c.k)} ${noun(model, c.value, c.k)} can be chosen.`;
    case 'exactly':
      return `Exactly ${numberWord(c.k)} ${noun(model, c.value, c.k)} must be chosen.`;
    default:
      throw new Error(`unknown selection condition ${c.t}`);
  }
}

/** The conditions as a numbered list, one per line. */
export const conditionLines = (model, conditions = model.conditions) => conditions.map((c, i) => `${i + 1}. ${conditionText(model, c)}`).join('\n');

/* ------------------------------ finding every solution ------------------------------ */

const sizeOk = (size, k) => size === null || size === undefined || (typeof size === 'number' ? k === size : k >= size.min && k <= size.max);

/** Every team (selection) or arrangement (grouping) that keeps every condition, plus `extra` ones. */
export function solutions(model, extra = []) {
  const conditions = [...model.conditions, ...extra];
  const keeps = (s) => conditions.every((c) => holds(model, s, c));
  const n = model.people.length;
  const out = [];
  if (model.kind === 'group') {
    const room = model.groups.map((g) => (g.size === null || g.size === undefined ? n : g.size));
    const at = new Array(n);
    const fill = (p) => {
      if (p === n) {
        if (model.groups.every((g, i) => sizeOk(g.size, at.filter((x) => x === i).length)) && keeps(at)) out.push([...at]);
        return;
      }
      for (let g = 0; g < room.length; g++) {
        if (room[g] === 0) continue;
        room[g] -= 1;
        at[p] = g;
        fill(p + 1);
        room[g] += 1;
      }
    };
    fill(0);
    return out;
  }
  const sizes = [];
  for (let k = 0; k <= n; k++) if (sizeOk(model.size, k)) sizes.push(k);
  for (const k of sizes) {
    const team = [];
    const choose = (start) => {
      if (team.length === k) {
        if (keeps(team)) out.push([...team]);
        return;
      }
      for (let p = start; p <= n - (k - team.length); p++) {
        team.push(p);
        choose(p + 1);
        team.pop();
      }
    };
    choose(0);
  }
  return out;
}

/** The same solutions by running through every subset / every assignment, checked through the rules. */
export function solutionsByCounting(model, extra = []) {
  const conditions = [...model.conditions, ...extra];
  const n = model.people.length;
  const out = [];
  if (model.kind === 'group') {
    const G = model.groups.length;
    const total = G ** n;
    for (let code = 0; code < total; code++) {
      const at = [];
      let x = code;
      for (let p = 0; p < n; p++) {
        at.push(x % G);
        x = Math.floor(x / G);
      }
      const sizes = model.groups.map((_, g) => at.filter((v) => v === g).length);
      if (!model.groups.every((g, i) => sizeOk(g.size, sizes[i]))) continue;
      if (conditions.every((c) => holdsByRules(model, at, c))) out.push(at);
    }
    return out;
  }
  for (let mask = 0; mask < 1 << n; mask++) {
    const team = [];
    for (let p = 0; p < n; p++) if (mask & (1 << p)) team.push(p);
    if (!sizeOk(model.size, team.length)) continue;
    if (conditions.every((c) => holdsByRules(model, team, c))) out.push(team);
  }
  return out;
}

/** People in every solution and in none (selection). */
export function forcedPeople(model, sols) {
  const n = model.people.length;
  const always = [];
  const never = [];
  for (let p = 0; p < n; p++) {
    const count = sols.filter((s) => s.includes(p)).length;
    if (sols.length && count === sols.length) always.push(p);
    if (count === 0) never.push(p);
  }
  return { always, never };
}

/** The conditions a team or arrangement breaks (their indices). */
export const brokenBy = (model, solution, conditions = model.conditions) => conditions.map((c, i) => (holds(model, solution, c) ? -1 : i)).filter((i) => i >= 0);

/** The members of group g in an arrangement, as names. */
export const membersOf = (model, at, g) => model.people.filter((_, p) => at[p] === g);

/** "C(n, k)": the number of teams of k from n with no conditions at all. */
export function choose(n, k) {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return Math.round(r);
}
