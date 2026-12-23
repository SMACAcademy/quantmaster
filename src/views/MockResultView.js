/** The analysis after a mock test: score, sections, topics, time, and a full review. */

import { el } from '../utils/dom.js';
import { t } from '../i18n/index.js';
import { navigate } from '../app/router.js';
import { button, dataTable, disclosure, linkButton, sectionHead, statTile } from '../components/ui.js';
import { partAnswers, solutionPanel } from '../components/SolutionPanel.js';
import { questionData } from '../components/questionData.js';
import { isPartType } from '../utils/questionParts.js';
import { describeCorrectAnswer, describeResponse } from '../services/quizEngine.js';
import { topicRepository } from '../repositories/contentRepository.js';
import { getMockResult } from '../mock/history.js';
import { setActiveSession } from '../app/state.js';
import { createSession } from '../services/quizEngine.js';
import { buildSmartSession } from '../services/sessionBuilder.js';
import { withAllContent } from '../services/contentGate.js';
import { startPattern } from '../mock/startMock.js';
import { getExamChoice } from '../services/planService.js';
import { copyText, shareText } from '../teach/share.js';

/** Topics answered worst in this paper (under 60% of their questions right), worst first. */
export function weakTopics(analysis, limit = 3) {
  return analysis.topics
    .filter((t) => t.correct / t.count < 0.6)
    .sort((p, q) => p.correct / p.count - q.correct / q.count || q.count - p.count)
    .slice(0, limit)
    .map((t) => t.key);
}

/** The paper's wrong and unanswered questions, to try again untimed with solutions. */
export function retrySession(pattern, analysis) {
  const questions = analysis.rows.filter((r) => r.status !== 'correct').map((r) => r.question);
  if (!questions.length) return null;
  return createSession({
    questions,
    mode: 'practice',
    title: 'Retry: questions missed',
    subtitle: t('{name} · {n} questions, with hints and solutions', { name: pattern.name, n: questions.length }),
    source: { type: 'mock-retry', patternId: pattern.id },
    returnTo: '/mock'
  });
}

function start(session) {
  if (!session) return;
  setActiveSession(session);
  navigate('/quiz');
}

