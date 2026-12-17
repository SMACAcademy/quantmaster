/**
 * Word formation, alphabet test and digit arrangement: one lab, two benches.
 *
 *   Digits    five 3-digit numbers (three sets) and buttons for the bank
 *             operations: digits ascending or descending, reversed, first two
 *             interchanged, +1 to the first digit, +1 to odd digits, −1 from even
 *             digits. Each row shows old → new and its rank; the highest and the
 *             lowest new numbers are marked.
 *   Letters   an alphabet ruler: the letters of a word marked on A–Z with their
 *             positions, and every pair with as many letters between them in the
 *             word as in the alphabet drawn as an arc, forward or backward, so the
 *             "both directions" convention can be seen and counted.
 *
 * All the numbers come from utils/reasoning/alphaDigits.js.
 * Plot kinds: digitrows and alpharuler (components/reasoningPlotsAlphaDigits.js).
 */

import { DIGIT_OPS, applyOp, digitAt, extremeIndex, letterPairs, pos, rankDesc } from '../utils/reasoning/alphaDigits.js';

export const DIGIT_SETS = {
  a: ['236', '648', '582', '713', '456'],
  b: ['381', '625', '173', '548', '217'],
  c: ['472', '138', '864', '315', '627']
};
export const LAB_OPS = ['none', 'asc', 'desc', 'reverse', 'swap12', 'addFirst', 'oddPlus', 'evenMinus'];
export const LAB_WORDS = ['STUDENT', 'HISTORY', 'MORNING', 'THINKING', 'DEFAULT'];

const DIRECTION_WORDS = { both: 'both directions', forward: 'forward only', backward: 'backward only' };

function digitBench(values) {
  const numbers = DIGIT_SETS[values.set];
  const op = values.op;
  const next = applyOp(numbers, op);
  const hi = extremeIndex(next, 'max');
  const lo = extremeIndex(next, 'min');
  const order = rankDesc(next);
  const rank = numbers.map((_, i) => order.indexOf(i) + 1);
  const hiBefore = extremeIndex(numbers, 'max');
  const loBefore = extremeIndex(numbers, 'min');
  const secondDiff = Math.abs(digitAt(next[hi], 2) - digitAt(next[lo], 2));
  const odd = next.filter((s) => Number(s.at(-1)) % 2 === 1).length;
  const opText = DIGIT_OPS[op].label;
  let insight;
  if (op === 'none') insight = 'Press an operation. Each number changes on its own; then the new numbers are compared, and the answer is named by the original number.';
  else if (op === 'addFirst') insight = 'Adding 1 to the first digit of every number adds 100 to each, so the order never changes: the highest and lowest stay where they were.';
  else if (hi !== hiBefore || lo !== loBefore) insight = `${opText} moves digits between places, so the order changes: ${hi !== hiBefore ? `${numbers[hi]} is now the highest (was ${numbers[hiBefore]})` : `${numbers[lo]} is now the lowest (was ${numbers[loBefore]})`}.`;
  else insight = `${opText} changes every number, but here the highest (${numbers[hi]}) and the lowest (${numbers[lo]}) keep their places. Look at the middle ranks.`;
  return {
    numbers: { mode: 'digits', set: values.set, op, next, highest: hi, lowest: lo, highestBefore: hiBefore, lowestBefore: loBefore, rank, secondDiff, odd },
    readouts: [
      { label: 'New numbers', value: next.join(', ') },
      { label: 'Highest', value: `${next[hi]} (from ${numbers[hi]})` },
      { label: 'Lowest', value: `${next[lo]} (from ${numbers[lo]})` },
      { label: 'Second digits: highest − lowest', value: `${digitAt(next[hi], 2)} − ${digitAt(next[lo], 2)} → ${secondDiff}` },
      { label: 'Odd new numbers', value: String(odd) }
    ],
    plot: {
      kind: 'digitrows',
      op: op === 'none' ? 'As given' : DIGIT_OPS[op].text.replace(/^./, (c) => c.toUpperCase()),
      rows: numbers.map((old, i) => ({ old, next: next[i], rank: rank[i], mark: i === hi ? 'high' : i === lo ? 'low' : null, moved: rank[i] !== rankDesc(numbers).indexOf(i) + 1 })),
      summary: `${op === 'none' ? 'The numbers as given' : DIGIT_OPS[op].text}: ${numbers.map((s, i) => `${s} becomes ${next[i]}`).join(', ')}. Highest ${next[hi]} (from ${numbers[hi]}), lowest ${next[lo]} (from ${numbers[lo]}).`
    },
    insight
  };
}

