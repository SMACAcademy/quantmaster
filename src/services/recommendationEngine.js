/**
 * Decides what the learner should do next.
 *
 * Deliberately a transparent rule set rather than an opaque "AI" score: every
 * recommendation can state its own reason, which is what makes it trustworthy.
 */

import { getUserProgress } from '../repositories/progressRepository.js';
import { levelRepository, topicRepository } from '../repositories/contentRepository.js';
import { getWeakConcepts } from './masteryEngine.js';
import { getStreakStatus } from './gamification.js';
import { getContinueTarget, getDueFormulas, getFormulaStats } from './sessionBuilder.js';
import { getMistakes, getLevelStatus } from './learningEngine.js';
import { LEVEL_TYPE_META } from '../app/config.js';
import { t, tn } from '../i18n/index.js';

/**
 * @returns {Array<{id,title,description,reason,icon,route,tone,priority}>}
 *   sorted with the most useful action first.
 */
export function getRecommendations({ limit = 4 } = {}) {
  const progress = getUserProgress();
  const recs = [];

  const streak = getStreakStatus(progress);
  const formulaStats = getFormulaStats();
  const unresolvedMistakes = getMistakes({ includeResolved: false });
  const weak = getWeakConcepts({ limit: 3 });
  const target = getContinueTarget();
  const isNewLearner = progress.stats.questionsAnswered === 0;

  if (isNewLearner && target) {
    recs.push({
      id: 'start-here',
      title: t('Start with {topic}', { topic: target.topic.name }),
      description: target.level.title,
      reason: 'Percentages underpins most other topics, so it is the best place to begin.',
      icon: 'play',
      route: `/topics/${target.topic.id}/levels/${target.level.id}`,
      tone: 'accent',
      priority: 100
    });
  }

  if (formulaStats.due >= 3) {
    recs.push({
      id: 'due-formulas',
      title: t('Revise {formulas}', { formulas: tn(formulaStats.due, '{n} formula', '{n} formulas') }),
      description: 'Scheduled review — these are the ones you are closest to forgetting.',
      reason: 'Spaced review at the right moment is the cheapest way to retain formulas.',
      icon: 'cards',
      route: '/revise?mode=recall',
      tone: 'review',
      priority: 90
    });
  }

  if (unresolvedMistakes.length >= 3) {
    recs.push({
      id: 'retry-mistakes',
      title: tn(unresolvedMistakes.length, 'Fix {n} past mistake', 'Fix {n} past mistakes'),
      description: 'Retry the questions you have got wrong and not yet corrected.',
      reason: 'Correcting a specific mistake is worth more than answering new questions.',
      icon: 'refresh',
      route: '/mistakes',
      tone: 'mistakes',
      priority: 85
    });
  }

  if (weak.length) {
    const [a, b] = weak.map((w) => w.concept.name);
    const names = b ? t('{a} and {b}', { a, b }) : a;
    recs.push({
      id: 'weak-areas',
      title: 'Practise your weak areas',
      description: t('Starting with {names}', { names }),
      reason: 'These concepts are scoring lowest across your recent answers.',
      icon: 'target',
      route: '/practice?mode=smart',
      tone: 'default',
      priority: 80
    });
  }

  if (target && !isNewLearner) {
    const status = getLevelStatus(target.level, progress);
    const typeLabel = LEVEL_TYPE_META[target.level.type]?.label || 'Practice';
    recs.push({
      id: 'continue-level',
      title: status === 'in_progress' ? t('Continue {title}', { title: target.level.title }) : t('Next: {title}', { title: target.level.title }),
      description: `${target.topic.name} · ${t(typeLabel)}`,
      reason: 'Picking up the level you were on keeps the topic progression intact.',
      icon: 'arrowRight',
      route: `/topics/${target.topic.id}/levels/${target.level.id}`,
      tone: 'accent',
      priority: 75
    });
  }

  if (streak.repair) {
    const { length, questionsDone, questionsNeeded, daysLeft } = streak.repair;
    recs.push({
      id: 'repair-streak',
      title: t('Repair your {n}-day streak', { n: length }),
      description: `${t('Answer {needed} questions in one day ({done} so far today).', { needed: questionsNeeded, done: Math.min(questionsDone, questionsNeeded) })} ${daysLeft === 1 ? t('Last day to do it.') : tn(daysLeft, '{n} day left.', '{n} days left.')}`,
      reason: 'One long session brings a broken streak back, so a single bad day does not wipe out weeks of work.',
      icon: 'flame',
      route: '/practice',
      tone: 'challenge',
      priority: 97
    });
  }

  if (!streak.qualifiedToday && progress.stats.questionsAnswered > 0) {
    recs.push({
      id: 'keep-streak',
      title: streak.atRisk ? 'Keep your streak alive' : "Complete today's session",
      description: streak.current
        ? t('{days} so far — a short session counts.', { days: tn(streak.current, '{n} day', '{n} days') })
        : 'A few questions today is enough to start a streak.',
      reason: 'Short daily sessions retain more than occasional long ones.',
      icon: 'flame',
      route: '/practice',
      tone: 'challenge',
      priority: streak.atRisk ? 95 : 70
    });
  }

  const started = new Set(
    Object.values(progress.topics)
      .filter((entry) => entry.questionsAnswered > 0)
      .map((entry) => entry.topicId)
  );
  const nextTopic = topicRepository
    .getPlayable()
    .find((topic) => !started.has(topic.id) && levelRepository.getByTopic(topic.id).length > 0);
  if (nextTopic && started.size > 0) {
    recs.push({
      id: 'new-topic',
      title: t('Try {topic}', { topic: nextTopic.name }),
      description: nextTopic.description,
      reason: 'Broadening topics early makes mixed practice more useful later.',
      icon: 'compass',
      route: `/topics/${nextTopic.id}`,
      tone: 'default',
      priority: 55
    });
  }

  recs.push({
    id: 'daily-challenge',
    title: "Today's Challenge",
    description: 'A mixed set that changes every day.',
    reason: 'Mixing topics forces you to identify the method, not just apply it.',
    icon: 'trophy',
    route: '/practice?mode=daily',
    tone: 'challenge',
    priority: 50
  });

  return recs.sort((a, b) => b.priority - a.priority).slice(0, limit);
}

