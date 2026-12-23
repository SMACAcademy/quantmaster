/**
 * Printables: sheets to print or save as PDF.
 *
 *   #/print                      the hub
 *   #/print/summary/:topicId     one A4 side per topic
 *   #/print/notes/:topicId       the topic's lessons as notes
 *   #/print/worksheet/:topicId   12 questions, answer key on its own page (?seed=, ?key=0)
 *   #/print/master               the night-before sheet, every topic
 *   #/print/formulas             every formula and shortcut, A to Z
 *   #/print/exam/:patternId      the exam-day kit for a mock pattern
 *   #/print/mine/mistakes        my unresolved mistakes
 *   #/print/mine/cards           cards I keep forgetting
 *   #/worksheet/:code            opens a printed worksheet in the app
 *   #/print/batch/:paperId       a teacher's batch paper, with an answer key (?key=0 leaves it out)
 *
 * Every sheet carries the footer from print/printPage.js on every page. What goes
 * on each sheet is decided in print/sheets.js.
 */

import { BLANK } from '../utils/questionParts.js';
import { sourceBody } from '../components/sourceTabs.js';
import { setRun, setRunLabel } from '../utils/questionSets.js';
import { el } from '../utils/dom.js';
import { navigate } from '../app/router.js';
import { setActiveSession } from '../app/state.js';
import { button, dataTable, emptyState, linkButton, sectionHead } from '../components/ui.js';
import { chartWidget } from '../components/Chart.js';
import { figureWidget } from '../components/Figure.js';
import { showToast } from '../components/Toast.js';
import { questionRepository, topicRepository } from '../repositories/contentRepository.js';
import { ensureAllContent, ensureMistakeContent, ensureTopicContent } from '../services/contentGate.js';
import { createSession } from '../services/quizEngine.js';
import { getSimulationMeta } from '../simulations/meta.js';
import { MOCK_PATTERNS, maxScore } from '../mock/patterns.js';
import { markingText } from '../mock/startMock.js';
import { openPaper, teacherPapers } from '../teach/batch.js';
import { paperId } from '../teach/codes.js';
import { appLink, fitToPage, printableView } from '../print/printPage.js';
import {
  SUMMARY_LIMITS,
  examKit,
  forgottenCards,
  formulaIndex,
  masterSheet,
  mistakeSheet,
  newWorksheetSeed,
  paperQuestion,
  readWorksheetCode,
  topicNotes,
  topicSummary,
  worksheetCode,
  worksheetQuestions,
  worksheetTopic
} from '../print/sheets.js';
import { t, tn } from '../i18n/index.js';

const CALLOUT_LABELS = { tip: 'Tip', warning: 'Watch out', success: 'Check' };

/** Where a question's shared data is, when it is not printed again beside it. */
const DATA_IN_EXAMPLE = {
  graph: 'Use the chart in the solved example.',
  table: 'Use the table in the solved example.',
  figure: 'Use the figure in the solved example.',
  information: 'Use the information in the solved example.'
};
const DATA_WITH_QUESTION = {
  graph: 'Use the graph given with question {n}.',
  table: 'Use the table given with question {n}.',
  figure: 'Use the figure given with question {n}.',
  information: 'Use the information given with question {n}.'
};
const dataKind = (q) => (q.sources ? 'information' : q.chart ? 'graph' : q.table ? 'table' : q.figure ? 'figure' : 'information');

/* ------------------------------ shared pieces ------------------------------ */

const section = (title, children, extra = '') => el(`section.ps${extra}`, {}, [el('h2.ps__title', { text: title }), ...children]);

/** A question in parts, to mark with a pen: a grid of circles, or sentences with their choices in brackets. */
function partsOnPaper(q) {
  if (q.type === 'fill_blanks') {
    return el('ol.pq__options', {}, q.parts.map((p) => el('li', { raw: true, text: p.text.replace(BLANK, `________ (${p.options.join(' / ')})`) })));
  }
  const choices = q.parts[0].options;
  const words = (tag, text) => el(tag, { text, raw: true });
  const circle = () => el('td', { text: '○' });
  return el('table.data-table.pq__grid', {}, [
    el('thead', {}, [el('tr', {}, q.type === 'two_part' ? [...q.parts.map((p) => words('th', p.text)), el('th')] : [...choices.map((c) => words('th', c)), el('th')])]),
    el(
      'tbody',
      {},
      q.type === 'two_part'
        ? choices.map((choice) => el('tr', {}, [...q.parts.map(circle), words('td', choice)]))
        : q.parts.map((p) => el('tr', {}, [...choices.map(circle), words('td', p.text)]))
    )
  ]);
}

