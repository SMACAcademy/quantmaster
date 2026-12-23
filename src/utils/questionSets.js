/**
 * Question sets: several questions on one chart, table, caselet or puzzle.
 *
 * Generated sets carry `setId` and `setPart` from the generator (generators/sets.js).
 * Authored questions repeat the shared stimulus in each question, so their sets
 * are found here: questions of one topic with the same stimulus (a chart, table or
 * figure, or a caselet of at least SET_CONTEXT_MIN characters) form a set, in the
 * order they were written.
 */

import { t } from '../i18n/index.js';

export const SET_CONTEXT_MIN = 120;

/** What a question shares with the rest of its set, or null if it stands alone. */
export function stimulusKey(question) {
  const data = [question.chart, question.table, question.figure, question.sources].filter(Boolean);
  const context = question.context || '';
  if (!data.length && context.length < SET_CONTEXT_MIN) return null;
  return `${question.topicId}|${context}|${data.length ? JSON.stringify(data) : ''}`;
}

/** Give authored questions that share a stimulus a `setId` and `setPart`. Mutates and returns the list. */
export function markAuthoredSets(questions) {
  const groups = new Map();
  for (const question of questions) {
    const key = stimulusKey(question);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(question);
  }
  for (const members of groups.values()) {
    if (members.length < 2) continue;
    members.forEach((question, index) => {
      question.setId = `set:${members[0].id}`;
      question.setPart = index;
    });
  }
  return questions;
}

/**
 * Split a list into units: each set's questions together (in set order, where the
 * set's first question was), every other question on its own.
 */
export function setUnits(questions) {
  const units = [];
  const bySet = new Map();
  for (const question of questions) {
    if (!question.setId) {
      units.push([question]);
      continue;
    }
    if (!bySet.has(question.setId)) {
      const unit = [];
      bySet.set(question.setId, unit);
      units.push(unit);
    }
    bySet.get(question.setId).push(question);
  }
  for (const unit of bySet.values()) unit.sort((a, b) => (a.setPart ?? 0) - (b.setPart ?? 0));
  return units;
}

/** The same questions with each set's members next to each other. */
export const keepSetsTogether = (questions) => setUnits(questions).flat();

/**
 * Where the question at `index` sits in a run of one set's questions, or null
 * when it stands alone: `{ first, last, size }` as 0-based positions in `list`.
 * `read(item)` gives the question of a list item (for mock papers' `{ question }`).
 */
export function setRun(list, index, read = (item) => item) {
  const setId = read(list[index])?.setId;
  if (!setId) return null;
  let first = index;
  let last = index;
  while (first > 0 && read(list[first - 1])?.setId === setId) first -= 1;
  while (last < list.length - 1 && read(list[last + 1])?.setId === setId) last += 1;
  return last > first ? { first, last, size: last - first + 1 } : null;
}

/** "Questions 6–10 are based on this graph." for a run, numbered from 1. */
export function setRunLabel(run, question) {
  const range = { from: run.first + 1, to: run.last + 1 };
  if (question.chart) return t('Questions {from}–{to} are based on this graph.', range);
  if (question.table) return t('Questions {from}–{to} are based on this table.', range);
  if (question.figure) return t('Questions {from}–{to} are based on this figure.', range);
  return t('Questions {from}–{to} are based on this information.', range);
}
