/**
 * Mock tests: full exam-pattern papers with a section clock and the exam's own
 * marking (MockRunView), then an analysis (MockResultView).
 */

import { el } from '../utils/dom.js';
import { plural, relativeTime } from '../utils/format.js';
import { navigate } from '../app/router.js';
import { badge, button, disclosure, linkButton, sectionHead } from '../components/ui.js';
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
      badge(`${questionCount(pattern)} Q · ${pattern.minutes} min`, 'outline')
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
        text: best ? `Best ${best.score} / ${maxScore(pattern)} · ${plural(tries, 'attempt')}` : 'Not attempted yet'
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
            text: `${section.count} Q · ${sectionOnly.minutes} min${best ? ` · best ${best.score}/${maxScore(sectionOnly)}` : ''}`
          }),
          button('Start', { size: 'sm', variant: 'soft', onClick: () => startPattern(sectionOnly) })
        ]);
      })
    )
  );
}

/** The 20-minute diagnostics, the learner's own exam first. */
function diagnosticSection() {
  const mine = getExamChoice().exam?.id;
  const ids = Object.keys(EXAM_PAPERS).sort((a, b) => Number(b === mine) - Number(a === mine));
  return el('section.section', {}, [
    sectionHead('Diagnostic tests', { hint: '20 minutes across every section of an exam: see where to start' }),
    el(
      'div.grid.grid--cards',
      {},
      ids.map((id) => {
        const pattern = diagnosticPattern(id);
        const best = bestMock(pattern.id);
        return el('article.card.mock-card', {}, [
          el('div.mock-card__head', {}, [
            el('h3', { text: pattern.name }),
            id === mine ? badge('Your exam', 'accent') : badge(`${questionCount(pattern)} Q · ${pattern.minutes} min`, 'outline')
          ]),
          el('p.text-sm', { text: pattern.description }),
          el('div.mock-card__foot', {}, [
            el('span.text-xs.text-subtle', { text: best ? `Last taken: ${best.score} / ${maxScore(pattern)}` : 'Not taken yet' }),
            button('Start', { variant: id === mine ? 'primary' : 'soft', size: 'sm', iconName: 'clock', onClick: () => startPattern(pattern) })
          ])
        ]);
      })
    )
  ]);
}

/** A test left open by a reload or a closed tab, with a way back to it. */
function unfinishedBanner() {
  const unfinished = unfinishedMock();
  if (!unfinished) return null;
  const { pattern, attempt } = unfinished;
  const answered = Object.keys(attempt.responses || {}).length;
  const left = attempt.endsAt - Date.now();
  return el('div.card.mock-resume', { role: 'status' }, [
    el('div', {}, [
      el('strong', { text: `Unfinished: ${pattern.name}` }),
      el('p.text-sm.text-subtle', {
        text: `${answered} of ${attempt.items.length} answered. ${
          left > 0 ? `${Math.ceil(left / 60000)} min left on the exam clock.` : 'Time is up: open it to submit your answers.'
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

export function MockTestsView() {
  const history = mockHistory().slice(0, 8);
  const kept = savedResultIds();
  const nameOf = (id) => getPattern(id)?.name || id;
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
    diagnosticSection(),
    ...[
      { subject: 'quant', title: 'Quantitative aptitude', hint: 'Bank, SSC, CAT and placement papers' },
      { subject: 'reasoning', title: 'Logical reasoning', hint: 'Bank, SSC and placement papers' }
    ].map(({ subject, title, hint }) =>
      el('section.section', {}, [
        sectionHead(title, { hint }),
        el('div.grid.grid--cards', {}, MOCK_PATTERNS.filter((p) => p.subject === subject).map(patternCard))
      ])
    ),
    history.length
      ? el('section.section', {}, [
          sectionHead('Recent attempts'),
          el(
            'ul.mock-history',
            {},
            history.map((entry) =>
              el('li', {}, [
                el('span', { text: nameOf(entry.patternId) }),
                el('strong', { text: `${entry.score} / ${entry.maxScore}` }),
                el('span.text-subtle', { text: `${entry.accuracy}% accuracy · ${entry.attempted} attempted · ${relativeTime(entry.at)}` }),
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