/** A question laid out for paper: any data first, then the stem, then lettered options or a blank. */
function paperQuestionNode(pq, { pictures = true, inline = false, blank = true, before = [], after = [] } = {}) {
  const q = pq.question;
  const unit = q.type === 'numerical_input' ? q.answer?.unit || '' : '';
  if (pq.seeSolved) pictures = false;
  return el('li.pq', {}, [
    ...before,
    pq.seeSolved ? el('p.pq__context', { text: t(DATA_IN_EXAMPLE[dataKind(q)]) }) : null,
    pictures && q.context ? el('p.pq__context', { text: q.context }) : null,
    ...(pictures && q.sources ? q.sources.map((source) => el('div.pq__source', {}, [el('p.pq__source-title', { text: source.title, raw: true }), ...sourceBody(source)])) : []),
    pictures && q.table ? dataTable({ ...q.table, sortable: false }) : null,
    pictures && q.chart ? chartWidget(q.chart) : null,
    pictures && q.figure ? figureWidget(q.figure) : null,
    el('p.pq__stem', { text: q.question }),
    q.assertion ? el('p.pq__context', { text: `${t('Assertion (A): {text}', { text: q.assertion })}  ${t('Reason (R): {text}', { text: q.reason })}` }) : null,
    pq.options.length
      ? el(
          `ol.pq__options${inline ? '.pq__options--inline' : ''}`,
          {},
          pq.options.map((option) => el('li', {}, [el('span.pq__letter', { text: `(${option.letter})` }), ` ${option.text}`]))
        )
      : q.parts
        ? partsOnPaper(q)
        : blank
          ? el('p.pq__blank', { text: t('Answer: {answer}', { answer: `____________${unit ? ` ${unit}` : ''}` }) })
          : null,
    ...after
  ]);
}

/**
 * A numbered list's questions, printing each set's shared chart or caselet once:
 * the set's first question carries it, the others point back to it.
 */
function sheetQuestionNodes(pqs, offset = 0) {
  return pqs.map((pq, index) => {
    const run = setRun(pqs, index, (item) => item.question);
    if (!run) return paperQuestionNode(pq);
    if (index === run.first) return paperQuestionNode(pq, { before: [el('p.pq__set', { text: setRunLabel(run, pq.question) })] });
    return paperQuestionNode(pq, { pictures: false, before: [el('p.pq__context', { text: t(DATA_WITH_QUESTION[dataKind(pq.question)], { n: offset + run.first + 1 }) })] });
  });
}

/** The worked answer: steps, the quick method, and the answer. */
function workedAnswer(pq, { steps = true } = {}) {
  return [
    steps && pq.steps.length ? el('ol.pw__steps', {}, pq.steps.map((step) => el('li', { text: step }))) : null,
    pq.examWay || pq.method
      ? el('p.pw__method', {}, [el('strong', { text: pq.examWay ? 'Exam way: ' : 'Quick method: ' }), pq.examWay || pq.method])
      : null,
    el('p.pw__answer', {}, [el('strong', { text: 'Answer: ' }), pq.answer])
  ];
}

const cardFormula = (text) => el('div.pf__formula', { text });

/* ------------------------------ one-page topic summary ------------------------------ */

function summaryBody(topicId, level) {
  const s = topicSummary(topicId, SUMMARY_LIMITS[level]);
  const left = [
    section('The big idea', [el('p', { text: s.bigIdea }), s.why ? el('p.ps__why', { text: s.why }) : null], '.ps--idea'),
    s.formulas.length
      ? section('Key formulas', [el('dl.pf', {}, s.formulas.flatMap((card) => [el('dt', { text: card.title }), el('dd', {}, [cardFormula(card.formula)])]))])
      : null,
    s.shortcuts.length
      ? section('Shortcuts', [
          el(
            'dl.pf',
            {},
            s.shortcuts.flatMap((card) => [
              el('dt', { text: card.title }),
              el('dd', {}, [cardFormula(card.formula), card.example ? el('p.pf__example', { text: t('e.g. {text}', { text: card.example }) }) : null,
                card.avoidWhen ? el('p.pf__avoid', { text: t('Not when: {text}', { text: card.avoidWhen }) }) : null
              ])
            ])
          )
        ])
      : null
  ];
  const right = [
    s.traps.length
      ? section('Traps', [
          el(
            'ul.pt',
            {},
            s.traps.map((trap) => el('li', {}, [el('p.pt__wrong', { text: `✗ ${trap.wrong}` }), el('p.pt__right', { text: `✓ ${trap.right}` })]))
          )
        ])
      : null,
    s.solved.length
      ? section(s.solved.length > 1 ? 'Solved examples' : 'Solved example', [
          el('ol.pqs', {}, s.solved.map((pq) => paperQuestionNode(pq, { inline: true, blank: false, after: workedAnswer(pq) })))
        ])
      : null,
    s.selfTest.length
      ? section('Test yourself', [
          el('ol.pqs', {}, s.selfTest.map((pq) => paperQuestionNode(pq, { inline: true }))),
          // Upside down, so a glance does not give the answers away.
          el('p.ps__answers', { text: t('Answers: {list}', { list: s.selfTest.map((pq, i) => `${i + 1}. ${pq.answer}`).join('   ') }) })
        ])
      : null
  ];
  return el('div.summary', {}, [el('div.summary__col', {}, left), el('div.summary__col', {}, right)]);
}

