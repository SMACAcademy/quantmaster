/**
 * Mock-test patterns: the shape of a real exam's quantitative or reasoning
 * section, so a learner can practise under the same clock and marking.
 *
 *   minutes      the section's time limit
 *   marks        { correct, wrong } per question; `typedNoNegative` means a
 *                typed (numeric) answer loses nothing when wrong, as in CAT
 *   blueprint    sections in paper order: { label, topics, count, difficulties };
 *                optional `sets` (whole question sets) and `atLeast` ({ hard: 3 }
 *                reserves places for a difficulty)
 *   subject      'quant' or 'reasoning', for grouping on the mock-test page
 *   types        question types the real paper uses: SSC and bank papers are all
 *                multiple choice, so typed-answer generators appear there as choice
 *                questions with close options; CAT and campus tests also type numbers
 *   optionCount  options on those converted questions (IBPS and SBI print 5)
 *
 * Question counts, timings and marking follow the published patterns of each
 * exam's quantitative or reasoning section. Topics are the app's own; a test checks they exist.
 */

const MCQ_ONLY = ['single_choice'];
const MCQ_AND_TYPED = ['single_choice', 'numerical_input'];

const ARITHMETIC = [
  'percentages',
  'profit-loss-discount',
  'simple-interest',
  'compound-interest',
  'ratio-proportion',
  'averages',
  'mixtures-alligation',
  'partnership',
  'time-and-work',
  'pipes-cisterns',
  'time-speed-distance',
  'trains',
  'boats-streams',
  'problems-on-ages'
];
// SSC and bank clerk papers also set GST, sales tax and commission; CAT and campus tests rarely do.
const ARITHMETIC_WITH_TAXES = [...ARITHMETIC, 'taxes-commission'];
const REASONING_PUZZLES = ['seating-arrangement', 'puzzles'];
const DI = ['di-tables', 'di-bar-graphs', 'di-line-graphs', 'di-pie-charts', 'di-caselet', 'di-mixed-radar'];

