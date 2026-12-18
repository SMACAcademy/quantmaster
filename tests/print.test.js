/** Printables (Wave 1): what goes on each sheet, worksheet codes, exam-day maths and the QR code. */

import { afterEach, describe, expect, it } from 'vitest';
import jsQR from 'jsqr';
import { formulaRepository, questionRepository, topicRepository } from '../src/repositories/contentRepository.js';
import { resetProgress, update } from '../src/repositories/progressRepository.js';
import { emptyReviewState } from '../src/services/spacedRepetition.js';
import { displayOptions } from '../src/services/optionOrder.js';
import { MOCK_PATTERNS, questionCount } from '../src/mock/patterns.js';
import { EXAM_KITS } from '../src/data/examKits.js';
import { qrMatrix } from '../src/print/qr.js';
import { setUnits } from '../src/utils/questionSets.js';
import {
  SUMMARY_LIMITS,
  WORKSHEET_SIZE,
  examKit,
  forgottenCards,
  formulaIndex,
  guessValue,
  isPrintable,
  masterSheet,
  mistakeSheet,
  paperQuestion,
  readWorksheetCode,
  topicNotes,
  topicSummary,
  topicTag,
  worksheetCode,
  worksheetQuestions,
  worksheetTopic
} from '../src/print/sheets.js';

const topics = topicRepository.getAll();

