/**
 * New-pattern coding templates (bank prelims and mains, 2020s):
 *
 *   cd-gen-sentence-new   coded sentences ("ka po zi" means "sun is hot"): the
 *                         code of one word, or "Cannot be determined" when two
 *                         words always appear together
 *   cd-gen-conditional    a letter → digit/symbol table with conditions on the
 *                         first and last letters ("if the first is a vowel and the
 *                         last a consonant, their codes are interchanged")
 *   set-cd-conditional    five questions on one coding table, as bank papers set
 *                         them (codes under each condition, and a decoding)
 *
 * Sentence answers come from trying every assignment of codes to words
 * (solveSentences); `verify` uses the elimination method instead. Conditional
 * codes are applied by condition kind; `verify` recomputes them from the two
 * end letters directly (conditionalCodeByEnds) and checks that no wrong option
 * is also the code.
 */

import { defineSet } from '../sets.js';
import {
  CONDITION_KINDS,
  codesByElimination,
  conditionFor,
  conditionText,
  conditionalCode,
  conditionalCodeByEnds,
  isVowel,
  plainCodes,
  possibleCodes
} from '../../utils/reasoning/newPatternCoding.js';

const TOPIC = 'coding-decoding';
const CBD = 'Cannot be determined';

/* ------------------------------ sentence codes ------------------------------ */

const VOCAB = [
  ['rain', 'is', 'heavy', 'today', 'very', 'cold', 'night', 'here'],
  ['team', 'won', 'the', 'final', 'match', 'easily', 'again', 'today'],
  ['market', 'prices', 'rise', 'fall', 'slowly', 'and', 'now', 'sharply'],
  ['bank', 'opens', 'early', 'loans', 'are', 'cheap', 'today', 'here'],
  ['train', 'runs', 'late', 'bus', 'is', 'on', 'time', 'always'],
  ['we', 'like', 'sweet', 'mangoes', 'they', 'eat', 'ripe', 'fruit']
];
const SYLLABLES = ['ka', 'po', 'zi', 'mu', 'te', 'lo', 'ri', 'su', 'ne', 'ba', 've', 'jo', 'xi', 'da', 'fu', 'gi'];

const q = (s) => `‘${s}’`;

function makeSentences(rng) {
  const words = [...new Set(rng.pick(VOCAB))].slice(0, 6);
  const shuffled = rng.shuffle(words);
  const codes = rng.shuffle(SYLLABLES).slice(0, shuffled.length);
  const codeOf = Object.fromEntries(shuffled.map((w, i) => [w, codes[i]]));
  const count = rng.int(3, 4);
  const sentences = [];
  for (let i = 0; i < count; i++) {
    const ws = rng.shuffle(words).slice(0, rng.int(2, 4));
    sentences.push({ words: ws, codes: rng.shuffle(ws.map((w) => codeOf[w])) });
  }
  if (new Set(sentences.flatMap((s) => s.words)).size !== words.length) return null;
  return { sentences, codeOf };
}