export const MOCK_PATTERNS = [
  {
    id: 'bank-prelims',
    types: MCQ_ONLY,
    optionCount: 5,
    subject: 'quant',
    name: 'IBPS / SBI Prelims',
    exam: 'Bank PO and clerk prelims: Quantitative Aptitude',
    description: '35 questions in 20 minutes. Speed matters most: simplification, comparison, series, data and arithmetic.',
    minutes: 20,
    marks: { correct: 1, wrong: -0.25 },
    blueprint: [
      { label: 'Simplification and approximation', topics: ['simplification', 'approximation', 'speed-maths', 'squares-cubes-roots'], count: 5, difficulties: ['easy', 'medium'] },
      { label: 'Quadratic comparison', topics: ['quadratic-comparison'], count: 5, difficulties: ['easy', 'medium', 'complex'] },
      { label: 'Number series', topics: ['sequences'], count: 5, difficulties: ['easy', 'medium'] },
      { label: 'Data interpretation', topics: DI, count: 10, sets: 2, difficulties: ['easy', 'medium'] },
      { label: 'Arithmetic', topics: ARITHMETIC_WITH_TAXES, count: 10, difficulties: ['easy', 'medium'] }
    ]
  },
  {
    id: 'ssc-cgl',
    types: MCQ_ONLY,
    optionCount: 4,
    subject: 'quant',
    name: 'SSC CGL Tier 1',
    exam: 'SSC CGL Tier 1: Quantitative Aptitude section',
    description: '25 questions, 2 marks each, in about 15 minutes (the paper allows 60 minutes for four sections). Arithmetic, algebra, geometry, mensuration and trigonometry.',
    minutes: 15,
    marks: { correct: 2, wrong: -0.5 },
    blueprint: [
      { label: 'Arithmetic', topics: ARITHMETIC_WITH_TAXES, count: 9, difficulties: ['easy', 'medium'] },
      { label: 'Algebra', topics: ['algebraic-identities', 'linear-equations', 'simultaneous-equations', 'surds-indices'], count: 4, difficulties: ['easy', 'medium', 'complex'] },
      { label: 'Geometry', topics: ['triangles', 'circles', 'quadrilaterals', 'polygons', 'coordinate-geometry'], count: 4, difficulties: ['easy', 'medium'] },
      { label: 'Mensuration', topics: ['perimeter-area', 'mensuration-2d', 'mensuration-3d'], count: 3, difficulties: ['easy', 'medium'] },
      { label: 'Trigonometry', topics: ['trigonometry', 'heights-distances'], count: 3, difficulties: ['easy', 'medium', 'complex'] },
      { label: 'Data and statistics', topics: ['di-pie-charts', 'di-bar-graphs', 'mean-median-mode', 'grouped-data'], count: 2, difficulties: ['easy', 'medium'] }
    ]
  },
  {
    id: 'cat-qa',
    types: MCQ_AND_TYPED,
    subject: 'quant',
    name: 'CAT Quantitative Ability',
    exam: 'CAT: Quantitative Ability section',
    description: '22 questions in 40 minutes. +3 for a right answer, −1 for a wrong choice, nothing lost on a wrong typed answer. Fewer, harder questions: choose well.',
    minutes: 40,
    marks: { correct: 3, wrong: -1, typedNoNegative: true },
    // About a third of the paper is the hard tier (two or more ideas, 2 to 3 minutes each), so the 40 minutes are a race.
    blueprint: [
      { label: 'Arithmetic', topics: ARITHMETIC, count: 8, difficulties: ['medium', 'complex', 'hard'], atLeast: { hard: 3 } },
      { label: 'Algebra', topics: ['quadratic-equations', 'inequalities', 'modulus', 'polynomials', 'logarithms', 'functions-graphs', 'arithmetic-progression', 'geometric-progression'], count: 6, difficulties: ['medium', 'complex', 'hard'], atLeast: { hard: 2 } },
      { label: 'Geometry and mensuration', topics: ['triangles', 'circles', 'coordinate-geometry', 'mensuration-2d', 'mensuration-3d'], count: 4, difficulties: ['medium', 'complex', 'hard'], atLeast: { hard: 1 } },
      { label: 'Number system', topics: ['number-system', 'factors-multiples', 'hcf-lcm', 'remainders', 'factorials', 'integer-solutions'], count: 2, difficulties: ['medium', 'complex', 'hard'], atLeast: { hard: 1 } },
      { label: 'Modern maths', topics: ['permutations', 'combinations', 'probability', 'set-theory'], count: 2, difficulties: ['medium', 'complex', 'hard'], atLeast: { hard: 1 } }
    ]
  },
  {
    id: 'campus',
    types: MCQ_AND_TYPED,
    subject: 'quant',
    name: 'Campus placement aptitude',
    exam: 'Typical campus recruitment test: quantitative section',
    description: '20 questions in 25 minutes, no negative marking. Attempt everything.',
    minutes: 25,
    marks: { correct: 1, wrong: 0 },
    blueprint: [
      { label: 'Arithmetic', topics: ARITHMETIC, count: 10, difficulties: ['easy', 'medium'] },
      { label: 'Numbers', topics: ['number-system', 'hcf-lcm', 'divisibility', 'remainders', 'cryptarithmetic'], count: 3, difficulties: ['easy', 'medium'] },
      { label: 'Counting and probability', topics: ['permutations', 'combinations', 'probability'], count: 3, difficulties: ['easy', 'medium'] },
      { label: 'Series and data', topics: ['sequences', 'di-tables', 'di-bar-graphs'], count: 4, difficulties: ['easy', 'medium'] }
    ]
  },
  {
    id: 'bank-prelims-reasoning',
    types: MCQ_ONLY,
    optionCount: 5,
    subject: 'reasoning',
    name: 'IBPS / SBI Prelims: Reasoning',
    exam: 'Bank PO and clerk prelims: Reasoning Ability',
    description: '35 questions in 20 minutes. Puzzles and seating carry the section; syllogism, inequalities, blood relations, coding and alphanumeric series are the quick marks, with an input-output or data sufficiency question or two.',
    minutes: 20,
    marks: { correct: 1, wrong: -0.25 },
    blueprint: [
      { label: 'Puzzles and seating arrangement', topics: REASONING_PUZZLES, count: 15, sets: 3, difficulties: ['easy', 'medium', 'complex'] },
      { label: 'Syllogism', topics: ['syllogism'], count: 5, difficulties: ['easy', 'medium'] },
      { label: 'Inequalities', topics: ['reasoning-inequalities'], count: 5, difficulties: ['easy', 'medium'] },
      { label: 'Blood relations and directions', topics: ['blood-relations', 'direction-sense'], count: 4, difficulties: ['easy', 'medium'] },
      { label: 'Coding, ranking and series', topics: ['coding-decoding', 'order-ranking', 'reasoning-series'], count: 4, difficulties: ['easy', 'medium'] },
      { label: 'Input-output and data sufficiency', topics: ['input-output', 'reasoning-data-sufficiency'], count: 2, difficulties: ['easy', 'medium'] }
    ]
  },
  {
    id: 'ssc-cgl-reasoning',
    types: MCQ_ONLY,
    optionCount: 4,
    subject: 'reasoning',
    name: 'SSC CGL Tier 1: Reasoning',
    exam: 'SSC CGL Tier 1: General Intelligence and Reasoning section',
    description: '25 questions, 2 marks each, in about 15 minutes. Series, analogy and odd one out, coding, mathematical operations, relations, directions, ranking, syllogism, Venn diagrams, cubes and mirror images.',
    minutes: 15,
    marks: { correct: 2, wrong: -0.5 },
    blueprint: [
      { label: 'Series, analogy and classification', topics: ['reasoning-series'], count: 5, difficulties: ['easy', 'medium'] },
      { label: 'Coding-decoding', topics: ['coding-decoding'], count: 3, difficulties: ['easy', 'medium'] },
      { label: 'Mathematical operations', topics: ['mathematical-operations'], count: 2, difficulties: ['easy', 'medium'] },
      { label: 'Order and ranking', topics: ['order-ranking'], count: 2, difficulties: ['easy', 'medium'] },
      { label: 'Blood relations', topics: ['blood-relations'], count: 2, difficulties: ['easy', 'medium'] },
      { label: 'Direction sense', topics: ['direction-sense'], count: 2, difficulties: ['easy', 'medium'] },
      { label: 'Syllogism and Venn diagrams', topics: ['syllogism', 'venn-diagrams'], count: 3, difficulties: ['easy', 'medium'] },
      { label: 'Cubes and dice', topics: ['cubes-dice'], count: 3, difficulties: ['easy', 'medium'] },
      { label: 'Mirror images and paper folding', topics: ['mirror-paper-folding'], count: 3, difficulties: ['easy', 'medium'] }
    ]
  },
  {
    id: 'campus-reasoning',
    types: MCQ_AND_TYPED,
    subject: 'reasoning',
    name: 'Campus placement: Logical reasoning',
    exam: 'Typical campus recruitment test: logical reasoning section',
    description: '15 questions in 20 minutes, no negative marking. Arrangements, series, coding, relations, syllogism, and a logical set or data sufficiency question.',
    minutes: 20,
    marks: { correct: 1, wrong: 0 },
    blueprint: [
      { label: 'Seating and puzzles', topics: REASONING_PUZZLES, count: 4, difficulties: ['easy', 'medium'] },
      { label: 'Series and analogy', topics: ['reasoning-series'], count: 3, difficulties: ['easy', 'medium'] },
      { label: 'Coding-decoding', topics: ['coding-decoding'], count: 2, difficulties: ['easy', 'medium'] },
      { label: 'Blood relations and directions', topics: ['blood-relations', 'direction-sense'], count: 2, difficulties: ['easy', 'medium'] },
      { label: 'Syllogism and ranking', topics: ['syllogism', 'order-ranking'], count: 2, difficulties: ['easy', 'medium'] },
      { label: 'Logical sets and data sufficiency', topics: ['logical-sets', 'reasoning-data-sufficiency'], count: 2, difficulties: ['easy', 'medium'] }
    ]
  }
];

