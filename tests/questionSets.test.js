/** Question sets (Wave 2a): one chart, caselet or puzzle feeding several questions. */

import { beforeEach, describe, expect, it } from 'vitest';

import { buildSet } from '../src/generators/sets.js';
import { QUESTION_SETS, generateSet, getTemplates, questionFromId, questionSetsFor } from '../src/generators/index.js';
import { evaluateAnswer } from '../src/services/quizEngine.js';
import { createSession } from '../src/services/quizEngine.js';
import { buildSetSession, topicHasQuestionSets } from '../src/services/sessionBuilder.js';
import { questionRepository } from '../src/repositories/contentRepository.js';
import { resetProgress } from '../src/repositories/progressRepository.js';
import { keepSetsTogether, markAuthoredSets, setRun, setRunLabel, setUnits, stimulusKey } from '../src/utils/questionSets.js';
import { assemblePaper } from '../src/mock/mockEngine.js';
import { getPattern } from '../src/mock/patterns.js';
import { buildPaper } from '../src/mock/startMock.js';
import { worksheetQuestions } from '../src/print/sheets.js';

beforeEach(() => resetProgress());

const stimulus = (q) => JSON.stringify([q.context, q.chart, q.table, q.figure, q.sources]);

/** The right response for a question, in the shape evaluateAnswer expects. */
const rightResponse = (q) =>
  q.parts ? Object.fromEntries(q.parts.map((part, i) => [i, part.answer])) : q.type === 'numerical_input' ? String(q.answer.value) : q.correctAnswer;

/** Consecutive runs of one set id in a paper or session. */
function runs(questions) {
  const out = [];
  questions.forEach((q, i) => {
    if (q.setId && questions[i - 1]?.setId === q.setId) out[out.length - 1].push(q);
    else out.push([q]);
  });
  return out.filter((run) => run[0].setId);
}

describe('generated question sets', () => {
  it('every set builds all its parts on one stimulus, with right answers that mark correct', () => {
    for (const set of QUESTION_SETS) {
      for (let seed = 1; seed <= (set.heavy ? 4 : 15); seed++) {
        const questions = buildSet(set, seed * 104729);
        expect(questions, `${set.id} seed ${seed}`).not.toBeNull();
        expect(questions).toHaveLength(set.parts.length);
        expect(new Set(questions.map((q) => q.setId)).size).toBe(1);
        expect(new Set(questions.map(stimulus)).size).toBe(1);
        expect(questions.map((q) => q.setPart)).toEqual(set.parts.map((_, i) => i));
        expect(new Set(questions.map((q) => q.question)).size).toBe(questions.length);
        for (const q of questions) expect(evaluateAnswer(q, rightResponse(q)).correct, q.id).toBe(true);
      }
    }
  });

  it('has 4 to 6 parts in each set, as exam papers print them (3 for GMAT sources)', () => {
    expect(QUESTION_SETS.length).toBeGreaterThanOrEqual(4);
    for (const set of QUESTION_SETS) {
      expect(set.parts.length).toBeGreaterThanOrEqual(set.tags?.includes('multi-source') ? 3 : 4);
      expect(set.parts.length).toBeLessThanOrEqual(6);
    }
  });

  it('registers every part as an ordinary template, rebuilt exactly from its id', () => {
    const ids = new Set(getTemplates().map((t) => t.id));
    for (const set of QUESTION_SETS) for (const part of set.parts) expect(ids.has(part.id), part.id).toBe(true);
    const questions = generateSet('set-di-bar', { seed: 4242 });
    for (const q of questions) {
      const again = questionFromId(q.id);
      expect(again.question).toBe(q.question);
      expect(again.setId).toBe(q.setId);
      expect(stimulus(again)).toBe(stimulus(q));
    }
  });

  it('shows typed parts as choices for papers without typed answers', () => {
    const questions = generateSet('set-caselet-office', { seed: 99, asChoice: 5 });
    for (const q of questions) {
      expect(q.type).toBe('single_choice');
      expect(q.options).toHaveLength(q.setPart === 3 ? 4 : 5); // the ratio part is a choice question already
    }
  });

  it('never asks what a single printed clue already says', () => {
    for (const id of ['set-seating-circle', 'set-puzzle-floors']) {
      for (let seed = 1; seed <= 15; seed++) {
        const questions = generateSet(id, { seed: seed * 7 });
        const clues = questions[0].context.split('\n').filter((line) => /^\d+\. /.test(line));
        const between = questions.find((q) => /How many people (sit|live) between/.test(q.question));
        const [, a, b] = between.question.match(/between (\S+) and ([^,?]+)/);
        expect(clues.some((clue) => clue.includes(a) && clue.includes(b)), `${id}: ${between.question}`).toBe(false);
      }
    }
  });

  it('lists the sets by topic', () => {
    expect(questionSetsFor(['di-bar-graphs']).map((s) => s.id)).toEqual(['set-di-bar']);
    expect(questionSetsFor(['percentages'])).toEqual([]);
    expect(questionSetsFor().length).toBe(QUESTION_SETS.length);
  });
});

