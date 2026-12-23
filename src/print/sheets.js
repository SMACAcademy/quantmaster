/**
 * What goes on each printable sheet. Pure functions of the content (and, for the
 * personal sheets, of the learner's progress), so tests can check them without a
 * browser; src/views/PrintView.js lays them out.
 */

import { conceptRepository, formulaRepository, levelRepository, questionRepository, topicRepository } from '../repositories/contentRepository.js';
import { getAllFormulaReviews } from '../repositories/progressRepository.js';
import { getMistakes } from '../services/learningEngine.js';
import { describeCorrectAnswer, isChoiceType } from '../services/quizEngine.js';
import { displayOptions } from '../services/optionOrder.js';
import { generateFromTemplate, templatesForTopic } from '../generators/gate.js';
import { createRng } from '../generators/core.js';
import { hashString } from '../utils/format.js';
import { keepSetsTogether } from '../utils/questionSets.js';
import { getPattern, questionCount, maxScore } from '../mock/patterns.js';
import { EXAM_KITS } from '../data/examKits.js';
import { isPartType } from '../utils/questionParts.js';

const DIFFICULTY_RANK = { easy: 0, medium: 1, complex: 2, hard: 3 };
const LETTERS = 'abcdefgh';

/** Core cards first, then easier before harder; otherwise the authored order. */
function byImportance(cards) {
  return cards
    .map((card, index) => ({ card, index }))
    .sort(
      (a, b) =>
        Number(Boolean(b.card.tags?.includes('core'))) - Number(Boolean(a.card.tags?.includes('core'))) ||
        (DIFFICULTY_RANK[a.card.difficulty] ?? 1) - (DIFFICULTY_RANK[b.card.difficulty] ?? 1) ||
        a.index - b.index
    )
    .map(({ card }) => card);
}

/* ------------------------------ questions on paper ------------------------------ */

/** Types that print as a stem, something to mark (lettered options, a blank, a grid of parts) and a one-line answer. */
export function isPrintable(question) {
  return Boolean(question) && (isChoiceType(question.type) || question.type === 'multiple_choice' || question.type === 'numerical_input' || isPartType(question.type));
}

/**
 * A question as printed: options in the order the app shows them, so a printed
 * letter matches the one on screen, and the answer as letters and text.
 */
export function paperQuestion(question) {
  const options = question.options ? displayOptions(question) : [];
  const correct = new Set(question.correctAnswer || []);
  const letters = options.map((option, index) => (correct.has(option.id) ? LETTERS[index] : null)).filter(Boolean);
  const text = describeCorrectAnswer(question);
  return {
    id: question.id,
    question,
    options: options.map((option, index) => ({ letter: LETTERS[index], text: option.text })),
    answer: letters.length ? `(${letters.join(', ')}) ${options.filter((o) => correct.has(o.id)).map((o) => o.text).join(', ')}` : text,
    steps: question.solutionSteps || [],
    method: question.method || '',
    examWay: question.examWay || '',
    explanation: question.explanation || ''
  };
}

// A summary's examples should be worked problems, not recognition or true/false checks.
const WORKED_TYPES = new Set(['single_choice', 'numerical_input']);
const hasPicture = (question) => Boolean(question.table || question.chart || question.figure || question.context);
const pictureKey = (question) => JSON.stringify([question.table, question.chart, question.figure, question.context]);

/* ------------------------------ one-page topic summary ------------------------------ */

/**
 * Limits from the fullest summary to the barest. The page tries each in turn
 * until the sheet fits on one side of A4 (see fitToPage in printPage.js).
 */
export const SUMMARY_LIMITS = [
  { formulas: 8, shortcuts: 5, traps: 3, solved: 2, selfTest: 3 },
  { formulas: 8, shortcuts: 4, traps: 3, solved: 2, selfTest: 3 },
  { formulas: 7, shortcuts: 3, traps: 3, solved: 2, selfTest: 3 },
  { formulas: 6, shortcuts: 3, traps: 3, solved: 1, selfTest: 3 },
  { formulas: 6, shortcuts: 2, traps: 2, solved: 1, selfTest: 2 },
  { formulas: 5, shortcuts: 2, traps: 2, solved: 1, selfTest: 2 },
  { formulas: 4, shortcuts: 1, traps: 2, solved: 1, selfTest: 1 },
  { formulas: 3, shortcuts: 1, traps: 1, solved: 0, selfTest: 1 }
];

/**
 * The one-page summary of a topic: the big idea, key formulas, shortcuts, the
 * traps (wrong way → right way), solved examples with their steps and quick
 * method, and a short self-test with its answers.
 */
