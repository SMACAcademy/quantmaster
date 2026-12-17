/**
 * Word formation, alphabet test and digit arrangement templates
 * (topic word-alphabet-digits):
 *
 *   wad-gen-alphabet     the m-th letter to the left/right of the k-th letter from an end
 *   wad-gen-dictionary   five words with a shared start: which is k-th in dictionary order
 *   wad-gen-pairs        letter pairs with as many letters between them as in the alphabet
 *                        (both directions, neighbours included: the bank convention)
 *   wad-gen-sorted       a word's letters rearranged alphabetically: the k-th letter from an
 *                        end, or how many letters keep their place
 *   wad-gen-formation    which word can, or cannot, be formed from the letters of a long word
 *   wad-gen-wordset      five short words, changed word by word, then counted or ordered
 *   set-wad-digits       five 3-digit numbers and five questions (largest after an
 *                        operation, k-th highest, second digits, odd numbers, digit sums)
 *
 * Answers come from utils/reasoning/alphaDigits.js; each `verify` re-solves with
 * the second method written there (walking the alphabet, ranking words letter by
 * letter, striking letters out, place values), and checks that every wrong
 * option fails where it could tie.
 */

import { defineSet } from '../sets.js';
import {
  COMMON_WORDS,
  DICTIONARY_GROUPS,
  DIGIT_OPS,
  PAIR_WORDS,
  SHORT_WORDS,
  SOURCE_WORDS,
  VOWELS,
  allDistinct,
  applyOp,
  applyOpByValue,
  canForm,
  canFormByStriking,
  dictionaryOrder,
  dictionaryOrderByRank,
  digitAt,
  digitSum,
  extremeIndex,
  firstDifference,
  letter,
  letterPairs,
  letterPairsByWalk,
  nthFrom,
  pos,
  rankDesc,
  relative,
  relativeByWalk,
  samePlaces,
  shiftLetters,
  shortfall,
  shortfallText,
  sortLetters,
  sortLettersByCount
} from '../../utils/reasoning/alphaDigits.js';

const TOPIC = 'word-alphabet-digits';
const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
const nth = (n) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;
const asText = (v) => String(v);

/* ------------------------------ alphabet positions ------------------------------ */

const alphabetTemplate = {
  id: 'wad-gen-alphabet',
  version: 1,
  topicId: TOPIC,
  conceptId: 'wad-alphabet',
  difficulty: 'easy',
  type: 'single_choice',
  formulaIds: ['wad-f-positions', 'wad-f-relative'],
  formatValue: asText,
  estimatedSeconds: 35,
  params(rng) {
    const q = { k: rng.int(3, 24), end: rng.pick(['left', 'right']), m: rng.int(3, 11), dir: rng.pick(['left', 'right']) };
    if (!relative(q)) return null;
    const base = q.end === 'left' ? q.k : 27 - q.k;
    const back = q.dir === 'right' ? -1 : 1;
    const wrong = [
      { value: letter(base + (q.dir === 'right' ? q.m - 1 : -(q.m - 1))), why: `counted the ${nth(q.k)} letter itself as the first step (moved ${q.m - 1} places)` },
      { value: letter(base + back * q.m), why: `moved to the ${q.dir === 'right' ? 'left' : 'right'} instead of the ${q.dir}` },
      { value: letter((q.end === 'left' ? 27 - q.k : q.k) + (q.dir === 'right' ? q.m : -q.m)), why: `counted the ${nth(q.k)} letter from the ${q.end === 'left' ? 'right' : 'left'} end` },
      { value: letter(base + (q.dir === 'right' ? q.m + 1 : -(q.m + 1))), why: `moved ${q.m + 1} places` },
      { value: letter(27 - (base + (q.dir === 'right' ? q.m : -q.m))), why: 'gave the position counted from the other end' },
      { value: letter(base + back * (q.m - 1)), why: 'moved the wrong way and counted the start letter' }
    ];
    return { ...q, wrong };
  },
  answer: (q) => relative(q),
  distractors: ({ wrong }) => wrong.filter((w) => w.value),
  verify: (q, value) => relativeByWalk(q) === value,
  render(q, { fmt }) {
    const start = q.end === 'left' ? q.k : 27 - q.k;
    const ans = relative(q);
    return {
      question: `Which letter is ${nth(q.m)} to the ${q.dir} of the ${nth(q.k)} letter from the ${q.end} end of the English alphabet?`,
      explanation: `The ${nth(q.k)} letter from the ${q.end} is ${letter(start)} (position ${start}${q.end === 'right' ? ` = 27 − ${q.k}` : ''}). Moving ${q.m} places to the ${q.dir} gives position ${start} ${q.dir === 'right' ? '+' : '−'} ${q.m} = ${pos(ans)}, which is ${fmt(ans)}.`,
      solutionSteps: [
        q.end === 'right' ? `${nth(q.k)} from the right = ${27 - q.k}th from the left (27 − ${q.k}) = ${letter(start)}.` : `${nth(q.k)} from the left = ${letter(start)}.`,
        `${q.dir === 'right' ? 'To the right means later in the alphabet: add' : 'To the left means earlier in the alphabet: subtract'} ${q.m}: ${start} ${q.dir === 'right' ? '+' : '−'} ${q.m} = ${pos(ans)}.`,
        `Position ${pos(ans)} is ${ans}.`
      ],
      method: 'Turn everything into positions from the left (from the right: 27 − k), add for right and subtract for left, then turn the number back into a letter.',
      hints: ['Use EJOTY: E = 5, J = 10, O = 15, T = 20, Y = 25.', q.end === 'right' ? `The ${nth(q.k)} letter from the right is the (27 − ${q.k})th from the left.` : `Find the ${nth(q.k)} letter first, then move ${q.m} places.`],
      commonMistakes: ['Counting the starting letter as the first of the m places.', 'Moving the wrong way: "to the right" means towards Z.', 'Using k instead of 27 − k when counting from the right end.']
    };
  }
};

