/**
 * The hand-written word-alphabet-digits questions in structured form (see
 * tests/word-alphabet-digits.test.js). Each entry gives
 *   id        the question id
 *   phrases   text that must appear in the question (context + question), so the
 *             printed data is the data solved here
 *   right     (optionText) => boolean, computed from the data with
 *             utils/reasoning/alphaDigits.js; exactly one option may make it true,
 *             and it must be the keyed one.
 * Where two methods exist, `right` uses both and needs them to agree.
 */

import {
  applyOp,
  applyOpByValue,
  canForm,
  canFormByStriking,
  dictionaryOrder,
  dictionaryOrderByRank,
  digitAt,
  extremeIndex,
  isAnagram,
  letter,
  letterPairs,
  letterPairsByWalk,
  lettersAt,
  nthFrom,
  pos,
  rankDesc,
  relative,
  relativeByWalk,
  shiftLetters,
  sortLetters,
  sortLettersByCount
} from '../../src/utils/reasoning/alphaDigits.js';

const T = 'word-alphabet-digits';
const id = (n) => `${T}-q-${String(n).padStart(3, '0')}`;

/** Both methods must agree, or the claim throws. */
function agree(a, b, what) {
  if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${what}: the two methods disagree (${JSON.stringify(a)} vs ${JSON.stringify(b)})`);
  return a;
}
const relLetter = (q) => agree(relative(q), relativeByWalk(q), 'relative letter');
const pairCount = (w) => agree(letterPairs(w).length, letterPairsByWalk(w), `pairs in ${w}`);
const sorted = (w) => agree(sortLetters(w), sortLettersByCount(w), `sorted ${w}`);
const order = (ws) => agree(dictionaryOrder(ws), dictionaryOrderByRank(ws), 'dictionary order');
const formable = (src, w) => agree(canForm(src, w), canFormByStriking(src, w), `${w} from ${src}`);
/** New numbers after an operation, checked by place value. */
const opNums = (ns, op) => agree(applyOp(ns, op).map(Number), applyOpByValue(ns, op), `${op} on ${ns}`).map(String);

const DIGITS_EASY = ['326', '817', '675', '416', '168'];
const DIGITS = ['236', '648', '592', '913', '736'];
const WORDS = ['MILK', 'BEST', 'PONY', 'CALM', 'DIRT'];
const swapEnds = (w) => w.at(-1) + w.slice(1, -1) + w[0];
const hasVowel = (w) => /[AEIOU]/.test(w);

export const specs = [
  { id: id(1), phrases: ['8th to the right', '11th letter from the left'], right: (t) => t === relLetter({ k: 11, end: 'left', m: 8, dir: 'right' }) },
  { id: id(2), phrases: ['6th to the left', '9th letter from the right'], right: (t) => t === relLetter({ k: 9, end: 'right', m: 6, dir: 'left' }) },
  {
    id: id(3),
    phrases: ['GARDEN, GARMENT, GARLIC, GARBAGE and GARAGE', 'second from the left'],
    right: (t) => t === order(['GARDEN', 'GARMENT', 'GARLIC', 'GARBAGE', 'GARAGE'])[1]
  },
  { id: id(4), phrases: ['the word HISTORY', 'both directions'], right: (t) => Number(t) === pairCount('HISTORY') },
  { id: id(5), phrases: ['the word PLANET', 'alphabetical order', 'third from the right'], right: (t) => t === nthFrom(sorted('PLANET'), 3, 'right') },
  { id: id(6), phrases: ['cannot be formed', 'the word EDUCATION'], right: (t) => !formable('EDUCATION', t) },
  {
    id: id(7),
    phrases: ['326, 817, 675, 416 and 168', 'descending order', 'smallest'],
    right: (t) => t === DIGITS_EASY[extremeIndex(opNums(DIGITS_EASY, 'desc'), 'min')]
  },
  { id: id(8), phrases: [DIGITS.join('   '), 'ascending order', 'largest'], right: (t) => t === DIGITS[extremeIndex(opNums(DIGITS, 'asc'), 'max')] },
  {
    id: id(9),
    phrases: [DIGITS.join('   '), 'second digit of the highest number', 'second digit of the lowest number'],
    right: (t) => Number(t) === Math.abs(digitAt(DIGITS[extremeIndex(DIGITS, 'max')], 2) - digitAt(DIGITS[extremeIndex(DIGITS, 'min')], 2))
  },
  {
    id: id(10),
    phrases: [DIGITS.join('   '), '1 is subtracted from each even digit', 'third highest'],
    right: (t) => t === DIGITS[rankDesc(opNums(DIGITS, 'evenMinus'))[2]]
  },
  {
    id: id(11),
    phrases: [DIGITS.join('   '), 'first and the third digits', 'odd'],
    right: (t) => Number(t) === opNums(DIGITS, 'swap13').filter((s) => Number(s) % 2 === 1).length
  },
  {
    id: id(12),
    phrases: [DIGITS.join('   '), 'descending order within the number', 'ascending order from left to right', 'second from the right'],
    // Ascending from left to right: the second from the right is the second highest.
    right: (t) => t === DIGITS[rankDesc(opNums(DIGITS, 'desc'))[1]]
  },
  { id: id(13), phrases: ['the word LISTEN exactly once'], right: (t) => isAnagram('LISTEN', t) && formable('LISTEN', t) },
  { id: id(14), phrases: ['the word STUDENT', 'both directions'], right: (t) => Number(t) === pairCount('STUDENT') },
  { id: id(15), phrases: [WORDS.join('   '), 'alphabetical order within the word', 'remain unchanged'], right: (t) => Number(t) === WORDS.filter((w) => sorted(w) === w).length },
  {
    id: id(16),
    phrases: [WORDS.join('   '), 'alphabetical order within the word', 'dictionary order', 'left end'],
    right: (t) => {
      const changed = WORDS.map(sorted);
      return t === WORDS[changed.indexOf(order(changed)[0])];
    }
  },
  {
    id: id(17),
    phrases: [WORDS.join('   '), 'next letter', 'at least one vowel'],
    right: (t) => {
      const changed = WORDS.map((w) => agree(shiftLetters(w, 1), [...w].map((ch) => letter(pos(ch) + 1)).join(''), `next letters of ${w}`));
      return Number(t) === changed.filter(hasVowel).length;
    }
  },
  {
    id: id(18),
    phrases: [WORDS.join('   '), 'first and the last letters', 'dictionary order', 'fourth from the left'],
    right: (t) => {
      const changed = WORDS.map(swapEnds);
      return t === WORDS[changed.indexOf(order(changed)[3])];
    }
  },
  { id: id(19), phrases: ['the word THINKING', 'both directions'], right: (t) => Number(t) === pairCount('THINKING') },
  {
    id: id(20),
    phrases: ['3rd, 5th, 7th and 9th letters', 'IMPORTANT', 'exactly once'],
    right: (t) => isAnagram(lettersAt('IMPORTANT', [3, 5, 7, 9]), t)
  },
  {
    id: id(21),
    phrases: ['first thirteen letters', 'reverse order', '4th to the left', '16th letter from the left'],
    right: (t) => {
      const line = [...'ABCDEFGHIJKLM'].reverse().join('') + 'NOPQRSTUVWXYZ';
      // Place k (1..13) of the reversed half holds letter 14 − k; the other half is unchanged.
      const place = 16 - 4;
      const byRule = place <= 13 ? letter(14 - place) : letter(place);
      return t === agree(line[place - 1], byRule, 'half-reversed alphabet');
    }
  }
];
