/** Study-plan pieces shared by the dashboard and the Plan page. */

import { el } from '../utils/dom.js';
import { t, tn } from '../i18n/index.js';

import { actionTile, badge, linkButton } from './ui.js';
import { diagnosticPattern, getPattern, sectionPattern } from '../mock/patterns.js';
import { startPattern } from '../mock/startMock.js';
import { formatDay } from '../plan/studyPlan.js';

const TASK_ICONS = { diagnostic: 'clock', topic: 'book', revise: 'cards', mistakes: 'alert', mock: 'clock', section: 'target' };
const TASK_ROUTES = { revise: '/revise', mistakes: '/mistakes', mock: '/mock' };

export function planTaskTile(task) {
  const common = { title: task.label, description: task.detail || null, iconName: TASK_ICONS[task.kind] || 'target' };
  if (task.kind === 'topic') return actionTile({ ...common, href: `/topics/${task.topicId}` });
  if (task.kind === 'section') {
    const { patternId, index } = task.section;
    return actionTile({ ...common, tone: 'challenge', onClick: () => startPattern(sectionPattern(getPattern(patternId), index)) });
  }
  if (task.kind === 'diagnostic') {
    return actionTile({ ...common, tone: 'challenge', onClick: () => startPattern(diagnosticPattern(task.examId)) });
  }
  return actionTile({ ...common, href: TASK_ROUTES[task.kind] || '/practice' });
}

export function daysLeftText(daysLeft) {
  if (daysLeft < 0) return t('Exam date passed');
  if (daysLeft === 0) return t('Exam day');
  return tn(daysLeft, '{n} day to go', '{n} days to go');
}

/** The dashboard's plan card: where the learner is and what to do today. */
export function planCard(plan) {
  const { current } = plan;
  return el('div.card.plan-card', {}, [
    el('div.plan-card__head', {}, [
      el('div', { style: { flex: 1, minWidth: 0 } }, [
        el('div.text-xs.text-subtle', { text: t('Your plan · {exam}', { exam: plan.exam.name }) }),
        el('h3', {
          text: current
            ? t('{phase} until {date}', { phase: t(current.name), date: formatDay(current.end) })
            : plan.daysLeft === 0
              ? 'Exam day: all the best'
              : 'Set your next exam date'
        })
      ]),
      badge(daysLeftText(plan.daysLeft), plan.daysLeft <= 7 ? 'warning' : 'accent', { icon: 'calendar' })
    ]),
    current ? phaseStrip(plan) : null,
    plan.tasks.length ? el('div.stack', {}, plan.tasks.slice(0, 2).map(planTaskTile)) : null,
    el('div.row', { style: { marginTop: '12px' } }, [linkButton('See the full plan', '/plan', { variant: 'ghost', size: 'sm', iconName: 'arrowRight' })])
  ]);
}

/** Phases as one bar, each part as wide as its days, the current one marked. */
export function phaseStrip(plan) {
  const total = plan.phases.reduce((sum, p) => sum + p.days, 0);
  return el(
    'div.plan-strip',
    { role: 'list', 'aria-label': 'Plan phases' },
    plan.phases.map((phase) =>
      el(
        'div',
        {
          role: 'listitem',
          class: `plan-strip__part plan-strip__part--${phase.id} ${phase === plan.current ? 'is-current' : ''}`.trim(),
          style: { flexGrow: String(phase.days / total) },
          title: t('{phase}: {start} to {end}', { phase: t(phase.name), start: formatDay(phase.start), end: formatDay(phase.end) })
        },
        [el('span', { text: phase.name })]
      )
    )
  );
}

/** Shown on the dashboard before an exam is chosen. */
export function examPromptCard() {
  return actionTile({
    title: 'Preparing for an exam?',
    description: 'Tell QuantMaster which one and when, and get a plan: learn, sectional tests, mocks, then revision.',
    iconName: 'calendar',
    href: '/plan',
    tone: 'review'
  });
}
