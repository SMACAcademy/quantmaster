/**
 * Three-statement data sufficiency, as bank mains papers set it (SBI PO, IBPS PO,
 * RBI): a question, statements I, II and III, and options such as "Only I and II
 * together are sufficient", "Any two of the three are sufficient" or "Even all
 * three together are not sufficient".
 *
 * A problem is modelled as data the code can check:
 *   worlds       every case the question's set-up allows (seatings, orders, ages)
 *   statements   three tests, world => true when the statement holds in it
 *   ask          world => the asked value (a name, a floor, a number)
 * A set of statements is sufficient when the worlds it leaves all give one
 * answer. Statements are true facts, so every set leaves at least the true world.
 *
 * An option names the SMALLEST sets that answer the question (its "family"):
 * "Only I and II together" is the family [[I, II]], "Any two" is
 * [[I, II], [I, III], [II, III]], "Either I alone or II and III together" is
 * [[I], [II, III]], and "Even all three are not sufficient" is []. The keyed
 * option is the one whose family is exactly the problem's.
 *
 * There are two ways to find the family:
 *   minimalFamily    filters the worlds for each of the seven sets, singles then
 *                    pairs then all three, and keeps the sufficient sets with no
 *                    sufficient set inside them;
 *   familyByConflicts  never filters by set: it takes every pair of worlds with
 *                    different answers and records which statements hold in both.
 *                    A set is insufficient exactly when some such pair satisfies
 *                    all of it.
 */

export const ROMAN = ['I', 'II', 'III'];

/** The seven non-empty sets of statements, singles first, then pairs, then all three. */
export const SUBSETS = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];

const keyOf = (v) => (v !== null && typeof v === 'object' ? JSON.stringify(v) : v);
const maskOf = (subset) => subset.reduce((m, i) => m | (1 << i), 0);
const sortFamily = (family) =>
  family
    .map((s) => [...s].sort((a, b) => a - b))
    .sort((a, b) => a.length - b.length || a.join().localeCompare(b.join()));

