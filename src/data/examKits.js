/**
 * Exam-day advice for each mock pattern, printed on its exam-day kit.
 *
 *   order   section labels in the order to attempt them (labels from the pattern's
 *           blueprint; tests/print.test.js checks every label exists and none is missing)
 *   skip    signs that a question should be left for the second pass
 *   notes   habits for the day
 *
 * The numbers on the kit (time per question, section minutes, when a guess pays,
 * attempts needed for a score) are computed from the pattern, not written here.
 */

export const EXAM_KITS = {
  'bank-prelims': {
    order: ['Simplification and approximation', 'Quadratic comparison', 'Number series', 'Arithmetic', 'Data interpretation'],
    skip: [
      'A series whose pattern you cannot see within 30 seconds.',
      'A data set whose first question needs a long calculation: move on and come back.',
      'Arithmetic with three or more people or stages, until the short ones are done.'
    ],
    notes: [
      'Approximation questions want the nearest option, not an exact answer: round early.',
      'Quadratic comparison: find the signs and sizes of the roots, not the roots in full.',
      'Fill the answer only when you are sure of it, or have ruled out at least one option.'
    ]
  },
  'ssc-cgl': {
    order: ['Arithmetic', 'Mensuration', 'Data and statistics', 'Algebra', 'Trigonometry', 'Geometry'],
    skip: [
      'Geometry needing a construction you cannot see in 20 seconds.',
      'Algebra whose options can be checked faster by putting in a value: do that instead of solving.',
      'Any question you have read twice without a plan.'
    ],
    notes: [
      'Standard trigonometry values and identities settle most trigonometry questions in one line.',
      'For "which value" algebra, test the options: it is usually quicker than solving.',
      'Every section of Tier 1 shares one clock: keep to the time you planned for this one.'
    ]
  },
  'cat-qa': {
    order: ['Arithmetic', 'Algebra', 'Number system', 'Modern maths', 'Geometry and mensuration'],
    skip: [
      'A question that has not opened up in 60 seconds: mark it and leave it.',
      'Long case-style questions with several conditions, until the short ones are done.',
      'A multiple-choice guess with all four options still open.'
    ],
    notes: [
      'Two rounds: answer every question you can solve at once, then return to the marked ones.',
      'Typed answers lose nothing when wrong: never leave one blank if you have any estimate.',
      'Choose well: about half the questions, done right, is a strong score.'
    ]
  },
  campus: {
    order: ['Arithmetic', 'Series and data', 'Numbers', 'Counting and probability'],
    skip: ['Anything over two minutes on the first pass: there is no penalty, so come back and guess.'],
    notes: [
      'No negative marking: answer every question before the time runs out.',
      'Some tests lock a section when its time ends: check the instructions before you begin.',
      'Read the full question: placement tests like small traps (per day or in total, simple or compound).'
    ]
  },
  'bank-prelims-reasoning': {
    order: [
      'Inequalities',
      'Syllogism',
      'Coding, ranking and series',
      'Blood relations and directions',
      'Input-output and data sufficiency',
      'Puzzles and seating arrangement'
    ],
    skip: [
      'A puzzle that gives two or more possible arrangements after the first three clues: try another set.',
      'Input-output machines with long word steps, until the quick sections are done.',
      'Syllogism with "either-or" choices you cannot settle with a Venn diagram in 30 seconds.'
    ],
    notes: [
      'Quick sections first: inequalities and syllogism are the fastest marks in the paper.',
      'Draw every arrangement on paper; never hold it in your head.',
      'A puzzle set carries 5 marks: once it is drawn, the questions take seconds each.'
    ]
  },
  'ssc-cgl-reasoning': {
    order: [
      'Mirror images and paper folding',
      'Coding-decoding',
      'Mathematical operations',
      'Series, analogy and classification',
      'Order and ranking',
      'Direction sense',
      'Blood relations',
      'Syllogism and Venn diagrams',
      'Cubes and dice'
    ],
    skip: [
      'A series or analogy with no visible rule in 20 seconds: mark it and move on.',
      'Cube unfolding you cannot settle with the opposite-faces rule.'
    ],
    notes: [
      'Figure questions are quick if you check one detail per option and rule out options.',
      'Mathematical operations: rewrite the expression with the real signs before working it out (BODMAS).'
    ]
  },
  'campus-reasoning': {
    order: ['Coding-decoding', 'Series and analogy', 'Blood relations and directions', 'Syllogism and ranking', 'Logical sets and data sufficiency', 'Seating and puzzles'],
    skip: ['A seating puzzle that splits into many cases: guess its questions and come back if time is left.'],
    notes: [
      'No negative marking: answer every question before the time runs out.',
      'Draw arrangements and family trees; never hold them in your head.'
    ]
  }
};
