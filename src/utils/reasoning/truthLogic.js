/**
 * Truth-tellers, liars and logical connectives (CAT LR, CSAT, campus and
 * eLitmus logic), modelled as propositional logic so that every answer is
 * computed, never assumed.
 *
 * 1. Formulas. A formula is a small tree:
 *      { op: 'var', name } · { op: 'const', value } · { op: 'not', a } ·
 *      { op: 'and' | 'or' | 'xor' | 'imp' | 'iff', a, b }
 *    evaluate() reads one, worldsOf() lists every assignment of its variables,
 *    and entailment and equivalence are decided by truth tables.
 *
 * 2. Connective statements, built from atoms ({ id, yes, no, ... }: "it rains",
 *    "it does not rain") through fixed English templates, so the words say
 *    exactly what the formula says:
 *      fact a            "It rains."                         a
 *      if a b            "If it rains, the match is cancelled."  a → b
 *      onlyIf a b        "A only if B."                      a → b
 *      unless a b        "A unless B."                       ¬b → a   (unless = if not)
 *      either a b        "Either A or B."                    a ∨ b, or a ⊕ b (two readings)
 *      neither a b       "Neither Arun nor Bina passed."     ¬a ∧ ¬b  (atoms share a verb)
 *      both a b          "A, and B."                         a ∧ b
 *      all a b           "All members are graduates."        a → b    (about one person)
 *      no a b            "No members are smokers."           a → ¬b
 *      open a            "Ravi may or may not be a member."  neither a nor ¬a follows
 *    a and b are literals { atom, neg }. "Either … or" is read both ways (at
 *    least one, exactly one): an answer counts only when every reading agrees
 *    (verdict() returns 'yes', 'no' or 'depends').
 *
 * 3. Truth-teller puzzles. People are truth-tellers (every statement true),
 *    liars (every statement false) or alternators (statements alternate, true
 *    first or false first). A puzzle is
 *      { people: [names], types: ['truth', 'liar', 'alt'?], deed?: { did, didNot },
 *        rules?: [claim], statements: [{ speaker, claims: [claim, ...] }] }
 *    and a world is { types: [type per person], culprit: index | null }.
 *    `rules` are facts the puzzle states (exactly one is lying, exactly one of
 *    each type). Claims are
 *      is / isNot { who, type } · same / diff { a, b } ·
 *      count { type, op: 'eq' | 'ge' | 'le', k } · did / didNot { who } ·
 *      oneOf { a, b } (one of the two did it) · and { parts } · if { a, b }
 *    Worlds are found two independent ways, held to each other by the tests:
 *      consistentWorlds    reads every claim directly in each world;
 *      worldsByFormula     compiles the puzzle to one propositional formula
 *                          (T_i, L_i, A_i, S_i, C_j variables) and runs its
 *                          truth table.
 *    A puzzle is fit to ask only when exactly one world is consistent.
 */

/* ------------------------------ formulas ------------------------------ */

export const V = (name) => ({ op: 'var', name });
export const NOT = (a) => ({ op: 'not', a });
export const AND = (a, b) => ({ op: 'and', a, b });
export const OR = (a, b) => ({ op: 'or', a, b });
export const XOR = (a, b) => ({ op: 'xor', a, b });
export const IMP = (a, b) => ({ op: 'imp', a, b });
export const IFF = (a, b) => ({ op: 'iff', a, b });
export const CONST = (value) => ({ op: 'const', value });
export const ALL = (list) => (list.length ? list.reduce((x, y) => AND(x, y)) : CONST(true));
export const ANY = (list) => (list.length ? list.reduce((x, y) => OR(x, y)) : CONST(false));

export function evaluate(f, world) {
  switch (f.op) {
    case 'var':
      if (!(f.name in world)) throw new Error(`no value for ${f.name}`);
      return Boolean(world[f.name]);
    case 'const':
      return f.value;
    case 'not':
      return !evaluate(f.a, world);
    case 'and':
      return evaluate(f.a, world) && evaluate(f.b, world);
    case 'or':
      return evaluate(f.a, world) || evaluate(f.b, world);
    case 'xor':
      return evaluate(f.a, world) !== evaluate(f.b, world);
    case 'imp':
      return !evaluate(f.a, world) || evaluate(f.b, world);
    case 'iff':
      return evaluate(f.a, world) === evaluate(f.b, world);
    default:
      throw new Error(`unknown op ${f.op}`);
  }
}

