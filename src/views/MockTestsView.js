/**
 * Mock tests: full exam-pattern papers with a section clock and the exam's own
 * marking (MockRunView), then an analysis (MockResultView).
 */

import { el, render } from '../utils/dom.js';
import { relativeTime } from '../utils/format.js';
import { t, tn } from '../i18n/index.js';
import { navigate } from '../app/router.js';
import { badge, button, disclosure, linkButton, sectionHead, settingRow } from '../components/ui.js';
import { confirmDialog } from '../components/Modal.js';
import { EXAM_PAPERS, MOCK_PATTERNS, diagnosticPattern, getPattern, maxScore, questionCount, sectionPattern } from '../mock/patterns.js';
import { getExamChoice } from '../services/planService.js';
import { bestMock, mockHistory, savedResultIds, setActiveMock, unfinishedMock } from '../mock/history.js';
import { markingText, startPattern } from '../mock/startMock.js';

function patternCard(pattern) {
  const best = bestMock(pattern.id);
  const tries = mockHistory(pattern.id).length;
  return el('article.card.mock-card', {}, [
    el('div.mock-card__head', {}, [
      el('h3', { text: pattern.name }),
      badge(t('{n} Q · {m} min', { n: questionCount(pattern), m: pattern.minutes }), 'outline')
    ]),
    el('p.text-sm.text-subtle', { text: pattern.exam }),
    el('p.text-sm', { text: pattern.description }),
    el('ul.mock-card__facts', {}, [
      el('li', { text: markingText(pattern) }),
      el('li', { text: pattern.blueprint.map((s) => `${s.label} ${s.count}`).join(' · ') })
    ]),
    pattern.blueprint.length > 1 ? sectionTests(pattern) : null,
    el('div.mock-card__foot', {}, [
      el('span.text-xs.text-subtle', {
        text: best
          ? `${t('Best {score} / {max}', { score: best.score, max: maxScore(pattern) })} · ${tn(tries, '{n} attempt', '{n} attempts')}`
          : 'Not attempted yet'
      }),
      el('div.row', { style: { gap: '4px' } }, [
        linkButton('Exam-day kit', `/print/exam/${pattern.id}`, { variant: 'ghost', size: 'sm', iconName: 'printer' }),
        button('Start', { variant: 'primary', size: 'sm', iconName: 'clock', onClick: () => startPattern(pattern) })
      ])
    ])
  ]);
}

/** Each section of the paper as its own short timed test, same marking and pace. */
function sectionTests(pattern) {
  return disclosure('Sectional tests', () =>
    el(
      'div.mock-sections',
      {},
      pattern.blueprint.map((section, index) => {
        const sectionOnly = sectionPattern(pattern, index);
        const best = bestMock(sectionOnly.id);
        return el('div.mock-sections__row', {}, [
          el('span', { text: section.label }),
          el('span.text-xs.text-subtle', {
            text: [t('{n} Q · {m} min', { n: section.count, m: sectionOnly.minutes }), best ? t('best {score}/{max}', { score: best.score, max: maxScore(sectionOnly) }) : null]
              .filter(Boolean)
              .join(' · ')
          }),
          button('Start', { size: 'sm', variant: 'soft', onClick: () => startPattern(sectionOnly) })
        ]);
      })
    )
  );
}

/** The 20-minute diagnostic for the exam picked above, or a short list of all of them. */
function diagnosticSection(examId) {
  const card = (id) => {
    const pattern = diagnosticPattern(id);
    const best = bestMock(pattern.id);
    return el('article.card.mock-card', {}, [
      el('div.mock-card__head', {}, [el('h3', { text: pattern.name }), badge(t('{n} Q · {m} min', { n: questionCount(pattern), m: pattern.minutes }), 'outline')]),
      el('p.text-sm', { text: pattern.description }),
      el('div.mock-card__foot', {}, [
        el('span.text-xs.text-subtle', { text: best ? t('Last taken: {score} / {max}', { score: best.score, max: maxScore(pattern) }) : 'Not taken yet' }),
        button('Start', { variant: 'primary', size: 'sm', iconName: 'clock', onClick: () => startPattern(pattern) })
      ])
    ]);
  };
  return el('section.section', {}, [
    sectionHead('Diagnostic test', { hint: '20 minutes across every section of an exam: see where to start' }),
    examId !== 'all'
      ? el('div.grid.grid--cards', {}, [card(examId)])
      : el(
          'div.card.mock-sections',
          {},
          Object.entries(EXAM_PAPERS).map(([id, paper]) =>
            el('div.mock-sections__row', {}, [
              el('span', { text: paper.name }),
              el('span.text-xs.text-subtle', { text: bestMock(`diagnostic-${id}`) ? 'Taken' : t('{n} Q · {m} min', { n: 20, m: 20 }) }),
              button('Start', { size: 'sm', variant: 'soft', onClick: () => startPattern(diagnosticPattern(id)) })
            ])
          )
        )
  ]);
}

const GROUPS = [
  { subject: 'quant', title: 'Quantitative aptitude' },
  { subject: 'reasoning', title: 'Logical reasoning' },
  { subject: 'combined', title: 'Aptitude and reasoning together', hint: 'Placement tests and papers that mix both' }
];