describe('one-page topic summaries', () => {
  it('exist for every topic and keep to every limit level', () => {
    for (const topic of topics) {
      for (const limits of SUMMARY_LIMITS) {
        const summary = topicSummary(topic.id, limits);
        expect(summary.topic.id).toBe(topic.id);
        expect(summary.formulas.length).toBeLessThanOrEqual(limits.formulas);
        expect(summary.shortcuts.length).toBeLessThanOrEqual(limits.shortcuts);
        expect(summary.traps.length).toBeLessThanOrEqual(limits.traps);
        expect(summary.solved.length).toBeLessThanOrEqual(limits.solved);
        expect(summary.selfTest.length).toBeLessThanOrEqual(limits.selfTest);
      }
    }
  });

  it('use worked problems for examples and the self-test, never the same question twice', () => {
    for (const topic of topics) {
      const summary = topicSummary(topic.id);
      const ids = [...summary.solved, ...summary.selfTest].map((pq) => pq.id);
      expect(new Set(ids).size, topic.id).toBe(ids.length);
      for (const pq of [...summary.solved, ...summary.selfTest]) {
        expect(['single_choice', 'numerical_input'], pq.id).toContain(pq.question.type);
        expect(pq.answer, pq.id).toBeTruthy();
      }
      for (const pq of summary.solved) expect(pq.steps.length, pq.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('give every topic with questions a solved example and a self-test', () => {
    for (const topic of topics) {
      const worked = questionRepository.getByTopic(topic.id).filter((q) => ['single_choice', 'numerical_input'].includes(q.type));
      if (!worked.length) continue;
      const s = topicSummary(topic.id);
      expect(s.selfTest.length, topic.id).toBeGreaterThan(0);
      if (worked.some((q) => (q.solutionSteps || []).length >= 2)) expect(s.solved.length, topic.id).toBeGreaterThan(0);
    }
  });

  it('prefer questions without a picture when the topic has them', () => {
    const s = topicSummary('time-and-work');
    for (const pq of [...s.solved, ...s.selfTest]) expect(pq.question.table || pq.question.chart || pq.question.figure || pq.question.context).toBeFalsy();
  });
});

describe('paper questions', () => {
  it('letter the options in the order the app shows them, and name the right one', () => {
    const questions = questionRepository.getAll().filter((q) => q.type === 'single_choice').slice(0, 300);
    for (const question of questions) {
      const pq = paperQuestion(question);
      const shown = displayOptions(question);
      const index = shown.findIndex((option) => question.correctAnswer.includes(option.id));
      expect(pq.options.map((o) => o.text)).toEqual(shown.map((o) => o.text));
      expect(pq.answer.startsWith(`(${'abcde'[index]}) ${shown[index].text}`), question.id).toBe(true);
    }
  });
});

describe('worksheets', () => {
  it('give every topic a distinct three-character tag', () => {
    const tags = topics.map((topic) => topicTag(topic.id));
    expect(new Set(tags).size).toBe(tags.length);
    for (const tag of tags) expect(tag).toMatch(/^[0-9A-HJKMNP-TV-Z]{3}$/);
  });

  it('are the same sheet for the same topic and number, and a different one for another number', () => {
    const ids = (seed) => worksheetQuestions('percentages', seed).map((q) => q.id);
    expect(ids(4821)).toEqual(ids(4821));
    expect(ids(4821)).not.toEqual(ids(4822));
    expect(ids(4821)).toHaveLength(WORKSHEET_SIZE);
  });

  it('only print questions that work on paper, easy to hard (a set stays together, placed by its easiest question)', () => {
    const rank = { easy: 0, medium: 1, complex: 2, hard: 2 };
    for (const topic of topics) {
      const questions = worksheetQuestions(topic.id, 1234);
      expect(questions.length, topic.id).toBeGreaterThan(0);
      expect(questions.length).toBeLessThanOrEqual(WORKSHEET_SIZE);
      expect(questions.every(isPrintable), topic.id).toBe(true);
      const ranks = setUnits(questions).map((unit) => Math.min(...unit.map((q) => rank[q.difficulty] ?? 1)));
      expect(ranks, topic.id).toEqual([...ranks].sort((a, b) => a - b));
    }
  });

  it('reopen from their code, however it is typed', () => {
    for (const topic of topics.slice(0, 40)) {
      const questions = worksheetQuestions(topic.id, 5307);
      const code = worksheetCode(topic.id, 5307, questions);
      expect(code).toMatch(/^[0-9A-Z]{3}-5307-[0-9A-Z]{2}$/);
      for (const typed of [code, code.toLowerCase().replace(/-/g, ' '), code.replace(/-/g, '')]) {
        const sheet = readWorksheetCode(typed);
        expect(sheet.topic.id, typed).toBe(topic.id);
        expect(sheet.questions.map((q) => q.id)).toEqual(questions.map((q) => q.id));
        expect(sheet.changed).toBe(false);
        expect(worksheetTopic(typed).id).toBe(topic.id);
      }
    }
  });

  it('notice a sheet printed from different content, and reject codes that name no topic', () => {
    const code = worksheetCode('averages', 2468);
    const check = code.slice(-2);
    const other = check === 'ZZ' ? 'YY' : 'ZZ';
    expect(readWorksheetCode(`${code.slice(0, -2)}${other}`).changed).toBe(true);
    expect(readWorksheetCode(code.slice(0, -3)).changed).toBe(false);
    expect(readWorksheetCode('not a code')).toBeNull();
    const used = new Set(topics.map((topic) => topicTag(topic.id)));
    const unused = ['000', '001', '002', '003'].find((tag) => !used.has(tag));
    expect(readWorksheetCode(`${unused}-2468-AB`)).toBeNull();
  });
});

describe('the night-before sheet and the formula index', () => {
  it('cover every topic that has cards, with at most two formulas each', () => {
    const listed = masterSheet().flatMap((group) => group.topics);
    const withCards = topics.filter((topic) => formulaRepository.getByTopic(topic.id).length);
    expect(listed.map((entry) => entry.topic.id).sort()).toEqual(withCards.map((t) => t.id).sort());
    for (const entry of listed) expect(entry.formulas.length).toBeLessThanOrEqual(2);
  });

  it('keeps one formula for a topic whose lines would run long, so the sheet keeps to four sides', () => {
    const listed = masterSheet().flatMap((group) => group.topics);
    const length = (entry) => entry.formulas.reduce((sum, card) => sum + `${card.title}: ${card.formula}`.length, 0) + (entry.trap ? entry.trap.length : 0);
    for (const entry of listed) if (entry.formulas.length === 2) expect(length(entry)).toBeLessThanOrEqual(320);
    const full = masterSheet({ maxChars: Infinity }).flatMap((group) => group.topics);
    expect(listed.filter((entry) => entry.formulas.length === 1).length).toBeGreaterThan(full.filter((entry) => entry.formulas.length === 1).length);
  });

  it('list every card once, A to Z', () => {
    const entries = formulaIndex();
    const all = topics.flatMap((topic) => formulaRepository.getByTopic(topic.id));
    expect(entries).toHaveLength(all.length);
    const titles = entries.map((e) => e.card.title);
    for (let i = 1; i < titles.length; i++) expect(titles[i - 1].localeCompare(titles[i], 'en', { sensitivity: 'base' })).toBeLessThanOrEqual(0);
  });

  it('print notes for every topic with lessons, in level order', () => {
    for (const topic of topics) {
      const notes = topicNotes(topic.id);
      const orders = notes.levels.map((level) => level.order);
      expect(orders).toEqual([...orders].sort((a, b) => a - b));
    }
  });
});

describe('exam-day kits', () => {
  it('name every section of every pattern exactly once', () => {
    for (const pattern of MOCK_PATTERNS) {
      const kit = EXAM_KITS[pattern.id];
      expect(kit, pattern.id).toBeTruthy();
      expect([...kit.order].sort()).toEqual(pattern.blueprint.map((s) => s.label).sort());
      expect(kit.notes.length + kit.skip.length).toBeGreaterThan(0);
    }
  });

  it('split the clock exactly, keeping time for a second pass', () => {
    for (const pattern of MOCK_PATTERNS) {
      const kit = examKit(pattern.id);
      const planned = kit.sections.reduce((sum, s) => sum + s.minutes, 0) + kit.reserve;
      expect(planned).toBeCloseTo(pattern.minutes, 9);
      expect(kit.reserve).toBeGreaterThanOrEqual(0.5);
      expect(kit.sections.reduce((sum, s) => sum + s.count, 0)).toBe(questionCount(pattern));
    }
  });

  it('work out when a guess pays from the marking', () => {
    // Bank prelims: +1 / −0.25 with 5 options. A blind guess averages exactly 0.
    expect(guessValue({ correct: 1, wrong: -0.25 }, 5)).toBeCloseTo(0, 12);
    expect(examKit('bank-prelims').paysFrom).toBe(4);
    // CAT: +3 / −1 with 4 options: a blind guess also averages 0.
    expect(examKit('cat-qa').paysFrom).toBe(3);
    // SSC: +2 / −0.5 with 4 options: even a blind guess gains a little.
    expect(examKit('ssc-cgl').paysFrom).toBe(4);
    expect(examKit('campus').negative).toBe(false);
  });

  it('give the fewest attempts that reach each score', () => {
    for (const pattern of MOCK_PATTERNS) {
      const kit = examKit(pattern.id);
      for (const target of kit.targets) {
        for (const { accuracy, attempts } of target.attempts) {
          const perAttempt = accuracy * pattern.marks.correct + (1 - accuracy) * pattern.marks.wrong;
          if (attempts === null) {
            expect(kit.total * perAttempt).toBeLessThan(target.score - 1e-9);
            continue;
          }
          expect(attempts * perAttempt).toBeGreaterThanOrEqual(target.score - 1e-9);
          expect((attempts - 1) * perAttempt).toBeLessThan(target.score - 1e-9);
        }
      }
    }
  });
});

describe('personal sheets', () => {
  afterEach(() => resetProgress());

  it('list unresolved mistakes, newest first', () => {
    const [older, newer, resolved] = questionRepository.getByTopic('percentages').filter(isPrintable);
    update((progress) => {
      progress.questions[older.id] = { questionId: older.id, timesWrong: 1, lastAttemptAt: '2026-12-01T10:00:00Z' };
      progress.questions[newer.id] = { questionId: newer.id, timesWrong: 2, lastAttemptAt: '2026-12-10T10:00:00Z' };
      progress.questions[resolved.id] = { questionId: resolved.id, timesWrong: 1, resolved: true, lastAttemptAt: '2026-12-12T10:00:00Z' };
    });
    expect(mistakeSheet().map((pq) => pq.id)).toEqual([newer.id, older.id]);
  });

  it('list forgotten cards, most lapses first', () => {
    const [a, b, c] = formulaRepository.getByTopic('time-and-work');
    update((progress) => {
      progress.formulas[a.id] = { ...emptyReviewState(a.id), lapses: 1, incorrectCount: 1 };
      progress.formulas[b.id] = { ...emptyReviewState(b.id), lapses: 3, incorrectCount: 3 };
      progress.formulas[c.id] = { ...emptyReviewState(c.id), correctCount: 4 };
    });
    expect(forgottenCards().map((entry) => entry.card.id)).toEqual([b.id, a.id]);
  });
});

describe('QR codes', () => {
  it('decode back to the link they were made from', () => {
    for (const text of ['https://smacacademy.github.io/quantmaster/#/topics/time-and-work', 'https://smacacademy.github.io/quantmaster/#/worksheet/K7Q-4821-3F']) {
      const modules = qrMatrix(text);
      const scale = 4;
      const size = (modules.length + 8) * scale;
      const pixels = new Uint8ClampedArray(size * size * 4).fill(255);
      modules.forEach((row, y) =>
        row.forEach((dark, x) => {
          if (!dark) return;
          for (let dy = 0; dy < scale; dy++)
            for (let dx = 0; dx < scale; dx++) {
              const i = (((y + 4) * scale + dy) * size + (x + 4) * scale + dx) * 4;
              pixels[i] = pixels[i + 1] = pixels[i + 2] = 0;
            }
        })
      );
      expect(jsQR(pixels, size, size)?.data).toBe(text);
    }
  });
});
