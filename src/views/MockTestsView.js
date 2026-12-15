/**
 * Mock tests: full exam-pattern papers with a section clock and the exam's own
 * marking (MockRunView), then an analysis (MockResultView).
 */

import { el } from '../utils/dom.js';
import { plural, relativeTime } from '../utils/format.js';
import { navigate } from '../app/router.js';
import { badge, button, linkButton, sectionHead } from '../components/ui.js';
import { confirmDialog } from '../components/Modal.js';
import { MOCK_PATTERNS, maxScore, questionCount } from '../mock/patterns.js';
import { EXAM_TYPES, assemblePaper, startAttempt } from '../mock/mockEngine.js';
import { bestMock, mockHistory, savedResultIds, setActiveMock, unfinishedMock } from '../mock/history.js';
import { questionRepository } from '../repositories/contentRepository.js';
import { ensureAllContent } from '../services/contentGate.js';
import { ensureGenerators, generateQuestions, generateSet, questionSetsFor } from '../generators/gate.js';

const markingText = (pattern) => {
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

function startPattern(pattern) {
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
  const byId = Object.fromEntries(MOCK_PATTERNS.map((p) => [p.id, p]));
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
                el('span', { text: byId[entry.patternId]?.name || entry.patternId }),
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
