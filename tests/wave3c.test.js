import { describe, it, expect, beforeAll } from 'vitest';
import { EXAM_PAPERS, MOCK_PATTERNS, getPattern, maxScore, questionCount, sectionMarks } from '../src/mock/patterns.js';
import { analyseAttempt, marksFor, startAttempt } from '../src/mock/mockEngine.js';
import { buildPaper, formatMark, markingText } from '../src/mock/startMock.js';
import { ensureAllContent } from '../src/services/contentGate.js';
import { ensureGenerators } from '../src/generators/gate.js';
import { EXAMS } from '../src/plan/exams.js';

const NEW = [
  'tcs-nqt', 'amcat', 'elitmus', 'rrb-ntpc', 'rrb-ntpc-reasoning', 'ssc-chsl', 'ssc-chsl-reasoning', 'sbi-po-mains-di',
  'csat', 'cds-maths', 'afcat', 'gate-ga', 'cuet-gt', 'ipmat-indore', 'cat-dilr', 'gre-quant'
];

beforeAll(async () => {
  await Promise.all([ensureAllContent(), ensureGenerators()]);
});

describe('new exam papers', () => {
  it('are all registered, and every exam in the plan has papers', () => {
    for (const id of NEW) expect(getPattern(id), id).toBeTruthy();
    expect(EXAMS.length).toBe(Object.keys(EXAM_PAPERS).length);
    for (const exam of EXAMS) for (const id of exam.patterns) expect(getPattern(id), `${exam.id}: ${id}`).toBeTruthy();
  });

  it('give locked sections clocks that add up to the paper', () => {
    for (const pattern of MOCK_PATTERNS.filter((p) => p.lockedSections)) {
      expect(pattern.blueprint.every((s) => s.minutes > 0), pattern.id).toBe(true);
      expect(pattern.blueprint.reduce((sum, s) => sum + s.minutes, 0), pattern.id).toBe(pattern.minutes);
    }
  });

  it('build full papers, section by section', () => {
    for (const id of NEW) {
      const pattern = getPattern(id);
      const items = buildPaper(pattern);
      expect(items, id).toHaveLength(questionCount(pattern));
      for (const section of pattern.blueprint) {
        expect(items.filter((i) => i.section === section.label), `${id}: ${section.label}`).toHaveLength(section.count);
      }
    }
  }, 120000);

  it('keep IPMAT multiple choice and short answers apart', () => {
    const items = buildPaper(getPattern('ipmat-indore'));
    expect(items.filter((i) => i.section === 'QA multiple choice').every((i) => i.question.type === 'single_choice')).toBe(true);
    expect(items.filter((i) => i.section === 'QA short answer').every((i) => i.question.type === 'numerical_input')).toBe(true);
  });

  it('build CAT DILR from whole sets', () => {
    const items = buildPaper(getPattern('cat-dilr'));
    const setsIn = (label) => new Set(items.filter((i) => i.section === label && i.question.setId).map((i) => i.question.setId)).size;
    expect(setsIn('Data interpretation sets')).toBeGreaterThanOrEqual(1);
    expect(setsIn('Logical reasoning sets')).toBeGreaterThanOrEqual(1);
  });
});

describe('marking', () => {
  it('lets a section carry its own marks (GATE two-mark questions)', () => {
    const gate = getPattern('gate-ga');
    expect(maxScore(gate)).toBe(9);
    expect(sectionMarks(gate, 'Two-mark questions')).toMatchObject({ correct: 2, wrong: -2 / 3, typedNoNegative: true });
    const choice = { type: 'single_choice' };
    const typed = { type: 'numerical_input' };
    expect(marksFor(gate, choice, 'correct', 'Two-mark questions')).toBe(2);
    expect(marksFor(gate, choice, 'wrong', 'Two-mark questions')).toBeCloseTo(-2 / 3);
    expect(marksFor(gate, typed, 'wrong', 'Two-mark questions')).toBe(0);
    expect(marksFor(gate, choice, 'wrong', 'One-mark questions')).toBeCloseTo(-1 / 3);
    expect(marksFor(gate, choice, 'wrong')).toBeCloseTo(-1 / 3);
  });

  it('charges eLitmus wrong answers only beyond a quarter of those attempted, per section', () => {
    const pattern = {
      id: 'free-wrong',
      minutes: 10,
      marks: { correct: 1, wrong: -0.5, freeWrongShare: 0.25 },
      blueprint: [
        { label: 'A', topics: [], count: 8 },
        { label: 'B', topics: [], count: 2 }
      ]
    };
    const q = (id) => ({ id, type: 'single_choice', options: [{ id: 'a', text: '1' }, { id: 'b', text: '2' }], correctAnswer: ['a'], difficulty: 'medium' });
    const items = [...Array.from({ length: 8 }, (_, i) => ({ question: q(`a${i}`), section: 'A' })), { question: q('b0'), section: 'B' }, { question: q('b1'), section: 'B' }];
    const attempt = startAttempt(pattern, items, 0);
    // Section A: 8 attempted, 5 wrong; 2 of them are free. Section B: 1 attempted, wrong; none free (a quarter of 1 rounds down).
    ['a', 'a', 'a', 'b', 'b', 'b', 'b', 'b'].forEach((answer, i) => (attempt.responses[`a${i}`] = answer));
    attempt.responses.b0 = 'b';
    attempt.finishedAt = 1000;
    const analysis = analyseAttempt(pattern, attempt);
    const marks = analysis.rows.map((r) => r.marks);
    expect(marks.slice(0, 8)).toEqual([1, 1, 1, 0, 0, -0.5, -0.5, -0.5]);
    expect(marks[8]).toBe(-0.5);
    expect(analysis.score).toBe(1);
    expect(analysis.lost).toBe(2);
  });

  it('prints thirds as fractions and explains each scheme', () => {
    expect(formatMark(-1 / 3)).toBe('−1/3');
    expect(formatMark(-2 / 3)).toBe('−2/3');
    expect(formatMark(-0.25)).toBe('−0.25');
    expect(formatMark(2.5)).toBe('+2.5');
    expect(markingText(getPattern('rrb-ntpc'))).toBe('+1 right, −1/3 wrong');
    expect(markingText(getPattern('gate-ga'))).toContain('Two-mark questions: +2 right, −2/3 wrong');
    expect(markingText(getPattern('elitmus'))).toMatch(/up to 25% .* cost nothing/);
    expect(markingText(getPattern('tcs-nqt'))).toBe('+1 per right answer, no negative marking');
  });
});