/* ------------------------------ dictionary order ------------------------------ */

const dictionaryTemplate = {
  id: 'wad-gen-dictionary',
  version: 1,
  topicId: TOPIC,
  conceptId: 'wad-dictionary',
  difficulty: 'easy',
  type: 'single_choice',
  formulaIds: ['wad-f-dictionary'],
  formatValue: asText,
  estimatedSeconds: 40,
  params(rng) {
    const group = rng.pick(DICTIONARY_GROUPS);
    const words = rng.shuffle(group).slice(0, 5);
    const k = rng.int(2, 4);
    const end = rng.pick(['left', 'right']);
    return { words, k, end };
  },
  answer: ({ words, k, end }) => {
    const order = dictionaryOrder(words);
    return end === 'left' ? order[k - 1] : order[5 - k];
  },
  distractors({ words, k, end }) {
    const order = dictionaryOrder(words);
    const at = (i) => order[end === 'left' ? i - 1 : 5 - i];
    const other = end === 'left' ? order[5 - k] : order[k - 1];
    return [
      { value: other, why: `the ${nth(k)} word counted from the ${end === 'left' ? 'right' : 'left'}` },
      { value: at(k + 1), why: `the ${nth(k + 1)} word: one place too far` },
      { value: at(k - 1), why: `the ${nth(k - 1)} word: one place short` },
      ...words.map((w) => ({ value: w, why: 'not in that place' }))
    ];
  },
  verify: ({ words, k, end }, value) => {
    const order = dictionaryOrderByRank(words);
    return order[end === 'left' ? k - 1 : 5 - k] === value && new Set(words).size === 5;
  },
  render({ words, k, end }, { fmt }) {
    const order = dictionaryOrder(words);
    const ans = this.answer({ words, k, end });
    const notes = order.slice(1).map((w, i) => {
      const d = firstDifference(order[i], w);
      return d >= order[i].length ? `${order[i]} before ${w} (${order[i]} is the start of ${w})` : `${order[i]} before ${w} (letter ${d + 1}: ${order[i][d]} before ${w[d]})`;
    });
    return {
      question: `The words ${words.join(', ')} are arranged in the order in which they appear in an English dictionary, from left to right. Which word will be ${ORD[k]} from the ${end}?`,
      explanation: `Dictionary order: ${order.join(', ')}. ${ORD[k][0].toUpperCase()}${ORD[k].slice(1)} from the ${end} is ${fmt(ans)}.`,
      solutionSteps: [`All five words begin with the same letters, so compare the first letter where they differ.`, ...notes.map((n) => `${n}.`), `Order: ${order.join(', ')}; ${ORD[k]} from the ${end}: ${ans}.`],
      method: 'Skip the letters the words share, compare the first letter that differs; a word that is the start of a longer word comes first.',
      hints: ['Every word starts the same way: where do they first differ?', `Write the full order, then count ${k} from the ${end}.`],
      commonMistakes: ['Counting from the wrong end.', 'Putting a longer word before the shorter word it starts with (CAR comes before CARE).']
    };
  }
};

/* ------------------------------ letter pairs ------------------------------ */

const pairsTemplate = {
  id: 'wad-gen-pairs',
  version: 1,
  topicId: TOPIC,
  conceptId: 'wad-pairs',
  difficulty: 'medium',
  type: 'single_choice',
  formulaIds: ['wad-f-pairs'],
  formatValue: asText,
  optionsAscending: true,
  estimatedSeconds: 60,
  params(rng) {
    const word = rng.pick(PAIR_WORDS);
    const pairs = letterPairs(word);
    if (pairs.length < 1 || pairs.length > 7) return null;
    return { word };
  },
  answer: ({ word }) => letterPairs(word).length,
  distractors({ word }) {
    const all = letterPairs(word);
    const fwd = all.filter((p) => p.dir === 'forward').length;
    const adj = all.filter((p) => p.between === 0).length;
    const letters = new Set(all.flatMap((p) => [p.i, p.j])).size;
    return [
      { value: fwd, why: 'counted only the forward pairs' },
      { value: all.length - adj, why: 'left out neighbouring letters (no letter between)' },
      { value: letters, why: 'counted letters in pairs, not pairs' },
      { value: all.length - fwd, why: 'counted only the backward pairs' },
      { value: all.length + 1, why: 'counted a pair whose gaps differ by one' },
      { value: Math.max(0, all.length - 1), why: 'missed a pair' },
      { value: all.length + 2, why: 'counted two pairs too many' }
    ];
  },
  verify: ({ word }, value) => letterPairsByWalk(word) === value,
  render({ word }) {
    const all = letterPairs(word);
    const list = all.map((p) => `${p.pair} (${p.between} between, ${p.dir})`);
    return {
      question: `How many pairs of letters are there in the word ${word} which have as many letters between them in the word as in the English alphabet? (Count both directions, forward and backward.)`,
      explanation: all.length ? `The pairs are ${list.join('; ')}: ${all.length} in all.` : 'No pair qualifies.',
      solutionSteps: [
        `Write the positions: ${[...word].map((ch) => `${ch} ${pos(ch)}`).join(', ')}.`,
        'From each letter, compare every letter to its right: the gap in positions must equal the gap in places in the word (neighbours: 1).',
        all.length ? `Pairs: ${list.join('; ')}.` : 'None of them match.',
        `Total: ${all.length}.`
      ],
      method: 'For each letter, walk right through the word: a pair counts when the alphabet gap equals the word gap, in either direction.',
      hints: ['Write each letter\'s alphabet position under it.', 'Neighbouring letters count when they are next to each other in the alphabet too (ST or TS).'],
      commonMistakes: ['Counting only forward pairs (B_D) and missing backward ones (D_B).', 'Forgetting neighbouring pairs with nothing between them.', 'Counting letters instead of pairs.']
    };
  }
};

