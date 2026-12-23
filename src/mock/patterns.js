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
 *                (a section can have its own `types`; `onlyTag` and `skipTag` narrow
 *                it to questions with, or without, a tag)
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
// GRE quantitative: arithmetic, algebra, geometry and data analysis, with Quantity A/B comparisons (under approximation).
const GRE_QUANT = ['percentages', 'ratio-proportion', 'number-system', 'remainders', 'approximation', 'linear-equations', 'quadratic-equations', 'inequalities', 'functions-graphs', 'triangles', 'circles', 'coordinate-geometry', 'mean-median-mode', 'dispersion', 'probability', 'permutations', 'quartiles-percentiles', 'expectation-bayes', 'maxima-minima'];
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
      { label: 'Arithmetic', topics: [...ARITHMETIC, 'quartiles-percentiles'], count: 8, difficulties: ['medium', 'complex', 'hard'], atLeast: { hard: 3 } },
      { label: 'Algebra', topics: ['quadratic-equations', 'inequalities', 'modulus', 'polynomials', 'logarithms', 'functions-graphs', 'arithmetic-progression', 'geometric-progression', 'binomial-theorem', 'maxima-minima'], count: 6, difficulties: ['medium', 'complex', 'hard'], atLeast: { hard: 2 } },
      { label: 'Geometry and mensuration', topics: ['triangles', 'circles', 'coordinate-geometry', 'mensuration-2d', 'mensuration-3d'], count: 4, difficulties: ['medium', 'complex', 'hard'], atLeast: { hard: 1 } },
      { label: 'Number system', topics: ['number-system', 'factors-multiples', 'hcf-lcm', 'remainders', 'factorials', 'integer-solutions'], count: 2, difficulties: ['medium', 'complex', 'hard'], atLeast: { hard: 1 } },
      { label: 'Modern maths', topics: ['permutations', 'combinations', 'probability', 'set-theory', 'expectation-bayes', 'distributions-derangements'], count: 2, difficulties: ['medium', 'complex', 'hard'], atLeast: { hard: 1 } }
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
      { label: 'Arithmetic', topics: [...ARITHMETIC, 'maxima-minima'], count: 10, difficulties: ['easy', 'medium'] },
      { label: 'Numbers', topics: ['number-system', 'hcf-lcm', 'divisibility', 'remainders', 'cryptarithmetic'], count: 3, difficulties: ['easy', 'medium'] },
      { label: 'Counting and probability', topics: ['permutations', 'combinations', 'probability', 'expectation-bayes', 'distributions-derangements'], count: 3, difficulties: ['easy', 'medium'] },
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
      { label: 'Puzzles and seating arrangement', topics: [...REASONING_PUZZLES, 'selections-groupings'], count: 15, sets: 3, difficulties: ['easy', 'medium', 'complex'] },
      { label: 'Syllogism', topics: ['syllogism'], count: 5, difficulties: ['easy', 'medium'] },
      { label: 'Inequalities', topics: ['reasoning-inequalities'], count: 5, difficulties: ['easy', 'medium'] },
      { label: 'Blood relations and directions', topics: ['blood-relations', 'direction-sense'], count: 4, difficulties: ['easy', 'medium'] },
      { label: 'Coding, ranking and series', topics: ['coding-decoding', 'order-ranking', 'reasoning-series', 'word-alphabet-digits', 'time-sequence'], count: 4, difficulties: ['easy', 'medium'] },
      { label: 'Input-output and data sufficiency', topics: ['input-output', 'reasoning-data-sufficiency', 'eligibility-tests'], count: 2, difficulties: ['easy', 'medium'] }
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
      { label: 'Series, analogy and classification', topics: ['reasoning-series', 'figure-series'], count: 5, difficulties: ['easy', 'medium'] },
      { label: 'Coding-decoding', topics: ['coding-decoding'], count: 3, difficulties: ['easy', 'medium'] },
      { label: 'Mathematical operations', topics: ['mathematical-operations', 'number-figures'], count: 2, difficulties: ['easy', 'medium'] },
      { label: 'Order and ranking', topics: ['order-ranking', 'time-sequence'], count: 2, difficulties: ['easy', 'medium'] },
      { label: 'Blood relations', topics: ['blood-relations'], count: 2, difficulties: ['easy', 'medium'] },
      { label: 'Direction sense', topics: ['direction-sense'], count: 2, difficulties: ['easy', 'medium'] },
      { label: 'Syllogism and Venn diagrams', topics: ['syllogism', 'venn-diagrams', 'class-venn'], count: 3, difficulties: ['easy', 'medium'] },
      { label: 'Cubes and dice', topics: ['cubes-dice'], count: 3, difficulties: ['easy', 'medium'] },
      { label: 'Mirror images and paper folding', topics: ['mirror-paper-folding', 'figure-matrix', 'figure-images-cutting', 'counting-figures'], count: 3, difficulties: ['easy', 'medium'] }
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
      { label: 'Syllogism and ranking', topics: ['syllogism', 'order-ranking', 'truth-and-connectives'], count: 2, difficulties: ['easy', 'medium'] },
      { label: 'Logical sets and data sufficiency', topics: ['logical-sets', 'reasoning-data-sufficiency'], count: 2, difficulties: ['easy', 'medium'] }
    ]
  },

  /* ---- Wave 3: more exams. Counts, timings and marking follow each exam's
     published pattern where one exists; where only coaching sites give them,
     the description says so. Only the aptitude and reasoning parts are set. ---- */
  {
    id: 'tcs-nqt',
    types: MCQ_AND_TYPED,
    subject: 'combined',
    name: 'TCS NQT Foundation: Numerical and Reasoning',
    exam: 'TCS National Qualifier Test, Foundation section (Verbal Ability not included)',
    description: '20 numerical and 20 reasoning questions, 25 minutes each on its own clock, no negative marking. Once a section is submitted or its time ends, you cannot go back (as reported by candidates; TCS does not publish this).',
    minutes: 50,
    lockedSections: true,
    marks: { correct: 1, wrong: 0 },
    blueprint: [
      { label: 'Numerical Ability', topics: [...ARITHMETIC, 'number-system', 'hcf-lcm', 'mean-median-mode', 'permutations', 'probability', 'di-tables', 'di-bar-graphs'], count: 20, minutes: 25, difficulties: ['easy', 'medium'] },
      { label: 'Reasoning Ability', topics: [...REASONING_PUZZLES, 'reasoning-series', 'coding-decoding', 'blood-relations', 'direction-sense', 'syllogism', 'order-ranking', 'cubes-dice'], count: 20, minutes: 25, difficulties: ['easy', 'medium'] }
    ]
  },
  {
    id: 'amcat',
    types: MCQ_ONLY,
    optionCount: 4,
    subject: 'combined',
    name: 'AMCAT: Quantitative and Logical',
    exam: 'AMCAT employability test (English and personality sections not included)',
    description: '16 quantitative questions in 16 minutes, then 14 logical questions in 16 minutes, each on its own clock, no negative marking. The real test adapts its difficulty to your answers; this paper does not. The logical count varies between sources.',
    minutes: 32,
    lockedSections: true,
    marks: { correct: 1, wrong: 0 },
    blueprint: [
      { label: 'Quantitative Ability', topics: [...ARITHMETIC, 'number-system', 'hcf-lcm', 'permutations', 'probability', 'logarithms'], count: 16, minutes: 16, difficulties: ['easy', 'medium'] },
      { label: 'Logical Ability', topics: ['reasoning-series', 'coding-decoding', 'blood-relations', 'direction-sense', 'syllogism', 'seating-arrangement', 'logical-sets', 'statement-reasoning'], count: 14, minutes: 16, difficulties: ['easy', 'medium'] }
    ]
  },
  {
    id: 'elitmus',
    types: MCQ_ONLY,
    optionCount: 4,
    subject: 'combined',
    name: 'eLitmus pH test: Quant and Problem Solving',
    exam: 'eLitmus pH test (Verbal section not included)',
    description: '20 quantitative and 20 problem-solving questions on one 80-minute clock (two thirds of the 120-minute test). Unusual marking: in each section, wrong answers up to a quarter of those you attempt cost nothing; each one beyond that costs half a mark. Hard questions: choose well.',
    minutes: 80,
    marks: { correct: 1, wrong: -0.5, freeWrongShare: 0.25 },
    blueprint: [
      { label: 'Quantitative Ability', topics: [...ARITHMETIC, 'number-system', 'remainders', 'permutations', 'combinations', 'probability', 'geometric-progression', 'expectation-bayes', 'distributions-derangements', 'maxima-minima'], count: 20, difficulties: ['medium', 'complex'] },
      { label: 'Problem Solving', topics: [...REASONING_PUZZLES, 'cryptarithmetic', 'coding-decoding', 'reasoning-data-sufficiency', 'di-tables', 'truth-and-connectives', 'networks-flows'], count: 20, difficulties: ['medium', 'complex'] }
    ]
  },
  {
    id: 'rrb-ntpc',
    types: MCQ_ONLY,
    optionCount: 4,
    subject: 'quant',
    name: 'RRB NTPC CBT 1: Mathematics',
    exam: 'RRB NTPC first-stage CBT: Mathematics section',
    description: '30 questions in about 27 minutes (the paper gives 90 minutes for 100 questions), +1 right, −1/3 wrong. Arithmetic first, then algebra, geometry and mensuration.',
    minutes: 27,
    marks: { correct: 1, wrong: -1 / 3 },
    blueprint: [
      { label: 'Number system and simplification', topics: ['number-system', 'hcf-lcm', 'simplification', 'decimals', 'fractions', 'squares-cubes-roots'], count: 7, difficulties: ['easy', 'medium'] },
      { label: 'Arithmetic', topics: ARITHMETIC, count: 14, difficulties: ['easy', 'medium'] },
      { label: 'Algebra and geometry', topics: ['algebraic-identities', 'linear-equations', 'triangles', 'circles', 'trigonometry'], count: 5, difficulties: ['easy', 'medium'] },
      { label: 'Mensuration and statistics', topics: ['mensuration-2d', 'mensuration-3d', 'mean-median-mode', 'di-pie-charts'], count: 4, difficulties: ['easy', 'medium'] }
    ]
  },
  {
    id: 'rrb-ntpc-reasoning',
    types: MCQ_ONLY,
    optionCount: 4,
    subject: 'reasoning',
    name: 'RRB NTPC CBT 1: Reasoning',
    exam: 'RRB NTPC first-stage CBT: General Intelligence and Reasoning section',
    description: '30 questions in about 27 minutes, +1 right, −1/3 wrong. Series, coding, relations, syllogism, Venn diagrams, puzzles and mathematical operations.',
    minutes: 27,
    marks: { correct: 1, wrong: -1 / 3 },
    blueprint: [
      { label: 'Series, analogy and coding', topics: ['reasoning-series', 'coding-decoding', 'figure-series', 'figure-matrix', 'word-alphabet-digits', 'figure-images-cutting'], count: 8, difficulties: ['easy', 'medium'] },
      { label: 'Relations, directions and ranking', topics: ['blood-relations', 'direction-sense', 'order-ranking'], count: 7, difficulties: ['easy', 'medium'] },
      { label: 'Syllogism and Venn diagrams', topics: ['syllogism', 'venn-diagrams', 'class-venn', 'logical-sets'], count: 5, difficulties: ['easy', 'medium'] },
      { label: 'Puzzles and operations', topics: ['puzzles', 'seating-arrangement', 'mathematical-operations', 'calendars', 'clocks', 'number-figures', 'counting-figures', 'time-sequence'], count: 6, difficulties: ['easy', 'medium'] },
      { label: 'Statements and data sufficiency', topics: ['statement-reasoning', 'reasoning-data-sufficiency', 'reasoning-inequalities'], count: 4, difficulties: ['easy', 'medium'] }
    ]
  },
  {
    id: 'ssc-chsl',
    types: MCQ_ONLY,
    optionCount: 4,
    subject: 'quant',
    name: 'SSC CHSL Tier 1: Quantitative Aptitude',
    exam: 'SSC CHSL Tier 1: Quantitative Aptitude section',
    description: '25 questions, 2 marks each, −0.5 wrong, on the section’s own 15-minute clock. Arithmetic, algebra, geometry, mensuration, trigonometry and a little data.',
    minutes: 15,
    marks: { correct: 2, wrong: -0.5 },
    blueprint: [
      { label: 'Arithmetic', topics: ARITHMETIC_WITH_TAXES, count: 11, difficulties: ['easy', 'medium'] },
      { label: 'Numbers and algebra', topics: ['number-system', 'simplification', 'algebraic-identities', 'surds-indices'], count: 4, difficulties: ['easy', 'medium'] },
      { label: 'Geometry and mensuration', topics: ['triangles', 'circles', 'quadrilaterals', 'mensuration-2d', 'mensuration-3d'], count: 5, difficulties: ['easy', 'medium'] },
      { label: 'Trigonometry', topics: ['trigonometry', 'heights-distances'], count: 3, difficulties: ['easy', 'medium'] },
      { label: 'Data', topics: ['di-bar-graphs', 'di-pie-charts', 'di-tables'], count: 2, difficulties: ['easy', 'medium'] }
    ]
  },
  {
    id: 'ssc-chsl-reasoning',
    types: MCQ_ONLY,
    optionCount: 4,
    subject: 'reasoning',
    name: 'SSC CHSL Tier 1: Reasoning',
    exam: 'SSC CHSL Tier 1: General Intelligence section',
    description: '25 questions, 2 marks each, −0.5 wrong, on a 15-minute clock. Series, analogy, coding, operations, relations, Venn diagrams, cubes and paper folding.',
    minutes: 15,
    marks: { correct: 2, wrong: -0.5 },
    blueprint: [
      { label: 'Series, analogy and classification', topics: ['reasoning-series', 'figure-series', 'word-alphabet-digits'], count: 6, difficulties: ['easy', 'medium'] },
      { label: 'Coding and operations', topics: ['coding-decoding', 'mathematical-operations', 'number-figures'], count: 5, difficulties: ['easy', 'medium'] },
      { label: 'Relations, directions and ranking', topics: ['blood-relations', 'direction-sense', 'order-ranking', 'time-sequence'], count: 5, difficulties: ['easy', 'medium'] },
      { label: 'Syllogism and Venn diagrams', topics: ['syllogism', 'venn-diagrams', 'class-venn'], count: 4, difficulties: ['easy', 'medium'] },
      { label: 'Cubes, mirrors and paper folding', topics: ['cubes-dice', 'mirror-paper-folding', 'figure-matrix', 'figure-images-cutting', 'counting-figures'], count: 5, difficulties: ['easy', 'medium'] }
    ]
  },
  {
    id: 'sbi-po-mains-di',
    types: MCQ_ONLY,
    optionCount: 5,
    subject: 'quant',
    name: 'SBI PO Mains: Data Analysis and Interpretation',
    exam: 'SBI PO Mains: Data Analysis and Interpretation section',
    description: '30 questions, 2 marks each, −0.5 wrong, in 45 minutes. Long caselets and graph sets, then arithmetic, quadratic comparison and data sufficiency at mains level.',
    minutes: 45,
    marks: { correct: 2, wrong: -0.5 },
    blueprint: [
      // Generated sets mix easy and harder parts on one chart, as mains sets do.
      { label: 'Data interpretation sets', topics: DI, count: 20, sets: 4, difficulties: ['easy', 'medium', 'complex'] },
      { label: 'Arithmetic and comparison', topics: [...ARITHMETIC, 'quadratic-comparison', 'quantity-comparison'], count: 6, difficulties: ['medium', 'complex'] },
      { label: 'Data sufficiency', topics: ['data-sufficiency'], count: 4, difficulties: ['medium', 'complex'] }
    ]
  },
  {
    id: 'csat',
    types: MCQ_ONLY,
    optionCount: 4,
    subject: 'combined',
    name: 'UPSC CSAT Paper II: Numeracy and Reasoning',
    exam: 'UPSC Civil Services Prelims, Paper II (reading comprehension not included)',
    description: '30 numeracy and 20 reasoning questions in 75 minutes (the paper’s pace: 80 questions in 2 hours), +2.5 right, −0.83 wrong. Number system dominates numeracy. The paper is qualifying: 33% is the bar.',
    minutes: 75,
    marks: { correct: 2.5, wrong: -2.5 / 3 },
    blueprint: [
      { label: 'Basic numeracy', topics: ['number-system', 'divisibility', 'remainders', 'hcf-lcm', ...ARITHMETIC, 'data-sufficiency'], count: 30, difficulties: ['easy', 'medium', 'complex'] },
      { label: 'Logical and analytical reasoning', topics: [...REASONING_PUZZLES, 'syllogism', 'blood-relations', 'direction-sense', 'logical-sets', 'calendars', 'clocks', 'statement-reasoning', 'critical-reasoning', 'truth-and-connectives', 'time-sequence'], count: 20, difficulties: ['easy', 'medium', 'complex'] }
    ]
  },
  {
    id: 'cds-maths',
    types: MCQ_ONLY,
    optionCount: 4,
    subject: 'quant',
    name: 'CDS Elementary Mathematics',
    exam: 'UPSC Combined Defence Services: Elementary Mathematics paper',
    description: '100 questions in 2 hours, +1 right, −1/3 wrong. Arithmetic, algebra, trigonometry, geometry, mensuration and statistics; the split between them is our estimate from past papers.',
    minutes: 120,
    marks: { correct: 1, wrong: -1 / 3 },
    blueprint: [
      { label: 'Number system and arithmetic', topics: ['number-system', 'hcf-lcm', 'surds-indices', 'logarithms', ...ARITHMETIC], count: 30, difficulties: ['easy', 'medium'] },
      { label: 'Algebra', topics: ['algebraic-identities', 'linear-equations', 'simultaneous-equations', 'quadratic-equations', 'polynomials', 'inequalities', 'set-theory'], count: 20, difficulties: ['easy', 'medium', 'complex'] },
      { label: 'Trigonometry', topics: ['trigonometry', 'heights-distances', 'sine-cosine-rules'], count: 15, difficulties: ['easy', 'medium'] },
      { label: 'Geometry', topics: ['lines-angles', 'triangles', 'quadrilaterals', 'polygons', 'circles'], count: 15, difficulties: ['easy', 'medium'] },
      { label: 'Mensuration', topics: ['mensuration-2d', 'mensuration-3d', 'perimeter-area'], count: 12, difficulties: ['easy', 'medium'] },
      { label: 'Statistics', topics: ['mean-median-mode', 'grouped-data', 'dispersion', 'di-bar-graphs', 'di-pie-charts'], count: 8, difficulties: ['easy', 'medium'] }
    ]
  },
  {
    id: 'afcat',
    types: MCQ_ONLY,
    optionCount: 4,
    subject: 'combined',
    name: 'AFCAT: Numerical Ability and Reasoning',
    exam: 'Air Force Common Admission Test (English and general awareness not included)',
    description: 'About 18 numerical and 25 reasoning questions in 52 minutes (the paper’s pace: 100 questions in 2 hours), +3 right, −1 wrong. Section sizes vary from year to year.',
    minutes: 52,
    marks: { correct: 3, wrong: -1 },
    blueprint: [
      { label: 'Numerical ability', topics: ['percentages', 'ratio-proportion', 'averages', 'profit-loss-discount', 'simple-interest', 'time-and-work', 'time-speed-distance', 'simplification', 'decimals', 'fractions'], count: 18, difficulties: ['easy', 'medium'] },
      { label: 'Reasoning', topics: ['reasoning-series', 'coding-decoding', 'blood-relations', 'direction-sense', 'order-ranking', 'cubes-dice', 'mirror-paper-folding', 'venn-diagrams', 'class-venn', 'figure-series', 'figure-matrix', 'number-figures', 'figure-images-cutting', 'counting-figures', 'time-sequence'], count: 25, difficulties: ['easy', 'medium'] }
    ]
  },
  {
    id: 'gate-ga',
    types: MCQ_AND_TYPED,
    optionCount: 4,
    subject: 'combined',
    name: 'GATE General Aptitude: Quantitative and Analytical',
    exam: 'GATE General Aptitude, the part beyond verbal ability',
    description: '3 one-mark and 3 two-mark questions in 16 minutes, the share of the 3-hour paper GA marks earn. Wrong choices cost a third of their marks; typed answers cost nothing. Verbal questions are not included.',
    minutes: 16,
    marks: { correct: 1, wrong: -1 / 3, typedNoNegative: true },
    blueprint: [
      { label: 'One-mark questions', topics: ['percentages', 'ratio-proportion', 'number-system', 'probability', 'di-bar-graphs', 'di-tables', 'seating-arrangement', 'cubes-dice'], count: 3, difficulties: ['easy', 'medium'] },
      { label: 'Two-mark questions', topics: ['time-speed-distance', 'permutations', 'probability', 'mensuration-3d', 'coordinate-geometry', 'puzzles', 'di-line-graphs', 'logical-sets', 'expectation-bayes'], count: 3, difficulties: ['medium', 'complex'], marks: { correct: 2, wrong: -2 / 3 } }
    ]
  },
  {
    id: 'cuet-gt',
    types: MCQ_ONLY,
    optionCount: 4,
    subject: 'combined',
    name: 'CUET General Test: Numerical and Reasoning',
    exam: 'CUET UG General Test (general knowledge and current affairs not included)',
    description: '13 numerical and 12 reasoning questions in 30 minutes (the test’s pace: 50 questions in an hour), +5 right, −1 wrong. Numerical questions are at Class 8 level; the split is our estimate.',
    minutes: 30,
    marks: { correct: 5, wrong: -1 },
    blueprint: [
      { label: 'Numerical ability and quantitative reasoning', topics: ['percentages', 'ratio-proportion', 'averages', 'profit-loss-discount', 'simple-interest', 'time-speed-distance', 'number-system', 'fractions', 'mensuration-2d'], count: 13, difficulties: ['easy', 'medium'] },
      { label: 'Logical and analytical reasoning', topics: ['reasoning-series', 'coding-decoding', 'blood-relations', 'direction-sense', 'syllogism', 'venn-diagrams', 'class-venn', 'seating-arrangement', 'figure-series', 'figure-matrix'], count: 12, difficulties: ['easy', 'medium'] }
    ]
  },
  {
    id: 'ipmat-indore',
    types: MCQ_AND_TYPED,
    optionCount: 4,
    subject: 'quant',
    name: 'IPMAT Indore: Quantitative Ability',
    exam: 'IPMAT Indore: the two quantitative sections (Verbal Ability not included)',
    description: '30 multiple-choice questions in 40 minutes (+4, −1), then 15 typed-answer questions in 40 minutes (+4, no negative), each section on its own clock with no going back.',
    minutes: 80,
    lockedSections: true,
    marks: { correct: 4, wrong: -1, typedNoNegative: true },
    blueprint: [
      { label: 'QA multiple choice', topics: ['quadratic-equations', 'logarithms', 'arithmetic-progression', 'geometric-progression', 'permutations', 'combinations', 'probability', 'functions-graphs', 'inequalities', 'number-system', 'percentages', 'ratio-proportion', 'time-speed-distance', 'coordinate-geometry', 'quartiles-percentiles', 'binomial-theorem', 'expectation-bayes', 'matrices-determinants', 'distributions-derangements', 'sine-cosine-rules', 'maxima-minima'], count: 30, minutes: 40, types: ['single_choice'], difficulties: ['medium', 'complex'] },
      { label: 'QA short answer', topics: ['number-system', 'remainders', 'arithmetic-progression', 'permutations', 'combinations', 'logarithms', 'percentages', 'time-and-work', 'mensuration-2d', 'binomial-theorem', 'matrices-determinants'], count: 15, minutes: 40, types: ['numerical_input'], difficulties: ['medium', 'complex'] }
    ]
  },
  {
    id: 'cat-dilr',
    types: MCQ_AND_TYPED,
    optionCount: 4,
    subject: 'reasoning',
    name: 'CAT Data Interpretation and Logical Reasoning',
    exam: 'CAT: DILR section',
    description: '22 questions in 40 minutes, in five sets: two data sets of 5 and three reasoning sets of 4. +3 right, −1 for a wrong choice, nothing lost on a wrong typed answer. Choosing which sets to attempt is half the battle.',
    minutes: 40,
    marks: { correct: 3, wrong: -1, typedNoNegative: true },
    blueprint: [
      { label: 'Data interpretation sets', topics: DI, count: 10, sets: 2, difficulties: ['easy', 'medium', 'complex'] },
      { label: 'Logical reasoning sets', topics: [...REASONING_PUZZLES, 'selections-groupings', 'truth-and-connectives', 'networks-flows'], count: 12, sets: 3, difficulties: ['easy', 'medium', 'complex'] }
    ]
  },
  {
    id: 'gre-quant',
    types: MCQ_AND_TYPED,
    optionCount: 5,
    subject: 'quant',
    name: 'GRE Quantitative Reasoning',
    exam: 'GRE General Test: the two Quantitative Reasoning sections',
    description: '12 questions in 21 minutes, then 15 in 26 minutes, each section on its own clock. Quantity A versus B, one-answer choices and typed numbers; no penalty for wrong answers. The real test makes the second section harder or easier by your first; this paper does not, and has no select-all questions.',
    minutes: 47,
    lockedSections: true,
    marks: { correct: 1, wrong: 0 },
    blueprint: [
      { label: 'Section 1', topics: GRE_QUANT, count: 12, minutes: 21, difficulties: ['medium', 'complex'] },
      { label: 'Section 2', topics: GRE_QUANT, count: 15, minutes: 26, difficulties: ['medium', 'complex'] }
    ]
  },
  {
    id: 'gmat-di',
    types: ['single_choice', 'two_part', 'statement_table', 'fill_blanks'],
    optionCount: 5,
    subject: 'quant',
    name: 'GMAT Data Insights',
    exam: 'GMAT: the Data Insights section',
    description: '20 questions in 45 minutes: data sufficiency, two-part answers, a table to sort, graphs with sentences to complete, and three sources on tabs. No marks for a partly right answer. The real test mixes the formats, adapts to your answers and gives a scaled score; this paper groups them and counts right answers.',
    minutes: 45,
    marks: { correct: 1, wrong: 0 },
    blueprint: [
      { label: 'Data sufficiency', topics: ['data-sufficiency', 'reasoning-data-sufficiency'], types: MCQ_ONLY, skipTag: 'three-statements', count: 6, difficulties: ['medium', 'complex'] },
      { label: 'Two-part analysis', topics: ['simple-interest', 'boats-streams', 'linear-equations', 'time-and-work', 'averages', 'profit-loss-discount', 'order-ranking'], types: ['two_part'], count: 4, difficulties: ['medium', 'complex'] },
      { label: 'Table analysis', topics: ['di-tables'], types: ['statement_table'], count: 3, difficulties: ['medium', 'complex'] },
      { label: 'Graphics interpretation', topics: ['di-bar-graphs', 'di-line-graphs', 'di-mixed-radar', 'di-pie-charts', 'quartiles-percentiles', 'venn-diagrams'], types: ['fill_blanks'], count: 4, difficulties: ['medium', 'complex'] },
      { label: 'Multi-source reasoning', topics: ['di-caselet'], types: ['single_choice', 'statement_table'], onlyTag: 'multi-source', count: 3, sets: 1, difficulties: ['complex'] }
    ]
  }
];

