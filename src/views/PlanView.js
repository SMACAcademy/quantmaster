/**
 * Your study plan: pick the exam and its date, then see the phases from today
 * to the exam, what to do today, and how each exam topic stands.
 */

import { el, render } from '../utils/dom.js';
import { tn, t } from '../i18n/index.js';
import { dayKey } from '../utils/format.js';
import { badge, emptyState, progressBar, sectionHead, settingRow, statTile } from '../components/ui.js';
import { daysLeftText, phaseStrip, planTaskTile } from '../components/PlanCard.js';
import { EXAMS, examTopicWeights } from '../plan/exams.js';
import { formatDay } from '../plan/studyPlan.js';
import { getExamChoice, getMyPlan, setExamChoice } from '../services/planService.js';

export function PlanView() {
  const root = el('div');

  function draw() {
    const choice = getExamChoice();
    const plan = getMyPlan();
    render(root, [
      el('div.page-head', {}, [
        el('div.page-head__text', {}, [
          el('h1', { text: 'Your study plan' }),
          el('p', { text: 'Choose your exam and its date. The plan shares the days out: learn the topics, then sectional tests, then full mocks, then revision.' })
        ]),
        plan ? badge(daysLeftText(plan.daysLeft), plan.daysLeft <= 7 ? 'warning' : 'accent', { icon: 'calendar' }) : null
      ]),
      el('section.section', {}, [el('div.card', {}, examPicker(choice, draw))]),
      plan ? planBody(plan) : choice.exam ? noDateNote() : null
    ]);
  }

  draw();
  return { element: root, title: 'Study plan' };
}

function examPicker(choice, redraw) {
  const select = el(
    'select.input',
    {
      'aria-label': 'Exam',
      on: {
        change: (event) => {
          setExamChoice({ examId: event.target.value, examDate: getExamChoice().examDate });
          redraw();
        }
      }
    },
    [
      el('option', { value: '', text: 'Not chosen' }),
      ...EXAMS.map((exam) => el('option', { value: exam.id, text: exam.name }))
    ]
  );
  select.value = choice.exam?.id || '';

  const date = el('input.input', {
    type: 'date',
    min: dayKey(new Date()),
    value: choice.examDate || '',
    'aria-label': 'Exam date',
    on: {
      change: (event) => {
        setExamChoice({ examId: getExamChoice().exam?.id, examDate: event.target.value });
        redraw();
      }
    }
  });

  return [
    settingRow({ title: 'Exam', description: 'The papers and topics your plan follows.', control: select }),
    settingRow({ title: 'Exam date', description: 'Your best guess is fine; change it any time.', control: date })
  ];
}

function noDateNote() {
  return emptyState({
    title: 'Add the exam date',
    body: 'With a date, the plan can share out the days between learning, tests, mocks and revision.',
    iconName: 'calendar'
  });
}

function planBody(plan) {
  if (!plan.current) {
    return el('section.section', {}, [
      emptyState({
        title: plan.daysLeft === 0 ? 'Exam day: all the best' : 'That date has passed',
        body:
          plan.daysLeft === 0
            ? 'Read every question to the end, skip what is slow, and come back to it if time allows.'
            : 'Set the date of your next exam for a fresh plan. Your progress stays as it is.',
        iconName: plan.daysLeft === 0 ? 'trophy' : 'calendar'
      })
    ]);
  }

  return el('div', {}, [
    el('section.section', {}, [
      el('div.stat-grid', {}, [
        statTile(plan.daysLeft, plan.daysLeft === 1 ? 'Day left' : 'Days left'),
        statTile(`${plan.topics.mastered}/${plan.topics.total}`, 'Exam topics mastered'),
        statTile(plan.current.name, t('Until {date}', { date: formatDay(plan.current.end) }))
      ])
    ]),

    el('section.section', {}, [
      sectionHead('Today', { hint: plan.pace || plan.current.blurb }),
      el('div.stack', {}, plan.tasks.map(planTaskTile))
    ]),

    el('section.section', {}, [
      sectionHead('Phases', { hint: t('{start} to {end}, then the exam', { start: formatDay(plan.phases[0].start), end: formatDay(plan.phases[plan.phases.length - 1].end) }) }),
      phaseStrip(plan),
      el(
        'ol.plan-phases',
        {},
        plan.phases.map((phase) =>
          el('li', { class: `plan-phases__item ${phase === plan.current ? 'is-current' : ''}`.trim() }, [
            el('div.row', {}, [
              el('strong', { text: phase.name }),
              phase === plan.current ? badge('Now', 'accent') : null,
              el('span.flex-1'),
              el('span.text-sm.text-subtle', {
                text: `${formatDay(phase.start)} – ${formatDay(phase.end)} · ${tn(phase.days, '{n} day', '{n} days')}`
              })
            ]),
            el('p.text-sm.text-muted', { text: phase.blurb })
          ])
        )
      )
    ]),

    topicsSection(plan)
  ]);
}

function topicsSection(plan) {
  const weights = examTopicWeights(plan.exam);
  const rows = [...plan.topics.toLearn].sort((a, b) => b.weight - a.weight);
  const totalWeight = [...weights.values()].reduce((sum, w) => sum + w, 0);
  return el('section.section', {}, [
    sectionHead('Topics still to master', {
      hint: rows.length ? 'Most-asked first. The share is of the questions in your exam\'s papers.' : 'All mastered'
    }),
    rows.length
      ? el(
          'div.card.plan-topics',
          {},
          rows.map((row) =>
            el('a.plan-topics__row', { href: `#/topics/${row.topic.id}`, style: { color: 'inherit' } }, [
              el('span.plan-topics__name', { text: row.topic.name }),
              el('span.text-xs.text-subtle', { text: t('{n}% of papers', { n: Math.max(1, Math.round((row.weight / totalWeight) * 100)) }) }),
              el('div.plan-topics__bar', {}, [progressBar(row.score, { size: 'sm', label: t('{topic} mastery {n}%', { topic: row.topic.name, n: Math.round(row.score) }) })])
            ])
          )
        )
      : emptyState({ title: 'Every exam topic is mastered', body: 'Spend the time on sectional tests and mocks.', iconName: 'trophy' })
  ]);
}
