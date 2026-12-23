import { describe, expect, it } from 'vitest';
import { describeCorrectAnswer, describeResponse, evaluateAnswer, isResponseComplete } from '../src/services/quizEngine.js';
import { partsProblems, sortedRows, sourcesProblems, isPartType, PART_TYPES } from '../src/utils/questionParts.js';
import { QUESTION_SETS, generateQuestions, generateSet, getTemplates, questionSetsFor } from '../src/generators/index.js';
import { buildInstance } from '../src/generators/engine.js';
import { MOCK_PATTERNS, getPattern, questionCount } from '../src/mock/patterns.js';
import { analyseAttempt, finishAttempt, setResponse, startAttempt } from '../src/mock/mockEngine.js';
import { buildPaper } from '../src/mock/startMock.js';
import { hasRenderer, requiresFullRerender } from '../src/components/questionRenderers.js';
import { isPrintable, paperQuestion } from '../src/print/sheets.js';

const GMAT = getTemplates().filter((t) => t.tags?.includes('gmat'));
const instance = (id, seed = 1) => {
  const template = getTemplates().find((t) => t.id === id);
  for (let s = seed; s < seed + 300; s++) {
    const { question } = buildInstance(template, s);
    if (question) return question;
  }
  throw new Error(`no valid seed for ${id}`);
};
const number = (text) => Number(String(text).replace(/[^\d.]/g, ''));
const numbersIn = (text) => (text.replace(/,(?=\d)/g, '').match(/\d+(\.\d+)?/g) || []).map(Number);

const two = { id: 'q', type: 'two_part', parts: [{ text: 'A', options: ['1', '2', '3'], answer: '3' }, { text: 'B', options: ['1', '2', '3'], answer: '1' }] };

describe('questions in parts', () => {
  it('are right only when every part is right', () => {
    expect(evaluateAnswer(two, { 0: '3', 1: '1' }).correct).toBe(true);
    const half = evaluateAnswer(two, { 0: '3', 1: '2' });
    expect(half.correct).toBe(false);
    expect(half.detail.rows.map((r) => r.correct)).toEqual([true, false]);
    expect(evaluateAnswer(two, null).correct).toBe(false);
  });

  it('count as answered only when every part has a choice', () => {
    expect(isResponseComplete(two, { 0: '3' })).toBe(false);
    expect(isResponseComplete(two, { 0: '3', 1: '2' })).toBe(true);
  });

  it('describe their answer in words', () => {
    expect(describeCorrectAnswer(two)).toBe('A: 3 • B: 1');
    expect(describeCorrectAnswer({ type: 'statement_table', parts: [{ answer: 'Yes' }, { answer: 'No' }] })).toBe('1. Yes • 2. No');
    expect(describeCorrectAnswer({ type: 'fill_blanks', parts: [{ text: 'It is ____ now.', answer: 'late' }] })).toBe('It is late now.');
  });

  it('describe the learner’s answer in words', () => {
    expect(describeResponse(two, { 0: '3' })).toBe('A: 3 • B: —');
    expect(describeResponse({ type: 'statement_table', parts: [{ answer: 'Yes' }, { answer: 'No' }] }, { 0: 'No', 1: 'No' })).toBe('1. No • 2. No');
    expect(describeResponse(two, null)).toBe('—');
    const options = [{ id: 'a', text: 'Two' }, { id: 'b', text: 'Three' }];
    expect(describeResponse({ type: 'multiple_choice', options }, ['a', 'b'])).toBe('Two, Three');
    expect(describeResponse({ type: 'single_choice', options }, 'b')).toBe('Three');
    expect(describeResponse({ type: 'numerical_input' }, 12)).toBe('12');
  });

  it('are checked for faults', () => {
    expect(partsProblems(two)).toEqual([]);
    const broken = (change) => partsProblems({ ...two, ...change }).join('; ');
    expect(broken({ parts: [] })).toMatch(/needs a list of parts/);
    expect(broken({ parts: [two.parts[0]] })).toMatch(/exactly two/);
    expect(broken({ parts: [{ ...two.parts[0], answer: '9' }, two.parts[1]] })).toMatch(/not one of its options/);
    expect(broken({ parts: [{ ...two.parts[0], options: ['3', '3'] }, two.parts[1]] })).toMatch(/identical options/);
    expect(broken({ parts: [{ ...two.parts[0], options: ['3', '4'] }, two.parts[1]] })).toMatch(/same options/);
    expect(broken({ type: 'fill_blanks' })).toMatch(/exactly one blank/);
    expect(sourcesProblems([{ title: 'A', text: 'x' }])).toHaveLength(1);
    expect(sourcesProblems([{ title: 'A', text: 'x' }, { title: 'A' }])).toHaveLength(2);
  });
});