/** Every ordering of a list. */
export function permutations(list) {
  if (list.length <= 1) return [list.slice()];
  return list.flatMap((x, i) => permutations([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [x, ...rest]));
}

/** Every combination of values: product({ a: [1, 2], b: [3] }) → [{ a: 1, b: 3 }, { a: 2, b: 3 }]. */
export function product(ranges) {
  let out = [{}];
  for (const [name, values] of Object.entries(ranges)) out = out.flatMap((w) => values.map((v) => ({ ...w, [name]: v })));
  return out;
}

/** Whole numbers lo..hi. */
export const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

/** The distinct answers left by a set of statements (indexes 0..2). */
export function answersLeft(problem, subset) {
  const left = problem.worlds.filter((w) => subset.every((i) => problem.statements[i](w)));
  const seen = new Map();
  for (const w of left) {
    const a = problem.ask(w);
    seen.set(keyOf(a), a);
  }
  return { worlds: left.length, answers: [...seen.values()] };
}

/** Does this set of statements answer the question? */
export function settles(problem, subset) {
  const { worlds, answers } = answersLeft(problem, subset);
  return worlds > 0 && answers.length === 1 && answers[0] !== null && answers[0] !== undefined;
}

/** Method 1: test singles, then pairs, then all three; keep the smallest sufficient sets. */
export function minimalFamily(problem) {
  const sufficient = SUBSETS.filter((s) => settles(problem, s));
  return sortFamily(sufficient.filter((s) => !sufficient.some((t) => t.length < s.length && t.every((i) => s.includes(i)))));
}

/** Method 2: pairs of worlds that disagree, and the statements true in both. */
export function familyByConflicts(problem) {
  const holds = problem.statements.map((test) => Uint8Array.from(problem.worlds, (w) => (test(w) ? 1 : 0)));
  return familyByConflictsFromTables(holds, problem.worlds.map((w) => keyOf(problem.ask(w))));
}

/** Method 2 on tables (as familyFromTables takes them). */
export function familyByConflictsFromTables(holds, answers) {
  // Which answers occur with each statement mask (up to two kept: one more says "several").
  const seen = Array.from({ length: 8 }, () => []);
  for (let w = 0; w < answers.length; w++) {
    const list = seen[holds[0][w] | (holds[1][w] << 1) | (holds[2][w] << 2)];
    if (list.length < 2 && !list.includes(answers[w])) list.push(answers[w]);
  }
  // Two worlds disagree when their answers differ; the statements true in both are x & y.
  const conflictMasks = new Set();
  for (let x = 0; x < 8; x++)
    for (let y = x; y < 8; y++) {
      const a = seen[x];
      const b = seen[y];
      if (!a.length || !b.length) continue;
      const differ = x === y ? a.length > 1 : a.length > 1 || b.length > 1 || a[0] !== b[0];
      if (differ) conflictMasks.add(x & y);
    }
  const present = seen.map((list, mask) => (list.length ? mask : -1)).filter((m) => m >= 0);
  const insufficient = (mask) => [...conflictMasks].some((c) => (c & mask) === mask);
  const nonEmpty = (mask) => present.some((h) => (h & mask) === mask);
  const sufficient = SUBSETS.filter((s) => nonEmpty(maskOf(s)) && !insufficient(maskOf(s)));
  return sortFamily(sufficient.filter((s) => !sufficient.some((t) => t.length < s.length && t.every((i) => s.includes(i)))));
}

/** The family by both methods; throws if they disagree or a statement is false in every world. */
export function checkedFamily(problem) {
  if (!problem.statements.every((_, i) => answersLeft(problem, [i]).worlds > 0)) throw new Error('a statement rules out every world');
  if (answersLeft(problem, [0, 1, 2]).worlds === 0) throw new Error('the three statements contradict each other');
  const a = minimalFamily(problem);
  const b = familyByConflicts(problem);
  if (keyOf(a) !== keyOf(b)) throw new Error(`the two methods disagree: ${keyOf(a)} vs ${keyOf(b)}`);
  return a;
}

export const sameFamily = (a, b) => keyOf(sortFamily(a)) === keyOf(sortFamily(b));

/* ------------------------------ option texts ------------------------------ */

const names = (set) => set.map((i) => ROMAN[i]);
const andList = (list) => (list.length === 1 ? list[0] : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);
const together = (set) => (set.length === 1 ? `${ROMAN[set[0]]} alone` : `${andList(names(set))} together`);

/** The bank-style option text for a family of smallest sufficient sets. */
export function familyText(family) {
  const f = sortFamily(family);
  if (!f.length) return 'Even all three statements together are not sufficient';
  if (sameFamily(f, [[0, 1], [0, 2], [1, 2]])) return 'Any two of the three statements together are sufficient';
  if (sameFamily(f, [[0], [1], [2]])) return 'Any one of the three statements alone is sufficient';
  if (sameFamily(f, [[0, 1, 2]])) return 'All three, I, II and III, are needed together';
  if (f.length === 1) return `Only ${together(f[0])} ${f[0].length === 1 ? 'is' : 'are'} sufficient`;
  const last = f[f.length - 1];
  return `Either ${f.map(together).join(' or ')} ${last.length === 1 ? 'is' : 'are'} sufficient`;
}

const ROMAN_INDEX = { I: 0, II: 1, III: 2 };

/**
 * Reads an option text back into its family, without using familyText: the
 * whole-phrase forms first, then each "or" part's Roman numerals. Null when the
 * text is not one of these forms.
 */
export function parseFamily(text) {
  const t = text.trim().replace(/\.$/, '');
  if (/^Even all three\b.*\bnot sufficient$/.test(t)) return [];
  if (/^Any two of the three\b.*\bsufficient$/.test(t)) return [[0, 1], [0, 2], [1, 2]];
  if (/^Any one of the three\b.*\bsufficient$/.test(t)) return [[0], [1], [2]];
  if (/^All three, I, II and III, are needed together$/.test(t)) return [[0, 1, 2]];
  const m = /^(?:Only|Either) (.+) (?:is|are) sufficient$/.exec(t);
  if (!m) return null;
  const parts = m[1].split(' or ');
  if (t.startsWith('Only') !== (parts.length === 1)) return null;
  const family = parts.map((part) => {
    const nums = part.match(/\b(?:III|II|I)\b/g) || [];
    const alone = /\balone$/.test(part);
    if (alone ? nums.length !== 1 : nums.length < 2 || !/\btogether$/.test(part)) return null;
    return nums.map((n) => ROMAN_INDEX[n]);
  });
  return family.some((s) => !s) ? null : sortFamily(family);
}

/** Option sets printed in fixed order, as bank papers print them. */
export const OPTION_SETS = {
  // "Which two?": the pairs, all three, or not even all three.
  pairs: [[[0, 1]], [[1, 2]], [[0, 2]], [[0, 1, 2]], []],
  // The mixed set: one pair, any two, all three, "I alone or II and III", not even all three.
  mixed: [[[0, 1]], [[0, 1], [0, 2], [1, 2]], [[0, 1, 2]], [[0], [1, 2]], []],
  // Singles first.
  singles: [[[0]], [[1]], [[2]], [[0, 1], [0, 2], [1, 2]], []]
};

export const optionTexts = (set) => OPTION_SETS[set].map(familyText);

/** The option (of [{ id, text }]) whose family is the problem's, or null. */
export function keyedOptionId(options, family) {
  const hits = options.filter((o) => {
    const f = parseFamily(o.text);
    return f && sameFamily(f, family);
  });
  return hits.length === 1 ? hits[0].id : null;
}

/** A one-line verdict for each of the seven sets, for explanations: "I + II: sufficient". */
export function subsetLines(problem, show = (a) => String(a)) {
  return SUBSETS.map((s) => {
    const { answers } = answersLeft(problem, s);
    const label = names(s).join(' + ');
    return answers.length === 1 ? `${label}: sufficient (${show(answers[0])})` : `${label}: not sufficient (${answers.map(show).join(', ')} possible)`;
  });
}

/**
 * Method 1 on precomputed tables, for generators that try many deals over one
 * set of worlds: `holds[i][w]` is 1 when statement i holds in world w, and
 * `answers[w]` is the asked value as a number or string.
 */
export function familyFromTables(holds, answers) {
  // Group the answers by which statements hold (a 3-bit mask); a set S is
  // sufficient when the masks containing S hold exactly one answer between them.
  const byMask = Array.from({ length: 8 }, () => new Set());
  for (let w = 0; w < answers.length; w++) byMask[holds[0][w] | (holds[1][w] << 1) | (holds[2][w] << 2)].add(answers[w]);
  const sufficient = SUBSETS.filter((s) => {
    const m = maskOf(s);
    const seen = new Set();
    for (let mask = 0; mask < 8; mask++) if ((mask & m) === m) for (const a of byMask[mask]) seen.add(a);
    return seen.size === 1;
  });
  return sortFamily(sufficient.filter((s) => !sufficient.some((t) => t.length < s.length && t.every((i) => s.includes(i)))));
}

/** The distinct answers each of the seven sets leaves (aligned with SUBSETS), from tables. */
export function answersBySubset(holds, answers) {
  const byMask = Array.from({ length: 8 }, () => new Set());
  for (let w = 0; w < answers.length; w++) byMask[holds[0][w] | (holds[1][w] << 1) | (holds[2][w] << 2)].add(answers[w]);
  return SUBSETS.map((s) => {
    const m = maskOf(s);
    const seen = new Set();
    for (let mask = 0; mask < 8; mask++) if ((mask & m) === m) for (const a of byMask[mask]) seen.add(a);
    return [...seen].sort((x, y) => (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))));
  });
}