/* ------------------------------ letters rearranged in a word ------------------------------ */

const sortedTemplate = {
  id: 'wad-gen-sorted',
  version: 1,
  topicId: TOPIC,
  conceptId: 'wad-rearrange',
  difficulty: 'easy',
  type: 'single_choice',
  formulaIds: ['wad-f-sorted'],
  formatValue: asText,
  estimatedSeconds: 40,
  params(rng) {
    const word = rng.pick([...PAIR_WORDS, ...COMMON_WORDS.filter((w) => w.length >= 6)]);
    if (new Set(word).size !== word.length) return null; // repeated letters make "which letter" ambiguous
    const mode = rng.chance(0.7) ? 'letter' : 'same';
    const n = rng.int(2, Math.min(5, word.length - 1));
    const end = rng.pick(['left', 'right']);
    if (mode === 'same' && word.length > 8) return null;
    return { word, mode, n, end };
  },
  answer: ({ word, mode, n, end }) => (mode === 'letter' ? nthFrom(sortLetters(word), n, end) : samePlaces(word, sortLetters(word))),
  distractors({ word, mode, n, end }) {
    const s = sortLetters(word);
    if (mode === 'same') {
      const k = samePlaces(word, s);
      return [
        { value: k + 1, why: 'counted a letter that moved' },
        { value: Math.max(0, k - 1), why: 'missed a letter that stayed' },
        { value: k + 2, why: 'counted letters that stayed in order, not in place' },
        { value: word.length - k, why: 'counted the letters that moved' }
      ];
    }
    const other = end === 'left' ? 'right' : 'left';
    return [
      { value: nthFrom(s, n, other), why: `${nth(n)} from the ${other}` },
      { value: nthFrom(word, n, end), why: `${nth(n)} from the ${end} of the word before rearranging` },
      { value: nthFrom(s, n + 1, end), why: `${nth(n + 1)} from the ${end}` },
      { value: nthFrom(s, n - 1, end), why: `${nth(n - 1)} from the ${end}` }
    ];
  },
  verify: ({ word, mode, n, end }, value) => {
    const s = sortLettersByCount(word);
    if (mode === 'same') return Number(value) === [...word].reduce((c, ch, i) => c + (s[i] === ch ? 1 : 0), 0);
    return (end === 'left' ? s[n - 1] : s[s.length - n]) === value;
  },
  render({ word, mode, n, end }) {
    const s = sortLetters(word);
    if (mode === 'same') {
      const k = samePlaces(word, s);
      const kept = [...word].filter((ch, i) => s[i] === ch);
      return {
        question: `If the letters of the word ${word} are arranged in alphabetical order, how many letters will remain at the same position?`,
        explanation: `${word} becomes ${s}. Place by place, ${kept.length ? `${kept.join(', ')} stay${kept.length === 1 ? 's' : ''} where ${kept.length === 1 ? 'it was' : 'they were'}` : 'no letter stays where it was'}: ${k}.`,
        solutionSteps: [`Rearranged: ${s}.`, `Write ${word} above ${s} and compare place by place.`, `Same place: ${kept.length ? kept.join(', ') : 'none'} → ${k}.`],
        method: 'Write the new arrangement under the word and compare column by column.',
        hints: ['First write the letters in alphabetical order.', 'Compare place 1 with place 1, place 2 with place 2, and so on.'],
        commonMistakes: ['Counting letters that are in alphabetical order relative to each other instead of in the same place.']
      };
    }
    const ans = nthFrom(s, n, end);
    return {
      question: `If the letters of the word ${word} are arranged in alphabetical order from left to right, which letter will be ${ORD[n]} from the ${end}?`,
      explanation: `${word} rearranged alphabetically is ${s}. The ${ORD[n]} letter from the ${end} is ${ans}.`,
      solutionSteps: [`Letters of ${word}: ${[...word].join(', ')}.`, `In alphabetical order: ${s}.`, `${ORD[n][0].toUpperCase()}${ORD[n].slice(1)} from the ${end}: ${ans}.`],
      method: 'Rewrite the word with its letters in alphabetical order, then count from the end asked.',
      hints: ['Write the letters of the word in alphabetical order first.', `Count ${n} from the ${end} end of the new arrangement.`],
      commonMistakes: ['Counting in the original word instead of the rearranged one.', 'Counting from the wrong end.']
    };
  }
};

/* ------------------------------ word formation ------------------------------ */

const shortBy = (source, w) => shortfall(source, w).reduce((t, s) => t + s.need - s.have, 0);

