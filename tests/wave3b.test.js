import { describe, it, expect, beforeAll } from 'vitest';
import { EXAM_PAPERS, MOCK_PATTERNS, diagnosticPattern, getPattern, questionCount, sectionPattern } from '../src/mock/patterns.js';
import { buildPaper } from '../src/mock/startMock.js';
import { analyseAttempt, startAttempt } from '../src/mock/mockEngine.js';
import { retrySession, weakTopics } from '../src/views/MockResultView.js';
import { ensureAllContent } from '../src/services/contentGate.js';
import { ensureGenerators } from '../src/generators/gate.js';
import { getExam } from '../src/plan/exams.js';
import { buildStudyPlan } from '../src/plan/studyPlan.js';
import { topicRepository } from '../src/repositories/contentRepository.js';

beforeAll(async () => {
  await Promise.all([ensureAllContent(), ensureGenerators()]);
});

describe('sectional tests', () => {
  it('turn every section of every paper into its own test, found again by id', () => {
    for (const base of MOCK_PATTERNS) {
      base.blueprint.forEach((section, index) => {
        const pattern = getPattern(`${base.id}~s${index}`);
        expect(pattern, `${base.id}~s${index}`).toEqual(sectionPattern(base, index));
        expect(pattern.blueprint).toEqual([section]);
        expect(pattern.marks).toEqual(base.marks);
        expect(pattern.minutes).toBeGreaterThanOrEqual(2);
        // Roughly the paper's own pace.
        const paperPace = (base.minutes * 60) / questionCount(base);
        expect((pattern.minutes * 60) / section.count).toBeLessThanOrEqual(Math.max(paperPace * 1.6, 120 / section.count));
      });
    }
    expect(getPattern('bank-prelims~s99')).toBeNull();
    expect(getPattern('no-such~s0')).toBeNull();
  });

  it('build a full paper for a section', () => {
    const pattern = getPattern('bank-prelims-reasoning~s0');
    const items = buildPaper(pattern);
    expect(items).toHaveLength(15);
    expect(items.every(({ question }) => pattern.blueprint[0].topics.includes(question.topicId))).toBe(true);
  });
});

describe('diagnostic tests', () => {
  it('cover every section of the exam in 20 questions and 20 minutes, with no negative marking', () => {
    for (const examId of Object.keys(EXAM_PAPERS)) {
      const pattern = getPattern(`diagnostic-${examId}`);
      expect(pattern, examId).toEqual(diagnosticPattern(examId));
      expect(questionCount(pattern)).toBe(20);
      expect(pattern.minutes).toBe(20);
      expect(pattern.marks.wrong).toBe(0);
      const sections = EXAM_PAPERS[examId].patterns.flatMap((id) => getPattern(id).blueprint);
      expect(pattern.blueprint).toHaveLength(sections.length);
      expect(pattern.blueprint.every((s) => s.count >= 1)).toBe(true);
      expect(pattern.blueprint.every((s) => s.difficulties.every((d) => d === 'easy' || d === 'medium'))).toBe(true);
    }
    expect(getPattern('diagnostic-nowhere')).toBeNull();
  });

  it('are multiple choice where any of the exam\'s papers is', () => {
    expect(diagnosticPattern('bank').types).toEqual(['single_choice']);
    expect(diagnosticPattern('cat').types).toContain('numerical_input');
  });

  it('build a 20-question paper of easy and medium questions', () => {
    for (const examId of Object.keys(EXAM_PAPERS)) {
      const items = buildPaper(diagnosticPattern(examId));
      expect(items, examId).toHaveLength(20);
      expect(items.every(({ question }) => ['easy', 'medium'].includes(question.difficulty))).toBe(true);
    }
  });
});

describe('after a mock', () => {
  const pattern = getPattern('campus');
  let analysis;
  beforeAll(() => {
    const items = buildPaper(pattern);
    const attempt = startAttempt(pattern, items, 0);
    // Answer only the first question, correctly where it is a choice.
    const first = items[0].question;
    if (first.options) attempt.responses[first.id] = first.correctOptionId ?? first.options.find((o) => o.correct)?.id;
    attempt.finishedAt = 60000;
    analysis = analyseAttempt(pattern, attempt);
  });

  it('retries every question not answered right, untimed with solutions', () => {
    const session = retrySession(pattern, analysis);
    const missed = analysis.rows.filter((r) => r.status !== 'correct');
    expect(session.questions).toHaveLength(missed.length);
    expect(session.mode).toBe('practice');
    expect(session.returnTo).toBe('/mock');
  });

  it('names up to three weak topics, worst first', () => {
    const weak = weakTopics(analysis);
    expect(weak.length).toBeGreaterThan(0);
    expect(weak.length).toBeLessThanOrEqual(3);
    const rate = (id) => {
      const t = analysis.topics.find((x) => x.key === id);
      return t.correct / t.count;
    };
    expect(weak.every((id) => rate(id) < 0.6)).toBe(true);
    expect(weak.map(rate)).toEqual(weak.map(rate).slice().sort((a, b) => a - b));
  });

  it('has nothing to retry after a perfect paper', () => {
    const perfect = { ...analysis, rows: analysis.rows.map((r) => ({ ...r, status: 'correct' })) };
    expect(retrySession(pattern, perfect)).toBeNull();
  });
});

describe('the plan', () => {
  const exam = getExam('bank');
  const topics = topicRepository.getAll();
  const fresh = () => ({ status: 'not_started', score: 0 });
  const base = { exam, examDate: '2027-04-10', startDate: '2027-01-10', topics, topicState: fresh };

  it('asks for the diagnostic first until it is taken', () => {
    const before = buildStudyPlan({ ...base, today: new Date(2027, 0, 10), diagnosticTaken: false });
    expect(before.tasks[0]).toMatchObject({ kind: 'diagnostic', examId: 'bank' });
    const after = buildStudyPlan({ ...base, today: new Date(2027, 0, 10), diagnosticTaken: true });
    expect(after.tasks.some((t) => t.kind === 'diagnostic')).toBe(false);
  });

  it('points the sectional test at a real section of a real paper', () => {
    const plan = buildStudyPlan({ ...base, today: new Date(2027, 1, 24) });
    const { section } = plan.tasks.find((t) => t.kind === 'section');
    const pattern = sectionPattern(getPattern(section.patternId), section.index);
    expect(pattern.blueprint[0].label).toBe(section.label);
  });
});