export function topicSummary(topicId, limits = SUMMARY_LIMITS[0]) {
  const topic = topicRepository.getById(topicId);
  if (!topic) return null;
  const formulas = byImportance(formulaRepository.getByTopic(topicId, 'formula'));
  const shortcuts = byImportance(formulaRepository.getByTopic(topicId, 'shortcut'));
  const traps = byImportance(formulaRepository.getByTopic(topicId).filter((card) => card.commonMistake));

  // Questions that read well in a small space come first: no table, chart, figure
  // or shared setup, and short. Topics where every question needs one (data
  // interpretation, geometry, puzzles) use those, drawn on the sheet.
  const size = (q) => q.question.length + (q.context?.length || 0) + (q.table || q.chart || q.figure ? 400 : 0);
  const candidates = questionRepository
    .getByTopic(topicId)
    .filter((q) => q.active !== false && WORKED_TYPES.has(q.type))
    .sort((a, b) => a.id.localeCompare(b.id));
  const offMedium = (q) => Math.abs((DIFFICULTY_RANK[q.difficulty] ?? 1) - 1);
  const solved = candidates
    .filter((q) => (q.solutionSteps || []).length >= 2)
    .sort(
      (a, b) =>
        Number(hasPicture(a)) - Number(hasPicture(b)) ||
        offMedium(a) - offMedium(b) ||
        size(a) + a.solutionSteps.join(' ').length - (size(b) + b.solutionSteps.join(' ').length) ||
        a.id.localeCompare(b.id)
    )
    .slice(0, limits.solved);
  const used = new Set(solved.map((q) => q.id));
  // A self-test question on the same chart or setup as a solved example can point
  // to it instead of drawing it again, so those come before questions with new pictures.
  const shown = new Set(solved.filter(hasPicture).map(pictureKey));
  const pictureCost = (q) => (!hasPicture(q) ? 0 : shown.has(pictureKey(q)) ? 1 : 2);
  const tooHard = (q) => Number((DIFFICULTY_RANK[q.difficulty] ?? 1) > 1);
  const selfTest = candidates
    .filter((q) => !used.has(q.id))
    .sort((a, b) => pictureCost(a) - pictureCost(b) || tooHard(a) - tooHard(b) || size(a) - size(b) || a.id.localeCompare(b.id))
    .slice(0, limits.selfTest);

  return {
    topic,
    bigIdea: topic.description,
    why: topic.whyItMatters || '',
    formulas: formulas.slice(0, limits.formulas),
    shortcuts: shortcuts.slice(0, limits.shortcuts),
    traps: traps.slice(0, limits.traps).map((card) => ({ title: card.title, wrong: card.commonMistake, right: card.formula })),
    solved: solved.map(paperQuestion),
    selfTest: selfTest.map((q) => ({ ...paperQuestion(q), seeSolved: hasPicture(q) && shown.has(pictureKey(q)) })),
    counts: { formulas: formulas.length, shortcuts: shortcuts.length, traps: traps.length }
  };
}

/* ------------------------------ night-before master sheet ------------------------------ */

/**
 * Every topic in a few lines, grouped by subject: the two most important formulas
 * and the commonest trap. `perTopic` lowers the formula count if it must fit fewer pages.
 * A topic whose lines would run past `maxChars` keeps only its most important formula,
 * so the sheet still fits on four sides as topics are added.
 */
const masterLength = (cards, trap) => cards.reduce((sum, card) => sum + `${card.title}: ${card.formula}`.length, 0) + (trap ? trap.length : 0);

export function masterSheet({ perTopic = 2, maxChars = 320 } = {}) {
  return topicRepository
    .getCategories()
    .map((category) => ({
      category,
      topics: topicRepository
        .getByCategory(category.id)
        .map((topic) => {
          const cards = byImportance(formulaRepository.getByTopic(topic.id));
          let formulas = byImportance(formulaRepository.getByTopic(topic.id, 'formula')).slice(0, perTopic);
          const trapCard = cards.find((card) => card.commonMistake) || null;
          const trap = trapCard ? trapCard.commonMistake : null;
          if (formulas.length > 1 && masterLength(formulas, trap) > maxChars) formulas = formulas.slice(0, 1);
          return { topic, formulas: formulas.length ? formulas : cards.slice(0, 1), trap };
        })
        .filter((entry) => entry.formulas.length)
    }))
    .filter((group) => group.topics.length);
}