const formationTemplate = {
  id: 'wad-gen-formation',
  version: 1,
  topicId: TOPIC,
  conceptId: 'wad-formation',
  difficulty: 'medium',
  type: 'single_choice',
  formulaIds: ['wad-f-formation'],
  formatValue: asText,
  estimatedSeconds: 50,
  params(rng) {
    const source = rng.pick(SOURCE_WORDS);
    const pool = COMMON_WORDS.filter((w) => w !== source && w.length >= 4 && w.length < source.length);
    const yes = rng.shuffle(pool.filter((w) => canForm(source, w)));
    // A near miss: short by exactly one letter, the mistake the question is built to catch.
    const near = rng.shuffle(pool.filter((w) => shortBy(source, w) === 1));
    const mode = rng.pick(['cannot', 'can']);
    if (mode === 'cannot' ? yes.length < 3 || near.length < 1 : yes.length < 1 || near.length < 3) return null;
    const answer = mode === 'cannot' ? near[0] : yes[0];
    const others = mode === 'cannot' ? yes.slice(0, 3) : near.slice(0, 3);
    return { source, mode, answer, others };
  },
  answer: ({ answer }) => answer,
  distractors: ({ source, mode, others }) => others.map((w) => ({ value: w, why: mode === 'cannot' ? 'every letter it needs is there' : shortfallText(source, w) })),
  verify: ({ source, mode, others }, value) => {
    const can = (w) => canFormByStriking(source, w);
    return mode === 'cannot' ? !can(value) && others.every(can) : can(value) && others.every((w) => !can(w));
  },
  render({ source, mode, answer, others }) {
    const why = mode === 'cannot' ? shortfallText(source, answer) : `every letter of ${answer} is in ${source}, as often as it is needed`;
    return {
      question: `Which of the following words ${mode === 'cannot' ? 'cannot' : 'can'} be formed using the letters of the word ${source}? (Each letter may be used only as many times as it appears in ${source}.)`,
      explanation: `${mode === 'cannot' ? `${answer} cannot: ${why}.` : `${answer} can: ${why}.`} ${mode === 'cannot' ? `${others.join(', ')} use only letters ${source} has.` : others.map((w) => `${shortfallText(source, w)}.`).join(' ')}`,
      solutionSteps: [
        `Count the letters of ${source}: ${Object.entries(
          [...source].reduce((m, ch) => ({ ...m, [ch]: (m[ch] || 0) + 1 }), {})
        )
          .map(([ch, c]) => (c > 1 ? `${ch}×${c}` : ch))
          .join(' ')}.`,
        'Strike out the letters of each option from that list; an option fails when a letter is missing or runs out.',
        mode === 'cannot' ? `${answer}: ${why}.` : `${answer} uses only letters available.`
      ],
      method: 'Count each letter of the given word, then check each option letter by letter, repeats included.',
      hints: ['Watch the letters an option uses twice.', `Does ${source} have every letter each option needs?`],
      commonMistakes: ['Using a letter twice when the word has it once.', 'Missing a letter the given word does not contain at all.']
    };
  }
};

/* ------------------------------ five short words ------------------------------ */

const WORD_OPS = {
  sorted: { text: 'the letters in each word are arranged in alphabetical order within the word', apply: sortLetters },
  next: { text: 'each letter in every word is replaced by the next letter of the English alphabet', apply: (w) => shiftLetters(w, 1) },
  prev: { text: 'each letter in every word is replaced by the previous letter of the English alphabet', apply: (w) => shiftLetters(w, -1) },
  swap: { text: 'the first and the last letters of each word are interchanged', apply: (w) => w.at(-1) + w.slice(1, -1) + w[0] }
};
const hasVowel = (w) => [...w].some((ch) => VOWELS.includes(ch));

