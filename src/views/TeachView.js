/**
 * Teacher mode (#/teach): one paper for a whole batch.
 *
 *   #/teach          make a paper; the papers made on this device
 *   #/teach/:paperId one paper: its link for students, printing, and results
 *   #/batch/:code    a student opens the shared link and takes the paper
 *
 * Nothing leaves the devices: the paper travels in its link, results come back
 * as score codes the students send their teacher, and the ranking is worked out
 * in the teacher's browser.
 */

import { el, render } from '../utils/dom.js';
import { relativeTime } from '../utils/format.js';
import { navigate } from '../app/router.js';
import { button, dataTable, disclosure, emptyState, linkButton, sectionHead, settingRow, statTile } from '../components/ui.js';
import { confirmDialog } from '../components/Modal.js';
import { showToast } from '../components/Toast.js';
import { solutionPanel } from '../components/SolutionPanel.js';
import { describeCorrectAnswer } from '../services/quizEngine.js';
import { ensureAllContent } from '../services/contentGate.js';
import { topicRepository } from '../repositories/contentRepository.js';
import { MOCK_PATTERNS, questionCount, sectionPattern } from '../mock/patterns.js';
import { EXAM_TYPES, startAttempt } from '../mock/mockEngine.js';
import { buildPaper, markingText } from '../mock/startMock.js';
import { setActiveMock, unfinishedMock } from '../mock/history.js';
import { encodePaper, findScoreCodes, paperFingerprint, paperId } from '../teach/codes.js';
import {
  addResults,
  batchCsv,
  forgetTeacherPaper,
  keepTeacherPaper,
  openPaper,
  paperFromItems,
  rankBatch,
  removeResult,
  takenPaper,
  teacherPapers
} from '../teach/batch.js';
import { copyText, shareText } from '../teach/share.js';
import { qrSvg } from '../print/qr.js';
import { siteHome } from '../print/printPage.js';
import { t, tn } from '../i18n/index.js';

/** Links longer than this make a QR code too dense to scan from a screen or paper. */
const QR_LIMIT = 1000;

export const batchLink = (code) => `${siteHome()}#/batch/${code}`;

/** "20 questions in 20 minutes." */
const sizeText = (pattern, items) => t('{questions} in {n} minutes.', { questions: tn(items.length, '{n} question', '{n} questions'), n: pattern.minutes });

