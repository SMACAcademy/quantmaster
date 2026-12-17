/**
 * New-pattern coding, as bank prelims and mains have set it since 2020:
 *
 * 1. Sentence codes: "ka po zi" means "sun is hot". A word's code is found by
 *    comparing sentences; solveSentences (coding.js) tries every way of giving the
 *    words codes, and `possibleCodes` collects what a word can be. A code is
 *    "determined" only when every assignment gives the word the same code.
 *
 * 2. Conditional coding: letters map to digits or symbols by a table, then a
 *    condition on the first and last letters may change the code ("if the first
 *    letter is a vowel and the last a consonant, their codes are interchanged").
 *    The four conditions below look at whether the first and last letters are
 *    vowels, so at most one of them ever applies.
 *
 * 3. Word rules: each word is coded by a rule on its letters, e.g. the letter after
 *    its first letter, then its number of letters, then the letter before its last
 *    letter ("plan" → "q4m"). `rulesFitting` tries every rule in a family against
 *    the coded examples (sentences whose codes are jumbled), and `wordRuleCodes`
 *    gives what the asked word can be coded as under every rule that fits.
 */

import { solveSentences } from './coding.js';

/* ------------------------------ sentence codes ------------------------------ */

/** Every code `word` takes in some assignment that fits the sentences (sorted). */
export function possibleCodes(sentences, word) {
  return [...new Set(solveSentences(sentences).map((m) => m.get(word)))].sort();
}

/** Every word `code` stands for in some assignment that fits the sentences (sorted). */
export function possibleWords(sentences, code) {
  return [...new Set(solveSentences(sentences).map((m) => [...m.entries()].find(([, c]) => c === code)?.[0]))].sort();
}

/**
 * A second way, without trying assignments: a word's code must be in every sentence
 * that has the word and in no sentence without it; then codes pinned to other words
 * are removed, repeatedly. Works for the sentence sets these questions use.
 */
export function codesByElimination(sentences, word) {
  const words = [...new Set(sentences.flatMap((s) => s.words))];
  const pools = new Map(
    words.map((w) => {
      const withWord = sentences.filter((s) => s.words.includes(w));
      const without = sentences.filter((s) => !s.words.includes(w));
      const pool = withWord[0].codes.filter((c) => withWord.every((s) => s.codes.includes(c)) && !without.some((s) => s.codes.includes(c)));
      return [w, pool];
    })
  );
  let changed = true;
  while (changed) {
    changed = false;
    for (const [w, pool] of pools) {
      if (pool.length !== 1) continue;
      for (const [v, other] of pools) {
        if (v === w || !other.includes(pool[0])) continue;
        pools.set(v, other.filter((c) => c !== pool[0]));
        changed = true;
      }
    }
    // A sentence whose other words are all settled gives the last code to the last word.
    for (const s of sentences) {
      const open = s.words.filter((w) => pools.get(w).length !== 1);
      if (open.length !== 1) continue;
      const taken = s.words.filter((w) => w !== open[0]).map((w) => pools.get(w)[0]);
      const left = s.codes.filter((c) => !taken.includes(c));
      if (left.length === 1 && pools.get(open[0]).length !== 1) {
        pools.set(open[0], left);
        changed = true;
      }
    }
  }
  return [...pools.get(word)].sort();
}

/* ------------------------------ conditional coding ------------------------------ */

export const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);
export const isVowel = (ch) => VOWELS.has(ch);

/**
 * The conditions, by the kinds of the first and last letters. Each has an action:
 *   swap          the codes of the first and last letters are interchanged
 *   both <sym>    the first and last letters are both coded as sym
 *   ends [a, b]   the first letter is coded as a and the last as b
 *   lastAsFirst   the last letter is coded as the code of the first
 */
export const CONDITION_KINDS = {
  vc: { first: 'vowel', last: 'consonant', text: 'the first letter is a vowel and the last letter is a consonant' },
  cv: { first: 'consonant', last: 'vowel', text: 'the first letter is a consonant and the last letter is a vowel' },
  vv: { first: 'vowel', last: 'vowel', text: 'both the first and the last letters are vowels' },
  cc: { first: 'consonant', last: 'consonant', text: 'both the first and the last letters are consonants' }
};

const kindOf = (ch) => (isVowel(ch) ? 'vowel' : 'consonant');

/** Which condition (of the list) applies to the group, or null. */
export function conditionFor(group, conditions) {
  const first = kindOf(group[0]);
  const last = kindOf(group[group.length - 1]);
  const hits = conditions.filter((c) => CONDITION_KINDS[c.when].first === first && CONDITION_KINDS[c.when].last === last);
  if (hits.length > 1) throw new Error('two conditions apply');
  return hits[0] || null;
}

/** The plain codes, letter by letter, from the table. */
export function plainCodes(group, table) {
  return [...group].map((ch) => {
    if (!(ch in table)) throw new Error(`no code for ${ch}`);
    return table[ch];
  });
}