const wordSetTemplate = {
  id: 'wad-gen-wordset',
  version: 1,
  topicId: TOPIC,
  conceptId: 'wad-rearrange',
  difficulty: 'medium',
  type: 'single_choice',
  formulaIds: ['wad-f-sorted', 'wad-f-digits'],
  formatValue: asText,
  estimatedSeconds: 60,
  params(rng) {
    const words = rng.shuffle(SHORT_WORDS).slice(0, 5);
    const ask = rng.pick(['unchanged', 'vowel', 'first']);
    if (ask === 'unchanged') {
      const k = words.filter((w) => sortLetters(w) === w).length;
      return k >= 1 && k <= 3 ? { words, ask, op: 'sorted' } : null;
    }
    if (ask === 'vowel') {
      const op = rng.pick(['next', 'prev']);
      const changed = words.map(WORD_OPS[op].apply);
      if (changed.includes(null)) return null;
      const k = changed.filter(hasVowel).length;
      return k >= 1 && k <= 4 ? { words, ask, op } : null;
    }
    const op = rng.pick(['swap', 'sorted']);
    const changed = words.map(WORD_OPS[op].apply);
    if (!allDistinct(changed)) return null;
    const which = rng.pick(['first', 'last']);
    const order = dictionaryOrder(changed);
    const pick = which === 'first' ? order[0] : order[4];
    const before = dictionaryOrder(words);
    // The answer must change when the words are changed, or the question tests nothing.
    if (words[changed.indexOf(pick)] === (which === 'first' ? before[0] : before[4])) return null;
    return { words, ask, op, which };
  },
  answer({ words, ask, op, which }) {
    const changed = words.map(WORD_OPS[op].apply);
    if (ask === 'unchanged') return String(changed.filter((w, i) => w === words[i]).length);
    if (ask === 'vowel') return String(changed.filter(hasVowel).length);
    const order = dictionaryOrder(changed);
    return words[changed.indexOf(which === 'first' ? order[0] : order[4])];
  },
  distractors({ words, ask, op, which }) {
    const changed = words.map(WORD_OPS[op].apply);
    if (ask === 'unchanged') {
      const k = changed.filter((w, i) => w === words[i]).length;
      return [
        { value: String(5 - k), why: 'counted the words that change' },
        { value: String(k + 1), why: 'counted a word with its letters only partly in order' },
        { value: String(Math.max(0, k - 1)), why: 'missed an unchanged word' },
        { value: String(k + 2), why: 'counted words whose first two letters are in order' }
      ];
    }
    if (ask === 'vowel') {
      const k = changed.filter(hasVowel).length;
      return [
        { value: String(words.filter(hasVowel).length), why: 'counted the words before the change' },
        { value: String(5 - k), why: 'counted the new words without a vowel' },
        { value: String(k + 1), why: 'took Y as a vowel or missed a change' },
        { value: String(Math.max(0, k - 1)), why: 'missed a vowel' }
      ];
    }
    const order = dictionaryOrder(changed);
    const original = (w) => words[changed.indexOf(w)];
    const before = dictionaryOrder(words);
    return [
      { value: which === 'first' ? before[0] : before[4], why: `${which} before the letters are changed` },
      { value: original(which === 'first' ? order[4] : order[0]), why: `${which === 'first' ? 'last' : 'first'} after the change` },
      { value: original(which === 'first' ? order[1] : order[3]), why: `${which === 'first' ? 'second' : 'fourth'} after the change` },
      ...words.map((w) => ({ value: w, why: 'not in that place' }))
    ];
  },
  verify({ words, ask, op, which }, value) {
    // Changed word by word through positions (not the string helpers), then counted or ranked.
    const viaPos = (w) => {
      const p = [...w].map(pos);
      if (op === 'sorted') return p.sort((a, b) => a - b).map(letter).join('');
      if (op === 'next' || op === 'prev') return p.map((x) => letter(x + (op === 'next' ? 1 : -1))).join('');
      return [p.at(-1), ...p.slice(1, -1), p[0]].map(letter).join('');
    };
    const changed = words.map(viaPos);
    if (ask === 'unchanged') return Number(value) === changed.filter((w, i) => w === words[i]).length;
    if (ask === 'vowel') return Number(value) === changed.filter((w) => /[AEIOU]/.test(w)).length;
    const order = dictionaryOrderByRank(changed);
    return allDistinct(changed) && words[changed.indexOf(which === 'first' ? order[0] : order[4])] === value;
  },
  render(params) {
    const { words, ask, op, which } = params;
    const changed = words.map(WORD_OPS[op].apply);
    const ans = this.answer(params);
    const table = `${words.map((w, i) => `${w} → ${changed[i]}`).join(', ')}`;
    const question =
      ask === 'unchanged'
        ? `If ${WORD_OPS[op].text}, how many words will remain unchanged?`
        : ask === 'vowel'
          ? `If ${WORD_OPS[op].text}, how many of the new words will contain at least one vowel?`
          : `If ${WORD_OPS[op].text}, which of the given words will become the ${which} word in dictionary order?`;
    const finish =
      ask === 'unchanged'
        ? `Unchanged: ${words.filter((w, i) => changed[i] === w).join(', ') || 'none'} → ${ans}.`
        : ask === 'vowel'
          ? `New words with a vowel: ${changed.filter(hasVowel).join(', ') || 'none'} → ${ans}.`
          : `Dictionary order of the new words: ${dictionaryOrder(changed).join(', ')}; the ${which} came from ${ans}.`;
    return {
      context: `Five words are given: ${words.join(' ')}`,
      question,
      explanation: `Change each word: ${table}. ${finish}`,
      solutionSteps: [`Write each word and its new form side by side: ${table}.`, finish],
      method: 'Change every word first and write the new words next to the old ones; only then count or order.',
      hints: ['Make a two-column list: old word, new word.', ask === 'first' ? 'Order the new words, then go back to the word each came from.' : 'Count from the new column.'],
      commonMistakes: ['Answering for the words before the change.', 'Giving the new word when the question asks which of the given words.']
    };
  }
};

/* ------------------------------ five 3-digit numbers (a set) ------------------------------ */

/** Five different 3-digit numbers, digits 1 to 9, no digit repeated inside a number. */
function makeNumbers(rng) {
  const out = new Set();
  while (out.size < 5) {
    const ds = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3);
    out.add(ds.join(''));
  }
  const numbers = [...out];
  // Bank sets read better with first digits that are not all alike.
  if (new Set(numbers.map((s) => s[0])).size < 4) return null;
  return numbers;
}

/** Every combination of the choices, in random order. */
function tries(rng, ...lists) {
  let combos = [[]];
  for (const list of lists) combos = combos.flatMap((c) => list.map((x) => [...c, x]));
  return rng.shuffle(combos);
}
/** Distinct wrong values a distractor list offers (as the engine counts them). */
const wrongCount = (list, answer) => new Set(list.map((d) => String(d.value)).filter((v) => v !== String(answer) && !v.startsWith('-'))).size;

const OP_PAIRS = { asc: 'desc', desc: 'asc', reverse: 'swap12', swap12: 'reverse', swap13: 'swap12', oddPlus: 'evenMinus', evenMinus: 'oddPlus' };
const valuesOk = (vals) => vals.every((v) => v !== null) && allDistinct(vals);
const newOf = (numbers, op) => applyOp(numbers, op);
const tableLine = (numbers, op) => numbers.map((s, i) => `${s} → ${newOf(numbers, op)[i]}`).join(', ');
const rankWord = (k, top) => (k === 1 ? (top ? 'highest' : 'lowest') : `${ORD[k]} ${top ? 'highest' : 'lowest'}`);
/** Index of the number ranked k from the top (or bottom) of `vals`. */
const atRank = (vals, k, top) => {
  const order = rankDesc(vals);
  return top ? order[k - 1] : order[5 - k];
};

