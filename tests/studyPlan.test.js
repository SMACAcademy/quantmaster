import { describe, it, expect } from 'vitest';
import { EXAMS, examSections, examTopicWeights, examsForTopic, getExam } from '../src/plan/exams.js';
import { buildStudyPlan, parseDayKey, splitDays, weakestSection } from '../src/plan/studyPlan.js';
import { topicRepository } from '../src/repositories/contentRepository.js';

const TODAY = new Date(2027, 0, 10); // 10 Jan 2027, local time
const topics = topicRepository.getAll();
const fresh = () => ({ status: 'not_started', score: 0 });

describe('exams', () => {
  it('every exam has patterns and topics that exist', () => {
    const ids = new Set(topics.map((t) => t.id));
    for (const exam of EXAMS) {
      const sections = examSections(exam);
      expect(sections.length, exam.id).toBeGreaterThan(0);
      for (const id of examTopicWeights(exam).keys()) expect(ids.has(id), `${exam.id}: ${id}`).toBe(true);
    }
  });

  it('tags topics with the exams that ask them', () => {
    const percentages = examsForTopic('percentages').map((e) => e.id);
    expect(percentages).toEqual(expect.arrayContaining(['bank', 'ssc', 'cat', 'campus']));
    expect(examsForTopic('trigonometry').map((e) => e.id)).toContain('ssc');
    expect(examsForTopic('trigonometry').map((e) => e.id)).not.toContain('bank');
    expect(examsForTopic('no-such-topic')).toEqual([]);
  });
});

describe('splitDays', () => {
  it('shares the days out and always ends with revision', () => {
    for (let d = 1; d <= 400; d++) {
      const parts = splitDays(d);
      expect(parts.reduce((sum, p) => sum + p.days, 0), `${d} days`).toBe(d);
      expect(parts.every((p) => p.days > 0)).toBe(true);
      expect(parts[parts.length - 1].id).toBe('revise');
    }
  });

  it('keeps the four phases in order on a long run', () => {
    expect(splitDays(90).map((p) => p.id)).toEqual(['learn', 'sectional', 'mocks', 'revise']);
    expect(splitDays(90).find((p) => p.id === 'learn').days).toBe(45);
  });

  it('skips learning when the exam is days away', () => {
    expect(splitDays(5).map((p) => p.id)).toEqual(['mocks', 'revise']);
    expect(splitDays(1)).toEqual([{ id: 'revise', days: 1 }]);
    expect(splitDays(0)).toEqual([]);
  });
});

describe('buildStudyPlan', () => {
  const exam = getExam('bank');

  it('reads exam dates as local days', () => {
    expect(parseDayKey('2027-03-01').getDate()).toBe(1);
    expect(parseDayKey('2027-02-30')).toBeNull();
    expect(parseDayKey('soon')).toBeNull();
  });

  it('starts in the learn phase with exam topics, foundations first', () => {
    const plan = buildStudyPlan({ exam, examDate: '2027-04-10', today: TODAY, topics, topicState: fresh });
    expect(plan.daysLeft).toBe(90);
    expect(plan.current.id).toBe('learn');
    expect(plan.current.start).toBe('2027-01-10');
    expect(plan.phases[plan.phases.length - 1].end).toBe('2027-04-09');
    const weights = examTopicWeights(exam);
    expect(plan.topics.total).toBe(topics.filter((t) => weights.has(t.id)).length);
    const learnTasks = plan.tasks.filter((t) => t.kind === 'topic');
    expect(learnTasks).toHaveLength(2);
    const order = plan.topics.toLearn.map((t) => t.topic.sortOrder);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(plan.pace).toMatch(/topics to go/);
  });

  it('puts topics already started ahead of new ones, and leaves mastered ones out', () => {
    const state = (id) =>
      id === 'di-tables' ? { status: 'in_progress', score: 30 } : id === 'simplification' ? { status: 'mastered', score: 90 } : fresh();
    const plan = buildStudyPlan({ exam, examDate: '2027-04-10', today: TODAY, topics, topicState: state });
    expect(plan.topics.toLearn[0].topic.id).toBe('di-tables');
    expect(plan.topics.mastered).toBe(1);
    expect(plan.topics.toLearn.some((t) => t.topic.id === 'simplification')).toBe(false);
  });

  it('moves through the phases as the days pass, from the day the plan was made', () => {
    // Made on 10 Jan for 10 Apr (90 days): learn 45, sectional 18, mocks 18, revise 9.
    const on = (month, day) =>
      buildStudyPlan({ exam, examDate: '2027-04-10', startDate: '2027-01-10', today: new Date(2027, month, day), topics, topicState: fresh });
    expect(on(0, 10).current.id).toBe('learn');
    expect(on(1, 23).current.id).toBe('learn'); // day 45
    expect(on(1, 24).current.id).toBe('sectional');
    expect(on(2, 14).current.id).toBe('mocks');
    expect(on(3, 1).current.id).toBe('revise');
    expect(on(3, 9).current.id).toBe('revise');
    expect(on(3, 9).daysLeft).toBe(1);
    // The phases themselves stay put.
    expect(on(2, 14).phases).toEqual(on(0, 10).phases);
  });

  it('sets a sectional test on the weakest section', () => {
    const state = (id) => (id === 'syllogism' ? fresh() : { status: 'in_progress', score: 60 });
    const plan = buildStudyPlan({ exam, examDate: '2027-04-10', startDate: '2027-01-10', today: new Date(2027, 1, 24), topics, topicState: state });
    const task = plan.tasks.find((t) => t.kind === 'section');
    expect(task.section.topics).toContain('syllogism');
    expect(task.section.secondsPerQuestion).toBe(34); // 20 minutes for 35 questions
    expect(weakestSection(exam, state)).toEqual(task.section);
  });

  it('ignores a start date in the future', () => {
    const plan = buildStudyPlan({ exam, examDate: '2027-04-10', startDate: '2027-02-01', today: TODAY, topics, topicState: fresh });
    expect(plan.phases[0].start).toBe('2027-01-10');
  });

  it('handles exam day and a passed date', () => {
    const day = buildStudyPlan({ exam, examDate: '2027-01-10', today: TODAY, topics, topicState: fresh });
    expect(day.daysLeft).toBe(0);
    expect(day.current).toBeNull();
    expect(day.tasks).toEqual([]);
    const past = buildStudyPlan({ exam, examDate: '2027-01-01', today: TODAY, topics, topicState: fresh });
    expect(past.daysLeft).toBeLessThan(0);
    expect(past.current).toBeNull();
  });

  it('needs an exam and a valid date', () => {
    expect(buildStudyPlan({ exam: null, examDate: '2027-04-10', today: TODAY, topics, topicState: fresh })).toBeNull();
    expect(buildStudyPlan({ exam, examDate: '', today: TODAY, topics, topicState: fresh })).toBeNull();
  });

  it('gives each phase its own kind of task', () => {
    const kinds = (examDate) =>
      buildStudyPlan({ exam, examDate, today: TODAY, topics, topicState: fresh }).tasks.map((t) => t.kind);
    // 100 days: learn 50, sectional 20, mocks 20, revise 10.
    expect(kinds('2027-04-20')).toEqual(['topic', 'topic', 'revise']);
    expect(kinds('2027-01-15')).toEqual(['mock', 'mistakes']); // 5 days: mocks 3, revise 2
    expect(kinds('2027-01-12')).toEqual(['revise', 'mistakes']); // 2 days: revise only
  });
});