/** The group's code: the table, then the one condition that applies (if any). */
export function conditionalCode(group, table, conditions) {
  const codes = plainCodes(group, table);
  const condition = conditionFor(group, conditions);
  const n = codes.length - 1;
  if (condition) {
    const { action } = condition;
    if (action.t === 'swap') [codes[0], codes[n]] = [codes[n], codes[0]];
    else if (action.t === 'both') codes[0] = codes[n] = action.sym;
    else if (action.t === 'ends') [codes[0], codes[n]] = action.syms;
    else if (action.t === 'lastAsFirst') codes[n] = codes[0];
    else throw new Error(`unknown action ${action.t}`);
  }
  return codes.join('');
}

/**
 * The same code worked out another way: the middle letters straight from the
 * table, then the two end codes chosen by testing the first and last letters
 * directly, with no condition lookup by kind.
 */
export function conditionalCodeByEnds(group, table, conditions) {
  const letters = [...group];
  const firstVowel = 'AEIOU'.includes(letters[0]);
  const lastVowel = 'AEIOU'.includes(letters[letters.length - 1]);
  const when = `${firstVowel ? 'v' : 'c'}${lastVowel ? 'v' : 'c'}`;
  const condition = conditions.find((c) => c.when === when);
  const middle = letters.slice(1, -1).map((ch) => table[ch]);
  let first = table[letters[0]];
  let last = table[letters[letters.length - 1]];
  if (condition?.action.t === 'swap') [first, last] = [last, first];
  if (condition?.action.t === 'both') first = last = condition.action.sym;
  if (condition?.action.t === 'ends') [first, last] = condition.action.syms;
  if (condition?.action.t === 'lastAsFirst') last = first;
  return [first, ...middle, last].join('');
}

/** "If the first letter is a vowel and the last letter is a consonant, their codes are interchanged." */
export function conditionText(condition) {
  const { action } = condition;
  const what =
    action.t === 'swap'
      ? 'the codes of the first and the last letters are interchanged'
      : action.t === 'both'
        ? `both are coded as ${action.sym}`
        : action.t === 'ends'
          ? `the first letter is coded as ${action.syms[0]} and the last letter as ${action.syms[1]}`
          : 'the last letter is coded as the code of the first letter';
  return `If ${CONDITION_KINDS[condition.when].text}, ${what}.`;
}

/* ------------------------------ word rules ------------------------------ */

const A = 'a'.charCodeAt(0);
const letter = (n) => String.fromCharCode(A + ((((n % 26) + 26) % 26)));
const posOf = (ch) => ch.toLowerCase().charCodeAt(0) - A;

/** A letter's part of the code: shifted by k, or its opposite (a ↔ z). */
function letterPart(ch, how) {
  if (how === 'opp') return letter(25 - posOf(ch));
  return letter(posOf(ch) + how);
}

const countOf = (word, what) => {
  const w = word.toLowerCase();
  if (what === 'length') return w.length;
  const vowels = [...w].filter((c) => 'aeiou'.includes(c)).length;
  return what === 'vowels' ? vowels : w.length - vowels;
};

/**
 * A word rule: { first: k | 'opp', count: 'length' | 'vowels' | 'consonants', last: k | 'opp', order: 'flc' | 'fcl' | 'lcf' }.
 * Parts: f = the first letter's part, c = the count, l = the last letter's part.
 * `order` gives the order they are written in: 'fcl' is "q4m" for "plan" with first +1, last −1.
 */
export function wordRuleCode(word, rule) {
  const parts = { f: letterPart(word[0], rule.first), c: String(countOf(word, rule.count)), l: letterPart(word[word.length - 1], rule.last) };
  return [...rule.order].map((k) => parts[k]).join('');
}

/** Every rule in the family: shifts −3..3 or the opposite letter, three counts, three orders. */
export function wordRuleFamily() {
  const hows = [-3, -2, -1, 0, 1, 2, 3, 'opp'];
  const out = [];
  for (const first of hows) for (const last of hows) for (const count of ['length', 'vowels', 'consonants']) for (const order of ['fcl', 'flc', 'lcf']) out.push({ first, count, last, order });
  return out;
}

const sortedJoin = (list) => [...list].sort().join(' ');

/** The rules that fit every example sentence ({ words, codes }, codes in any order). */
export function rulesFitting(sentences, family = wordRuleFamily()) {
  return family.filter((rule) => sentences.every((s) => sortedJoin(s.words.map((w) => wordRuleCode(w, rule))) === sortedJoin(s.codes)));
}

/** What `word` is coded as under each rule that fits the examples (distinct, sorted). */
export function wordRuleCodes(sentences, word, family) {
  return [...new Set(rulesFitting(sentences, family).map((rule) => wordRuleCode(word, rule)))].sort();
}

/** "the letter after its first letter" and so on, for explanations. */
export function wordRuleText(rule) {
  const part = (how, which) =>
    how === 'opp'
      ? `the opposite of its ${which} letter (a ↔ z)`
      : how === 0
        ? `its ${which} letter`
        : `the letter ${Math.abs(how)} place${Math.abs(how) === 1 ? '' : 's'} ${how > 0 ? 'after' : 'before'} its ${which} letter`;
  const count = { length: 'its number of letters', vowels: 'its number of vowels', consonants: 'its number of consonants' }[rule.count];
  const parts = { f: part(rule.first, 'first'), c: count, l: part(rule.last, 'last') };
  return [...rule.order].map((k) => parts[k]).join(', then ');
}