const sentenceTemplate = {
  id: 'cd-gen-sentence-new',
  version: 1,
  topicId: TOPIC,
  conceptId: 'cd-sentence',
  difficulty: 'medium',
  type: 'single_choice',
  formulaIds: ['cd-sentence-f', 'cd-sentence-compare-f'],
  formatValue: (v) => v,
  optionCount: 5,
  lastOptions: [CBD],
  estimatedSeconds: 75,
  params(rng) {
    for (let attempt = 0; attempt < 8; attempt++) {
      const found = this.tryParams(rng);
      if (found) return found;
    }
    return null;
  },
  tryParams(rng) {
    const made = makeSentences(rng);
    if (!made) return null;
    const { sentences } = made;
    const words = [...new Set(sentences.flatMap((s) => s.words))];
    const options = words.map((word) => ({ word, codes: possibleCodes(sentences, word) }));
    // About one question in four asks about a word whose code is truly open.
    const wantOpen = rng.chance(0.25);
    const fits = options.filter((o) => (wantOpen ? o.codes.length > 1 : o.codes.length === 1) && sentences.filter((s) => s.words.includes(o.word)).length >= (wantOpen ? 1 : 2));
    if (!fits.length) return null;
    const { word, codes } = rng.pick(fits);
    return { sentences, word, codes };
  },
  answer: ({ codes }) => (codes.length === 1 ? q(codes[0]) : CBD),
  distractors({ sentences, word, codes }) {
    const inWord = [...new Set(sentences.filter((s) => s.words.includes(word)).flatMap((s) => s.codes))];
    const all = [...new Set(sentences.flatMap((s) => s.codes))];
    const out = [];
    for (const c of inWord) if (!(codes.length === 1 && c === codes[0])) out.push({ value: q(c), why: codes.includes(c) ? 'possible, but not certain' : 'this code belongs to another word of the same sentence' });
    for (const c of all) if (!inWord.includes(c)) out.push({ value: q(c), why: 'this code is in a sentence without the word' });
    if (codes.length === 1) out.splice(3, 0, { value: CBD, why: 'the code can be found by comparing sentences' });
    return out;
  },
  // The elimination method, without trying assignments.
  verify: ({ sentences, word }, value) => {
    const codes = codesByElimination(sentences, word);
    return codes.length === 1 ? value === q(codes[0]) : value === CBD;
  },
  render({ sentences, word, codes }, { fmt }) {
    const lines = sentences.map((s, i) => `${i + 1}. ${q(s.words.join(' '))} is written as ${q(s.codes.join(' '))}.`);
    const withWord = sentences.map((s, i) => (s.words.includes(word) ? i + 1 : null)).filter(Boolean);
    const settled = codes.length === 1;
    return {
      context: `In a certain code language (the codes of a sentence are not in the order of its words):\n${lines.join('\n')}`,
      question: `What is the code for ${q(word)}?`,
      explanation: settled
        ? `${q(word)} is in sentence${withWord.length > 1 ? 's' : ''} ${withWord.join(' and ')}. Its code must be in each of them and in no sentence without ${q(word)}; settling the other words' codes the same way leaves only ${q(codes[0])}. Answer: ${fmt(q(codes[0]))}.`
        : `Every way of matching words to codes that fits the sentences leaves ${q(word)} with ${codes.map(q).join(' or ')}: another word always appears in the same sentences, so the two codes cannot be told apart. Answer: ${CBD}.`,
      solutionSteps: [
        `Sentences with ${q(word)}: ${withWord.join(', ')}.`,
        'Keep the codes common to all of them; strike out any code that appears in a sentence without the word.',
        settled ? `Only ${q(codes[0])} is left.` : `${codes.map(q).join(' and ')} are both still possible.`
      ],
      method: 'Common word ↔ common code; a code in a sentence without the word is not its code.',
      hints: [`Which sentences contain ${q(word)}? Which codes do they share?`, 'Is there another word that appears in exactly the same sentences? Then their codes cannot be separated.'],
      commonMistakes: ['Reading the codes in the same order as the words.', 'Picking one of two codes that can never be separated instead of "Cannot be determined".']
    };
  }
};

/* ------------------------------ conditional coding ------------------------------ */

const LETTER_POOL = ['A', 'B', 'D', 'E', 'G', 'H', 'I', 'K', 'M', 'O', 'P', 'R', 'T', 'U', 'W'];
const SYMBOL_POOL = ['2', '3', '4', '5', '6', '7', '8', '9', '#', '%', '@', '$', '&', '*'];
const SPECIAL = ['©', '£', '¥', 'δ'];

/** A random table of ten letters (at least three vowels) and three conditions. */
function makeTable(rng) {
  const vowels = rng.shuffle(LETTER_POOL.filter(isVowel)).slice(0, 4);
  const consonants = rng.shuffle(LETTER_POOL.filter((c) => !isVowel(c))).slice(0, 6);
  const letters = [...vowels, ...consonants].sort();
  const codes = rng.shuffle(SYMBOL_POOL).slice(0, letters.length);
  const table = Object.fromEntries(letters.map((l, i) => [l, codes[i]]));
  const special = rng.shuffle(SPECIAL);
  const actions = {
    vc: { t: 'swap' },
    cc: rng.chance(0.5) ? { t: 'both', sym: special[0] } : { t: 'swap' },
    cv: rng.chance(0.5) ? { t: 'lastAsFirst' } : { t: 'ends', syms: [special[1], special[2]] },
    vv: { t: 'both', sym: special[3] }
  };
  // Three of the four kinds get a condition; the fourth is coded plainly.
  const kinds = rng.shuffle(['vc', 'cc', 'cv', 'vv']).slice(0, 3);
  const conditions = ['vc', 'cc', 'cv', 'vv'].filter((k) => kinds.includes(k)).map((when) => ({ when, action: actions[when] }));
  return { letters, table, conditions };
}