const minutesText = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds) % 60).padStart(2, '0')}`;

/* ------------------------------ making a paper ------------------------------ */

const TOPIC_TEST = 'topic-test';

/** A paper of the teacher's own: chosen topics, size, clock and marking. */
export function topicTestPattern({ topicIds, count, minutes, wrong }) {
  const names = topicIds.map((id) => topicRepository.getById(id)?.name || id);
  return {
    id: TOPIC_TEST,
    subject: 'batch',
    name:
      names.length <= 3
        ? t('Test: {topics}', { topics: names.join(', ') })
        : t('Test: {topics} and {n} more', { topics: names.slice(0, 2).join(', '), n: names.length - 2 }),
    minutes,
    marks: { correct: 1, wrong },
    types: EXAM_TYPES,
    optionCount: 4,
    blueprint: [{ label: 'Questions', topics: topicIds, count, difficulties: ['easy', 'medium', 'complex'] }]
  };
}

/** Every exam paper, and each section of it on its own, grouped by paper. */
function paperChoices() {
  return MOCK_PATTERNS.map((pattern) => ({
    group: pattern.name,
    choices: [
      { id: pattern.id, label: t('Whole paper ({n} Q, {m} min)', { n: questionCount(pattern), m: pattern.minutes }), pattern },
      ...(pattern.blueprint.length > 1
        ? pattern.blueprint.map((section, index) => {
            const one = sectionPattern(pattern, index);
            return { id: one.id, label: t('{section} ({n} Q, {m} min)', { section: section.label, n: section.count, m: one.minutes }), pattern: one };
          })
        : [])
    ]
  }));
}

function topicPicker(onChange) {
  const chosen = new Set();
  const list = el('div.teach-topics');
  const count = el('span.text-sm.text-subtle', { text: 'No topics chosen' });
  const search = el('input.input', { type: 'search', placeholder: 'Find a topic…', 'aria-label': 'Find a topic' });
  const draw = () => {
    const term = search.value.trim().toLowerCase();
    const topics = topicRepository.getAll().filter((topic) => !term || topic.name.toLowerCase().includes(term) || topic.categoryName.toLowerCase().includes(term));
    render(
      list,
      topics.map((topic) =>
        el('label.teach-topic', {}, [
          el('input', {
            type: 'checkbox',
            checked: chosen.has(topic.id),
            on: {
              change: (event) => {
                if (event.target.checked) chosen.add(topic.id);
                else chosen.delete(topic.id);
                count.textContent = chosen.size ? t('{topics} chosen', { topics: tn(chosen.size, '{n} topic', '{n} topics') }) : t('No topics chosen');
                onChange([...chosen]);
              }
            }
          }),
          el('span', { text: topic.name }),
          el('span.text-xs.text-subtle', { text: topic.categoryName })
        ])
      )
    );
  };
  search.addEventListener('input', draw);
  draw();
  return el('div.stack', { style: { gap: '8px' } }, [search, list, count]);
}

function numberInput(label, value, min, max) {
  return el('input.input.teach-number', { type: 'number', inputmode: 'numeric', min: String(min), max: String(max), value: String(value), 'aria-label': label });
}

const clamp = (value, min, max, fallback) => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
};

export async function TeachView() {
  const groups = paperChoices();
  const choices = groups.flatMap((g) => g.choices);
  let topicIds = [];

  const kind = el(
    'select.input.teach-select',
    { 'aria-label': t('Paper') },
    [
      el('option', { value: TOPIC_TEST, text: 'A test on topics you choose' }),
      ...groups.map((g) => el('optgroup', { label: g.group }, g.choices.map((c) => el('option', { value: c.id, text: c.label }))))
    ]
  );
  const title = el('input.input', { type: 'text', maxlength: '60', placeholder: 'For example: Batch A, Monday test', 'aria-label': 'Title' });
  const size = numberInput('Number of questions', 20, 5, 60);
  const minutes = numberInput(t('Minutes'), 20, 5, 180);
  const negative = el('select.input', { 'aria-label': 'Marks for a wrong answer' }, [
    el('option', { value: '0', text: 'No negative marking' }),
    el('option', { value: '-0.25', text: '−1/4 for a wrong answer' }),
    el('option', { value: '-0.3333333333333333', text: '−1/3 for a wrong answer' })
  ]);
  const topicTestBox = el('div.stack', { style: { gap: '12px' } }, [
    topicPicker((ids) => {
      topicIds = ids;
    }),
    settingRow({ title: 'Questions', description: '5 to 60, easy to hard', control: size }),
    settingRow({ title: t('Minutes'), description: 'One clock for the whole paper', control: minutes }),
    settingRow({ title: 'Marking', description: '+1 for a right answer', control: negative })
  ]);
  kind.addEventListener('change', () => {
    topicTestBox.hidden = kind.value !== TOPIC_TEST;
  });

  const make = button('Make the paper', {
    variant: 'primary',
    iconName: 'sparkles',
    onClick: async () => {
      let pattern;
      if (kind.value === TOPIC_TEST) {
        if (!topicIds.length) {
          showToast({ title: 'Choose at least one topic', variant: 'warning' });
          return;
        }
        pattern = topicTestPattern({
          topicIds,
          count: clamp(size.value, 5, 60, 20),
          minutes: clamp(minutes.value, 5, 180, 20),
          wrong: Number(negative.value)
        });
      } else {
        pattern = choices.find((c) => c.id === kind.value)?.pattern;
      }
      if (!pattern) return;
      make.disabled = true;
      const label = make.querySelector('span');
      label.textContent = t('Drawing the questions…');
      try {
        await ensureAllContent();
        const items = buildPaper(pattern);
        if (!items.length) {
          showToast({ title: 'No questions found for that choice', variant: 'warning' });
          return;
        }
        const paper = paperFromItems(pattern, items, title.value);
        const code = await encodePaper(paper);
        const fingerprint = paperFingerprint(paper);
        keepTeacherPaper({ code, fingerprint, title: paper.title, name: paper.name, count: items.length, minutes: paper.minutes });
        navigate(`/teach/${paperId(fingerprint)}`);
      } finally {
        make.disabled = false;
        label.textContent = t('Make the paper');
      }
    }
  });

  const papers = teacherPapers();
  const element = el('div.stack', { style: { gap: '20px' } }, [
    el('div.page-head', {}, [
      el('div.page-head__text', {}, [
        el('h1', { text: 'One paper for your batch' }),
        el('p', {
          text: 'Make a paper, send your students its link, and collect their score codes. The app ranks the batch and shows which questions went worst, so you know what to go over. No accounts and no server: the paper travels in its link, and the results stay on this device.'
        })
      ])
    ]),
    el('ol.teach-steps', {}, [
      el('li', {}, [el('strong', { text: 'Make a paper. ' }), 'An exam paper, one section of it, or a test on the topics you choose. Print it too, with an answer key.']),
      el('li', {}, [el('strong', { text: 'Share the link. ' }), 'Every student gets the same questions, with the same clock and marking.']),
      el('li', {}, [el('strong', { text: 'Paste the score codes. ' }), 'Each student sends a short code at the end. Paste them in, a whole chat at a time if you like.'])
    ]),
    el('section.card.stack', { style: { gap: '14px' } }, [
      el('h2', { text: 'Make a paper' }),
      settingRow({ title: t('Paper'), description: 'The questions are drawn now and then fixed: everyone gets the same ones.', control: kind }),
      topicTestBox,
      settingRow({ title: 'Title', description: 'Shown to your students (optional)', control: title }),
      el('div', {}, [make])
    ]),
    papers.length
      ? el('section.section', {}, [
          sectionHead('Your papers', { hint: 'Kept in this browser only' }),
          el(
            'ul.mock-history',
            {},
            papers.map((p) =>
              el('li', {}, [
                el('a', { href: `#/teach/${paperId(p.fingerprint)}`, text: p.title || p.name }),
                el('strong', { text: tn(p.results.length, '{n} result', '{n} results') }),
                el('span.text-subtle', { text: `${paperId(p.fingerprint)} · ${tn(p.count, '{n} question', '{n} questions')} · ${t('{n} min', { n: p.minutes })} · ${relativeTime(p.createdAt)}` })
              ])
            )
          )
        ])
      : null,
    el('p.text-xs.text-subtle', {
      text: 'A score code shows what a student’s app recorded. It is not proof against cheating: a determined student could make one up, or take the paper on a second phone. For a test that counts, use the printed paper in class.'
    })
  ]);
  return { element, title: 'For teachers' };
}

