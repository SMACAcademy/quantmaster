/**
 * Trustworthy scores: option order, mock papers that match their exam, mocks
 * that survive a reload, and solutions that reach their answer.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';

import { displayOptions, keepsStoredOrder } from '../src/services/optionOrder.js';
import { MOCK_PATTERNS, getPattern } from '../src/mock/patterns.js';
import { analyseAttempt, finishAttempt, goTo, setResponse, startAttempt, toggleMark } from '../src/mock/mockEngine.js';
import { getActiveMock, getMockResult, resetMockMemory, saveActiveMock, saveMockResult, setActiveMock, unfinishedMock } from '../src/mock/history.js';
import { buildPaper } from '../src/mock/startMock.js';
import { generateQuestions, questionFromId } from '../src/generators/index.js';
import { closeOptions } from '../src/generators/engine.js';
import { createRng } from '../src/generators/core.js';

const files = [
  ...readdirSync('src/data/content').map((f) => `src/data/content/${f}`),
  ...readdirSync('src/data/questions').map((f) => `src/data/questions/${f}`)
];
const authored = files.flatMap((f) => JSON.parse(readFileSync(f, 'utf8')).questions || []);
const contentFiles = files.filter((f) => f.includes('/content/')).map((f) => JSON.parse(readFileSync(f, 'utf8')));

describe('option order', () => {
  const single = authored.filter((q) => q.type === 'single_choice' && q.correctAnswer?.length === 1);
  const shown = (q) => displayOptions(q).findIndex((o) => o.id === q.correctAnswer[0]);

  it('spreads the right answer across positions, so "always pick A" does not pay', () => {
    const fourOption = single.filter((q) => q.options.length === 4 && !keepsStoredOrder(q));
    expect(fourOption.length).toBeGreaterThan(500);
    const counts = [0, 0, 0, 0];
    for (const q of fourOption) counts[shown(q)] += 1;
    for (const c of counts) {
      expect(c / fourOption.length).toBeGreaterThan(0.2);
      expect(c / fourOption.length).toBeLessThan(0.3);
    }
  });

  it('no topic puts more than 60% of its shuffled answers in one place', () => {
    const byTopic = new Map();
    for (const q of single.filter((x) => !keepsStoredOrder(x))) {
      const row = byTopic.get(q.topicId) || [];
      row.push(shown(q));
      byTopic.set(q.topicId, row);
    }
    for (const [topic, positions] of byTopic) {
      if (positions.length < 8) continue;
      const top = Math.max(...[0, 1, 2, 3, 4].map((p) => positions.filter((x) => x === p).length));
      expect(top / positions.length, topic).toBeLessThanOrEqual(0.6);
    }
  });

  it('keeps the written order when the solution names an option by its place, such as "the last option"', () => {
    const named = single.filter((q) => /\bthe (first|second|third|fourth|last)( two)? options?\b/i.test([q.explanation, q.method, ...(q.solutionSteps || [])].join(' ')));
    expect(named.length).toBeGreaterThan(10);
    for (const q of named) expect(displayOptions(q).map((o) => o.id), q.id).toEqual(q.options.map((o) => o.id));
  });

  it('is the same every time a question is shown, and keeps every option', () => {
    for (const q of single.slice(0, 200)) {
      const first = displayOptions(q).map((o) => o.id);
      expect(displayOptions({ ...q }).map((o) => o.id)).toEqual(first);
      expect([...first].sort()).toEqual(q.options.map((o) => o.id).sort());
    }
  });

  it('keeps standard answer formats in their standard order', () => {
    const ds = authored.find((q) => q.id === 'reasoning-data-sufficiency-q-001');
    expect(keepsStoredOrder(ds)).toBe(true);
    const syllogism = authored.find((q) => q.type === 'single_choice' && q.options.some((o) => o.text === 'Only conclusion I follows'));
    expect(keepsStoredOrder(syllogism)).toBe(true);
    const comparison = authored.find((q) => q.type === 'single_choice' && q.options.some((o) => o.text === 'x > y'));
    expect(keepsStoredOrder(comparison)).toBe(true);
    expect(keepsStoredOrder({ ...single[0], generated: true })).toBe(true);
    expect(keepsStoredOrder({ ...single[0], type: 'statement_evaluation' })).toBe(true);
  });

  it('keeps "None of these" style options at the end', () => {
    const q = {
      id: 'x-1',
      type: 'single_choice',
      options: [
        { id: 'a', text: '12' },
        { id: 'b', text: 'None of these' },
        { id: 'c', text: '15' },
        { id: 'd', text: '18' }
      ],
      correctAnswer: ['a'],
      explanation: 'Twelve.'
    };
    expect(displayOptions(q).at(-1).id).toBe('b');
  });
});

describe('typed-answer generators as choice questions', () => {
  it('make close, distinct options with the answer at any rank', () => {
    const rng = createRng(7);
    const ranks = new Set();
    for (let i = 0; i < 200; i++) {
      const answer = rng.int(1, 5000);
      const others = closeOptions(answer, { count: 5, rng });
      expect(others).toHaveLength(4);
      expect(new Set([answer, ...others]).size).toBe(5);
      for (const v of others) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(Math.abs(v - answer) / answer).toBeLessThan(0.6);
      }
      ranks.add([answer, ...others].sort((x, y) => x - y).indexOf(answer));
    }
    expect([...ranks].sort()).toEqual([0, 1, 2, 3, 4]);
  });

  it('rebuild exactly from their id, as choice questions', () => {
    const qs = generateQuestions({ topicIds: ['sequences', 'di-tables', 'mensuration-3d'], count: 12, types: ['single_choice'], optionCount: 5 });
    expect(qs.length).toBeGreaterThan(6);
    for (const q of qs) {
      expect(q.type).toBe('single_choice');
      const again = questionFromId(q.id);
      expect(again.options).toEqual(q.options);
      expect(again.correctAnswer).toEqual(q.correctAnswer);
    }
    expect(qs.some((q) => /:mc5$/.test(q.id))).toBe(true);
  });
});

describe('mock papers match their exam', () => {
  it('only use the difficulties each section asks for', () => {
    for (const pattern of MOCK_PATTERNS) {
      for (let run = 0; run < 3; run++) {
        for (const { question, section } of buildPaper(pattern)) {
          const blueprint = pattern.blueprint.find((s) => s.label === section);
          expect(blueprint.difficulties, `${pattern.id}: ${question.id}`).toContain(question.difficulty);
        }
      }
    }
  });

  it('have no typed answers in SSC and bank papers, and five options on converted bank questions', () => {
    for (const id of ['bank-prelims', 'ssc-cgl', 'bank-prelims-reasoning', 'ssc-cgl-reasoning']) {
      const pattern = getPattern(id);
      for (let run = 0; run < 3; run++) {
        for (const { question } of buildPaper(pattern)) {
          expect(question.type, `${id}: ${question.id}`).toBe('single_choice');
          if (/:mc\d$/.test(question.id)) expect(question.options).toHaveLength(pattern.optionCount);
        }
      }
    }
  });

  it('still let CAT ask for typed answers', () => {
    expect(getPattern('cat-qa').types).toContain('numerical_input');
  });
});

describe('a mock in progress survives a reload', () => {
  beforeEach(() => {
    setActiveMock(null);
    resetMockMemory();
  });

  it('restores the answers, marks and visits after the page is reloaded', () => {
    const pattern = getPattern('campus');
    const attempt = startAttempt(pattern, buildPaper(pattern));
    setActiveMock({ pattern, attempt });
    const [q1, q2] = attempt.items.map((i) => i.question);
    setResponse(attempt, q1.id, q1.type === 'numerical_input' ? '12' : q1.options[1].id);
    toggleMark(attempt, q2.id);
    goTo(attempt, 1);
    saveActiveMock();

    resetMockMemory(); // the reload
    expect(unfinishedMock()?.pattern.id).toBe('campus');
    const restored = getActiveMock();
    expect(restored.resumed).toBe(true);
    expect(restored.attempt.responses[q1.id]).toBe(attempt.responses[q1.id]);
    expect(restored.attempt.marked.has(q2.id)).toBe(true);
    expect(restored.attempt.visited.has(q2.id)).toBe(true);
    expect(restored.attempt.current).toBe(1);
    expect(restored.attempt.endsAt).toBe(attempt.endsAt);
  });

  it('is gone once submitted or discarded', () => {
    const pattern = getPattern('campus');
    setActiveMock({ pattern, attempt: startAttempt(pattern, buildPaper(pattern)) });
    setActiveMock(null);
    resetMockMemory();
    expect(unfinishedMock()).toBeNull();
  });

  it('keeps the full analysis so it can be reopened later', () => {
    const pattern = getPattern('campus');
    const attempt = startAttempt(pattern, buildPaper(pattern));
    for (const { question } of attempt.items.slice(0, 5)) {
      setResponse(attempt, question.id, question.type === 'numerical_input' ? '1' : question.options[0].id);
    }
    finishAttempt(attempt);
    const analysis = analyseAttempt(pattern, attempt);
    saveMockResult({ id: attempt.id, pattern, analysis, timedOut: false });

    resetMockMemory();
    const reopened = getMockResult(attempt.id);
    expect(reopened.pattern.id).toBe('campus');
    expect(reopened.analysis.score).toBe(analysis.score);
    expect(reopened.analysis.rows).toHaveLength(analysis.rows.length);
    expect(reopened.analysis.skipNextTime.map((r) => r.index)).toEqual(analysis.skipNextTime.map((r) => r.index));
    expect(reopened.analysis.missedEasy.map((r) => r.question.id)).toEqual(analysis.missedEasy.map((r) => r.question.id));
    expect(getMockResult()?.id).toBe(attempt.id);
  });
});

describe('solutions and lessons', () => {
  it('end their steps with the answer, not with the shared setup', () => {
    for (const q of authored) {
      const last = (q.solutionSteps || []).at(-1);
      if (!last || last.length < 40) continue;
      // An explanation that starts with the last step and goes on has the answer the steps leave out.
      const stopsShort = q.explanation.startsWith(last) && q.explanation.length > last.length + 10;
      expect(stopsShort, q.id).toBe(false);
    }
  });

  it('do not end two different questions with the same long step', () => {
    const seen = new Map();
    for (const q of authored) {
      const last = (q.solutionSteps || []).at(-1);
      if (!last || last.length < 60) continue;
      const other = seen.get(last);
      if (other) expect(other.question, `${other.id} and ${q.id}`).toBe(q.question);
      else seen.set(last, q);
    }
  });

  it('use a callout tone the lesson knows how to show', () => {
    const tones = new Set();
    const walk = (value) => {
      if (Array.isArray(value)) value.forEach(walk);
      else if (value && typeof value === 'object') {
        if (value.type === 'callout' && value.tone) tones.add(value.tone);
        Object.values(value).forEach(walk);
      }
    };
    contentFiles.forEach(walk);
    for (const tone of tones) expect(['info', 'tip', 'warning', 'success']).toContain(tone);
  });
});
