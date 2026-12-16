/** Build a mock paper from the app's questions and generators, and start it. */

import { plural } from '../utils/format.js';
import { navigate } from '../app/router.js';
import { confirmDialog } from '../components/Modal.js';
import { questionCount } from './patterns.js';
import { EXAM_TYPES, assemblePaper, startAttempt } from './mockEngine.js';
import { setActiveMock, unfinishedMock } from './history.js';
import { questionRepository } from '../repositories/contentRepository.js';
import { ensureAllContent } from '../services/contentGate.js';
import { ensureGenerators, generateQuestions, generateSet, questionSetsFor } from '../generators/gate.js';

export const markingText = (pattern) => {
  const { correct, wrong, typedNoNegative } = pattern.marks;
  if (!wrong) return `+${correct} per right answer, no negative marking`;
  return `+${correct} right, ${String(wrong).replace('-', '−')} wrong${typedNoNegative ? ' (typed answers: no penalty)' : ''}`;
};

/** Build a paper for a pattern from the app's questions and generators. */
export function buildPaper(pattern) {
  const authored = (section) =>
    questionRepository
      .getAll()
      .filter((q) => section.topics.includes(q.topicId) && section.difficulties.includes(q.difficulty) && q.active !== false);
  // Only the section's own difficulties (a CAT section never draws easy templates),
  // and only the question types the real paper uses.
  const generated = (section, count, avoid) =>
    generateQuestions({
      topicIds: section.topics,
      count,
      difficulties: section.difficulties,
      types: pattern.types || EXAM_TYPES,
      optionCount: pattern.optionCount || 4
    }).filter((q) => !avoid.has(q.id));
  // Whole question sets (one chart, caselet or puzzle) for sections built from sets.
  const asChoice = (pattern.types || EXAM_TYPES).includes('numerical_input') ? null : pattern.optionCount || 4;
  const generatedSets = (section, count, size) => {
    const kinds = questionSetsFor(section.topics).filter((set) => section.difficulties.includes(set.difficulty) && set.size >= size);
    const order = kinds.map((set) => [Math.random(), set]).sort((a, b) => a[0] - b[0]).map(([, set]) => set);
    return Array.from({ length: order.length ? count : 0 }, (_, i) => generateSet(order[i % order.length].id, { asChoice })?.slice(0, size)).filter(Boolean);
  };
  return assemblePaper(pattern, { authored, generated, generatedSets });
}

export function startPattern(pattern) {
  const unfinished = unfinishedMock();
  confirmDialog({
    title: `Start ${pattern.name}?`,
    message: `${plural(questionCount(pattern), 'question')} in ${pattern.minutes} minutes. The clock runs for the whole section and cannot be paused. ${markingText(pattern)}.${
      unfinished ? ` Your unfinished ${unfinished.pattern.name} test will be discarded.` : ''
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