/** A group of five different letters whose end letters have the given kind ('none' = the kind with no condition). */
function makeGroup(rng, { letters, conditions }, kind) {
  const free = ['vc', 'cc', 'cv', 'vv'].find((k) => !conditions.some((c) => c.when === k));
  const when = kind === 'none' ? free : kind;
  const pick = (vowel, avoid) => rng.pick(letters.filter((l) => isVowel(l) === vowel && !avoid.includes(l)));
  const first = pick(when[0] === 'v', []);
  const last = pick(when[1] === 'v', [first]);
  if (!first || !last) return null;
  const middle = rng.shuffle(letters.filter((l) => l !== first && l !== last)).slice(0, 3);
  return [first, ...middle, last].join('');
}

const tableBlock = ({ letters, table }) => ({ caption: 'Letter codes', headers: ['Letter', ...letters], rows: [['Code', ...letters.map((l) => table[l])]] });
const conditionsBlock = (conditions) => conditions.map((c, i) => `(${['i', 'ii', 'iii', 'iv'][i]}) ${conditionText(c)}`).join('\n');

function conditionalContext(params) {
  return `In the table, each letter has a code. A group of letters is coded letter by letter from the table, but if one of the conditions below applies, it changes the code:\n${conditionsBlock(params.conditions)}\nIf no condition applies, the letters are coded as in the table.`;
}

/** Plausible wrong codes for a group, each named. */
function wrongCodes(group, { table, conditions }) {
  const plain = plainCodes(group, table);
  const out = [{ value: plain.join(''), why: 'the condition was not applied' }];
  for (const c of conditions) {
    const as = conditionalCode(group, table, []).split('');
    const n = as.length - 1;
    if (c.action.t === 'swap') [as[0], as[n]] = [as[n], as[0]];
    if (c.action.t === 'both') as[0] = as[n] = c.action.sym;
    if (c.action.t === 'ends') [as[0], as[n]] = c.action.syms;
    if (c.action.t === 'lastAsFirst') as[n] = as[0];
    out.push({ value: as.join(''), why: `applied the condition for when ${CONDITION_KINDS[c.when].text}` });
  }
  out.push({ value: [...plain].reverse().join(''), why: 'wrote the codes in reverse order' });
  const swapMid = [...plain];
  [swapMid[1], swapMid[2]] = [swapMid[2], swapMid[1]];
  out.push({ value: swapMid.join(''), why: 'interchanged the wrong letters' });
  return out;
}

const codePart = {
  type: 'single_choice',
  formatValue: (v) => v,
  optionCount: 5,
  estimatedSeconds: 50,
  formulaIds: ['cd-conditional-f'],
  answer: ({ group, table, conditions }) => conditionalCode(group, table, conditions),
  distractors: (p) => wrongCodes(p.group, p),
  // From the two end letters directly, and no wrong option may equal the code.
  verify: (p, value) => conditionalCodeByEnds(p.group, p.table, p.conditions) === value,
  render(p, { fmt }) {
    const { group, table, conditions } = p;
    const condition = conditionFor(group, conditions);
    const plain = plainCodes(group, table).join('');
    const which = condition ? `condition (${['i', 'ii', 'iii', 'iv'][conditions.indexOf(condition)]}) applies` : 'no condition applies and the table codes stand';
    const answer = conditionalCode(group, table, conditions);
    return {
      question: `What is the code for ${group}?`,
      explanation: `From the table, ${group} is ${plain}. The first letter ${group[0]} is a ${isVowel(group[0]) ? 'vowel' : 'consonant'} and the last letter ${group.at(-1)} is a ${isVowel(group.at(-1)) ? 'vowel' : 'consonant'}, so ${which}${condition ? `: ${conditionText(condition).replace(/^If [^,]+, /, '').replace(/\.$/, '')}` : ''}. Code: ${fmt(answer)}.`,
      solutionSteps: [`Table codes: ${group} → ${plain}.`, `First ${group[0]}, last ${group.at(-1)}: ${which}.`, `Code: ${answer}.`],
      method: 'Code every letter from the table first, then check the first and last letters against each condition.',
      hints: [`Is ${group[0]} a vowel or a consonant? And ${group.at(-1)}?`, 'Only one condition can fit those two letters; apply it to the end codes only.'],
      commonMistakes: ['Forgetting to check the conditions.', 'Changing the middle letters, which every condition leaves alone.']
    };
  }
};