/** The papers of each exam a learner can plan for (see src/plan/exams.js). */
export const EXAM_PAPERS = {
  bank: { short: 'Bank', patterns: ['bank-prelims', 'bank-prelims-reasoning'] },
  ssc: { short: 'SSC CGL', patterns: ['ssc-cgl', 'ssc-cgl-reasoning'] },
  cat: { short: 'CAT', patterns: ['cat-qa'] },
  campus: { short: 'Placements', patterns: ['campus', 'campus-reasoning'] }
};

const basePattern = (id) => MOCK_PATTERNS.find((pattern) => pattern.id === id) || null;

/**
 * One section of a paper on its own ("bank-prelims~s3"): the same questions,
 * marking and pace, with the section's share of the paper's minutes.
 */
export function sectionPattern(base, index) {
  const section = base?.blueprint[index];
  if (!section) return null;
  const minutes = Math.max(2, Math.round((base.minutes * section.count) / questionCount(base)));
  return {
    ...base,
    id: `${base.id}~s${index}`,
    name: `${base.name}: ${section.label}`,
    description: `One section of the paper at its own pace: ${section.count} questions in ${minutes} minutes.`,
    minutes,
    blueprint: [section],
    sectionOf: base.id
  };
}

export const DIAGNOSTIC_QUESTIONS = 20;
export const DIAGNOSTIC_MINUTES = 20;