async function SummaryView(ctx) {
  const topicId = ctx.params.topicId;
  await ensureTopicContent(topicId);
  const topic = topicRepository.getById(topicId);
  if (!topic) return notFound();
  const view = printableView({
    title: topic.name,
    subtitle: t('One-page summary · {area}', { area: topic.categoryName }),
    howTo: 'Read it the evening before. Fold back the self-test answers and try the three questions. Scan the code to practise this topic.',
    link: appLink(`/topics/${topic.id}`),
    oneSide: true,
    kind: 'summary',
    back: `/print?topic=${topic.id}`,
    controls: topicControls(topic.id, 'summary'),
    body: summaryBody(topic.id, 0)
  });
  fitToPage(view, (level) => summaryBody(topic.id, level), SUMMARY_LIMITS.length);
  return done(view, t('{topic}: one-page summary', { topic: topic.name }));
}

/** Links between the three topic sheets. */
function topicControls(topicId, current) {
  return [
    current !== 'summary' ? linkButton('Summary', `/print/summary/${topicId}`, { variant: 'ghost', size: 'sm' }) : null,
    current !== 'notes' ? linkButton('Notes', `/print/notes/${topicId}`, { variant: 'ghost', size: 'sm' }) : null,
    current !== 'worksheet' ? linkButton('Worksheet', `/print/worksheet/${topicId}`, { variant: 'ghost', size: 'sm' }) : null
  ];
}

/* ------------------------------ topic notes ------------------------------ */

function noteBlock(block, checks) {
  const title = block.title ? el('h4.pn__title', { text: block.title }) : null;
  switch (block.type) {
    case 'check': {
      const question = questionRepository.getById(block.questionId);
      if (!question) return null;
      const pq = paperQuestion(question);
      checks.push(pq);
      return el('div.pn.pn--check', {}, [el('p.pn__label', { text: t('Try it {n}', { n: checks.length }) }), el('ol.pqs.pqs--plain', {}, [paperQuestionNode(pq, { inline: true })])]);
    }
    case 'formula':
      return el('div.pn.pn--formula', {}, [title, cardFormula(block.body), block.caption ? el('p.pn__caption', { text: block.caption }) : null]);
    case 'example':
      return el('div.pn.pn--example', {}, [title || el('h4.pn__title', { text: 'Example' }), el('p.pn__body', { text: block.body })]);
    case 'callout': {
      const label = CALLOUT_LABELS[block.tone];
      return el(`div.pn.pn--callout.pn--${block.tone || 'info'}`, {}, [label ? el('p.pn__label', { text: label }) : null, el('p.pn__body', { text: block.body })]);
    }
    case 'figure':
      return el('div.pn.pn--figure', {}, [title, figureWidget(block.figure), block.body ? el('p.pn__body', { text: block.body }) : null]);
    case 'table':
      return el('div.pn.pn--figure', {}, [title, dataTable(block.table), el('p.pn__body', { text: block.body })]);
    case 'chart':
      return el('div.pn.pn--figure', {}, [title, chartWidget(block.chart), el('p.pn__body', { text: block.body })]);
    case 'simulation': {
      const meta = getSimulationMeta(block.simulationId);
      return meta ? el('p.pn.pn--sim', { text: t('In the app: the "{name}" simulation lets you try this with your own numbers.', { name: meta.title }) }) : null;
    }
    default:
      return el('div.pn', {}, [title, el('p.pn__body', { text: block.body })]);
  }
}