export function variablesOf(f, out = new Set()) {
  if (f.op === 'var') out.add(f.name);
  if (f.a) variablesOf(f.a, out);
  if (f.b) variablesOf(f.b, out);
  return out;
}

/** Every assignment of true/false to the names, as objects. */
export function worldsOf(names) {
  const list = [...names].sort();
  const out = [];
  for (let mask = 0; mask < 1 << list.length; mask++) out.push(Object.fromEntries(list.map((n, i) => [n, Boolean(mask & (1 << i))])));
  return out;
}

const varsOfAll = (formulas) => {
  const s = new Set();
  for (const f of formulas) variablesOf(f, s);
  return s;
};

/** Do the premises (all true) force the conclusion, row by row of the truth table? */
export function entailsFormula(premises, conclusion) {
  return worldsOf(varsOfAll([...premises, conclusion])).every((w) => !premises.every((p) => evaluate(p, w)) || evaluate(conclusion, w));
}
export function equivalentFormula(f, g) {
  return worldsOf(varsOfAll([f, g])).every((w) => evaluate(f, w) === evaluate(g, w));
}
export function satisfiable(formulas) {
  return worldsOf(varsOfAll(formulas)).some((w) => formulas.every((p) => evaluate(p, w)));
}

/* ------------------------------ connective statements ------------------------------ */

const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
export const lit = (atom, neg = false) => ({ atom, neg });
const litVar = (l) => (l.neg ? NOT(V(l.atom)) : V(l.atom));

/** The clause of a literal: atom.yes or atom.no. */
export function litText(atoms, l) {
  const a = atoms[l.atom];
  if (!a) throw new Error(`no atom ${l.atom}`);
  return l.neg ? a.no : a.yes;
}

/** Every reading of a statement, as formulas (two for "either … or", one otherwise). */
export function readings(s) {
  const a = s.a && litVar(s.a);
  const b = s.b && litVar(s.b);
  switch (s.form) {
    case 'fact':
      return [a];
    case 'if':
    case 'onlyIf':
    case 'all':
      return [IMP(a, b)];
    case 'no':
      return [IMP(a, NOT(b))];
    case 'unless':
      return [IMP(NOT(b), a)];
    case 'either':
      return [OR(a, b), XOR(a, b)];
    case 'neither':
      return [AND(NOT(a), NOT(b))];
    case 'both':
      return [AND(a, b)];
    default:
      throw new Error(`no formula for form ${s.form}`);
  }
}

/** The English for a statement, from its template. */
export function statementText(atoms, s) {
  const A = s.a && litText(atoms, s.a);
  const B = s.b && litText(atoms, s.b);
  switch (s.form) {
    case 'fact':
      return `${cap(A)}.`;
    case 'if':
      return `If ${A}, ${B}.`;
    case 'onlyIf':
      return `${cap(A)} only if ${B}.`;
    case 'unless':
      return `${cap(A)} unless ${B}.`;
    case 'either':
      return `Either ${A} or ${B}.`;
    case 'both':
      return `${cap(A)}, and ${B}.`;
    case 'neither': {
      const x = atoms[s.a.atom];
      const y = atoms[s.b.atom];
      if (s.a.neg || s.b.neg || !x.verb || x.verb !== y.verb) throw new Error('neither needs two positive atoms that share a verb');
      return `Neither ${x.subject} nor ${y.subject} ${x.verb}.`;
    }
    case 'all':
    case 'no': {
      const x = atoms[s.a.atom];
      const y = atoms[s.b.atom];
      if (s.a.neg || s.b.neg || !x.group || !y.group) throw new Error(`${s.form} needs two positive atoms with groups`);
      return `${s.form === 'all' ? 'All' : 'No'} ${x.group} are ${y.group}.`;
    }
    case 'open':
      return `${cap(atoms[s.a.atom].maybe)}.`;
    default:
      throw new Error(`no text for form ${s.form}`);
  }
}

/** Cartesian product of every statement's readings. */
function readingCombos(statements) {
  let combos = [[]];
  for (const s of statements) combos = combos.flatMap((c) => readings(s).map((f) => [...c, f]));
  return combos;
}