const afterPart = {
  type: 'single_choice',
  conceptId: 'wad-digits',
  formulaIds: ['wad-f-digits', 'wad-f-digit-ops'],
  formatValue: asText,
  estimatedSeconds: 50,
  pick({ numbers }, rng) {
    for (const [op, top] of tries(rng, ['asc', 'desc', 'reverse', 'swap12', 'swap13'], [true, false])) {
      const vals = newOf(numbers, op);
      if (!valuesOk(vals) || !valuesOk(newOf(numbers, OP_PAIRS[op]))) continue;
      // The answer must differ from the extreme before the change.
      if (extremeIndex(vals, top ? 'max' : 'min') !== extremeIndex(numbers, top ? 'max' : 'min')) return { op, top };
    }
    return null;
  },
  answer: ({ numbers, op, top }) => numbers[extremeIndex(newOf(numbers, op), top ? 'max' : 'min')],
  distractors({ numbers, op, top }) {
    const vals = newOf(numbers, op);
    return [
      { value: numbers[extremeIndex(numbers, top ? 'max' : 'min')], why: `the ${top ? 'largest' : 'smallest'} before the change` },
      { value: numbers[extremeIndex(newOf(numbers, OP_PAIRS[op]), top ? 'max' : 'min')], why: `the ${top ? 'largest' : 'smallest'} if ${DIGIT_OPS[OP_PAIRS[op]].text}` },
      { value: numbers[extremeIndex(vals, top ? 'min' : 'max')], why: `the ${top ? 'smallest' : 'largest'} after the change` },
      ...numbers.map((s) => ({ value: s, why: `not the ${top ? 'largest' : 'smallest'} after the change` }))
    ];
  },
  verify: ({ numbers, op, top }, value) => {
    const vals = applyOpByValue(numbers, op);
    return vals.every((v) => v !== null) && numbers.indexOf(value) === extremeIndex(vals, top ? 'max' : 'min');
  },
  render({ numbers, op, top }) {
    const vals = newOf(numbers, op);
    const i = extremeIndex(vals, top ? 'max' : 'min');
    return {
      question: `If ${DIGIT_OPS[op].text}, which of the given numbers will become the ${top ? 'largest' : 'smallest'}?`,
      explanation: `After the change: ${tableLine(numbers, op)}. The ${top ? 'largest' : 'smallest'} new number is ${vals[i]}, which came from ${numbers[i]}.`,
      solutionSteps: [`Change each number: ${tableLine(numbers, op)}.`, `Compare the new numbers: the ${top ? 'largest' : 'smallest'} is ${vals[i]}.`, `It came from ${numbers[i]}.`],
      method: 'Write each new number beside the old one, compare the new column, then name the original number.',
      hints: ['Change every number first; do not compare the old numbers.', 'Compare first digits of the new numbers, then second digits on a tie.'],
      commonMistakes: ['Answering with the largest number before the change.', 'Arranging the digits in the wrong order (ascending vs descending).']
    };
  }
};

const rankPart = {
  type: 'single_choice',
  conceptId: 'wad-digits',
  formulaIds: ['wad-f-digits', 'wad-f-digit-ops'],
  formatValue: asText,
  estimatedSeconds: 60,
  pick({ numbers }, rng) {
    for (const [op, k, top] of tries(rng, ['oddPlus', 'evenMinus', 'swap12', 'reverse', 'swap13'], [2, 3], [true, false])) {
      const vals = newOf(numbers, op);
      if (valuesOk(vals) && atRank(vals, k, top) !== atRank(numbers, k, top)) return { op, k, top };
    }
    return null;
  },
  answer: ({ numbers, op, k, top }) => numbers[atRank(newOf(numbers, op), k, top)],
  distractors({ numbers, op, k, top }) {
    const vals = newOf(numbers, op);
    return [
      { value: numbers[atRank(numbers, k, top)], why: `${rankWord(k, top)} before the change` },
      { value: numbers[atRank(vals, k, !top)], why: `${rankWord(k, !top)} after the change` },
      { value: numbers[atRank(vals, k + 1, top)], why: `${rankWord(k + 1, top)} after the change` },
      { value: numbers[atRank(vals, k - 1, top)], why: `${rankWord(k - 1, top)} after the change` },
      ...numbers.map((s) => ({ value: s, why: 'not in that place' }))
    ];
  },
  verify: ({ numbers, op, k, top }, value) => {
    const vals = applyOpByValue(numbers, op);
    if (!vals.every((v) => v !== null) || !allDistinct(vals)) return false;
    const target = vals[numbers.indexOf(value)];
    const above = vals.filter((v) => (top ? v > target : v < target)).length;
    return numbers.includes(value) && above === k - 1;
  },
  render({ numbers, op, k, top }) {
    const vals = newOf(numbers, op);
    const order = rankDesc(vals);
    const i = atRank(vals, k, top);
    return {
      question: `If ${DIGIT_OPS[op].text}, which of the given numbers will become the ${rankWord(k, top)}?`,
      explanation: `After the change: ${tableLine(numbers, op)}. From highest to lowest the new numbers are ${order.map((j) => vals[j]).join(', ')}; the ${rankWord(k, top)} is ${vals[i]}, from ${numbers[i]}.`,
      solutionSteps: [`Change each number: ${tableLine(numbers, op)}.`, `Highest to lowest: ${order.map((j) => vals[j]).join(' > ')}.`, `${rankWord(k, top)[0].toUpperCase()}${rankWord(k, top).slice(1)}: ${vals[i]}, which was ${numbers[i]}.`],
      method: 'Change every number, rank the new numbers, then go back to the original.',
      hints: ['Write the new number beside each old one.', `Rank the new numbers and count ${k} from the ${top ? 'top' : 'bottom'}.`],
      commonMistakes: ['Ranking the numbers before the change.', 'Counting from the wrong end.']
    };
  }
};

