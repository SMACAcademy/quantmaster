import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { getPattern } from '../src/mock/patterns.js';
import { buildPaper } from '../src/views/MockTestsView.js';
import { generateQuestions, getTemplates } from '../src/generators/index.js';
import { catHardTemplates } from '../src/generators/templates/catHard.js';
import { DIFFICULTY_ORDER } from '../src/app/config.js';

const written = readdirSync('src/data/content')
  .filter((f) => f.endsWith('.json'))
  .flatMap((f) => JSON.parse(readFileSync(`src/data/content/${f}`, 'utf8')).questions || []);

describe('the hard (CAT) tier', () => {
  it('comes after complex', () => {
    expect(DIFFICULTY_ORDER).toEqual(['easy', 'medium', 'complex', 'hard']);
  });

  it('joins two or more ideas and takes 2 to 3 minutes, in generators and written questions', () => {
    const hard = [...getTemplates().filter((t) => t.difficulty === 'hard'), ...written.filter((q) => q.difficulty === 'hard')];
    expect(hard.length).toBeGreaterThanOrEqual(30);
    for (const item of hard) {
      expect(item.formulaIds.length, item.id).toBeGreaterThanOrEqual(2);
      expect(item.estimatedSeconds, item.id).toBeGreaterThanOrEqual(100);
      expect(item.estimatedSeconds, item.id).toBeLessThanOrEqual(200);
    }
    expect(catHardTemplates.every((t) => t.difficulty === 'hard')).toBe(true);
  });

  it('stays out of everyday practice unless asked for', () => {
    const everyday = generateQuestions({ topicIds: ['time-and-work', 'remainders', 'probability'], count: 40 });
    expect(everyday.length).toBeGreaterThan(20);
    expect(everyday.some((q) => q.difficulty === 'hard')).toBe(false);
    const asked = generateQuestions({ topicIds: ['time-and-work', 'remainders', 'probability'], difficulties: ['hard'], count: 6 });
    expect(asked.length).toBeGreaterThan(0);
    expect(asked.every((q) => q.difficulty === 'hard')).toBe(true);
  });
});

describe('recalibrated written questions', () => {
  it('no complex question is a quick two-step one, and no easy one needs four steps and a minute', () => {
    const steps = (q) => (q.solutionSteps || []).length;
    expect(written.filter((q) => q.difficulty === 'complex' && steps(q) <= 2 && q.estimatedSeconds <= 60).map((q) => q.id)).toEqual([]);
    expect(written.filter((q) => q.difficulty === 'easy' && steps(q) >= 4 && q.estimatedSeconds >= 60).map((q) => q.id)).toEqual([]);
  });
});

describe('the CAT quantitative paper', () => {
  const pattern = getPattern('cat-qa');

  it('reserves places for hard questions in every section', () => {
    for (let run = 0; run < 3; run++) {
      const paper = buildPaper(pattern);
      expect(paper).toHaveLength(22);
      for (const section of pattern.blueprint) {
        const hard = paper.filter((item) => item.section === section.label && item.question.difficulty === 'hard');
        expect(hard.length, section.label).toBeGreaterThanOrEqual(section.atLeast.hard);
      }
    }
  });

  it('fills most of the 40 minutes, so it is a race', () => {
    // Without the hard tier a paper took about 26 minutes of estimated work; now about 35.
    const minutes = Array.from({ length: 7 }, () => buildPaper(pattern).reduce((sum, { question }) => sum + (question.estimatedSeconds || 0), 0) / 60).sort((a, b) => a - b);
    expect(minutes[0]).toBeGreaterThan(28);
    expect(minutes[3]).toBeGreaterThan(32);
  });
});