async function NotesView(ctx) {
  const topicId = ctx.params.topicId;
  await ensureTopicContent(topicId);
  const notes = topicNotes(topicId);
  if (!notes) return notFound();
  const checks = [];
  const levels = notes.levels.map((level, index) =>
    el('section.pn-level', {}, [
      el('h2.ps__title', { text: `${index + 1}. ${level.title}` }),
      level.description ? el('p.pn__lead', { text: level.description }) : null,
      ...level.lesson.blocks.map((block) => noteBlock(block, checks))
    ])
  );
  const body = notes.levels.length
    ? [
        ...levels,
        checks.length
          ? section('Answers to "Try it"', [el('ol.pk', {}, checks.map((pq) => el('li', {}, [el('strong', { text: pq.answer }), pq.explanation ? ` ${pq.explanation}` : ''])))], '.ps--key')
          : null
      ]
    : [el('p', { text: 'This topic has no lessons yet. The one-page summary and worksheet still work.' })];
  return done(
    printableView({
      title: notes.topic.name,
      subtitle: t('Notes · {lessons}', { lessons: tn(notes.levels.length, '{n} lesson', '{n} lessons') }),
      howTo: 'Read a lesson, cover the answers at the end and do its "Try it" questions, then practise the level in the app.',
      link: appLink(`/topics/${notes.topic.id}`),
      kind: 'notes',
      back: `/print?topic=${notes.topic.id}`,
      controls: topicControls(notes.topic.id, 'notes'),
      body
    }),
    t('{topic}: notes', { topic: notes.topic.name })
  );
}

/* ------------------------------ worksheets ------------------------------ */

async function WorksheetView(ctx) {
  const topicId = ctx.params.topicId;
  await ensureTopicContent(topicId);
  const topic = topicRepository.getById(topicId);
  if (!topic) return notFound();
  const seed = /^\d{4}$/.test(ctx.query.seed || '') ? Number(ctx.query.seed) : null;
  if (seed === null) {
    // A new sheet gets its own number, kept in the address so a reload prints the same sheet.
    navigate(`/print/worksheet/${topicId}?seed=${newWorksheetSeed()}`, { replace: true });
    return { element: el('div'), title: 'Worksheet', bare: true, focusMode: true };
  }
  const withKey = ctx.query.key !== '0';
  const questions = worksheetQuestions(topicId, seed).map(paperQuestion);
  if (!questions.length) return notFound('This topic has no questions to print yet.');
  const code = worksheetCode(topicId, seed, questions.map((pq) => pq.question));
  const body = [
    el('div.pw-head', {}, [
      el('span', { text: 'Name ______________________' }),
      el('span', { text: 'Date ___________' }),
      el('span', { text: 'Time taken ________' }),
      el('span', { text: t('Score ____ / {n}', { n: questions.length }) })
    ]),
    el('p.pw-code', {}, [
      'Code ',
      el('strong.pw-code__value', { text: code }),
      ': type it on the Printables page (or scan the code below) to answer these questions in the app and have them marked.'
    ]),
    el('ol.pqs.pqs--sheet', {}, sheetQuestionNodes(questions)),
    withKey
      ? el('section.ps.ps--key.pw-key', {}, [
          el('h2.ps__title', { text: t('Answer key · {code}', { code }) }),
          el('ol.pk', {}, questions.map((pq) => el('li', {}, [el('p', {}, [el('strong', { text: pq.answer })]), ...workedAnswer(pq).slice(0, 2)])))
        ])
      : null
  ];
  return done(
    printableView({
      title: t('{topic}: worksheet', { topic: topic.name }),
      subtitle: [t('{questions}, easy to hard', { questions: tn(questions.length, '{n} question', '{n} questions') }), withKey ? t('answer key on the last page') : null].filter(Boolean).join(' · '),
      howTo: 'Answer on paper with a timer running, then check with the key (it starts on a new page, so it can be kept apart) or enter the code in the app.',
      link: appLink(`/worksheet/${code}`),
      kind: 'worksheet',
      back: `/print?topic=${topic.id}`,
      controls: [
        button('New sheet', { variant: 'ghost', size: 'sm', iconName: 'refresh', onClick: () => navigate(`/print/worksheet/${topicId}?seed=${newWorksheetSeed()}`, { replace: true }) }),
        button(withKey ? 'Leave out the key' : 'Add the key', {
          variant: 'ghost',
          size: 'sm',
          onClick: () => navigate(`/print/worksheet/${topicId}?seed=${seed}${withKey ? '&key=0' : ''}`, { replace: true })
        }),
        ...topicControls(topicId, 'worksheet')
      ],
      body
    }),
    t('{topic}: worksheet', { topic: topic.name })
  );
}

/** #/worksheet/:code: answer a printed worksheet in the app. */
async function OpenWorksheetView(ctx) {
  const topic = worksheetTopic(ctx.params.code);
  if (topic) await ensureTopicContent(topic.id);
  const sheet = topic ? readWorksheetCode(ctx.params.code) : null;
  if (!sheet) {
    return {
      title: 'Worksheet',
      element: emptyState({
        title: 'That worksheet code was not found',
        body: 'Check the code at the top of the sheet: three letters or digits, then four digits, then two more (for example K7Q-4821-3F).',
        iconName: 'search',
        action: linkButton('Printables', '/print', { variant: 'primary' })
      })
    };
  }
  if (sheet.changed) {
    showToast({ title: 'This sheet was printed from an older edition', body: 'Some questions have changed since, so they may not match your paper.', variant: 'warning', duration: 8000 });
  }
  setActiveSession(
    createSession({
      questions: sheet.questions,
      mode: 'practice',
      title: t('Worksheet {code}', { code: sheet.code }),
      subtitle: sheet.topic.name,
      source: { type: 'worksheet', code: sheet.code, topicId: sheet.topic.id },
      returnTo: '/print'
    })
  );
  navigate('/quiz', { replace: true });
  return { element: el('div'), title: 'Worksheet' };
}