const secondDigitPart = {
  type: 'single_choice',
  conceptId: 'wad-digits',
  formulaIds: ['wad-f-digits'],
  formatValue: asText,
  optionsAscending: true,
  estimatedSeconds: 45,
  pick({ numbers }, rng) {
    for (const [op] of tries(rng, ['none', 'none', 'asc', 'desc', 'swap12'])) {
      if (valuesOk(newOf(numbers, op)) && wrongCount(secondDigitPart.distractors({ numbers, op }), secondDigitPart.answer({ numbers, op })) >= 3) return { op };
    }
    return null;
  },
  answer({ numbers, op }) {
    const vals = newOf(numbers, op);
    return Math.abs(digitAt(vals[extremeIndex(vals, 'max')], 2) - digitAt(vals[extremeIndex(vals, 'min')], 2));
  },
  distractors({ numbers, op }) {
    const vals = newOf(numbers, op);
    const hi = vals[extremeIndex(vals, 'max')];
    const lo = vals[extremeIndex(vals, 'min')];
    const out = [
      { value: Math.abs(digitAt(hi, 1) - digitAt(lo, 1)), why: 'used the first digits' },
      { value: Math.abs(digitAt(hi, 3) - digitAt(lo, 3)), why: 'used the third digits' },
      { value: digitAt(hi, 2) + digitAt(lo, 2), why: 'added the second digits' }
    ];
    if (op !== 'none') out.unshift({ value: Math.abs(digitAt(numbers[extremeIndex(numbers, 'max')], 2) - digitAt(numbers[extremeIndex(numbers, 'min')], 2)), why: 'used the numbers before the change' });
    return out;
  },
  verify: ({ numbers, op }, value) => {
    const vals = op === 'none' ? numbers.map(Number) : applyOpByValue(numbers, op);
    const tens = (v) => Math.floor(v / 10) % 10;
    return value === Math.abs(tens(Math.max(...vals)) - tens(Math.min(...vals)));
  },
  render({ numbers, op }) {
    const vals = newOf(numbers, op);
    const hi = vals[extremeIndex(vals, 'max')];
    const lo = vals[extremeIndex(vals, 'min')];
    const d = Math.abs(digitAt(hi, 2) - digitAt(lo, 2));
    const lead = op === 'none' ? '' : `If ${DIGIT_OPS[op].text}, `;
    return {
      question: `${lead}${lead ? 'w' : 'W'}hat is the difference between the second digit of the highest number and the second digit of the lowest number${op === 'none' ? '' : ' so formed'}?`,
      explanation: `${op === 'none' ? '' : `After the change: ${tableLine(numbers, op)}. `}Highest ${hi}, second digit ${digitAt(hi, 2)}; lowest ${lo}, second digit ${digitAt(lo, 2)}. Difference ${d}.`,
      solutionSteps: [...(op === 'none' ? [] : [`Change each number: ${tableLine(numbers, op)}.`]), `Highest: ${hi}; lowest: ${lo}.`, `Second digits: ${digitAt(hi, 2)} and ${digitAt(lo, 2)}; difference ${d}.`],
      method: 'Find the highest and lowest numbers first, then read the digit asked for.',
      hints: ['Which number is highest, and which lowest?', 'The second digit is the middle digit of a 3-digit number.'],
      commonMistakes: ['Reading the first or last digit instead of the second.', 'Using the numbers before the change.']
    };
  }
};

const oddCountPart = {
  type: 'single_choice',
  conceptId: 'wad-digits',
  formulaIds: ['wad-f-digits', 'wad-f-digit-ops'],
  formatValue: asText,
  optionsAscending: true,
  estimatedSeconds: 50,
  pick({ numbers }, rng) {
    for (const [op, parity] of tries(rng, ['swap13', 'reverse', 'asc', 'desc', 'swap12'], ['odd', 'even'])) {
      const vals = newOf(numbers, op);
      const isP = (s) => (Number(s.at(-1)) % 2 === 1) === (parity === 'odd');
      if (valuesOk(vals) && vals.filter(isP).length !== numbers.filter(isP).length) return { op, parity };
    }
    return null;
  },
  answer: ({ numbers, op, parity }) => newOf(numbers, op).filter((s) => (Number(s.at(-1)) % 2 === 1) === (parity === 'odd')).length,
  distractors({ numbers, op, parity }) {
    const isP = (s) => (Number(s.at(-1)) % 2 === 1) === (parity === 'odd');
    const k = newOf(numbers, op).filter(isP).length;
    return [
      { value: numbers.filter(isP).length, why: 'counted the numbers before the change' },
      { value: 5 - k, why: `counted the ${parity === 'odd' ? 'even' : 'odd'} numbers` },
      { value: newOf(numbers, op).filter((s) => (Number(s[0]) % 2 === 1) === (parity === 'odd')).length, why: 'looked at the first digit, not the last' },
      { value: k + 1, why: 'miscounted by one' },
      { value: Math.max(0, k - 1), why: 'miscounted by one' },
      { value: k + 2, why: 'miscounted by two' }
    ];
  },
  verify: ({ numbers, op, parity }, value) => applyOpByValue(numbers, op).filter((v) => v % 2 === (parity === 'odd' ? 1 : 0)).length === value,
  render({ numbers, op, parity }) {
    const vals = newOf(numbers, op);
    const hits = vals.filter((s) => (Number(s.at(-1)) % 2 === 1) === (parity === 'odd'));
    return {
      question: `If ${DIGIT_OPS[op].text}, how many of the new numbers will be ${parity}?`,
      explanation: `After the change: ${tableLine(numbers, op)}. A number is ${parity} when its last digit is; the ${parity} ones are ${hits.join(', ') || 'none'}: ${hits.length}.`,
      solutionSteps: [`Change each number: ${tableLine(numbers, op)}.`, `Look only at the last digit of each new number.`, `${parity[0].toUpperCase()}${parity.slice(1)}: ${hits.join(', ') || 'none'} → ${hits.length}.`],
      method: 'Only the last digit decides odd or even: find each new last digit.',
      hints: ['Which digit ends up last in each number?', 'Odd last digit, odd number.'],
      commonMistakes: ['Checking the numbers before the change.', 'Looking at the first digit instead of the last.']
    };
  }
};

