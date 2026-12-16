import { describe, it, expect } from 'vitest';
import { advanceSection, currentSection, deadline, finishAttempt, goTo, sectionRanges, startAttempt } from '../src/mock/mockEngine.js';

const MIN = 60 * 1000;
const pattern = {
  id: 'locked-test',
  lockedSections: true,
  minutes: 50,
  marks: { correct: 1, wrong: 0 },
  blueprint: [
    { label: 'Numbers', topics: [], count: 2, minutes: 20 },
    { label: 'Reasoning', topics: [], count: 3, minutes: 30 }
  ]
};
const q = (id) => ({ id, type: 'single_choice', options: [{ id: 'a', text: '1' }], correctAnswer: ['a'] });
const items = [
  { question: q('n1'), section: 'Numbers' },
  { question: q('n2'), section: 'Numbers' },
  { question: q('r1'), section: 'Reasoning' },
  { question: q('r2'), section: 'Reasoning' },
  { question: q('r3'), section: 'Reasoning' }
];

describe('locked sections', () => {
  it('splits the paper into sections with their own minutes', () => {
    expect(sectionRanges(pattern, items)).toEqual([
      { label: 'Numbers', start: 0, end: 2, minutes: 20 },
      { label: 'Reasoning', start: 2, end: 5, minutes: 30 }
    ]);
    expect(sectionRanges({ ...pattern, lockedSections: false }, items)[0].minutes).toBeNull();
  });

  it('opens on the first section with its own clock, and keeps the learner inside it', () => {
    const attempt = startAttempt(pattern, items, 0);
    expect(currentSection(attempt).label).toBe('Numbers');
    expect(deadline(attempt)).toBe(20 * MIN);
    expect(attempt.endsAt).toBe(50 * MIN);
    goTo(attempt, 4, 1000);
    expect(attempt.current).toBe(1); // cannot jump into Reasoning
  });

  it('moves on to the next section and never back', () => {
    const attempt = startAttempt(pattern, items, 0);
    expect(advanceSection(attempt, 5 * MIN)).toBe(true);
    expect(currentSection(attempt).label).toBe('Reasoning');
    expect(attempt.current).toBe(2);
    expect(deadline(attempt)).toBe(35 * MIN); // 30 minutes from leaving the first section
    goTo(attempt, 0, 6 * MIN);
    expect(attempt.current).toBe(2);
    expect(advanceSection(attempt, 10 * MIN)).toBe(false); // last section: the paper ends
  });

  it('starts the next section when the last one ran out, even after time away', () => {
    const attempt = startAttempt(pattern, items, 0);
    advanceSection(attempt, 26 * MIN); // reopened six minutes after Numbers closed
    expect(deadline(attempt)).toBe(50 * MIN);
    // Time on the last question of Numbers is charged only up to its deadline.
    expect(attempt.timeMs.n1).toBe(20 * MIN);
  });

  it('leaves papers without locking as they were', () => {
    const open = startAttempt({ ...pattern, lockedSections: false }, items, 0);
    expect(currentSection(open)).toBeNull();
    expect(deadline(open)).toBe(50 * MIN);
    goTo(open, 4, 1000);
    expect(open.current).toBe(4);
    expect(advanceSection(open, 1000)).toBe(false);
    finishAttempt(open, 2000);
    expect(open.finishedAt).toBe(2000);
  });
});