const conditionalTemplate = {
  ...codePart,
  id: 'cd-gen-conditional',
  version: 1,
  topicId: TOPIC,
  conceptId: 'cd-mixed',
  difficulty: 'medium',
  params(rng) {
    const made = makeTable(rng);
    const group = makeGroup(rng, made, rng.pick(['vc', 'cc', 'cv', 'vv', 'none']));
    return group && { ...made, group };
  },
  render(p, helpers) {
    return { context: conditionalContext(p), table: tableBlock(p), ...codePart.render.call(this, p, helpers) };
  }
};

/* ------------------------------ the set ------------------------------ */

/** A group under condition number `which` (0, 1, 2) of the table, or under none. */
const kindPart = (which) => ({
  key: which === 'none' ? 'code-plain' : `code-${which + 1}`,
  ...codePart,
  pick: (shared, rng) => {
    const group = makeGroup(rng, shared, which === 'none' ? 'none' : shared.conditions[which].when);
    return group && { group };
  }
});

const decodePart = {
  key: 'decode',
  type: 'single_choice',
  formatValue: (v) => v,
  optionCount: 5,
  lastOptions: ['None of these'],
  estimatedSeconds: 70,
  difficulty: 'complex',
  formulaIds: ['cd-conditional-f'],
  pick(shared, rng) {
    const kind = rng.pick(shared.conditions).when;
    const group = makeGroup(rng, shared, kind);
    if (!group) return null;
    // Near misses: the same letters with the end letters swapped, or a middle pair swapped.
    const n = group.length - 1;
    const swapEnds = group[n] + group.slice(1, n) + group[0];
    const swapMid = group[0] + group[2] + group[1] + group.slice(3);
    const other = makeGroup(rng, shared, rng.pick(['vc', 'cc', 'cv', 'vv']));
    const code = conditionalCode(group, shared.table, shared.conditions);
    const near = [swapEnds, swapMid, other].filter((g) => g && g !== group && conditionalCode(g, shared.table, shared.conditions) !== code);
    return near.length >= 3 ? { group, near, code } : null;
  },
  answer: ({ group }) => group,
  distractors: ({ near }) => near.map((g) => ({ value: g, why: 'its code is different' })).concat([{ value: 'None of these', why: 'one of the groups does have this code' }]),
  verify: ({ group, near, code, table, conditions }, value) =>
    value === group && conditionalCodeByEnds(group, table, conditions) === code && near.every((g) => conditionalCodeByEnds(g, table, conditions) !== code),
  render({ group, code, table, conditions, near }, { fmt }) {
    const lines = [group, ...near].map((g) => `${g} → ${conditionalCode(g, table, conditions)}`);
    return {
      question: `Which letter group is coded as ${code}?`,
      explanation: `Code each group, applying the condition its first and last letters call for: ${lines.join('; ')}. Only ${fmt(group)} gives ${code}.`,
      solutionSteps: lines,
      method: 'Code each option; the conditions only ever change the first and last codes, so compare the middle codes first.',
      hints: ['The middle letters are coded straight from the table. Which options have the right middle codes?', 'For those, check which condition the end letters call for.'],
      commonMistakes: ['Decoding the first and last codes straight from the table, without undoing the condition.']
    };
  }
};

const conditionalSet = defineSet({
  id: 'set-cd-conditional',
  version: 1,
  topicId: TOPIC,
  conceptId: 'cd-mixed',
  difficulty: 'medium',
  name: 'Coding: a letter table with conditions',
  shared: (rng) => makeTable(rng),
  stimulus: (p) => ({ context: `Study the table and the conditions, and answer the questions that follow.\n${conditionalContext(p)}`, table: tableBlock(p) }),
  parts: [kindPart(0), kindPart(1), kindPart(2), kindPart('none'), decodePart]
});

export const CODING_SETS = [conditionalSet];

export const newPatternCodingTemplates = [sentenceTemplate, conditionalTemplate, ...conditionalSet.parts];