describe('authored question sets', () => {
  it('links questions that repeat one chart, table or caselet', () => {
    const caselet = questionRepository.getByTopic('di-caselet').filter((q) => q.setId);
    expect(caselet.length).toBeGreaterThanOrEqual(5);
    for (const unit of setUnits(caselet)) {
      expect(new Set(unit.map((q) => stimulusKey(q))).size).toBe(1);
      expect(unit.map((q) => q.setPart)).toEqual(unit.map((_, i) => i));
    }
  });

  it('does not link questions that only share a short instruction', () => {
    const a = { id: 'a', topicId: 't', context: 'Answer the question.' };
    const b = { id: 'b', topicId: 't', context: 'Answer the question.' };
    markAuthoredSets([a, b]);
    expect(a.setId).toBeUndefined();
    const chart = { type: 'bar', categories: ['x'], series: [{ label: 's', data: [1] }] };
    const c = { id: 'c', topicId: 't', context: 'Study the graph.', chart };
    const d = { id: 'd', topicId: 't', context: 'Study the graph.', chart };
    const e = { id: 'e', topicId: 'u', context: 'Study the graph.', chart };
    markAuthoredSets([c, d, e]);
    expect(c.setId).toBe('set:c');
    expect(d.setId).toBe('set:c');
    expect(e.setId).toBeUndefined(); // another topic
  });
});

describe('keeping a set together', () => {
  const q = (id, setId, setPart) => ({ id, ...(setId ? { setId, setPart } : {}) });

  it('groups a set where its first question was, in set order', () => {
    const list = [q('x'), q('s2', 'S', 1), q('y'), q('s0', 'S', 0), q('z'), q('s1', 'S', 2)];
    expect(keepSetsTogether(list).map((item) => item.id)).toEqual(['x', 's0', 's2', 's1', 'y', 'z']);
  });

  it('labels a run of one set', () => {
    const list = [q('x'), q('a', 'S', 0), q('b', 'S', 1), q('c', 'S', 2), q('y')];
    expect(setRun(list, 0)).toBeNull();
    expect(setRun(list, 2)).toEqual({ first: 1, last: 3, size: 3 });
    expect(setRunLabel(setRun(list, 2), { chart: {} })).toBe('Questions 2–4 are based on this graph.');
    expect(setRunLabel(setRun(list, 2), { context: 'x' })).toBe('Questions 2–4 are based on this information.');
  });

  it('keeps sets together in quiz sessions', () => {
    const questions = [q('x'), q('b', 'S', 1), q('y'), q('a', 'S', 0)];
    const session = createSession({ questions });
    expect(session.questions.map((item) => item.id)).toEqual(['x', 'a', 'b', 'y']);
  });
});

describe('practising a set', () => {
  it('offers a set on topics that have one, and starts a session on one stimulus', () => {
    expect(topicHasQuestionSets('di-caselet')).toBe(true);
    expect(topicHasQuestionSets('percentages')).toBe(false);
    for (const random of [() => 0, () => 0.99]) {
      const session = buildSetSession({ topicId: 'di-caselet', random });
      expect(session.questions.length).toBeGreaterThanOrEqual(3);
      expect(new Set(session.questions.map((x) => x.setId)).size).toBe(1);
      expect(new Set(session.questions.map(stimulus)).size).toBe(1);
      expect(session.source).toEqual({ type: 'set', topicId: 'di-caselet' });
    }
  });
});