/**
 * A 20-minute diagnostic for an exam ("diagnostic-bank"): about 20 easy and
 * medium questions spread over every section of its papers, in proportion,
 * no negative marking. Its answers feed mastery, so the plan knows where to start.
 */
export function diagnosticPattern(examId) {
  const paper = EXAM_PAPERS[examId];
  const bases = (paper?.patterns || []).map(basePattern).filter(Boolean);
  if (!bases.length) return null;
  const sections = bases.flatMap((base) => base.blueprint);
  const weight = sections.reduce((sum, s) => sum + s.count, 0);
  const total = Math.max(DIAGNOSTIC_QUESTIONS, sections.length);
  // At least one question a section, the rest by size (largest remainder).
  const exact = sections.map((s) => 1 + ((total - sections.length) * s.count) / weight);
  const counts = exact.map(Math.floor);
  let left = total - counts.reduce((sum, n) => sum + n, 0);
  for (const i of exact.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0]).map(([, i]) => i)) {
    if (left-- <= 0) break;
    counts[i] += 1;
  }
  const blueprint = sections.map((s, i) => {
    const easier = s.difficulties.filter((d) => d === 'easy' || d === 'medium');
    return { label: s.label, topics: s.topics, count: counts[i], difficulties: easier.length ? easier : ['medium'] };
  });
  // Typed answers only where every paper of the exam allows them.
  const types = bases.every((b) => (b.types || []).includes('numerical_input')) ? bases[0].types : ['single_choice'];
  return {
    id: `diagnostic-${examId}`,
    subject: 'diagnostic',
    name: `${paper.short} diagnostic`,
    exam: `A short test across every section of the ${paper.short} papers`,
    description: `${total} easy and medium questions in ${DIAGNOSTIC_MINUTES} minutes, no negative marking. It shows where to start; your plan uses the result.`,
    minutes: DIAGNOSTIC_MINUTES,
    marks: { correct: 1, wrong: 0 },
    types,
    optionCount: bases[0].optionCount,
    blueprint,
    examId
  };
}

export function getPattern(id) {
  if (!id) return null;
  const section = /^(.+)~s(\d+)$/.exec(id);
  if (section) return sectionPattern(basePattern(section[1]), Number(section[2]));
  if (id.startsWith('diagnostic-')) return diagnosticPattern(id.slice('diagnostic-'.length));
  return basePattern(id);
}

export const questionCount = (pattern) => pattern.blueprint.reduce((sum, section) => sum + section.count, 0);
export const maxScore = (pattern) => questionCount(pattern) * pattern.marks.correct;