describe('GMAT generators', () => {
  it('cover every format, several ways each', () => {
    const count = (type) => GMAT.filter((t) => t.type === type).length;
    expect(count('two_part')).toBe(8);
    expect(count('fill_blanks')).toBe(6);
    expect(count('statement_table')).toBe(5); // three tables, and one part of each set of sources
    for (const type of PART_TYPES) expect(hasRenderer(type)).toBe(true);
  });

  it('give sound questions with no answer always in the same place', () => {
    for (const template of GMAT) {
      const seen = {};
      let built = 0;
      for (let seed = 1; seed <= 60; seed++) {
        const { question } = buildInstance(template, seed);
        if (!question) continue;
        built += 1;
        if (isPartType(question.type)) expect(partsProblems(question), template.id).toEqual([]);
        const place = isPartType(question.type) ? question.parts.map((p) => p.options.indexOf(p.answer)).join() : question.correctAnswer[0];
        seen[place] = (seen[place] || 0) + 1;
      }
      expect(built, template.id).toBeGreaterThan(8);
      expect(Object.keys(seen).length, template.id).toBeGreaterThan(2);
      expect(Math.max(...Object.values(seen)) / built, `${template.id} ${JSON.stringify(seen)}`).toBeLessThan(0.6);
    }
  });

  it('two-part: only the marked pair fits the question as printed', () => {
    for (let seed = 1; seed < 400; seed += 20) {
      const invest = instance('gm-tp-investment', seed);
      const [total, r1, r2, interest] = numbersIn(invest.context.replace(/one /gi, ''));
      const options = invest.parts[0].options.map(number);
      const fits = options.flatMap((x) => options.map((y) => [x, y])).filter(([x, y]) => x + y === total && x * r1 + y * r2 === interest * 100);
      expect(fits).toEqual([invest.parts.map((p) => number(p.answer))]);

      const markup = instance('gm-tp-markup', seed);
      const [gain] = numbersIn(markup.context);
      const rates = markup.parts[0].options.map(number);
      const works = rates.flatMap((m) => rates.map((d) => [m, d])).filter(([m, d]) => Math.abs((1 + m / 100) * (1 - d / 100) - 1 - gain / 100) < 1e-9);
      expect(works).toEqual([markup.parts.map((p) => number(p.answer))]);
    }
  });

  it('table analysis: the answers follow from the printed table', () => {
    let checked = 0;
    for (const id of ['gm-ta-cities', 'gm-ta-products', 'gm-ta-airports']) {
      for (let seed = 1; seed < 1200; seed += 20) {
        const { table, parts } = instance(id, seed);
        expect(table.rows).toHaveLength(9);
        expect(new Set(parts.map((p) => p.answer)).size).toBe(2);
        for (const { text, answer } of parts) {
          const most = /^More than half of the \w+ have an? (.+) greater than ([\d,.]+)\.$/.exec(text);
          if (!most) continue;
          const words = { population: 'Population', 'share of homes online': 'Homes online', 'number of city buses': 'City buses', 'average time to work': 'Time to work', 'number of units sold': 'Units sold', price: 'Price', 'share of orders returned': 'Returned', 'number of reviews': 'Reviews', 'number of flights': 'Flights', 'share of flights on time': 'On time', 'number of passengers': 'Passengers', 'average delay': 'Average delay' };
          const column = table.headers.findIndex((h) => h.startsWith(words[most[1]]));
          expect(column).toBeGreaterThan(0);
          checked += 1;
          expect(answer).toBe(table.rows.filter((r) => number(r[column]) > number(most[2])).length > 4.5 ? 'Yes' : 'No');
        }
      }
    }
    expect(checked).toBeGreaterThan(20);
  });

  it('data sufficiency in words: all five answers come up', () => {
    for (const id of ['gm-ds-prices', 'gm-ds-ages', 'gm-ds-compare']) {
      const template = getTemplates().find((t) => t.id === id);
      const seen = {};
      for (let seed = 1; seed <= 250; seed++) {
        const { question } = buildInstance(template, seed);
        if (question) seen[question.correctAnswer[0]] = (seen[question.correctAnswer[0]] || 0) + 1;
      }
      expect(Object.keys(seen).sort(), id).toEqual(['a', 'b', 'c', 'd', 'e']);
      expect(Math.min(...Object.values(seen)), id).toBeGreaterThan(15);
    }
  });

  it('multi-source sets share their sources, and need the e-mail', () => {
    for (const id of ['set-gm-travel', 'set-gm-orders']) {
      const questions = generateSet(id, { seed: 5 });
      expect(questions).toHaveLength(3);
      expect(new Set(questions.map((q) => JSON.stringify(q.sources))).size).toBe(1);
      expect(sourcesProblems(questions[0].sources)).toEqual([]);
    }
    for (let seed = 1; seed < 60; seed++) {
      const [within] = generateSet('set-gm-travel', { seed });
      const [policy, email, trips] = within.sources;
      const [metro, other] = numbersIn(policy.text);
      const city = /Hotels in (\w+)/.exec(email.text)[1];
      const [raised] = numbersIn(email.text);
      const asked = within.parts.map((p) => trips.table.rows.find((r) => r[0] === p.text));
      expect(asked.some((r) => r[1] === city)).toBe(true);
      asked.forEach((row, i) => {
        const limit = row[1] === city ? raised : ['Delhi', 'Mumbai', 'Chennai', 'Kolkata'].includes(row[1]) ? metro : other;
        expect(within.parts[i].answer).toBe(number(row[3]) <= limit ? 'Yes' : 'No');
      });
    }
  });
});