describe('mock papers built from sets', () => {
  it('bank papers take whole sets of five for DI and for puzzles', () => {
    for (const [patternId, label, sets] of [
      ['bank-prelims', 'Data interpretation', 2],
      ['bank-prelims-reasoning', 'Puzzles and seating arrangement', 3]
    ]) {
      for (let run = 0; run < 5; run++) {
        const section = buildPaper(getPattern(patternId))
          .filter((item) => item.section === label)
          .map((item) => item.question);
        const setRuns = runs(section);
        expect(setRuns.length, `${patternId} run ${run}`).toBe(sets);
        for (const r of setRuns) {
          expect(r).toHaveLength(5);
          expect(new Set(r.map(stimulus)).size).toBe(1);
          expect(r.every((x) => x.type === 'single_choice')).toBe(true);
        }
      }
    }
  });

  it('fills a set section with single questions when there are no sets', () => {
    const one = (id) => ({ id, topicId: 't', type: 'single_choice', difficulty: 'easy', question: id, options: [], correctAnswer: [] });
    const pattern = { blueprint: [{ label: 'DI', topics: ['t'], count: 6, sets: 2, difficulties: ['easy'] }] };
    const items = assemblePaper(pattern, { authored: () => [one('h1'), one('h2')], generated: (s, n, avoid) => Array.from({ length: n }, (_, i) => one(`g${avoid.size}-${i}`)) });
    expect(items).toHaveLength(6);
  });

  it('mixes generated and authored sets and keeps each in order', () => {
    const member = (setId, part) => ({ id: `${setId}-${part}`, topicId: 't', type: 'single_choice', difficulty: 'easy', question: `${setId} ${part}`, setId, setPart: part });
    const authoredSet = [0, 1, 2, 3, 4, 5].map((p) => member('A', p));
    const pattern = { blueprint: [{ label: 'DI', topics: ['t'], count: 10, sets: 2, difficulties: ['easy'] }] };
    const items = assemblePaper(pattern, {
      authored: () => authoredSet,
      generated: () => [],
      generatedSets: (s, count, size) => Array.from({ length: count }, (_, i) => [0, 1, 2, 3, 4].slice(0, size).map((p) => member(`G${i}`, p)))
    });
    const ids = items.map((item) => item.question.id);
    expect(ids).toHaveLength(10);
    const sets = runs(items.map((item) => item.question));
    expect(sets.map((r) => r[0].setId).sort()).toEqual(['A', 'G0']);
    for (const r of sets) expect(r.map((x) => x.setPart)).toEqual([0, 1, 2, 3, 4]);
  });
});

describe('printed worksheets', () => {
  it('print a set together', () => {
    for (const topicId of ['di-caselet', 'di-bar-graphs', 'puzzles']) {
      for (const seed of [1001, 2002, 3003]) {
        const questions = worksheetQuestions(topicId, seed);
        const seen = new Set();
        questions.forEach((x, i) => {
          if (!x.setId || questions[i - 1]?.setId === x.setId) return;
          expect(seen.has(x.setId), `${topicId} ${seed}: set ${x.setId} split`).toBe(false);
          seen.add(x.setId);
        });
      }
    }
  });
});

describe('the line above a set', () => {
  it('is in the learner’s language', async () => {
    const { loadLanguage, useTable } = await import('../src/i18n/index.js');
    try {
      await loadLanguage('hi');
      expect(setRunLabel({ first: 17, last: 19 }, { sources: [] })).toBe('प्रश्न 18–20 इस जानकारी पर आधारित हैं।');
    } finally {
      useTable(null);
    }
    expect(setRunLabel({ first: 17, last: 19 }, { chart: {} })).toBe('Questions 18–20 are based on this graph.');
  });
});