const digitSumPart = {
  type: 'single_choice',
  conceptId: 'wad-digits',
  difficulty: 'complex',
  formulaIds: ['wad-f-digits', 'wad-f-digit-ops'],
  formatValue: asText,
  optionsAscending: true,
  estimatedSeconds: 70,
  pick({ numbers }, rng) {
    for (const [op, top] of tries(rng, ['oddPlus', 'evenMinus', 'addFirst', 'subLast'], [true, false])) {
      const vals = newOf(numbers, op);
      if (!valuesOk(vals)) continue;
      const i = extremeIndex(vals, top ? 'max' : 'min');
      if (digitSum(vals[i]) !== digitSum(numbers[i]) && wrongCount(digitSumPart.distractors({ numbers, op, top }), digitSumPart.answer({ numbers, op, top })) >= 3) return { op, top };
    }
    return null;
  },
  answer({ numbers, op, top }) {
    const vals = newOf(numbers, op);
    return digitSum(vals[extremeIndex(vals, top ? 'max' : 'min')]);
  },
  distractors({ numbers, op, top }) {
    const vals = newOf(numbers, op);
    const i = extremeIndex(vals, top ? 'max' : 'min');
    return [
      { value: digitSum(numbers[i]), why: 'added the digits before the change' },
      { value: digitSum(vals[extremeIndex(vals, top ? 'min' : 'max')]), why: `used the ${top ? 'lowest' : 'highest'} number` },
      { value: digitSum(numbers[extremeIndex(numbers, top ? 'max' : 'min')]), why: `used the ${top ? 'highest' : 'lowest'} number before the change` },
      { value: digitSum(vals[i]) + 1, why: 'miscounted by one' },
      { value: digitSum(vals[i]) - 1, why: 'miscounted by one' }
    ];
  },
  verify({ numbers, op, top }, value) {
    const vals = applyOpByValue(numbers, op);
    if (!vals.every((v) => v !== null)) return false;
    const v = top ? Math.max(...vals) : Math.min(...vals);
    return value === Math.floor(v / 100) + (Math.floor(v / 10) % 10) + (v % 10);
  },
  render({ numbers, op, top }) {
    const vals = newOf(numbers, op);
    const i = extremeIndex(vals, top ? 'max' : 'min');
    const s = vals[i];
    return {
      question: `If ${DIGIT_OPS[op].text}, what will be the sum of the digits of the ${top ? 'highest' : 'lowest'} number so formed?`,
      explanation: `After the change: ${tableLine(numbers, op)}. The ${top ? 'highest' : 'lowest'} new number is ${s}; ${[...s].join(' + ')} = ${digitSum(s)}.`,
      solutionSteps: [`Change each number: ${tableLine(numbers, op)}.`, `${top ? 'Highest' : 'Lowest'} new number: ${s}.`, `Sum of its digits: ${[...s].join(' + ')} = ${digitSum(s)}.`],
      method: 'Change, then compare, then add: in that order.',
      hints: ['Apply the change to every number before comparing.', `Which new number is the ${top ? 'highest' : 'lowest'}?`],
      commonMistakes: ['Adding the digits of the number before the change.', 'Picking the highest number before the change.']
    };
  }
};

const digitSet = defineSet({
  id: 'set-wad-digits',
  version: 1,
  topicId: TOPIC,
  conceptId: 'wad-digits',
  difficulty: 'medium',
  name: 'Digit arrangement: five 3-digit numbers',
  shared: (rng) => {
    const numbers = makeNumbers(rng);
    return numbers && { numbers };
  },
  stimulus: ({ numbers }) => ({ context: `Read the five three-digit numbers below and answer the questions that follow. Each question is separate: start from the given numbers every time.\n${numbers.join('   ')}` }),
  parts: [
    { key: 'after', ...afterPart },
    { key: 'rank', ...rankPart },
    { key: 'second-digit', ...secondDigitPart },
    { key: 'parity', ...oddCountPart },
    { key: 'digit-sum', ...digitSumPart }
  ]
});

export const ALPHA_DIGIT_SETS = [digitSet];

export const alphaDigitTemplates = [alphabetTemplate, dictionaryTemplate, pairsTemplate, sortedTemplate, formationTemplate, wordSetTemplate, ...digitSet.parts];