/** Every formula and shortcut card, A to Z by title, with its topic. */
export function formulaIndex() {
  const topics = new Map(topicRepository.getAll().map((topic) => [topic.id, topic]));
  return topicRepository
    .getAll()
    .flatMap((topic) => formulaRepository.getByTopic(topic.id))
    .map((card) => ({ card, topic: topics.get(card.topicId) }))
    .sort((a, b) => a.card.title.localeCompare(b.card.title, 'en', { sensitivity: 'base' }) || a.topic.name.localeCompare(b.topic.name));
}

/* ------------------------------ exam-day kit ------------------------------ */

const roundHalf = (value) => Math.round(value * 2) / 2;

/** The average marks a guess earns when `k` options are still possible. */
export function guessValue(marks, k) {
  return marks.correct / k + (marks.wrong * (k - 1)) / k;
}

/**
 * The exam-day kit for a mock pattern: section order and minutes, when a guess
 * pays, how many attempts a target score needs at a given accuracy, and what to skip.
 */
export function examKit(patternId) {
  const pattern = getPattern(patternId);
  if (!pattern) return null;
  const advice = EXAM_KITS[patternId] || { order: pattern.blueprint.map((s) => s.label), skip: [], notes: [] };
  const total = questionCount(pattern);
  const max = maxScore(pattern);
  // About a tenth of the time (at least a minute) is kept for the second pass; the
  // sections share the rest by question count, and the reserve takes what rounding leaves.
  const working = pattern.minutes - Math.max(1, roundHalf(pattern.minutes * 0.1));
  // Locked sections run in the paper's order on their own clocks: each keeps its
  // own tenth for a second pass, since there is no coming back later.
  const sections = pattern.lockedSections
    ? pattern.blueprint.map((section) => ({
        label: section.label,
        count: section.count,
        minutes: section.minutes - Math.max(0.5, roundHalf(section.minutes * 0.1))
      }))
    : advice.order.map((label) => {
        const section = pattern.blueprint.find((s) => s.label === label);
        return { label, count: section.count, minutes: Math.max(0.5, roundHalf((section.count / total) * working)) };
      });
  const reserve = pattern.minutes - sections.reduce((sum, s) => sum + s.minutes, 0);
  const options = pattern.optionCount || 4;
  const guess = Array.from({ length: options - 1 }, (_, i) => options - i).map((k) => ({ remaining: k, value: guessValue(pattern.marks, k) }));
  const paysFrom = guess.find((g) => g.value > 1e-9)?.remaining ?? null;
  const accuracies = [0.7, 0.8, 0.9];
  const targets = [0.4, 0.5, 0.6].map((share) => {
    const score = share * max;
    return {
      share,
      score,
      attempts: accuracies.map((accuracy) => {
        const perAttempt = accuracy * pattern.marks.correct + (1 - accuracy) * pattern.marks.wrong;
        const needed = Math.ceil(score / perAttempt - 1e-9);
        return { accuracy, attempts: needed <= total ? needed : null };
      })
    };
  });
  return {
    pattern,
    total,
    max,
    secondsPerQuestion: Math.round((pattern.minutes * 60) / total),
    reserve,
    sections,
    locked: Boolean(pattern.lockedSections),
    options,
    guess,
    paysFrom,
    negative: pattern.marks.wrong < 0,
    targets,
    accuracies,
    skip: advice.skip,
    notes: advice.notes
  };
}

/* ------------------------------ worksheets ------------------------------ */

// Crockford's base 32: no I, L, O or U, so a code copied by hand reads back the same.
const CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const base32 = (value, length) => {
  let out = '';
  let n = value >>> 0;
  for (let i = 0; i < length; i++) {
    out = CODE_ALPHABET[n % 32] + out;
    n = Math.floor(n / 32);
  }
  return out;
};
export const WORKSHEET_SIZE = 12;

/** Three characters naming a topic in a worksheet code; a test checks no two topics share one. */
export const topicTag = (topicId) => base32(hashString(`worksheet:${topicId}`), 3);

/**
 * The questions of worksheet `seed` for a topic: written questions first, chosen
 * by the seed and then ordered easy to hard; generated ones fill in when a topic
 * has too few. The same topic and seed always give the same sheet.
 */
