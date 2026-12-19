/** Wave 5: lessons for every concept, when a shortcut fits, exam-way solutions, prerequisites and the glossary. */

import { beforeAll, describe, expect, it } from 'vitest';
import topicsFile from '../src/data/topics.json';
import { ensureAllTopics } from '../src/data/index.js';
import { conceptRepository, formulaRepository, levelRepository, questionRepository } from '../src/repositories/contentRepository.js';
import { getLevelStatus } from '../src/services/learningEngine.js';
import { examWayProblems, MAX_EXAM_WAY } from '../src/utils/examWay.js';
import { GLOSSARY, searchGlossary } from '../src/data/glossary.js';

/** Categories whose teaching is complete: every concept has a lesson and every shortcut says when it fits. */
const DONE_CATEGORIES = ['arithmetic', 'algebra'];
const DONE = topicsFile.topics.filter((t) => DONE_CATEGORIES.includes(t.category)).map((t) => t.id);

/** The number in a level id. Ids are given out in order, so a higher number was added later. */
const added = (levelId) => Number(levelId.match(/\d+$/)[0]);

beforeAll(() => ensureAllTopics());

describe.each(DONE)('%s is taught in full', (topicId) => {
  const levels = () => levelRepository.getByTopic(topicId);

  it('has a lesson for every concept', () => {
    const taught = new Set(levels().filter((l) => l.type === 'concept').flatMap((l) => l.conceptIds));
    expect(conceptRepository.getByTopic(topicId).filter((c) => !taught.has(c.id)).map((c) => c.id)).toEqual([]);
  });

  it('says when to use each shortcut, and when not to', () => {
    for (const card of formulaRepository.getByTopic(topicId, 'shortcut')) {
      expect(card.useWhen, card.id).toBeTruthy();
      expect(card.avoidWhen, card.id).toBeTruthy();
    }
  });

  it('gives an exam way on at least a fifth of its questions', () => {
    const questions = questionRepository.getByTopic(topicId);
    expect(questions.filter((q) => q.examWay).length * 5).toBeGreaterThanOrEqual(questions.length);
  });

  it('never makes a level wait for one added after it, so nothing already open is locked', () => {
    for (const level of levels()) {
      for (const earlier of level.prerequisiteLevelIds) expect(added(earlier), `${level.id} waits for ${earlier}`).toBeLessThan(added(level.id));
    }
  });

  it('numbers the ladder 0, 1, 2 … in order', () => {
    expect(levels().map((l) => l.order)).toEqual(levels().map((_, index) => index));
  });
});

describe('levels already open stay open', () => {
  it('for a learner who finished Percentages before the new lessons', () => {
    const old = Array.from({ length: 14 }, (_, n) => `percentages-level-${n}`);
    const progressUpTo = (n) => ({ levels: Object.fromEntries(old.slice(0, n).map((id) => [id, { status: 'completed' }])) });
    for (let n = 1; n < old.length; n++) {
      expect(getLevelStatus(levelRepository.getById(old[n]), progressUpTo(n)), old[n]).toBe('available');
    }
  });
});

describe('the exam way', () => {
  const choice = { options: [{ id: 'a', text: '₹1,200' }, { id: 'b', text: '25%' }], correctAnswer: ['a'] };

  it('must state the keyed answer as a whole value', () => {
    expect(examWayProblems({ ...choice, examWay: '960 × 5/4 = ₹1,200.' })).toEqual([]);
    expect(examWayProblems({ ...choice, examWay: '960 × 5/4 = ₹1200' })).toEqual([]);
    expect(examWayProblems({ ...choice, examWay: 'So it is 25%.' })).toHaveLength(1);
    expect(examWayProblems({ answer: { value: 5 }, examWay: 'That gives 25.' })).toHaveLength(1);
    expect(examWayProblems({ answer: { value: 5 }, examWay: 'That gives 5.4' })).toHaveLength(1);
    expect(examWayProblems({ answer: { value: 5 }, examWay: 'That gives 5.' })).toEqual([]);
    expect(examWayProblems({ answer: { value: -5 }, examWay: 'That gives −5.' })).toEqual([]);
  });

  it('is optional, and short', () => {
    expect(examWayProblems(choice)).toEqual([]);
    expect(examWayProblems({ ...choice, examWay: `₹1,200 ${'x'.repeat(MAX_EXAM_WAY)}` })).toHaveLength(1);
    expect(examWayProblems({ ...choice, examWay: ' ' })).toHaveLength(1);
  });
});

describe('prerequisites', () => {
  const before = new Map(topicsFile.topics.map((t) => [t.id, t.prerequisites || []]));

  it('never go round in a loop', () => {
    const visit = (id, path) => {
      expect(path, [...path, id].join(' → ')).not.toContain(id);
      for (const earlier of before.get(id)) visit(earlier, [...path, id]);
    };
    for (const id of before.keys()) visit(id, []);
  });

  it('put fractions, HCF and the percentage topics where the review asked', () => {
    expect(before.get('percentages')).toEqual(expect.arrayContaining(['fractions', 'decimals']));
    expect(before.get('time-and-work')).toContain('hcf-lcm');
    expect(before.get('di-caselet')).toEqual(expect.arrayContaining(['percentages', 'averages', 'ratio-proportion']));
  });
});

describe('the fraction card', () => {
  it('gives each percentage exactly', () => {
    const THIRDS = { '⅓': 1 / 3, '⅔': 2 / 3, '½': 1 / 2, '¼': 1 / 4 };
    const card = formulaRepository.getById('pct-fractions');
    const pairs = [...card.formula.matchAll(/1\/(\d+) = (\d+)([⅓⅔½¼])?(?: (\d+)\/(\d+))?%/g)];
    expect(pairs.map((m) => Number(m[1]))).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 16]);
    for (const [, n, whole, glyph, a, b] of pairs) {
      expect(Number(whole) + (glyph ? THIRDS[glyph] : 0) + (a ? a / b : 0)).toBeCloseTo(100 / n, 10);
    }
  });
});

describe('the glossary', () => {
  const entries = GLOSSARY.flatMap((section) => section.entries);

  it('gives every word once, in both languages and their own scripts, with a real topic', () => {
    const ids = new Set(topicsFile.topics.map((t) => t.id));
    expect(new Set(entries.map((e) => e.term)).size).toBe(entries.length);
    for (const entry of entries) {
      expect(entry.hi, entry.term).toMatch(/\p{Script=Devanagari}/u);
      expect(entry.hi, entry.term).not.toMatch(/\p{Script=Tamil}/u);
      expect(entry.ta, entry.term).toMatch(/\p{Script=Tamil}/u);
      expect(entry.ta, entry.term).not.toMatch(/\p{Script=Devanagari}/u);
      expect(entry.meaning.length, entry.term).toBeGreaterThan(5);
      expect(ids.has(entry.topicId), `${entry.term}: ${entry.topicId}`).toBe(true);
    }
  });

  it('is searched in any of the three languages', () => {
    const found = (query) => searchGlossary(query).flatMap((s) => s.entries).map((e) => e.term);
    expect(found('lcm')).toContain('LCM');
    expect(found('मूलधन')).toContain('Principal');
    expect(found('தனிவட்டி')).toEqual(['Simple interest']);
    expect(found('zzz')).toEqual([]);
    expect(found('')).toHaveLength(entries.length);
  });
});