/* ------------------------------ one paper ------------------------------ */

export async function TeachPaperView(ctx) {
  const wanted = String(ctx.params.paperId || '').toUpperCase();
  const stored = teacherPapers().find((p) => paperId(p.fingerprint) === wanted);
  if (!stored) {
    return {
      title: 'For teachers',
      element: emptyState({
        title: 'That paper is not on this device',
        body: 'Papers are kept in the browser they were made in. Open the student link here to add it, or make a new paper.',
        iconName: 'search',
        action: linkButton('For teachers', '/teach', { variant: 'primary' })
      })
    };
  }
  await ensureAllContent();
  const opened = await openPaper(stored.code);
  if (!opened) return { title: 'For teachers', element: emptyState({ title: 'This paper could not be read', body: 'Make a new one.', iconName: 'alert' }) };
  const { pattern, items, missing, fingerprint } = opened;
  const link = batchLink(stored.code);
  const results = el('div.stack', { style: { gap: '16px' } });

  function drawResults() {
    const paper = teacherPapers().find((p) => p.fingerprint === fingerprint);
    if (!paper?.results.length) {
      render(results, [el('p.text-sm.text-muted', { text: 'No results yet. Paste the score codes your students send you.' })]);
      return;
    }
    const ranked = rankBatch(pattern, items, paper.results);
    const top = ranked.students[0];
    const worst = ranked.questions
      .slice()
      .sort((a, b) => a.rightShare - b.rightShare || a.index - b.index)
      .slice(0, 5);
    const multiSection = pattern.blueprint.length > 1;
    render(results, [
      el('div.stat-grid', {}, [
        statTile(String(ranked.students.length), t('Students')),
        statTile(`${ranked.average}`, t('Average (out of {n})', { n: ranked.maxScore })),
        statTile(`${ranked.median}`, t('Median')),
        statTile(`${top.score}`, 'Top score', 'success')
      ]),
      el('div.data-table-wrap', {}, [
        el('table.data-table.teach-rank', {}, [
          el('thead', {}, [
            el('tr', {}, [
              ...['Rank', 'Name', 'Score', 'Right', 'Wrong', 'Left', 'Time'].map((h) => el('th', { text: t(h) })),
              ...(multiSection ? pattern.blueprint.map((s) => el('th', { text: s.label })) : []),
              el('th', { text: '' })
            ])
          ]),
          el(
            'tbody',
            {},
            ranked.students.map((s) =>
              el('tr', {}, [
                el('td', { text: String(s.rank) }),
                el('td', {}, [s.name || '(no name)', s.sameName ? el('span.text-xs.text-subtle', { text: ` · ${t('name appears twice')}` }) : null]),
                el('td', {}, [el('strong', { text: String(s.score) })]),
                el('td', { text: String(s.correct) }),
                el('td', { text: String(s.wrong) }),
                el('td', { text: String(s.unanswered) }),
                el('td', { text: minutesText(s.usedSeconds) }),
                ...(multiSection ? s.sections.map((x) => el('td', { text: String(x.score) })) : []),
                el('td', {}, [
                  button('', {
                    variant: 'ghost',
                    size: 'sm',
                    iconName: 'x',
                    'aria-label': t('Remove {name}', { name: s.name }),
                    onClick: () =>
                      confirmDialog({
                        title: s.name ? t('Remove {name}?', { name: s.name }) : t('Remove this result?'),
                        message: 'You can add it again by pasting the code.',
                        confirmLabel: 'Remove',
                        cancelLabel: 'Keep',
                        danger: true,
                        onConfirm: () => {
                          removeResult(fingerprint, s.code);
                          drawResults();
                        }
                      })
                  })
                ])
              ])
            )
          )
        ])
      ]),
      el('div.row.row--wrap', { style: { gap: '10px' } }, [
        button('Download as a spreadsheet (CSV)', {
          variant: 'soft',
          iconName: 'download',
          onClick: () => {
            const blob = new Blob([batchCsv(pattern, ranked)], { type: 'text/csv' });
            const a = el('a', { href: URL.createObjectURL(blob), download: `${(stored.title || stored.name).replace(/[^\w-]+/g, '-')}-${paperId(fingerprint)}.csv` });
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          }
        })
      ]),
      el('section.section', {}, [
        sectionHead('Questions to go over', { hint: 'Fewest students right first' }),
        el(
          'div.stack',
          { style: { gap: '8px' } },
          worst.map((q) =>
            disclosure(
              `Q${q.index + 1}. ${t('{n}% right · {wrong} wrong · {left} left', { n: Math.round(q.rightShare * 100), wrong: q.wrong, left: q.unanswered })} · ${q.question.question}`,
              () => el('div.stack', {}, [el('p.text-sm', { text: t('{sentence}.', { sentence: t('Answer: {answer}', { answer: describeCorrectAnswer(q.question) }) }) }), solutionPanel(q.question, { showAnswer: false })])
            )
          )
        )
      ]),
      disclosure('How every question went', () =>
        dataTable({
          headers: ['Q', 'Section', 'Right', 'Wrong', 'Left'].map((h) => t(h)),
          rows: ranked.questions.map((q) => [q.index + 1, q.section, `${q.correct} (${Math.round(q.rightShare * 100)}%)`, q.wrong, q.unanswered])
        })
      )
    ]);
  }

  const paste = el('textarea.input.teach-paste', {
    rows: '4',
    placeholder: 'Paste score codes here: QM-…\nA whole WhatsApp chat is fine; the codes are picked out of it.',
    'aria-label': 'Score codes'
  });
  const feedback = el('p.text-sm', { role: 'status' });
  const add = button('Add the results', {
    variant: 'primary',
    onClick: () => {
      const { codes, broken } = findScoreCodes(paste.value);
      const outcome = addResults(fingerprint, codes);
      const parts = [];
      if (outcome.added.length) parts.push(tn(outcome.added.length, '{n} result added.', '{n} results added.'));
      if (outcome.repeated.length) parts.push(tn(outcome.repeated.length, '{n} code already added.', '{n} codes already added.'));
      if (outcome.otherPaper.length) {
        const names = [...new Set(outcome.otherPaper.map((c) => c.name))].join(', ');
        parts.push(tn(outcome.otherPaper.length, '{n} code from another paper ({names}) left out.', '{n} codes from another paper ({names}) left out.', { names }));
      }
      if (outcome.wrongLength.length) parts.push(tn(outcome.wrongLength.length, '{n} code with the wrong number of questions left out.', '{n} codes with the wrong number of questions left out.'));
      if (broken.length) {
        parts.push(
          tn(
            broken.length,
            '{n} code damaged in copying (a character missing or changed), left out: ask for it again.',
            '{n} codes damaged in copying (a character missing or changed), left out: ask for them again.'
          )
        );
      }
      if (!parts.length) parts.push(t('No score codes found. They start with QM-.'));
      feedback.textContent = parts.join(' ');
      if (outcome.added.length) paste.value = '';
      drawResults();
    }
  });

  let qr = null;
  if (link.length <= QR_LIMIT) {
    try {
      qr = qrSvg(link, { label: 'QR code of the student link' });
    } catch (_) {
      qr = null;
    }
  }

  drawResults();
  const element = el('div.stack', { style: { gap: '20px' } }, [
    el('div.page-head', {}, [
      el('div.page-head__text', {}, [
        el('p.text-xs.text-subtle', {}, [el('a', { href: '#/teach', text: 'For teachers' }), ` · ${paperId(fingerprint)}`]),
        el('h1', { text: stored.title || stored.name }),
        el('p', { text: `${stored.title ? `${stored.name}. ` : ''}${sizeText(pattern, items)} ${t('{sentence}.', { sentence: markingText(pattern) })}` })
      ])
    ]),
    missing.length
      ? el('div.card', { role: 'alert' }, [
          el('p', { text: tn(
              missing.length,
              '{n} question of this paper no longer exists in this edition of the app, so students cannot take it. Make a new paper.',
              '{n} questions of this paper no longer exist in this edition of the app, so students cannot take it. Make a new paper.'
            ) })
        ])
      : null,
    el('section.card.stack', { style: { gap: '12px' } }, [
      el('h2', { text: '1. Send your students the link' }),
      el('input.input.teach-link', { type: 'text', readonly: true, value: link, 'aria-label': 'Student link', on: { focus: (e) => e.target.select() } }),
      el('div.row.row--wrap', { style: { gap: '10px' } }, [
        button('Send the link', {
          variant: 'primary',
          iconName: 'share',
          onClick: () => shareText(`${t('{name}: {questions}, {n} minutes. Open the link, take the test, and send me the score code at the end.', { name: stored.title || stored.name, questions: tn(items.length, '{n} question', '{n} questions'), n: pattern.minutes })}\n${link}`, { copiedTitle: 'Link copied' })
        }),
        button('Copy', { variant: 'ghost', onClick: () => copyText(link, { copiedTitle: 'Link copied' }) }),
        linkButton('Print the paper', `/print/batch/${paperId(fingerprint)}`, { variant: 'soft', iconName: 'printer' })
      ]),
      qr ? el('div.teach-qr', {}, [qr, el('p.text-xs.text-subtle', { text: 'Students can scan this from the board.' })]) : null,
      el('p.text-xs.text-subtle', { text: 'Each phone gives a score code the first time only; a second go is practice. Students need no account.' })
    ]),
    el('section.card.stack', { style: { gap: '12px' } }, [
      el('h2', { text: '2. Add their score codes' }),
      paste,
      el('div', {}, [add]),
      feedback,
      results
    ]),
    el('div.row.row--wrap', { style: { gap: '10px' } }, [
      linkButton('Make another paper', '/teach', { variant: 'ghost' }),
      button('Delete this paper', {
        variant: 'ghost',
        iconName: 'trash',
        onClick: () =>
          confirmDialog({
            title: 'Delete this paper and its results?',
            message: 'They are removed from this device. Students who still have the link can take it, but you will not be able to rank their codes.',
            confirmLabel: 'Delete',
            cancelLabel: 'Keep',
            danger: true,
            onConfirm: () => {
              forgetTeacherPaper(fingerprint);
              navigate('/teach', { replace: true });
            }
          })
      })
    ])
  ]);
  return { element, title: stored.title || stored.name };
}