/* ------------------------------ a teacher's batch paper ------------------------------ */

async function BatchPaperView(ctx) {
  const wanted = String(ctx.params.paperId || '').toUpperCase();
  const stored = teacherPapers().find((p) => paperId(p.fingerprint) === wanted);
  if (!stored) return notFound('Batch papers print from the device they were made on.');
  await ensureAllContent();
  const opened = await openPaper(stored.code);
  if (!opened || opened.missing.length) return notFound('This paper has questions this edition no longer has. Make a new one.');
  const { pattern, items } = opened;
  const withKey = ctx.query.key !== '0';
  const title = stored.title || stored.name;
  const id = paperId(opened.fingerprint);
  const pqs = items.map(({ question }) => paperQuestion(question));
  const sections = [];
  items.forEach(({ section }, index) => {
    const last = sections[sections.length - 1];
    if (last && last.label === section) last.end = index + 1;
    else sections.push({ label: section, start: index, end: index + 1 });
  });
  const many = sections.length > 1;
  const body = [
    el('div.pw-head', {}, [
      el('span', { text: 'Name ______________________' }),
      el('span', { text: 'Roll no. ________' }),
      el('span', { text: t('Time: {n} min', { n: pattern.minutes }) }),
      el('span', { text: t('Score ____ / {n}', { n: maxScore(pattern) }) })
    ]),
    el('p.pw-code', {}, ['Paper ', el('strong.pw-code__value', { text: id }), `. ${t('{sentence}.', { sentence: markingText(pattern) })}`]),
    ...sections.flatMap((s) => [
      many ? el('h2.ps__title', { text: s.label }) : null,
      el('ol.pqs.pqs--sheet', { start: String(s.start + 1) }, sheetQuestionNodes(pqs.slice(s.start, s.end), s.start))
    ]),
    withKey
      ? el('section.ps.ps--key.pw-key', {}, [
          el('h2.ps__title', { text: t('Answer key · {code}', { code: id }) }),
          el('ol.pk', {}, pqs.map((pq) => el('li', {}, [el('p', {}, [el('strong', { text: pq.answer })]), ...workedAnswer(pq).slice(0, 2)])))
        ])
      : null
  ];
  return done(
    printableView({
      title,
      subtitle: [t('{questions} in {n} minutes', { questions: tn(items.length, '{n} question', '{n} questions'), n: pattern.minutes }), withKey ? t('answer key on the last page') : null].filter(Boolean).join(' · '),
      howTo: 'Hand out the pages before the key; the key starts on a new page so it can be kept apart. The same questions are in the student link.',
      link: appLink(`/teach/${id}`),
      kind: 'worksheet',
      back: `/teach/${id}`,
      controls: [
        button(withKey ? 'Leave out the key' : 'Add the key', {
          variant: 'ghost',
          size: 'sm',
          onClick: () => navigate(`/print/batch/${id}${withKey ? '?key=0' : ''}`, { replace: true })
        })
      ],
      body
    }),
    title
  );
}

/* ------------------------------ master sheet and formula index ------------------------------ */

async function MasterView() {
  await ensureAllContent();
  const groups = masterSheet();
  const body = el(
    'div.pm',
    {},
    groups.map((group) =>
      el('section.pm__group', {}, [
        el('h2.pm__category', { text: group.category.name }),
        ...group.topics.map((entry) =>
          el('div.pm__topic', {}, [
            el('h3.pm__name', { text: entry.topic.name }),
            ...entry.formulas.map((card) => el('p.pm__line', {}, [el('span.pm__label', { text: `${card.title}: ` }), card.formula])),
            entry.trap ? el('p.pm__trap', { text: `✗ ${entry.trap}` }) : null
          ])
        )
      ])
    )
  );
  return done(
    printableView({
      title: 'The night before: every topic on a few sides',
      subtitle: t('{topics}: the key formulas and the commonest trap in each', { topics: tn(groups.reduce((n, g) => n + g.topics.length, 0), '{n} topic', '{n} topics') }),
      howTo: 'Read it once the night before and once on the way. Anything that looks unfamiliar: open that topic’s one-page summary.',
      link: appLink('/print'),
      kind: 'master',
      controls: [linkButton('Formula index', '/print/formulas', { variant: 'ghost', size: 'sm' })],
      body
    }),
    'Night-before master sheet'
  );
}