const seconds = (ms) => t('{s}s', { s: Math.round(ms / 1000) });
const minutes = (ms) => {
  const total = Math.round(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};
const STATUS = { correct: '✓ Right', wrong: '✗ Wrong', unanswered: '– Not answered' };

function questionList(rows, empty) {
  if (!rows.length) return el('p.text-sm.text-muted', { text: empty });
  return el(
    'ul.mock-list',
    {},
    rows.map((row) =>
      el('li', {}, [
        el('span.text-xs.text-subtle', { text: `Q${row.index + 1} · ${seconds(row.timeMs)}` }),
        el('span', { text: row.question.question })
      ])
    )
  );
}

export function MockResultView(ctx = {}) {
  const last = getMockResult(ctx.query?.id || null);
  if (!last) {
    navigate('/mock', { replace: true });
    return { element: el('div'), title: 'Mock tests' };
  }
  const { pattern, analysis: a, timedOut, scoreCode } = last;
  const topicName = (id) => topicRepository.getById(id)?.name || id;

  const element = el('div.stack', { style: { gap: '20px' } }, [
    el('div.page-head', {}, [
      el('div.page-head__text', {}, [
        el('h1', { text: `${pattern.name}: ${a.score} / ${a.maxScore}` }),
        el('p', { text: timedOut ? 'Time ran out; your answers were submitted automatically.' : t('Finished in {time} of {total}.', { time: minutes(a.usedMs), total: `${pattern.minutes}:00` }) })
      ])
    ]),
    pattern.batch ? scoreCodeCard(pattern, scoreCode) : null,
    el('div.stat-grid', {}, [
      statTile(`${a.score}`, 'Score', a.score > 0 ? 'success' : ''),
      statTile(`${a.accuracy}%`, 'Accuracy'),
      statTile(`${a.attempted}/${a.total}`, 'Attempted'),
      statTile(`${a.lost}`, 'Marks lost to wrong answers', a.lost ? 'warning' : ''),
      statTile(seconds(a.averageMs), t('Per answer (budget {time})', { time: seconds(a.budgetMs) }))
    ]),
    el('div.card.mock-advice', {}, [el('h2', { text: 'What to change next time' }), el('ul', {}, a.advice.map((line) => el('li', { text: line })))]),
    nextSteps(pattern, a, topicName),
    el('section.section', {}, [
      sectionHead('By section'),
      dataTable({
        headers: ['Section', 'Questions', 'Attempted', 'Right', 'Score', 'Time'].map((h) => t(h)),
        rows: a.sections.map((s) => [s.key, s.count, s.attempted, s.correct, s.score, minutes(s.timeMs)])
      })
    ]),
    el('section.section', {}, [
      sectionHead('By topic', { hint: 'Weakest first' }),
      dataTable({
        headers: ['Topic', 'Questions', 'Attempted', 'Right', 'Accuracy', 'Avg time'].map((h) => t(h)),
        rows: a.topics
          .slice()
          .sort((p, q) => p.correct / p.count - q.correct / q.count)
          .map((row) => [topicName(row.key), row.count, row.attempted, row.correct, row.attempted ? `${Math.round((row.correct / row.attempted) * 100)}%` : '—', seconds(row.timeMs / row.count)])
      })
    ]),
    el('section.section', {}, [
      sectionHead('Worth skipping next time', { hint: 'Wrong, after more than the time each question deserves' }),
      questionList(a.skipNextTime, 'None: every long think paid off.')
    ]),
    el('section.section', {}, [sectionHead('Biggest time sinks', { hint: 'More than twice the budget' }), questionList(a.timeSinks, 'None: your time was well spread.')]),
    a.missedEasy.length ? el('section.section', {}, [sectionHead('Easy questions left unanswered'), questionList(a.missedEasy, '')]) : null,
    el('section.section', {}, [
      sectionHead('Review every question'),
      el(
        'div.stack',
        { style: { gap: '8px' } },
        a.rows.map((row) =>
          disclosure(
            `Q${row.index + 1}. ${t(STATUS[row.status])} · ${row.marks > 0 ? '+' : ''}${row.marks} · ${seconds(row.timeMs)} · ${row.question.question}`,
            () =>
              el('div.stack', {}, [
                ...questionData(row.question),
                isPartType(row.question.type)
                  ? partAnswers(row.question, row.response)
                  : el('p.text-sm', { text: t('Your answer: {yours}. Correct answer: {answer}.', { yours: describeResponse(row.question, row.response), answer: describeCorrectAnswer(row.question) }) }),
                solutionPanel(row.question, { showAnswer: false })
              ])
          )
        )
      )
    ]),
    el('div.row.row--wrap', { style: { gap: '10px' } }, [
      button('Another paper', { variant: 'primary', iconName: 'refresh', onClick: () => navigate('/mock') }),
      linkButton('Review mistakes', '/mistakes', { variant: 'soft' })
    ])
  ]);
  return { element, title: 'Mock test analysis' };
}

/** A batch paper (teacher mode): the code to send the teacher, or why there is none. */
function scoreCodeCard(pattern, scoreCode) {
  if (!scoreCode) {
    return el('div.card.batch-code', {}, [
      el('h2', { text: 'Practice attempt' }),
      el('p.text-sm', { text: 'You had already taken this paper on this device, so this attempt has no score code. Your teacher has the code from your first attempt.' })
    ]);
  }
  const message = t('{paper}: my score code is {code}', { paper: pattern.name, code: scoreCode });
  return el('div.card.batch-code', {}, [
    el('h2', { text: 'Send this code to your teacher' }),
    el('p.batch-code__value', { text: scoreCode }),
    el('p.text-sm.text-subtle', { text: 'It holds your name, your time and which questions you got right, so your teacher can rank the batch. Send it exactly as it is.' }),
    el('div.row.row--wrap', { style: { gap: '10px' } }, [
      button('Send the code', { variant: 'primary', iconName: 'share', onClick: () => shareText(message, { copiedTitle: 'Code copied: paste it to your teacher' }) }),
      button('Copy', { variant: 'ghost', onClick: () => copyText(scoreCode, { copiedTitle: 'Code copied' }) })
    ])
  ]);
}

/** What to do with this result: retry what went wrong, practise weak topics, take it again. */
function nextSteps(pattern, a, topicName) {
  const missed = a.rows.filter((r) => r.status !== 'correct').length;
  const weak = weakTopics(a);
  const diagnosticOfMyExam = pattern.subject === 'diagnostic' && getExamChoice().exam?.id === pattern.examId;
  return el('section.section', {}, [
    sectionHead('Next steps'),
    el('div.row.row--wrap', { style: { gap: '10px' } }, [
      missed
        ? button(t('Retry the {n} missed', { n: missed }), { variant: 'primary', iconName: 'refresh', onClick: () => start(retrySession(pattern, a)) })
        : null,
      ...weak.map((topicId) =>
        button(t('Practise {name}', { name: topicName(topicId) }), {
          variant: 'soft',
          iconName: 'target',
          onClick: withAllContent(() => start(buildSmartSession({ topicId })))
        })
      ),
      pattern.batch
        ? pattern.batch.code
          ? linkButton('Take this paper again for practice', `/batch/${pattern.batch.code}`, { variant: 'ghost', iconName: 'clock' })
          : null
        : button('Take this test again', { variant: 'ghost', iconName: 'clock', onClick: () => startPattern(pattern) }),
      diagnosticOfMyExam ? linkButton('Back to your plan', '/plan', { variant: 'ghost', iconName: 'calendar' }) : null
    ])
  ]);
}