export function worksheetQuestions(topicId, seed, size = WORKSHEET_SIZE) {
  const rng = createRng(hashString(`${topicId}:${seed}`));
  const authored = rng
    .shuffle(questionRepository.getByTopic(topicId).filter((q) => q.active !== false && isPrintable(q)).sort((a, b) => a.id.localeCompare(b.id)))
    .slice(0, size);
  const questions = [...authored];
  const templates = templatesForTopic(topicId)
    .slice()
    .sort((a, b) => a.id.localeCompare(b.id));
  const seen = new Set(questions.map((q) => q.question));
  for (let tries = 0; questions.length < size && templates.length && tries < size * 6; tries++) {
    const generated = generateFromTemplate(rng.pick(templates).id, rng.int(1, 2 ** 31 - 2));
    if (generated && isPrintable(generated) && !seen.has(generated.question)) {
      seen.add(generated.question);
      questions.push(generated);
    }
  }
  const easyFirst = questions
    .map((question, index) => ({ question, index }))
    .sort((a, b) => (DIFFICULTY_RANK[a.question.difficulty] ?? 1) - (DIFFICULTY_RANK[b.question.difficulty] ?? 1) || a.index - b.index)
    .map(({ question }) => question);
  // A set's questions (one chart or caselet) print together, so its data prints once.
  return keepSetsTogether(easyFirst);
}

/** Two characters that change whenever the sheet's questions change, so an old paper copy can be noticed. */
const setCheck = (questions) => base32(hashString(questions.map((q) => `${q.id}:${q.version ?? 1}`).join(',')), 2);

export function worksheetCode(topicId, seed, questions = worksheetQuestions(topicId, seed)) {
  return `${topicTag(topicId)}-${seed}-${setCheck(questions)}`;
}

/** A fresh 4-digit worksheet number. */
export const newWorksheetSeed = (random = Math.random) => 1000 + Math.floor(random() * 9000);

const cleanCode = (raw) =>
  String(raw || '')
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .replace(/[IL]/g, '1')
    .replace(/O/g, '0');

/** The topic a worksheet code names, before its content is loaded; null if none. */
export function worksheetTopic(raw) {
  const match = /^([0-9A-Z]{3})\d{4}/.exec(cleanCode(raw));
  return match ? topicRepository.getAll().find((t) => topicTag(t.id) === match[1]) || null : null;
}

/**
 * Reads a code typed from paper ("k7q 4821 3f" works too). Returns the topic,
 * seed and questions, and `changed` when the content has been updated since the
 * sheet was printed; null when the code names no topic.
 */
export function readWorksheetCode(raw) {
  const clean = cleanCode(raw);
  const match = /^([0-9A-Z]{3})(\d{4})([0-9A-Z]{2})?$/.exec(clean);
  if (!match) return null;
  const [, tag, seedText, check] = match;
  const topic = topicRepository.getAll().find((t) => topicTag(t.id) === tag);
  if (!topic) return null;
  const seed = Number(seedText);
  const questions = worksheetQuestions(topic.id, seed);
  if (!questions.length) return null;
  return { topic, seed, questions, code: worksheetCode(topic.id, seed, questions), changed: Boolean(check) && check !== setCheck(questions) };
}

/* ------------------------------ personal sheets ------------------------------ */

/** Questions answered wrongly and not yet put right, newest first, as printable questions. */
export function mistakeSheet(limit = 20) {
  return getMistakes({ includeResolved: false })
    .filter((entry) => isPrintable(entry.question))
    .slice(0, limit)
    .map((entry) => ({ ...paperQuestion(entry.question), topic: entry.topic, timesWrong: entry.record.timesWrong }));
}

/** Formula and shortcut cards most often forgotten in review: lapses first, then misses. */
export function forgottenCards(limit = 30) {
  return Object.values(getAllFormulaReviews() || {})
    .filter((state) => (state.lapses || 0) + (state.incorrectCount || 0) > 0)
    .map((state) => ({ state, card: formulaRepository.getById(state.itemId) }))
    .filter((entry) => entry.card)
    .sort(
      (a, b) =>
        (b.state.lapses || 0) - (a.state.lapses || 0) ||
        (b.state.incorrectCount || 0) - (b.state.correctCount || 0) - ((a.state.incorrectCount || 0) - (a.state.correctCount || 0)) ||
        a.card.title.localeCompare(b.card.title)
    )
    .slice(0, limit)
    .map(({ state, card }) => ({ card, topic: topicRepository.getById(card.topicId), lapses: state.lapses || 0, misses: state.incorrectCount || 0 }));
}

/* ------------------------------ topic notes ------------------------------ */

/** The lessons of a topic in level order, for printing as notes. */
export function topicNotes(topicId) {
  const topic = topicRepository.getById(topicId);
  if (!topic) return null;
  const levels = levelRepository
    .getByTopic(topicId)
    .slice()
    .sort((a, b) => a.order - b.order)
    .filter((level) => level.lesson?.blocks?.length);
  return { topic, levels, concepts: conceptRepository.getByTopic(topicId) };
}