async function FormulaIndexView() {
  await ensureAllContent();
  const entries = formulaIndex();
  const body = el(
    'div.pi',
    {},
    entries.map(({ card, topic }) =>
      el('div.pi__entry', {}, [
        el('p.pi__head', {}, [el('strong', { text: card.title }), el('span.pi__topic', { text: ` · ${topic.name}${card.kind === 'shortcut' ? ` · ${t('shortcut')}` : ''}` })]),
        cardFormula(card.formula)
      ])
    )
  );
  return done(
    printableView({
      title: 'Formula index, A to Z',
      subtitle: t('{n} formula and shortcut cards from every topic', { n: entries.length }),
      howTo: 'Look a formula up by name. To learn one, find its topic in the app and review its cards.',
      link: appLink('/revise'),
      kind: 'index',
      controls: [linkButton('Master sheet', '/print/master', { variant: 'ghost', size: 'sm' })],
      body
    }),
    'Formula index'
  );
}

/* ------------------------------ exam-day kit ------------------------------ */

const marks = (value) => String(value);
const signed = (value) => (value > 0 ? `+${marks(value)}` : value < 0 ? `−${marks(-value)}` : '0');

function ExamKitView(ctx) {
  const kit = examKit(ctx.params.patternId);
  if (!kit) return notFound();
  const { pattern } = kit;
  const markingLine = t(
    !pattern.marks.wrong
      ? '{right} right, nothing lost for a wrong answer'
      : pattern.marks.typedNoNegative
        ? '{right} right, {wrong} wrong (typed answers lose nothing)'
        : '{right} right, {wrong} wrong',
    { right: signed(pattern.marks.correct), wrong: signed(pattern.marks.wrong) }
  );
  const facts = el('ul.pk-facts', {}, [
    el('li', {}, [el('strong', { text: `${kit.total}` }), ' questions']),
    el('li', {}, [el('strong', { text: `${pattern.minutes}` }), ' minutes']),
    el('li', {}, [el('strong', { text: `${kit.secondsPerQuestion} s` }), ' a question on average']),
    el('li', {}, [el('strong', { text: markingLine })])
  ]);
  const plan = el('table.pk-table', {}, [
    el('thead', {}, [el('tr', {}, ['Order', 'Section', 'Questions', 'Minutes'].map((h) => el('th', { text: t(h) })))]),
    el('tbody', {}, [
      ...kit.sections.map((s, i) => el('tr', {}, [el('td', { text: String(i + 1) }), el('td', { text: s.label }), el('td', { text: String(s.count) }), el('td', { text: String(s.minutes) })])),
      el('tr.pk-table__total', {}, [el('td'), el('td', { text: kit.locked ? 'Second pass, kept at the end of each section: its clock closes for good' : 'Second pass: marked questions, then a final check' }), el('td'), el('td', { text: String(kit.reserve) })])
    ])
  ]);
  const guess = kit.negative
    ? el('div', {}, [
        el('table.pk-table.pk-table--narrow', {}, [
          el('thead', {}, [el('tr', {}, [el('th', { text: 'Options still possible' }), el('th', { text: 'Average marks for a guess' })])]),
          el('tbody', {}, kit.guess.map((g) => el('tr', {}, [el('td', { text: String(g.remaining) }), el('td', { text: g.value.toFixed(2).replace('-', '−') })])))
        ]),
        el('p.pk-note', {
          text:
            kit.paysFrom === kit.options
              ? 'Even a blind guess gains a little on average, and each option you rule out makes it clearly worth it.'
              : kit.paysFrom
                ? t('A blind guess gains nothing on average. Guess only once you are down to {n} options or fewer.', { n: kit.paysFrom })
                : 'Guessing does not pay here: answer only when you are sure.'
        })
      ])
    : el('p.pk-note', { text: 'No negative marking: answer every question, guessing the ones you could not reach.' });
  const targets = el('table.pk-table', {}, [
    el('thead', {}, [el('tr', {}, [el('th', { text: t('Target score') }), ...kit.accuracies.map((a) => el('th', { text: t('{n}% right', { n: Math.round(a * 100) }) }))])]),
    el(
      'tbody',
      {},
      kit.targets.map((target) =>
        el('tr', {}, [
          el('td', { text: t('{score} of {max} ({n}%)', { score: marks(Math.round(target.score * 100) / 100), max: kit.max, n: Math.round(target.share * 100) }) }),
          ...target.attempts.map((a) => el('td', { text: a.attempts === null ? 'not reachable' : tn(a.attempts, '{n} attempt', '{n} attempts') }))
        ])
      )
    )
  ]);
  const body = el('div.kit', {}, [
    facts,
    section('Time plan', [plan, el('p.pk-note', {
        text: kit.locked
          ? 'Each section has its own clock and comes in this order. Within a section, take the quick questions first so easy marks are banked early.'
          : 'Write these times at the top of your rough sheet before you begin. Quick sections come first, so easy marks are banked early.'
      })]),
    section('When does a guess pay?', [guess]),
    section('How many to attempt', [
      targets,
      el('p.pk-note', { text: 'Attempts needed for each score at each accuracy, from this paper’s marking. Your mock results show your real accuracy.' })
    ]),
    el('div.kit__pair', {}, [
      kit.skip.length ? section('Leave for the second pass', [el('ul.pk-list', {}, kit.skip.map((s) => el('li', { text: s })))]) : null,
      kit.notes.length ? section('On the day', [el('ul.pk-list', {}, kit.notes.map((s) => el('li', { text: s })))]) : null
    ])
  ]);
  const view = printableView({
    title: t('Exam-day kit: {name}', { name: pattern.name }),
    subtitle: pattern.exam,
    howTo: 'Take a timed mock with this plan, then adjust the minutes to your own speed. Check the official notification for this year’s pattern.',
    link: appLink('/mock'),
    oneSide: true,
    kind: 'kit',
    back: '/print',
    body
  });
  // Nothing to trim: this only records whether the kit fits, for the tests.
  fitToPage(view, () => body, 1);
  return done(view, t('Exam-day kit: {name}', { name: pattern.name }));
}

