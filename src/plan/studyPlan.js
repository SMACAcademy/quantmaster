/**
 * A phased plan from today to the exam: learn → sectional tests → full mocks → revise.
 *
 * Pure: the caller passes today's date, the exam, the playable topics and each
 * topic's mastery, so the same inputs always give the same plan (and tests can
 * fix the date).
 */

import { addDays, dayKey, daysBetween } from '../utils/format.js';
import { examSections, examTopicWeights } from './exams.js';
import { dateLocale, t } from '../i18n/index.js';

export const PHASES = {
  learn: {
    name: 'Learn',
    blurb: 'Work through the topics your exam sets, foundations first, until each one is mastered.'
  },
  sectional: {
    name: 'Sectional tests',
    blurb: 'Timed tests on one section at a time, at exam speed, weakest section first.'
  },
  mocks: {
    name: 'Full mocks',
    blurb: 'Whole papers under the real clock and marking. Read every analysis and fix what it shows.'
  },
  revise: {
    name: 'Revise',
    blurb: 'Formulas, shortcuts and your own mistakes. No new topics now; keep one light mock.'
  }
};

/** A 'YYYY-MM-DD' key read as a local date (new Date('YYYY-MM-DD') would be UTC). */
export function parseDayKey(key) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key || '');
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return dayKey(date) === key ? date : null;
}

/** '2027-03-14' → '14 Mar' (in the learner's locale). */
export function formatDay(key, options = { day: 'numeric', month: 'short' }) {
  const date = parseDayKey(key);
  return date ? date.toLocaleDateString(dateLocale(), options) : key;
}

/**
 * How the days before the exam are shared out. Short runs skip learning and
 * go straight to mocks; every plan ends with revision.
 * Returns [{ id, days }] with no empty phases.
 */
export function splitDays(daysLeft) {
  if (daysLeft <= 0) return [];
  let parts;
  if (daysLeft < 7) {
    const revise = Math.min(2, daysLeft);
    parts = { learn: 0, sectional: 0, mocks: daysLeft - revise, revise };
  } else {
    const revise = Math.min(14, Math.max(2, Math.round(daysLeft * 0.1)));
    const mocks = Math.max(2, Math.round(daysLeft * 0.2));
    const sectional = Math.max(2, Math.round(daysLeft * 0.2));
    parts = { learn: daysLeft - revise - mocks - sectional, sectional, mocks, revise };
  }
  return ['learn', 'sectional', 'mocks', 'revise']
    .filter((id) => parts[id] > 0)
    .map((id) => ({ id, days: parts[id] }));
}

/**
 * @param {object} args
 * @param {object} args.exam          an entry of EXAMS
 * @param {string} args.examDate      'YYYY-MM-DD'
 * @param {string} [args.startDate]   'YYYY-MM-DD' the plan was made; phases are fixed from it
 * @param {Date}   [args.today]
 * @param {Array}  args.topics        playable topics ({ id, name, sortOrder })
 * @param {(id: string) => { status: string, score: number }} args.topicState
 * @param {boolean} [args.diagnosticTaken]  whether the exam's diagnostic test has been taken
 */
export function buildStudyPlan({ exam, examDate, startDate = null, today = new Date(), topics, topicState, diagnosticTaken = true }) {
  const date = parseDayKey(examDate);
  if (!exam || !date) return null;
  const daysLeft = daysBetween(today, date);
  // Phases run from the day the plan was made, so they move on as the days pass.
  const start = parseDayKey(startDate);
  const from = start && daysBetween(start, today) >= 0 ? start : today;
  const todayKey = dayKey(today);

  const weights = examTopicWeights(exam);
  const examTopics = topics
    .filter((topic) => weights.has(topic.id))
    .map((topic) => ({ topic, weight: weights.get(topic.id), ...topicState(topic.id) }));
  const mastered = examTopics.filter((t) => t.status === 'mastered').length;
  // Foundations first (curriculum order), but finish what is already started.
  const toLearn = examTopics
    .filter((t) => t.status !== 'mastered')
    .sort(
      (a, b) =>
        Number(started(b)) - Number(started(a)) ||
        a.topic.sortOrder - b.topic.sortOrder
    );

  let offset = 0;
  const phases = splitDays(daysBetween(from, date)).map((part) => {
    const phase = {
      ...part,
      ...PHASES[part.id],
      start: dayKey(addDays(from, offset)),
      end: dayKey(addDays(from, offset + part.days - 1))
    };
    offset += part.days;
    return phase;
  });
  const current = daysLeft > 0 ? phases.find((p) => p.start <= todayKey && todayKey <= p.end) || null : null;

  const plan = {
    exam,
    examDate,
    daysLeft,
    phases,
    current,
    topics: { total: examTopics.length, mastered, toLearn },
    tasks: []
  };
  if (!current) return plan;

  if (current.id === 'learn') {
    const daysToGo = daysBetween(today, parseDayKey(current.end)) + 1;
    const perWeek = Math.max(1, Math.ceil((toLearn.length * 7) / daysToGo));
    plan.pace = toLearn.length
      ? t('{n} topics to go: about {week} a week to finish learning by {date}.', { n: toLearn.length, week: perWeek, date: formatDay(current.end) })
      : 'Every exam topic is mastered. Move on to sectional tests early.';
    if (!diagnosticTaken) {
      plan.tasks.push({ kind: 'diagnostic', examId: exam.id, label: 'Take the 20-minute diagnostic', detail: 'Every section once, so the plan knows where you stand' });
    }
    for (const next of toLearn.slice(0, 2)) {
      plan.tasks.push({ kind: 'topic', topicId: next.topic.id, label: t('Learn {topic}', { topic: next.topic.name }), detail: started(next) ? 'Carry on' : 'Start' });
    }
    plan.tasks.push({ kind: 'revise', label: 'Revise due formulas' });
  } else if (current.id === 'sectional') {
    const section = weakestSection(exam, topicState);
    if (section) {
      plan.tasks.push({
        kind: 'section',
        section,
        label: t('Sectional test: {section}', { section: section.label }),
        detail: t("{n} questions at the paper's pace, real marking", { n: section.count })
      });
    }
    plan.tasks.push({ kind: 'mistakes', label: 'Fix the mistakes it shows' });
  } else if (current.id === 'mocks') {
    plan.tasks.push({ kind: 'mock', label: 'Take a full mock', detail: 'Then read its analysis' });
    plan.tasks.push({ kind: 'mistakes', label: 'Redo the questions you got wrong' });
  } else {
    plan.tasks.push({ kind: 'revise', label: 'Revise formulas and shortcuts' });
    plan.tasks.push({ kind: 'mistakes', label: 'Go over your mistakes' });
  }
  return plan;
}

function started(t) {
  return t.status === 'in_progress' || t.status === 'revising';
}

/** The section whose topics are least mastered (ties: the bigger section). */
export function weakestSection(exam, topicState) {
  let best = null;
  for (const section of examSections(exam)) {
    const scores = section.topics.map((id) => topicState(id).score || 0);
    const average = scores.reduce((sum, s) => sum + s, 0) / scores.length;
    if (!best || average < best.average || (average === best.average && section.count > best.section.count)) {
      best = { section, average };
    }
  }
  return best?.section || null;
}
