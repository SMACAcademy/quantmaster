/**
 * The exams a learner can plan for. Each one points at its mock-test patterns,
 * and its topics (and how much each one counts) come from those patterns'
 * blueprints, so a topic's exam tags always match the papers the app sets.
 */

import { EXAM_PAPERS, MOCK_PATTERNS } from '../mock/patterns.js';

export const EXAMS = [
  {
    id: 'bank',
    name: 'Bank PO and clerk (IBPS, SBI)',
    short: 'Bank',
    patterns: EXAM_PAPERS.bank.patterns
  },
  {
    id: 'ssc',
    name: 'SSC CGL',
    short: 'SSC',
    patterns: EXAM_PAPERS.ssc.patterns
  },
  {
    id: 'cat',
    name: 'CAT',
    short: 'CAT',
    patterns: EXAM_PAPERS.cat.patterns
  },
  {
    id: 'campus',
    name: 'Campus placements',
    short: 'Placements',
    patterns: EXAM_PAPERS.campus.patterns
  }
];

export function getExam(examId) {
  return EXAMS.find((exam) => exam.id === examId) || null;
}

export function examPatterns(exam) {
  return exam.patterns.map((id) => MOCK_PATTERNS.find((p) => p.id === id)).filter(Boolean);
}

/**
 * The exam's sections, paper by paper: { label, topics, count, minutes, patternName },
 * where `minutes` is the section's share of its paper's time.
 */
export function examSections(exam) {
  const sections = [];
  for (const pattern of examPatterns(exam)) {
    const total = pattern.blueprint.reduce((sum, s) => sum + s.count, 0);
    pattern.blueprint.forEach((section, index) => {
      sections.push({
        patternId: pattern.id,
        index,
        label: section.label,
        topics: section.topics,
        count: section.count,
        secondsPerQuestion: Math.round((pattern.minutes * 60) / total),
        patternName: pattern.name
      });
    });
  }
  return sections;
}

/**
 * How much each topic counts in the exam: the questions its sections set,
 * shared among the section's topics. Returns Map(topicId → weight).
 */
export function examTopicWeights(exam) {
  const weights = new Map();
  for (const section of examSections(exam)) {
    const share = section.count / section.topics.length;
    for (const topicId of section.topics) weights.set(topicId, (weights.get(topicId) || 0) + share);
  }
  return weights;
}

let tagIndex = null;

/** The exams that set questions on this topic, in EXAMS order. */
export function examsForTopic(topicId) {
  if (!tagIndex) {
    tagIndex = new Map();
    for (const exam of EXAMS) {
      for (const id of examTopicWeights(exam).keys()) {
        if (!tagIndex.has(id)) tagIndex.set(id, []);
        tagIndex.get(id).push(exam);
      }
    }
  }
  return tagIndex.get(topicId) || [];
}