/** A test left open by a reload or a closed tab, with a way back to it. */
function unfinishedBanner() {
  const unfinished = unfinishedMock();
  if (!unfinished) return null;
  const { pattern, attempt } = unfinished;
  const answered = Object.keys(attempt.responses || {}).length;
  const left = attempt.endsAt - Date.now();
  return el('div.card.mock-resume', { role: 'status' }, [
    el('div', {}, [
      el('strong', { text: t('Unfinished: {name}', { name: pattern.name }) }),
      el('p.text-sm.text-subtle', {
        text: `${t('{n} of {total} answered.', { n: answered, total: attempt.items.length })} ${
          left > 0 ? t('{n} min left on the exam clock.', { n: Math.ceil(left / 60000) }) : t('Time is up: open it to submit your answers.')
        }`
      })
    ]),
    el('div.mock-resume__actions', {}, [
      button(left > 0 ? 'Resume' : 'Submit answers', { variant: 'primary', size: 'sm', onClick: () => navigate('/mock/run') }),
      button('Discard', {
        variant: 'ghost',
        size: 'sm',
        onClick: () =>
          confirmDialog({
            title: 'Discard the unfinished test?',
            message: 'Its answers will be deleted and nothing will be scored.',
            confirmLabel: 'Discard',
            cancelLabel: 'Keep it',
            danger: true,
            onConfirm: () => {
              setActiveMock(null);
              navigate('/mock', { replace: true });
            }
          })
      })
    ])
  ]);
}

export function MockTestsView(ctx = {}) {
  const history = mockHistory().slice(0, 8);
  const kept = savedResultIds();
  const nameOf = (entry) => entry.name || getPattern(entry.patternId)?.name || entry.patternId;
  // Starts on the learner's own exam when they have chosen one.
  let examId = ctx.query?.exam || getExamChoice().exam?.id || 'all';
  const papers = el('div');

  function drawPapers() {
    const wanted = examId === 'all' ? null : new Set(EXAM_PAPERS[examId]?.patterns || []);
    const shown = MOCK_PATTERNS.filter((p) => !wanted || wanted.has(p.id));
    render(papers, [
      diagnosticSection(examId),
      ...GROUPS.map(({ subject, title, hint }) => {
        const list = shown.filter((p) => p.subject === subject);
        return list.length
          ? el('section.section', {}, [sectionHead(title, { hint: hint || null }), el('div.grid.grid--cards', {}, list.map(patternCard))])
          : null;
      })
    ]);
  }

  const picker = el(
    'select.input',
    {
      'aria-label': 'Exam',
      on: {
        change: (event) => {
          examId = event.target.value;
          drawPapers();
        }
      }
    },
    [
      el('option', { value: 'all', text: t('All exams ({n} papers)', { n: MOCK_PATTERNS.length }) }),
      ...Object.entries(EXAM_PAPERS).map(([id, paper]) => el('option', { value: id, text: paper.name }))
    ]
  );
  picker.value = EXAM_PAPERS[examId] ? examId : 'all';
  if (!EXAM_PAPERS[examId]) examId = 'all';
  drawPapers();

  const element = el('div', {}, [
    el('div.page-head', {}, [
      el('div.page-head__text', {}, [
        el('h1', { text: 'Mock tests' }),
        el('p', {
          text: 'Exam-pattern papers with the real clock and marking. Move freely between questions, mark some for review, and change answers until you submit. The analysis shows your score, time per question and what to skip next time.'
        }),
        el('p.text-xs.text-subtle', {}, [
          'Patterns follow the published exams as closely as we can, but they change: check your exam’s official notification. QuantMaster is not affiliated with any exam body. ',
          el('a', { href: '#/disclaimer', text: 'Disclaimer' })
        ])
      ])
    ]),
    unfinishedBanner(),
    el('p.text-sm.teach-invite', {}, [
      el('strong', { text: 'Teaching a batch? ' }),
      'Give everyone the same paper through one link and rank the class: ',
      el('a', { href: '#/teach', text: 'For teachers' }),
      '.'
    ]),
    el('div.card', {}, [settingRow({ title: 'Exam', description: 'Show the papers of one exam, or all of them.', control: picker })]),
    papers,
    history.length
      ? el('section.section', {}, [
          sectionHead('Recent attempts'),
          el(
            'ul.mock-history',
            {},
            history.map((entry) =>
              el('li', {}, [
                el('span', { text: nameOf(entry) }),
                el('strong', { text: `${entry.score} / ${entry.maxScore}` }),
                el('span.text-subtle', { text: t('{n}% accuracy · {attempted} attempted · {when}', { n: entry.accuracy, attempted: entry.attempted, when: relativeTime(entry.at) }) }),
                entry.id && kept.has(entry.id)
                  ? el('a.mock-history__link', { href: `#/mock/result?id=${encodeURIComponent(entry.id)}`, text: 'View analysis' })
                  : null
              ])
            )
          )
        ])
      : null
  ]);
  return { element, title: 'Mock tests' };
}
