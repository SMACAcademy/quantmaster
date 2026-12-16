/** The learner's own study plan, from their exam and date in Settings. */

import { getSettings, updateSettings } from '../app/state.js';
import { topicRepository } from '../repositories/contentRepository.js';
import { getTopicSummary } from './learningEngine.js';
import { dayKey } from '../utils/format.js';
import { getExam } from '../plan/exams.js';
import { buildStudyPlan } from '../plan/studyPlan.js';
import { mockHistory } from '../mock/history.js';

export function getExamChoice() {
  const { examId, examDate, examPlanStart } = getSettings();
  return { exam: getExam(examId), examDate: examDate || null, startDate: examPlanStart || null };
}

/** A new exam or date starts a new plan from today. */
export function setExamChoice({ examId, examDate }, today = new Date()) {
  const before = getSettings();
  const next = { examId: examId || null, examDate: examDate || null };
  const changed = next.examId !== before.examId || next.examDate !== before.examDate;
  updateSettings({ ...next, examPlanStart: changed || !before.examPlanStart ? dayKey(today) : before.examPlanStart });
}

/** The plan for today, or null when no exam (or no date) is chosen. */
export function getMyPlan(today = new Date()) {
  const { exam, examDate, startDate } = getExamChoice();
  if (!exam || !examDate) return null;
  return buildStudyPlan({
    exam,
    examDate,
    startDate,
    diagnosticTaken: mockHistory(`diagnostic-${exam.id}`).length > 0,
    today,
    topics: topicRepository.getPlayable(),
    topicState: (topicId) => {
      const summary = getTopicSummary(topicId);
      return { status: summary.status, score: summary.mastery.score };
    }
  });
}