/* ------------------------------ personal sheets ------------------------------ */

async function MineView(ctx) {
  const kind = ctx.params.kind === 'cards' ? 'cards' : 'mistakes';
  if (kind === 'mistakes') {
    await ensureMistakeContent();
    const items = mistakeSheet();
    const body = items.length
      ? [
          el('ol.pqs.pqs--sheet', {}, sheetQuestionNodes(items)),
          section('Answers', [el('ol.pk', {}, items.map((pq) => el('li', {}, [el('p', {}, [el('strong', { text: pq.answer }), el('span.pi__topic', { text: ` · ${pq.topic?.name || ''}` })]), ...workedAnswer(pq).slice(0, 2)])))], '.ps--key.pw-key')
        ]
      : [el('p', { text: 'No mistakes waiting to be put right. Practise a little and come back.' })];
    return done(
      printableView({
        title: 'My mistakes',
        subtitle: t('{questions} you got wrong and have not yet got right, newest first', { questions: tn(items.length, '{n} question', '{n} questions') }),
        howTo: 'Answer each again on paper before looking at the answers. Then put them right in the app: Mistakes, Retry.',
        link: appLink('/mistakes'),
        kind: 'mine',
        body
      }),
      'My mistakes'
    );
  }
  await ensureAllContent();
  const cards = forgottenCards();
  const body = cards.length
    ? el(
        'div.pi',
        {},
        cards.map(({ card, topic, lapses, misses }) =>
          el('div.pi__entry', {}, [
            el('p.pi__head', {}, [el('strong', { text: card.title }), el('span.pi__topic', { text: ` · ${topic?.name || ''} · ${tn(lapses + misses, 'forgotten {n} time', 'forgotten {n} times')}` })]),
            cardFormula(card.formula),
            card.example ? el('p.pf__example', { text: t('e.g. {text}', { text: card.example }) }) : null
          ])
        )
      )
    : el('p', { text: 'No forgotten cards yet: cards you miss in review appear here.' });
  return done(
    printableView({
      title: 'Cards I keep forgetting',
      subtitle: t('{cards} missed most often in review', { cards: tn(cards.length, '{n} card', '{n} cards') }),
      howTo: 'Cover each formula and say it aloud, then check. Keep the sheet somewhere you will see it every day.',
      link: appLink('/revise'),
      kind: 'mine',
      body
    }),
    'Cards I keep forgetting'
  );
}

/* ------------------------------ the hub ------------------------------ */

function hubCard(title, description, href, extra = null) {
  return el('a.print-card', { href: `#${href}` }, [el('h3.print-card__title', { text: title }), el('p.print-card__body', { text: description }), extra]);
}