/* ------------------------------ the student's link ------------------------------ */

export async function BatchView(ctx) {
  const code = String(ctx.params.code || '');
  await ensureAllContent();
  const opened = await openPaper(code);
  if (!opened) {
    return {
      title: 'Batch paper',
      element: emptyState({
        title: 'This link does not open a paper',
        body: 'Part of it may have been cut off when it was copied. Ask your teacher to send it again.',
        iconName: 'alert',
        action: linkButton('Home', '/', { variant: 'primary' })
      })
    };
  }
  const { pattern, items, missing, fingerprint } = opened;
  if (missing.length) {
    return {
      title: pattern.name,
      element: emptyState({
        title: 'This paper cannot be taken in this edition',
        body: tn(
          missing.length,
          '{n} question of it no longer exists in the app. Ask your teacher for a new paper.',
          '{n} questions of it no longer exist in the app. Ask your teacher for a new paper.'
        ),
        iconName: 'alert'
      })
    };
  }
  // A teacher opening a paper made elsewhere can keep it here, to rank its codes.
  const keepForTeacher = () => {
    keepTeacherPaper({ code, fingerprint, title: opened.paper.title, name: opened.paper.name, count: items.length, minutes: pattern.minutes });
    navigate(`/teach/${paperId(fingerprint)}`);
  };
  const taken = takenPaper(fingerprint);
  const name = el('input.input', { type: 'text', maxlength: '30', autocomplete: 'name', placeholder: 'Your name', 'aria-label': 'Your name' });

  const start = (practice) => {
    const student = { name: name.value.trim() || taken?.name || '', practice };
    if (!practice && !student.name) {
      showToast({ title: 'Write your name first', body: 'Your teacher needs it to know whose score it is.', variant: 'warning' });
      name.focus();
      return;
    }
    const go = () => {
      const attempt = startAttempt(pattern, items);
      attempt.student = student;
      setActiveMock({ pattern, attempt });
      navigate('/mock/run');
    };
    const unfinished = unfinishedMock();
    confirmDialog({
      title: practice ? 'Practise this paper again?' : t('Start {name}?', { name: pattern.name }),
      message: `${sizeText(pattern, items)} ${
        pattern.lockedSections ? t('Each section has its own clock; once it ends, you cannot go back to it.') : t('The clock cannot be paused.')
      } ${t('{sentence}.', { sentence: markingText(pattern) })}${unfinished ? ` ${t('Your unfinished {name} test will be discarded.', { name: unfinished.pattern.name })}` : ''}`,
      confirmLabel: 'Start',
      cancelLabel: 'Not now',
      onConfirm: go
    });
  };

  const element = el('div.stack', { style: { gap: '20px' } }, [
    el('div.page-head', {}, [
      el('div.page-head__text', {}, [
        el('p.text-xs.text-subtle', { text: t('A paper from your teacher · {id}', { id: paperId(fingerprint) }) }),
        el('h1', { text: pattern.name }),
        el('p', { text: `${pattern.batch.title ? `${pattern.exam}. ` : ''}${sizeText(pattern, items)} ${t('{sentence}.', { sentence: markingText(pattern) })}` })
      ])
    ]),
    pattern.blueprint.length > 1
      ? dataTable({ headers: ['Section', 'Questions'].map((h) => t(h)), rows: pattern.blueprint.map((s) => [s.minutes ? t('{section} ({n} min)', { section: s.label, n: s.minutes }) : s.label, s.count]) })
      : null,
    taken
      ? el('section.card.stack', { style: { gap: '12px' } }, [
          el('h2', { text: 'You have taken this paper' }),
          el('p.text-sm', { text: t('{name}, you scored {score} out of {max}. If you have not sent your score code yet, here it is:', { name: taken.name, score: taken.score, max: taken.maxScore }) }),
          el('p.batch-code__value', { text: taken.code }),
          el('div.row.row--wrap', { style: { gap: '10px' } }, [
            button('Send the code', { variant: 'primary', iconName: 'share', onClick: () => shareText(t('{paper}: my score code is {code}', { paper: pattern.name, code: taken.code }), { copiedTitle: 'Code copied' }) }),
            button('Practise it again', { variant: 'ghost', iconName: 'refresh', onClick: () => start(true) })
          ]),
          el('p.text-xs.text-subtle', { text: 'A second go is for practice and gives no new code.' })
        ])
      : el('section.card.stack', { style: { gap: '12px' } }, [
          el('h2', { text: 'Before you start' }),
          settingRow({ title: 'Your name', description: 'As your teacher knows you', control: name }),
          el('p.text-sm.text-subtle', {
            text: 'Take it in one sitting, in exam conditions. At the end you get a score code: send it to your teacher. Only your first attempt on this phone gives a code.'
          }),
          el('div', {}, [button('Start the test', { variant: 'primary', iconName: 'play', onClick: () => start(false) })])
        ]),
    el('p.text-xs.text-subtle', {}, [
      'Are you the teacher? ',
      el('a', { href: '#', text: 'Keep this paper here to rank the codes', on: { click: (e) => (e.preventDefault(), keepForTeacher()) } }),
      '.'
    ])
  ]);
  return { element, title: pattern.name };
}

export const TEACH_ROUTES = [
  ['/teach', TeachView],
  ['/teach/:paperId', TeachPaperView],
  ['/batch/:code', BatchView]
];