/** The papers of each exam a learner can plan for (see src/plan/exams.js). */
export const EXAM_PAPERS = {
  bank: { name: 'Bank PO and clerk (IBPS, SBI)', short: 'Bank', patterns: ['bank-prelims', 'bank-prelims-reasoning', 'sbi-po-mains-di'] },
  ssc: { name: 'SSC CGL', short: 'SSC CGL', patterns: ['ssc-cgl', 'ssc-cgl-reasoning'] },
  chsl: { name: 'SSC CHSL', short: 'SSC CHSL', patterns: ['ssc-chsl', 'ssc-chsl-reasoning'] },
  rrb: { name: 'RRB NTPC', short: 'RRB NTPC', patterns: ['rrb-ntpc', 'rrb-ntpc-reasoning'] },
  cat: { name: 'CAT', short: 'CAT', patterns: ['cat-qa', 'cat-dilr'] },
  ipmat: { name: 'IPMAT Indore', short: 'IPMAT', patterns: ['ipmat-indore'] },
  campus: { name: 'Campus placements', short: 'Placements', patterns: ['campus', 'campus-reasoning'] },
  tcs: { name: 'TCS NQT', short: 'TCS NQT', patterns: ['tcs-nqt'] },
  amcat: { name: 'AMCAT', short: 'AMCAT', patterns: ['amcat'] },
  elitmus: { name: 'eLitmus', short: 'eLitmus', patterns: ['elitmus'] },
  csat: { name: 'UPSC CSAT', short: 'CSAT', patterns: ['csat'] },
  cds: { name: 'CDS', short: 'CDS', patterns: ['cds-maths'] },
  afcat: { name: 'AFCAT', short: 'AFCAT', patterns: ['afcat'] },
  gate: { name: 'GATE (General Aptitude)', short: 'GATE', patterns: ['gate-ga'] },
  cuet: { name: 'CUET General Test', short: 'CUET', patterns: ['cuet-gt'] },
  gre: { name: 'GRE', short: 'GRE', patterns: ['gre-quant'] },
  gmat: { name: 'GMAT (Data Insights)', short: 'GMAT', patterns: ['gmat-di'] }
};

const basePattern = (id) => MOCK_PATTERNS.find((pattern) => pattern.id === id) || null;

/**
 * One section of a paper on its own ("bank-prelims~s3"): the same questions,
 * marking and pace, with the section's share of the paper's minutes.
 */
export function sectionPattern(base, index) {
  const section = base?.blueprint[index];
  if (!section) return null;
  const minutes = section.minutes ?? Math.max(2, Math.round((base.minutes * section.count) / questionCount(base)));
  return {
    ...base,
    id: `${base.id}~s${index}`,
    name: `${base.name}: ${section.label}`,
    description: `One section of the paper at its own pace: ${section.count} questions in ${minutes} minutes.`,
    minutes,
    blueprint: [section],
    lockedSections: false,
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
/** The marking of one section: its own `marks` (GATE's 2-mark questions) or the paper's. */
export function sectionMarks(pattern, sectionLabel) {
  const section = sectionLabel ? pattern.blueprint.find((s) => s.label === sectionLabel) : null;
  return { ...pattern.marks, ...(section?.marks || {}) };
}

export const maxScore = (pattern) =>
  pattern.blueprint.reduce((sum, section) => sum + section.count * sectionMarks(pattern, section.label).correct, 0);