/** 'yes' when every reading gives true, 'no' when every reading gives false, else 'depends'. */
const agree = (results) => (results.every(Boolean) ? 'yes' : results.some(Boolean) ? 'depends' : 'no');

/**
 * Does the conclusion follow from the premises? An `open` conclusion ("may or
 * may not") follows when neither the atom nor its negation does.
 */
export function follows(premises, conclusion) {
  const results = [];
  for (const ps of readingCombos(premises)) {
    if (conclusion.form === 'open') {
      const v = V(conclusion.a.atom);
      results.push(!entailsFormula(ps, v) && !entailsFormula(ps, NOT(v)));
    } else {
      for (const c of readings(conclusion)) results.push(entailsFormula(ps, c));
    }
  }
  return agree(results);
}

/** Do the two statements say the same thing (true in exactly the same rows)? */
export function sameMeaning(s, t) {
  const results = [];
  for (const f of readings(s)) for (const g of readings(t)) results.push(equivalentFormula(f, g));
  return agree(results);
}

/** Can all the statements be true together? */
export function consistent(statements) {
  return agree(readingCombos(statements).map((fs) => satisfiable(fs)));
}

/**
 * The classic "main statement and four statements A–D" pair: does the first
 * statement, with the main one, make the second certain (and is the first
 * possible at all)? `x` and `y` are literals.
 */
export function pairFollows(main, x, y) {
  return agree(readings(main).map((m) => satisfiable([m, litVar(x)]) && entailsFormula([m, litVar(x)], litVar(y)) && !entailsFormula([m], litVar(y))));
}

/** The four relatives of "if a then b". */
export function relatives(a, b) {
  const negate = (l) => ({ ...l, neg: !l.neg });
  return {
    statement: { form: 'if', a, b },
    converse: { form: 'if', a: b, b: a },
    inverse: { form: 'if', a: negate(a), b: negate(b) },
    contrapositive: { form: 'if', a: negate(b), b: negate(a) }
  };
}

/**
 * A row of the truth table where the premises hold and the conclusion fails,
 * preferring a row that does so under every reading (so an "either … or" is
 * never explained by the doubtful both-true row), or null.
 */
export function counterexample(premises, conclusion) {
  const combos = readingCombos(premises);
  const names = varsOfAll([...combos.flat(), ...readings(conclusion)]);
  const failsIn = (row, ps) => ps.every((p) => evaluate(p, row)) && readings(conclusion).some((c) => !evaluate(c, row));
  const rows = worldsOf(names);
  return rows.find((row) => combos.every((ps) => failsIn(row, ps))) || rows.find((row) => combos.some((ps) => failsIn(row, ps))) || null;
}