describe('the GMAT Data Insights paper', () => {
  const pattern = getPattern('gmat-di');

  it('is 20 questions in 45 minutes with no penalty', () => {
    expect(questionCount(pattern)).toBe(20);
    expect(pattern.minutes).toBe(45);
    expect(pattern.marks).toEqual({ correct: 1, wrong: 0 });
  });

  it('fills every section with its own format', () => {
    for (let n = 0; n < 12; n++) {
      const items = buildPaper(pattern);
      expect(items).toHaveLength(20);
      expect(new Set(items.map((i) => i.question.id)).size).toBe(20);
      const of = (label) => items.filter((i) => i.section === label).map((i) => i.question);
      expect(of('Data sufficiency')).toHaveLength(6);
      for (const q of of('Data sufficiency')) {
        expect(q.type).toBe('single_choice');
        expect(q.tags || []).not.toContain('three-statements');
      }
      expect(of('Two-part analysis').map((q) => q.type)).toEqual(Array(4).fill('two_part'));
      expect(of('Table analysis').map((q) => q.type)).toEqual(Array(3).fill('statement_table'));
      expect(of('Graphics interpretation').map((q) => q.type)).toEqual(Array(4).fill('fill_blanks'));
      // The same kind of question is not repeated while there are others.
      expect(new Set(of('Two-part analysis').map((q) => q.templateId)).size).toBe(4);
      expect(new Set(of('Table analysis').map((q) => q.templateId)).size).toBe(3);
      const sources = of('Multi-source reasoning');
      expect(sources).toHaveLength(3);
      expect(new Set(sources.map((q) => q.setId)).size).toBe(1);
      expect(sources[0].sources.length).toBe(3);
    }
  });

  it('is marked with no credit for half an answer', () => {
    const attempt = startAttempt(pattern, buildPaper(pattern), 0);
    const parts = attempt.items.map((i) => i.question).filter((q) => q.type === 'two_part');
    const right = (q) => Object.fromEntries(q.parts.map((p, i) => [i, p.answer]));
    setResponse(attempt, parts[0].id, right(parts[0]));
    setResponse(attempt, parts[1].id, { ...right(parts[1]), 1: parts[1].parts[1].options.find((o) => o !== parts[1].parts[1].answer) });
    setResponse(attempt, parts[2].id, { 0: parts[2].parts[0].answer });
    const result = analyseAttempt(pattern, finishAttempt(attempt, 1000));
    expect([result.score, result.correct, result.wrong, result.unanswered]).toEqual([1, 1, 1, 18]);
  });

  it('keeps its formats out of every other exam', () => {
    for (const other of MOCK_PATTERNS.filter((p) => p.id !== 'gmat-di')) {
      for (const { question } of buildPaper(other)) {
        expect(isPartType(question.type), `${other.id}: ${question.id}`).toBe(false);
        expect(question.sources, `${other.id}: ${question.id}`).toBeUndefined();
      }
    }
  });
});

describe('choosing questions for a paper', () => {
  it('turns to unused templates first and respects tags', () => {
    const all = getTemplates().filter((t) => t.type === 'two_part').map((t) => t.id);
    const used = new Set(all.slice(0, 5));
    const ids = generateQuestions({ types: ['two_part'], count: 3, usedTemplates: used }).map((q) => q.templateId);
    expect(ids.some((id) => used.has(id))).toBe(false);
    expect(generateQuestions({ topicId: 'di-caselet', onlyTag: 'multi-source', difficulties: ['complex'], count: 3 }).every((q) => q.sources)).toBe(true);
    expect(questionSetsFor(['di-caselet']).filter((s) => s.tags.includes('multi-source')).length).toBe(2);
    expect(QUESTION_SETS.length).toBe(questionSetsFor().length);
  });
});

describe('elsewhere', () => {
  it('inputs keep their own state, so a sorted table stays sorted while answering', () => {
    for (const type of PART_TYPES) expect(requiresFullRerender(type)).toBe(false);
  });

  it('a table sorts numbers by size and words by letter', () => {
    expect(sortedRows([['₹1,000'], ['₹200'], ['₹30']], 0)).toEqual([['₹30'], ['₹200'], ['₹1,000']]);
    expect(sortedRows([['Kettle', 1], ['Backpack', 2]], 0)).toEqual([['Backpack', 2], ['Kettle', 1]]);
  });

  it('can be printed, with the answer in words', () => {
    for (const id of ['gm-tp-stream', 'gm-ta-cities', 'gm-gi-bars']) {
      const question = instance(id);
      expect(isPrintable(question)).toBe(true);
      expect(paperQuestion(question).answer).toBe(describeCorrectAnswer(question));
    }
  });
});
