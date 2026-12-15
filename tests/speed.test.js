import { describe, expect, it } from 'vitest';
import { MASTERY, DEFAULT_SETTINGS } from '../src/app/config.js';
import { applyAttempt, emptyConceptState, paceOf } from '../src/services/masteryEngine.js';
import { buildResult, targetSecondsOf, timerSecondsFor } from '../src/services/quizEngine.js';

const correct = (state, timeMs, targetMs = 40000, sessionId = 's1') => applyAttempt(state, { correct: true, timeMs, targetMs, sessionId }).state;

describe('pace', () => {
  it('compares the time with the target', () => {
    expect(paceOf(30000, 40000)).toBe('fast');
    expect(paceOf(40000, 40000)).toBe('fast');
    expect(paceOf(60000, 40000)).toBe('slow');
    expect(paceOf(90000, 40000)).toBe('very-slow');
    expect(paceOf(0, 40000)).toBeNull();
    expect(paceOf(30000, 0)).toBeNull();
  });
});

describe('mastery needs speed as well as accuracy', () => {
  it('a fast correct answer gains more than a slow one, and a very slow one least', () => {
    const start = emptyConceptState('c');
    const fast = correct(start, 30000).masteryScore;
    const slow = correct(start, 60000).masteryScore;
    const verySlow = correct(start, 120000).masteryScore;
    expect(fast).toBeGreaterThan(slow);
    expect(slow).toBeGreaterThan(verySlow);
    expect(verySlow).toBeGreaterThan(0);
  });

  it('without a target time, nothing changes', () => {
    const start = emptyConceptState('c');
    expect(applyAttempt(start, { correct: true, timeMs: 999999 }).state.masteryScore).toBe(MASTERY.correctGain + MASTERY.correctNoHintBonus);
  });

  it('slow correct answers alone never reach "Strong"', () => {
    let state = emptyConceptState('c');
    for (let i = 0; i < 30; i++) state = correct(state, 70000, 40000, `s${i}`);
    expect(state.masteryScore).toBeLessThan(MASTERY.strongAt);
    for (let i = 0; i < MASTERY.strongNeedsFast; i++) state = correct(state, 20000, 40000, `f${i}`);
    expect(state.masteryScore).toBeGreaterThanOrEqual(MASTERY.strongAt);
  });

  it('never lowers a score earned before the speed rule', () => {
    const earlier = { ...emptyConceptState('c'), attempts: 20, correctAttempts: 20, masteryScore: 92, lastAttemptedAt: new Date().toISOString() };
    delete earlier.fastCorrect;
    expect(correct(earlier, 90000).masteryScore).toBeGreaterThanOrEqual(92);
  });
});

describe('timers', () => {
  it('exam timers default to each question’s own target time', () => {
    expect(DEFAULT_SETTINGS.examTimerSeconds).toBe('target');
    const session = { timerSecondsPerQuestion: 'target' };
    expect(timerSecondsFor(session, { estimatedSeconds: 36 })).toBe(36);
    expect(timerSecondsFor(session, {})).toBe(60);
    expect(timerSecondsFor({ timerSecondsPerQuestion: 30 }, { estimatedSeconds: 90 })).toBe(30);
    expect(timerSecondsFor({ timerSecondsPerQuestion: null }, { estimatedSeconds: 90 })).toBe(0);
    expect(targetSecondsOf({ estimatedSeconds: 45 })).toBe(45);
  });

  it('results count the correct answers given within target time', () => {
    const q = (id, estimatedSeconds) => ({ id, estimatedSeconds });
    const session = {
      questions: [q('a', 40), q('b', 40), q('c', 40)],
      outcomes: {
        a: { submitted: true, correct: true, timeMs: 30000 },
        b: { submitted: true, correct: true, timeMs: 50000 },
        c: { submitted: true, correct: false, timeMs: 10000 }
      },
      xpEarned: 0
    };
    expect(buildResult(session).withinTarget).toBe(1);
  });
});