/** A row in words: "it rains and the match is not cancelled". */
export function rowText(atoms, row) {
  const parts = Object.keys(row)
    .sort((x, y) => Object.keys(atoms).indexOf(x) - Object.keys(atoms).indexOf(y))
    .map((id) => (row[id] ? atoms[id].yes : atoms[id].no));
  return parts.length <= 1 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

/* ------------------------------ truth-teller puzzles ------------------------------ */

export const TYPE_WORDS = {
  truth: { one: 'a truth-teller', many: 'truth-tellers', plain: 'truth-teller' },
  liar: { one: 'a liar', many: 'liars', plain: 'liar' },
  alt: { one: 'an alternator', many: 'alternators', plain: 'alternator' }
};
const NUMBER = ['none', 'one', 'two', 'three', 'four', 'five', 'six'];

/** Is a claim true in a world? */
export function claimHolds(c, world) {
  const { types, culprit } = world;
  switch (c.t) {
    case 'is':
      return types[c.who] === c.type;
    case 'isNot':
      return types[c.who] !== c.type;
    case 'same':
      return types[c.a] === types[c.b];
    case 'diff':
      return types[c.a] !== types[c.b];
    case 'count': {
      const n = types.filter((t) => t === c.type).length;
      return c.op === 'eq' ? n === c.k : c.op === 'ge' ? n >= c.k : n <= c.k;
    }
    case 'did':
      return culprit === c.who;
    case 'didNot':
      return culprit !== c.who;
    case 'oneOf':
      return culprit === c.a || culprit === c.b;
    case 'and':
      return c.parts.every((p) => claimHolds(p, world));
    case 'if':
      return !claimHolds(c.a, world) || claimHolds(c.b, world);
    default:
      throw new Error(`unknown claim ${c.t}`);
  }
}

/** Can a speaker of this type make these claims (true/false values in order)? */
export function fitsType(type, values) {
  if (type === 'truth') return values.every(Boolean);
  if (type === 'liar') return values.every((v) => !v);
  if (type === 'alt') return values.every((v, i) => i === 0 || v !== values[i - 1]);
  throw new Error(`unknown type ${type}`);
}

/** Every world the puzzle allows to be considered (consistent or not). */
export function allWorlds(puzzle) {
  const n = puzzle.people.length;
  let typeLists = [[]];
  for (let i = 0; i < n; i++) typeLists = typeLists.flatMap((l) => puzzle.types.map((t) => [...l, t]));
  const culprits = puzzle.deed ? puzzle.people.map((_, i) => i) : [null];
  return typeLists.flatMap((types) => culprits.map((culprit) => ({ types, culprit })));
}

/** Each statement checked in a world: its truth values and whether its speaker could say it. */
export function checkWorld(puzzle, world) {
  const statements = puzzle.statements.map((s) => {
    const values = s.claims.map((c) => claimHolds(c, world));
    return { speaker: s.speaker, values, ok: fitsType(world.types[s.speaker], values) };
  });
  const rules = (puzzle.rules || []).map((r) => claimHolds(r, world));
  return { statements, rules, ok: statements.every((s) => s.ok) && rules.every(Boolean) };
}

export const consistentWorlds = (puzzle) => allWorlds(puzzle).filter((w) => checkWorld(puzzle, w).ok);

/* The second solver: the whole puzzle as one formula over boolean variables. */

const typeVar = (i, type) => V(`${{ truth: 'T', liar: 'L', alt: 'A' }[type]}${i}`);
const culpritVar = (j) => V(`C${j}`);
const exactlyOne = (vars) => ALL([ANY(vars), ...vars.flatMap((x, i) => vars.slice(i + 1).map((y) => NOT(AND(x, y))))]);

/** Exactly k of the formulas are true, built by cases (no arithmetic). */
function countIs(fs, k) {
  if (k < 0) return CONST(false);
  if (fs.length === 0) return CONST(k === 0);
  const [head, ...rest] = fs;
  return OR(AND(head, countIs(rest, k - 1)), AND(NOT(head), countIs(rest, k)));
}

function claimFormula(c, n) {
  switch (c.t) {
    case 'is':
      return typeVar(c.who, c.type);
    case 'isNot':
      return NOT(typeVar(c.who, c.type));
    case 'same':
    case 'diff': {
      const same = ANY(['truth', 'liar', 'alt'].map((t) => AND(typeVar(c.a, t), typeVar(c.b, t))));
      return c.t === 'same' ? same : NOT(same);
    }
    case 'count': {
      const fs = Array.from({ length: n }, (_, i) => typeVar(i, c.type));
      const ks = Array.from({ length: n + 1 }, (_, k) => k).filter((k) => (c.op === 'eq' ? k === c.k : c.op === 'ge' ? k >= c.k : k <= c.k));
      return ANY(ks.map((k) => countIs(fs, k)));
    }
    case 'did':
      return culpritVar(c.who);
    case 'didNot':
      return NOT(culpritVar(c.who));
    case 'oneOf':
      return OR(culpritVar(c.a), culpritVar(c.b));
    case 'and':
      return ALL(c.parts.map((p) => claimFormula(p, n)));
    case 'if':
      return IMP(claimFormula(c.a, n), claimFormula(c.b, n));
    default:
      throw new Error(`unknown claim ${c.t}`);
  }
}

/** The puzzle as one formula: each person has one allowed type, each speaker's claims match it, the rules hold. */
export function puzzleFormula(puzzle) {
  const n = puzzle.people.length;
  const parts = [];
  for (let i = 0; i < n; i++) {
    parts.push(exactlyOne(['truth', 'liar', 'alt'].map((t) => typeVar(i, t))));
    for (const t of ['truth', 'liar', 'alt']) if (!puzzle.types.includes(t)) parts.push(NOT(typeVar(i, t)));
  }
  if (puzzle.deed) parts.push(exactlyOne(puzzle.people.map((_, j) => culpritVar(j))));
  for (const s of puzzle.statements) {
    const fs = s.claims.map((c) => claimFormula(c, n));
    const i = s.speaker;
    parts.push(IMP(typeVar(i, 'truth'), ALL(fs)));
    parts.push(IMP(typeVar(i, 'liar'), ALL(fs.map(NOT))));
    // An alternator: S_i says whether the first statement is true; the rest alternate.
    parts.push(IMP(typeVar(i, 'alt'), ALL(fs.map((f, k) => IFF(f, k % 2 === 0 ? V(`S${i}`) : NOT(V(`S${i}`)))))));
  }
  for (const r of puzzle.rules || []) parts.push(claimFormula(r, n));
  return ALL(parts);
}

/**
 * Three-valued reading of a formula under a partial assignment: true, false,
 * or undefined while it still depends on unassigned variables.
 */
export function evaluatePartial(f, partial) {
  switch (f.op) {
    case 'var':
      return partial[f.name];
    case 'const':
      return f.value;
    case 'not': {
      const a = evaluatePartial(f.a, partial);
      return a === undefined ? undefined : !a;
    }
    case 'and': {
      const a = evaluatePartial(f.a, partial);
      if (a === false) return false;
      const b = evaluatePartial(f.b, partial);
      if (b === false) return false;
      return a === true && b === true ? true : undefined;
    }
    case 'or':
    case 'imp': {
      const a0 = evaluatePartial(f.a, partial);
      const a = f.op === 'imp' ? (a0 === undefined ? undefined : !a0) : a0;
      if (a === true) return true;
      const b = evaluatePartial(f.b, partial);
      if (b === true) return true;
      return a === false && b === false ? false : undefined;
    }
    case 'xor':
    case 'iff': {
      const a = evaluatePartial(f.a, partial);
      const b = evaluatePartial(f.b, partial);
      if (a === undefined || b === undefined) return undefined;
      return f.op === 'xor' ? a !== b : a === b;
    }
    default:
      throw new Error(`unknown op ${f.op}`);
  }
}

/**
 * Every full assignment of `order` that makes f true: the truth table, walked
 * as a tree and cut wherever the formula is already false.
 */
export function models(f, order) {
  const out = [];
  const partial = {};
  const walk = (k) => {
    const v = evaluatePartial(f, partial);
    if (v === false) return;
    if (k === order.length) {
      if (v === true) out.push({ ...partial });
      return;
    }
    for (const value of [true, false]) {
      partial[order[k]] = value;
      walk(k + 1);
    }
    delete partial[order[k]];
  };
  walk(0);
  return out;
}

/** The worlds that satisfy puzzleFormula, read back from its truth table (S variables summed out). */
export function worldsByFormula(puzzle) {
  const f = puzzleFormula(puzzle);
  const names = variablesOf(f);
  const order = [
    ...puzzle.people.flatMap((_, i) => ['T', 'L', 'A'].map((x) => `${x}${i}`)),
    ...puzzle.people.map((_, j) => `C${j}`),
    ...puzzle.people.map((_, i) => `S${i}`)
  ].filter((name) => names.has(name));
  const seen = new Map();
  for (const row of models(f, order)) {
    const types = puzzle.people.map((_, i) => ['truth', 'liar', 'alt'].find((t) => row[`${{ truth: 'T', liar: 'L', alt: 'A' }[t]}${i}`]));
    const culprit = puzzle.deed ? puzzle.people.findIndex((_, j) => row[`C${j}`]) : null;
    const world = { types, culprit };
    seen.set(worldKey(world), world);
  }
  return [...seen.values()];
}

export const worldKey = (w) => `${w.types.join(',')}|${w.culprit}`;

/** The single consistent world, or null when there are none or several. */
export function uniqueWorld(puzzle) {
  const ws = consistentWorlds(puzzle);
  return ws.length === 1 ? ws[0] : null;
}

/* Wording of claims, from the speaker's point of view. */

const nameOf = (puzzle, who, speaker) => (who === speaker ? 'I' : puzzle.people[who]);
const decap = (text) => (/^(Exactly|At|Either|None|All)\b/.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text);

export function claimText(puzzle, c, speaker = -1) {
  const N = (who) => nameOf(puzzle, who, speaker);
  const deed = puzzle.deed;
  switch (c.t) {
    case 'is':
    case 'isNot':
      return `${N(c.who)} ${c.who === speaker ? 'am' : 'is'}${c.t === 'isNot' ? ' not' : ''} ${TYPE_WORDS[c.type].one}`;
    case 'same':
    case 'diff': {
      const [x, y] = c.b === speaker ? [c.b, c.a] : [c.a, c.b];
      const pair = x === speaker ? `${N(y)} and I` : `${N(x)} and ${N(y)}`;
      return `${pair} are of ${c.t === 'same' ? 'the same type' : 'different types'}`;
    }
    case 'count': {
      const who = speaker >= 0 ? 'us' : 'them';
      const words = c.k === 1 ? TYPE_WORDS[c.type].one : TYPE_WORDS[c.type].many;
      const verb = c.k === 1 ? 'is' : 'are';
      if (c.op === 'eq' && c.k === 0) return `None of ${who} is ${TYPE_WORDS[c.type].one}`;
      if (c.op === 'eq' && c.k === puzzle.people.length) return `All of ${who} are ${TYPE_WORDS[c.type].many}`;
      const lead = c.op === 'eq' ? 'Exactly' : c.op === 'ge' ? 'At least' : 'At most';
      return `${lead} ${NUMBER[c.k]} of ${who} ${verb} ${words}`;
    }
    case 'did':
      return `${N(c.who)} ${deed.did}`;
    case 'didNot':
      return `${N(c.who)} ${deed.didNot}`;
    case 'oneOf': {
      const [x, y] = c.b === speaker ? [c.b, c.a] : [c.a, c.b];
      return x === speaker ? `Either ${N(y)} or I ${deed.did}` : `Either ${N(x)} or ${N(y)} ${deed.did}`;
    }
    case 'and':
      return c.parts.map((p, i) => (i ? decap(claimText(puzzle, p, speaker)) : claimText(puzzle, p, speaker))).join(', and ');
    case 'if':
      return `If ${decap(claimText(puzzle, c.a, speaker))}, ${decap(claimText(puzzle, c.b, speaker))}`;
    default:
      throw new Error(`unknown claim ${c.t}`);
  }
}

/** `Asha: "Bala is a liar."` (several claims are printed as separate sentences). */
export function statementLine(puzzle, s) {
  return `${puzzle.people[s.speaker]}: "${s.claims.map((c) => `${claimText(puzzle, c, s.speaker)}.`).join(' ')}"`;
}

/** A puzzle rule as a sentence: "Exactly one of them is a liar." */
export const ruleText = (puzzle, r) => `${claimText(puzzle, r)}.`;

/** "Asha and Chitra", "Bala only", "All three", "None of them" (people of a type in a world). */
export function groupText(puzzle, indices) {
  const names = indices.map((i) => puzzle.people[i]);
  const n = puzzle.people.length;
  if (names.length === 0) return n === 2 ? 'Neither of them' : 'None of them';
  if (names.length === n) return n === 2 ? 'Both of them' : `All ${NUMBER[n]}`;
  if (names.length === 1) return `${names[0]} only`;
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

export const ofType = (world, type) => world.types.map((t, i) => (t === type ? i : -1)).filter((i) => i >= 0);

/** Why a world fails: the first speaker who could not have said their words, or the first broken rule. */
export function whyNot(puzzle, world) {
  const check = checkWorld(puzzle, world);
  const k = check.statements.findIndex((s) => !s.ok);
  if (k >= 0) {
    const s = puzzle.statements[k];
    const st = check.statements[k];
    const name = puzzle.people[s.speaker];
    const type = world.types[s.speaker];
    const said = s.claims.length === 1 ? `"${claimText(puzzle, s.claims[0], s.speaker)}" would be ${st.values[0] ? 'true' : 'false'}` : `${name}'s statements would be ${st.values.map((v) => (v ? 'true' : 'false')).join(' then ')}`;
    return `${said}, but ${name} would be ${TYPE_WORDS[type].one}.`;
  }
  const r = check.rules.findIndex((v) => !v);
  if (r >= 0) return `the puzzle says "${ruleText(puzzle, puzzle.rules[r])}", which would not hold.`;
  return null;
}
