/** Build a mock paper from the app's questions and generators, and start it. */

import { t } from '../i18n/index.js';
import { navigate } from '../app/router.js';
import { confirmDialog } from '../components/Modal.js';
import { questionCount } from './patterns.js';
import { EXAM_TYPES, assemblePaper, startAttempt } from './mockEngine.js';
import { setActiveMock, unfinishedMock } from './history.js';
import { questionRepository } from '../repositories/contentRepository.js';
import { ensureAllContent } from '../services/contentGate.js';
import { ensureGenerators, generateQuestions, generateSet, questionSetsFor } from '../generators/gate.js';

/** −1/3 rather than −0.3333…; other marks as they are. */
export function formatMark(value) {
  const sign = value < 0 ? '−' : '+';
  const abs = Math.abs(value);
  for (const d of [3, 6]) {
    const n = Math.round(abs * d);
    if (Math.abs(abs * d - n) < 1e-9 && !Number.isInteger(abs * 2)) return `${sign}${n}/${d}`;
  }
  return `${sign}${Math.round(abs * 100) / 100}`;
}

export const markingText = (pattern) => {
  const { correct, wrong, typedNoNegative, freeWrongShare } = pattern.marks;
  const extra = pattern.blueprint
    .filter((section) => section.marks)
    .map((section) => `; ${section.label}: ${t('{right} right, {wrong} wrong', { right: formatMark(section.marks.correct), wrong: formatMark(section.marks.wrong) })}`)
    .join('');
  if (!wrong) return t('{right} per right answer, no negative marking', { right: formatMark(correct) }) + extra;
  if (freeWrongShare) {
    return t('{right} right; wrong answers up to {share}% of those attempted in a section cost nothing, each one beyond costs {cost}', {
      right: formatMark(correct),
      share: Math.round(freeWrongShare * 100),
      cost: formatMark(wrong).slice(1)
    });
  }
  const marks = t('{right} right, {wrong} wrong', { right: formatMark(correct), wrong: formatMark(wrong) });
  return `${marks}${typedNoNegative ? t(' (typed answers: no penalty)') : ''}${extra}`;
};

/** The template a generated question's id names ("gen:<template>:<version>:<seed>"). */
const templateIdOf = (id) => /^gen:(.+?):\d+:/.exec(id)?.[1] || null;

/** Build a paper for a pattern from the app's questions and generators. */
export function buildPaper(pattern) {
  const authored = (section) =>
    questionRepository
      .getAll()
      .filter((q) => section.topics.includes(q.topicId) && section.difficulties.includes(q.difficulty) && q.active !== false)
      .filter((q) => (!section.onlyTag || q.tags?.includes(section.onlyTag)) && (!section.skipTag || !q.tags?.includes(section.skipTag)));
  // Only the section's own difficulties (a CAT section never draws easy templates),
  // and only the question types the real paper uses.
  const generated = (section, count, avoid) =>
    generateQuestions({
      topicIds: section.topics,
      count,
      difficulties: section.difficulties,
      types: section.types || pattern.types || EXAM_TYPES,
      optionCount: pattern.optionCount || 4,
      onlyTag: section.onlyTag,
      skipTag: section.skipTag,
      usedTemplates: new Set([...avoid].map(templateIdOf).filter(Boolean))
    }).filter((q) => !avoid.has(q.id));
  // Whole question sets (one chart, caselet or puzzle) for sections built from sets.
  const asChoiceFor = (section) => ((section.types || pattern.types || EXAM_TYPES).includes('numerical_input') ? null : pattern.optionCount || 4);
  const generatedSets = (section, count, size) => {
    const asChoice = asChoiceFor(section);
    const types = section.types || pattern.types || EXAM_TYPES;
    // A set fits only if the paper uses every type in the part of it that is taken.
    const fits = (set) => set.types.slice(0, size).every((type) => types.includes(type) || (asChoice && type === 'numerical_input'));
    const kinds = questionSetsFor(section.topics).filter(
      (set) => section.difficulties.includes(set.difficulty) && set.size >= size && fits(set) && (!section.onlyTag || set.tags.includes(section.onlyTag))
    );
    const order = kinds.map((set) => [Math.random(), set]).sort((a, b) => a[0] - b[0]).map(([, set]) => set);
    return Array.from({ length: order.length ? count : 0 }, (_, i) => generateSet(order[i % order.length].id, { asChoice })?.slice(0, size)).filter(Boolean);
  };
  return assemblePaper(pattern, { authored, generated, generatedSets });
}

export function startPattern(pattern) {
  const unfinished = unfinishedMock();
  confirmDialog({
    title: t('Start {name}?', { name: pattern.name }),
    message: `${t('{n} questions in {m} minutes.', { n: questionCount(pattern), m: pattern.minutes })} ${
      pattern.lockedSections
        ? t('Each section has its own clock ({clocks}); once a section is submitted or its time runs out, you cannot go back to it.', {
            clocks: pattern.blueprint.map((s) => `${s.label} ${t('{n} min', { n: s.minutes })}`).join(', ')
          })
        : t('The clock runs for the whole section and cannot be paused.')
    } ${t('{sentence}.', { sentence: markingText(pattern) })}${
      unfinished ? ` ${t('Your unfinished {name} test will be discarded.', { name: unfinished.pattern.name })}` : ''
    }`,
    confirmLabel: 'Start the test',
    cancelLabel: 'Not now',
    onConfirm: async () => {
      await Promise.all([ensureAllContent(), ensureGenerators()]);
      const items = buildPaper(pattern);
      setActiveMock({ pattern, attempt: startAttempt(pattern, items) });
      navigate('/mock/run');
    }
  });
}

