/**
 * The hand-written new-pattern coding questions (coding-decoding q-022 to q-033),
 * as data the code can solve (src/utils/reasoning/newPatternCoding.js).
 *
 * Each entry has
 *   id      the question
 *   texts   phrases that must appear, in order, in the context and question
 *   answer  () => the keyed option's text, worked out from the data
 *   fits    (optionText) => is this option right? Every question must have
 *           exactly one option that fits, the keyed one.
 * The conditional set's table is also compared with the printed table.
 */

import {
  conditionText,
  conditionalCode,
  conditionalCodeByEnds,
  possibleCodes,
  possibleWords,
  wordRuleCodes
} from '../../src/utils/reasoning/newPatternCoding.js';
import { solveSentences } from '../../src/utils/reasoning/coding.js';

const id = (n) => `coding-decoding-q-${String(n).padStart(3, '0')}`;
const S = (words, codes) => ({ words: words.split(' '), codes: codes.split(' ') });
const q = (s) => `‘${s}’`;
const CBD = 'Cannot be determined';
const sentenceTexts = (sentences) => sentences.map((s) => `${q(s.words.join(' '))} is written as ${q(s.codes.join(' '))}`);

/** A code question: the one code if the sentences settle it, else "Cannot be determined". */
function codeOf(sentences, word) {
  const codes = possibleCodes(sentences, word);
  return codes.length === 1 ? q(codes[0]) : CBD;
}

const C22 = [S('sun is hot', 'ka po zi'), S('tea is hot', 'zi ka lu')];
const C23 = [S('good food here', 'ne ra so'), S('food is cheap', 'ra ti vo'), S('is good', 'ti ne')];
const C24 = [S('pick the red rose', 'la mi do ke'), S('the rose is red', 'ke do la fu'), S('is the', 'fu do')];
const C25 = [S('market prices rise', 'tu ga be'), S('prices fall slowly', 'be wo ni'), S('rise and fall', 'ga ni hu')];

/** "Could be the code for 'prices rise again'": the known words' codes plus one code no word has. */
function couldBePhrase(sentences, known, option) {
  const solutions = solveSentences(sentences);
  if (solutions.length !== 1) throw new Error('the sentences should settle every word');
  const m = solutions[0];
  const used = new Set(m.values());
  const codes = option.replace(/[‘’]/g, '').split(' ');
  const need = known.map((w) => m.get(w));
  const rest = [...codes];
  for (const c of need) {
    const i = rest.indexOf(c);
    if (i < 0) return false;
    rest.splice(i, 1);
  }
  return rest.length === 1 && !used.has(rest[0]);
}

export const TABLE = { A: '7', B: '#', D: '3', E: '%', G: '5', K: '@', M: '9', O: '&', P: '2', R: '$', T: '4', U: '*' };
export const CONDITIONS = [
  { when: 'vc', action: { t: 'swap' } },
  { when: 'cc', action: { t: 'both', sym: '©' } },
  { when: 'cv', action: { t: 'lastAsFirst' } }
];
const code = (group) => {
  const a = conditionalCode(group, TABLE, CONDITIONS);
  if (a !== conditionalCodeByEnds(group, TABLE, CONDITIONS)) throw new Error(`the two ways disagree on ${group}`);
  return a;
};
export const SET_IDS = [26, 27, 28, 29, 30].map(id);
const setTexts = CONDITIONS.map(conditionText);

const W31 = [S('plan', 'q4m'), S('desk', 'e4j')];
const W32 = [S('bright future ahead', 'e5z u6a f6e'), S('future plans now', 'x3m f6e t5o')];
const W33 = [S('cold winter nights', 'p6s e4d y6r'), S('winter sun', 'y6r u3n')];
/** The one code the asked word has under every rule that fits the examples. */
function ruleCode(examples, word) {
  const codes = wordRuleCodes(examples, word);
  if (codes.length !== 1) throw new Error(`${word}: ${codes.length} codes fit`);
  return q(codes[0]);
}

const groupCode = (n, group) => ({ id: id(n), texts: [...setTexts, `What is the code for ${group}?`], answer: () => code(group), fits: (t) => t === code(group) });

export const NEW_CODING = [
  { id: id(22), texts: [...sentenceTexts(C22), 'What is the code for ‘sun’?'], answer: () => codeOf(C22, 'sun'), fits: (t) => t === codeOf(C22, 'sun') },
  {
    id: id(23),
    texts: [...sentenceTexts(C23), 'Which word is written as ‘so’?'],
    answer: () => {
      const words = possibleWords(C23, 'so');
      return words.length === 1 ? q(words[0]) : CBD;
    },
    fits(t) {
      return t === this.answer();
    }
  },
  { id: id(24), texts: [...sentenceTexts(C24), 'What is the code for ‘red’?'], answer: () => codeOf(C24, 'red'), fits: (t) => t === codeOf(C24, 'red') },
  {
    id: id(25),
    texts: [...sentenceTexts(C25), '‘prices rise again’'],
    options: ['‘ga ro be’', '‘be ni ro’', '‘ga tu ro’', '‘be ga hu’', '‘wo ga ro’'],
    fits: (t) => t !== CBD && couldBePhrase(C25, ['prices', 'rise'], t)
  },
  groupCode(26, 'ADMKT'),
  groupCode(27, 'GTEPR'),
  groupCode(28, 'BMOKA'),
  groupCode(29, 'URGDE'),
  {
    id: id(30),
    texts: [...setTexts, 'Which letter group is coded as 2%4$7?'],
    options: ['AETRP', 'PETRA', 'OETRP', 'RETPA', 'None of these'],
    fits: (t) => t !== 'None of these' && code(t) === '2%4$7'
  },
  { id: id(31), texts: ['‘plan’ is written as ‘q4m’', '‘desk’ is written as ‘e4j’', '‘bridge’'], answer: () => ruleCode(W31, 'bridge'), fits: (t) => t === ruleCode(W31, 'bridge') },
  { id: id(32), texts: [...sentenceTexts(W32), 'What is the code for ‘market’?'], answer: () => ruleCode(W32, 'market'), fits: (t) => t === ruleCode(W32, 'market') },
  {
    id: id(33),
    texts: [...sentenceTexts(W33), 'Which word is written as ‘g5r’'],
    // A word fits when every rule that fits the examples codes it as g5r.
    fits: (t) => {
      const codes = wordRuleCodes(W33, t.replace(/[‘’]/g, ''));
      return codes.length === 1 && codes[0] === 'g5r';
    },
    options: ['‘enter’', '‘cedar’', '‘eaten’', '‘river’', '‘green’']
  }
];

// Questions answered by testing each option: the answer is the one listed option that fits.
for (const entry of NEW_CODING) {
  if (entry.options) entry.answer = () => keyedByFitting(entry, entry.options.map((text) => ({ text })));
}

/** For questions answered by testing each option, the answer is the one option that fits. */
export function keyedByFitting(entry, options) {
  const hits = options.filter((o) => entry.fits(o.text));
  if (hits.length !== 1) throw new Error(`${entry.id}: ${hits.length} options fit`);
  return hits[0].text;
}