/** The single most important action — used for the big dashboard button. */
export function getPrimaryRecommendation() {
  return getRecommendations({ limit: 1 })[0] || null;
}

/** Topic-scoped advice for the topic detail screen. */
export function getTopicRecommendation(topicId) {
  const progress = getUserProgress();
  const weak = getWeakConcepts({ topicId, limit: 2 });
  const due = getDueFormulas({ topicId, limit: 5 });
  const mistakes = getMistakes({ topicId, includeResolved: false });
  const levels = levelRepository.getByTopic(topicId);

  if (mistakes.length >= 3) {
    return {
      id: 'topic-mistakes',
      title: tn(mistakes.length, 'Retry {n} mistake in this topic', 'Retry {n} mistakes in this topic'),
      route: `/practice?mode=mistakes&topic=${topicId}`,
      icon: 'refresh',
      tone: 'mistakes'
    };
  }
  if (due.length >= 3) {
    return {
      id: 'topic-formulas',
      title: tn(due.length, 'Revise {n} due formula', 'Revise {n} due formulas'),
      route: `/revise/${topicId}?mode=recall`,
      icon: 'cards',
      tone: 'review'
    };
  }
  if (weak.length) {
    return {
      id: 'topic-weak',
      title: t('Practise {name}', { name: weak[0].concept.name }),
      route: `/practice?mode=smart&topic=${topicId}`,
      icon: 'target',
      tone: 'default'
    };
  }
  const nextLevel = levels.find((level) => getLevelStatus(level, progress) !== 'completed');
  if (nextLevel) {
    return {
      id: 'topic-next-level',
      title: t('Continue: {title}', { title: nextLevel.title }),
      route: `/topics/${topicId}/levels/${nextLevel.id}`,
      icon: 'play',
      tone: 'accent'
    };
  }
  return {
    id: 'topic-mixed',
    title: 'Mixed practice in this topic',
    route: `/practice?mode=smart&topic=${topicId}`,
    icon: 'swap',
    tone: 'accent'
  };
}