export async function PrintHubView(ctx) {
  const topics = topicRepository.getAll();
  const categories = topicRepository.getCategories();
  const chosen = topicRepository.getById(ctx.query.topic) ? ctx.query.topic : topics[0]?.id;
  const picker = el(
    'select.select.print-hub__topic',
    { 'aria-label': 'Topic', id: 'print-topic' },
    categories.map((category) =>
      el(
        'optgroup',
        { label: category.name },
        topicRepository.getByCategory(category.id).map((topic) => el('option', { value: topic.id, text: topic.name, selected: topic.id === chosen }))
      )
    )
  );
  const openTopic = (kind) => () => navigate(`/print/${kind}/${picker.value}`);

  const codeInput = el('input.input.print-hub__code', { type: 'text', placeholder: 'e.g. K7Q-4821-3F', 'aria-label': 'Worksheet code', autocomplete: 'off', spellcheck: 'false' });
  const openCode = () => {
    const code = codeInput.value.trim();
    if (!worksheetTopic(code)) {
      showToast({ title: 'That code was not found', body: 'It is printed at the top of the worksheet, like K7Q-4821-3F.', variant: 'warning' });
      return;
    }
    navigate(`/worksheet/${encodeURIComponent(code)}`);
  };
  codeInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') openCode();
  });

  const element = el('div.stack.print-hub', { style: { gap: '28px' } }, [
    el('header', {}, [
      el('h1', { text: 'Printables' }),
      el('p.text-muted', {
        text: 'Sheets to print or save as a PDF. Every page ends with a QR code back to the app, the GitHub link and the date, so a photocopy still says where it came from.'
      })
    ]),
    el('section.stack', { style: { gap: '12px' } }, [
      sectionHead('For one topic'),
      el('div.print-hub__row', {}, [
        picker,
        button('One-page summary', { variant: 'primary', size: 'sm', onClick: openTopic('summary') }),
        button('Notes', { variant: 'soft', size: 'sm', onClick: openTopic('notes') }),
        button('Worksheet', { variant: 'soft', size: 'sm', onClick: openTopic('worksheet') })
      ]),
      el('p.text-sm.text-subtle', {
        text: 'Summary: one A4 side with the formulas, shortcuts, traps, two solved examples and a self-test. Notes: the lessons. Worksheet: 12 questions with a separate answer key.'
      })
    ]),
    el('section.stack', { style: { gap: '12px' } }, [
      sectionHead('Before the exam'),
      el('div.print-grid', {}, [
        hubCard('Night-before master sheet', 'Every topic on a few sides: key formulas and the commonest trap.', '/print/master'),
        hubCard('Formula index', 'Every formula and shortcut, A to Z.', '/print/formulas'),
        hubCard('Exam strategy', 'Ways to reach or check an answer faster.', '/sheet?kind=strategy'),
        hubCard('For teachers: one paper for a batch', 'An exam paper or a topic test with an answer key, the same as the link you send students.', '/teach'),
        hubCard('Must-know tables', 'Squares, cubes, fractions as percentages, primes and more.', '/tables'),
        hubCard('Glossary', 'The words exam papers use, in plain English, Hindi and Tamil.', '/glossary')
      ])
    ]),
    el('section.stack', { style: { gap: '12px' } }, [
      sectionHead('Exam-day kits', { hint: 'One side per paper: a time plan, when a guess pays, how many to attempt, and what to leave for later.' }),
      el('div.print-grid', {}, MOCK_PATTERNS.map((pattern) => hubCard(pattern.name, pattern.description, `/print/exam/${pattern.id}`)))
    ]),
    el('section.stack', { style: { gap: '12px' } }, [
      sectionHead('Your own'),
      el('div.print-grid', {}, [
        hubCard('My mistakes', 'Questions you got wrong and have not yet put right, with the answers at the end.', '/print/mine/mistakes'),
        hubCard('Cards I keep forgetting', 'The formula cards you miss most in review.', '/print/mine/cards')
      ])
    ]),
    el('section.stack', { style: { gap: '12px' } }, [
      sectionHead('Answer a printed worksheet in the app'),
      el('div.print-hub__row', {}, [codeInput, button('Open', { variant: 'primary', size: 'sm', onClick: openCode })])
    ])
  ]);
  return { element, title: 'Printables' };
}

/* ------------------------------ plumbing ------------------------------ */

function done(element, title) {
  return { element, title, focusMode: true, bare: true };
}

function notFound(body = 'The link may be out of date.') {
  return {
    title: 'Not found',
    element: emptyState({ title: 'Nothing to print here', body, iconName: 'compass', action: linkButton('Printables', '/print', { variant: 'primary' }) })
  };
}

export const PRINT_ROUTES = [
  ['/print', PrintHubView],
  ['/print/summary/:topicId', SummaryView],
  ['/print/notes/:topicId', NotesView],
  ['/print/worksheet/:topicId', WorksheetView],
  ['/print/master', MasterView],
  ['/print/formulas', FormulaIndexView],
  ['/print/exam/:patternId', ExamKitView],
  ['/print/mine/:kind', MineView],
  ['/worksheet/:code', OpenWorksheetView],
  ['/print/batch/:paperId', BatchPaperView]
];