function letterBench(values) {
  const word = values.word;
  const all = letterPairs(word);
  const counted = all.filter((p) => values.direction === 'both' || p.dir === values.direction);
  const forward = all.filter((p) => p.dir === 'forward').length;
  const backward = all.length - forward;
  const missed = all.length - counted.length;
  const list = (ps) => (ps.length ? ps.map((p) => p.pair).join(', ') : 'none');
  return {
    numbers: { mode: 'letters', word, both: all.length, forward, backward, counted: counted.length },
    readouts: [
      { label: 'Positions', value: [...word].map((ch) => `${ch} ${pos(ch)}`).join(', ') },
      { label: 'Forward pairs', value: `${forward}: ${list(all.filter((p) => p.dir === 'forward'))}` },
      { label: 'Backward pairs', value: `${backward}: ${list(all.filter((p) => p.dir === 'backward'))}` },
      { label: `Counted (${DIRECTION_WORDS[values.direction]})`, value: String(counted.length) }
    ],
    plot: {
      kind: 'alpharuler',
      word,
      direction: values.direction,
      pairs: all.map((p) => ({ ...p, counted: values.direction === 'both' || p.dir === values.direction })),
      summary: `${word}: positions ${[...word].map(pos).join(', ')}. ${all.length} pair${all.length === 1 ? '' : 's'} in both directions (${forward} forward, ${backward} backward)${all.length ? `: ${all.map((p) => `${p.pair} ${p.dir}`).join(', ')}` : ''}.`
    },
    insight:
      values.direction === 'both'
        ? `The bank convention counts both directions: ${all.length} pair${all.length === 1 ? '' : 's'} in ${word}. Neighbours count too when they are neighbours in the alphabet.`
        : missed
          ? `Counting ${DIRECTION_WORDS[values.direction]} misses ${missed} pair${missed === 1 ? '' : 's'} (faded arcs). Unless a question says "in the same order", count both directions.`
          : `Here ${DIRECTION_WORDS[values.direction]} happens to find every pair; in most words it does not.`
  };
}

export const arrangementLab = {
  id: 'arrangement-lab',
  topicId: 'word-alphabet-digits',
  title: 'Rearrange digits, measure letters',
  summary: 'Apply a bank operation to five 3-digit numbers and watch the highest and lowest change (or stay), then switch to an alphabet ruler that marks a word\'s letters on A–Z and draws every pair with as many letters between them in the word as in the alphabet, forward and backward.',
  controls: [
    {
      id: 'mode',
      label: 'Bench',
      type: 'choice',
      options: [
        { id: 'digits', label: 'Five numbers' },
        { id: 'letters', label: 'Alphabet ruler' }
      ],
      default: 'digits'
    },
    {
      id: 'set',
      label: 'Numbers',
      type: 'choice',
      options: Object.entries(DIGIT_SETS).map(([id, ns]) => ({ id, label: ns.join(' ') })),
      default: 'a',
      showWhen: { mode: 'digits' }
    },
    {
      id: 'op',
      label: 'Operation',
      type: 'choice',
      options: LAB_OPS.map((id) => ({ id, label: DIGIT_OPS[id].label })),
      default: 'none',
      showWhen: { mode: 'digits' }
    },
    {
      id: 'word',
      label: 'Word',
      type: 'choice',
      options: LAB_WORDS.map((w) => ({ id: w, label: w })),
      default: 'STUDENT',
      showWhen: { mode: 'letters' }
    },
    {
      id: 'direction',
      label: 'Count pairs',
      type: 'choice',
      options: [
        { id: 'both', label: 'Both directions' },
        { id: 'forward', label: 'Forward only' },
        { id: 'backward', label: 'Backward only' }
      ],
      default: 'both',
      showWhen: { mode: 'letters' }
    }
  ],
  compute(values) {
    return values.mode === 'letters' ? letterBench(values) : digitBench(values);
  },
  tasks: [
    {
      id: 'asc-largest',
      prompt: 'First set: arrange the digits of each number in ascending order. Which given number becomes the largest?',
      check: (values, n) => n.mode === 'digits' && values.set === 'a' && values.op === 'asc',
      solution: { mode: 'digits', set: 'a', op: 'asc' }
    },
    {
      id: 'new-lowest',
      prompt: 'Second set: find an operation that changes which number is the lowest.',
      check: (values, n) => n.mode === 'digits' && values.set === 'b' && n.lowest !== n.lowestBefore,
      solution: { mode: 'digits', set: 'b', op: 'reverse' }
    },
    {
      id: 'backward',
      prompt: 'On the alphabet ruler, find a word where counting forward pairs only would miss two or more pairs.',
      check: (values, n) => n.mode === 'letters' && n.both - n.forward >= 2,
      solution: { mode: 'letters', word: 'MORNING', direction: 'both' }
    }
  ]
};

export const alphaDigitSims = [arrangementLab];
