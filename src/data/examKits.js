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
  'tcs-nqt': {
    order: ['Numerical Ability', 'Reasoning Ability'],
    skip: [
      'A numerical question still unclear after a minute: the section clock will not wait for it.',
      'An arrangement puzzle with more than six people, until the quick reasoning questions are done.'
    ],
    notes: [
      'Each section has its own clock and closes for good: use all of it, then review before submitting.',
      'There is no negative marking: answer every question, guessing the last few if you must.',
      'Some numerical answers are typed: work them out fully, as there are no options to check against.'
    ]
  },
  amcat: {
    order: ['Quantitative Ability', 'Logical Ability'],
    skip: ['A question that needs more than about 90 seconds: in a section of a minute a question, it costs two others.'],
    notes: [
      'Each section has its own clock and cannot be reopened once it ends.',
      'No negative marking: never leave a question blank.',
      'The real test adapts: harder questions after right answers are a good sign, not a reason to panic.'
    ]
  },
  elitmus: {
    order: ['Problem Solving', 'Quantitative Ability'],
    skip: [
      'A question you can solve only by guessing between three or four options: a quarter of your attempts may be wrong for free, no more.',
      'A long puzzle set late in the paper, when shorter questions are still open.'
    ],
    notes: [
      'Attempt fewer, surer questions: accuracy above 75% in each section keeps every wrong answer free.',
      'The questions are hard; about 8 to 10 right answers a section is a good score.',
      'One clock covers both sections: decide your split before you start.'
    ]
  },
  'rrb-ntpc': {
    order: ['Number system and simplification', 'Arithmetic', 'Mensuration and statistics', 'Algebra and geometry'],
    skip: ['Geometry needing a construction you cannot see at once.', 'Any arithmetic question with three or more stages, until the short ones are done.'],
    notes: [
      'Under a minute a question: simplification and number questions should take 30 seconds.',
      'A wrong answer costs a third of a mark: guess only after ruling out at least one option.',
      'The real paper also has 40 general awareness questions: keep to the time you planned for maths.'
    ]
  },
  'rrb-ntpc-reasoning': {
    order: ['Series, analogy and coding', 'Relations, directions and ranking', 'Syllogism and Venn diagrams', 'Statements and data sufficiency', 'Puzzles and operations'],
    skip: ['A puzzle that needs a full table: do the one-line questions first.'],
    notes: [
      'Draw blood relations and directions as tiny diagrams: it is faster than holding them in your head.',
      'A wrong answer costs a third of a mark: skip what you cannot settle.'
    ]
  },
  'ssc-chsl': {
    order: ['Arithmetic', 'Numbers and algebra', 'Data', 'Geometry and mensuration', 'Trigonometry'],
    skip: ['Geometry needing a construction you cannot see in 20 seconds.', 'Any question you have read twice without a plan.'],
    notes: [
      'The section has its own 15-minute clock: 36 seconds a question.',
      'Test the options in "which value" algebra: it is usually quicker than solving.',
      'A wrong answer costs a quarter of what a right one earns: guess only after ruling out an option.'
    ]
  },
  'ssc-chsl-reasoning': {
    order: ['Series, analogy and classification', 'Coding and operations', 'Relations, directions and ranking', 'Syllogism and Venn diagrams', 'Cubes, mirrors and paper folding'],
    skip: ['A figure question you cannot picture in 30 seconds: come back to it.'],
    notes: [
      'Analogies and odd-one-out questions are the quickest marks: take them first.',
      'Fifteen minutes for 25 questions: do not spend more than a minute on any one.'
    ]
  },
  'sbi-po-mains-di': {
    order: ['Data interpretation sets', 'Arithmetic and comparison', 'Data sufficiency'],
    skip: [
      'A data set whose first question already needs a long calculation: look at the next set.',
      'Data sufficiency with three statements, until the two-statement ones are done.'
    ],
    notes: [
      'Read a caselet once, writing the numbers into a small table as you go.',
      'Each right answer is worth 2 marks, a wrong one costs half a mark: accuracy wins.',
      'Approximate in DI unless the options are close together.'
    ]
  },
  csat: {
    order: ['Basic numeracy', 'Logical and analytical reasoning'],
    skip: ['A number puzzle with no plan after a minute: the paper only needs 33%.'],
    notes: [
      'The paper is qualifying: aim for a safe 40%, not a top score. Do not risk wrong answers past that.',
      'A wrong answer costs a third of its marks: guess only after ruling out two options.',
      'Number-system questions carry the numeracy part: divisibility, remainders and digits.'
    ]
  },
  'cds-maths': {
    order: ['Number system and arithmetic', 'Statistics', 'Mensuration', 'Trigonometry', 'Algebra', 'Geometry'],
    skip: ['Geometry proofs you cannot see in 30 seconds.', 'Algebra where putting in a value from the options is faster: do that instead.'],
    notes: [
      'A hundred questions in two hours: 72 seconds each, so keep moving.',
      'A wrong answer costs a third of a mark: skip, rather than guess blindly.',
      'Standard trigonometry values and identities settle most trigonometry questions in one line.'
    ]
  },
  afcat: {
    order: ['Numerical ability', 'Reasoning'],
    skip: ['A spatial question you cannot picture quickly: return to it at the end.'],
    notes: [
      '+3 for right and −1 for wrong: a guess pays once you can rule out one option.',
      'The real paper also sets English and general awareness on the same clock: plan your split before you start.'
    ]
  },
  'gate-ga': {
    order: ['One-mark questions', 'Two-mark questions'],
    skip: ['A two-mark question still open after five minutes: the core paper needs that time.'],
    notes: [
      'General Aptitude is 15 of 100 marks and shares the 3-hour clock: aim for about 25 minutes on it.',
      'Typed answers cost nothing when wrong: always enter your best estimate.',
      'A wrong choice costs a third of its marks: two-mark guesses cost two thirds.'
    ]
  },
  'cuet-gt': {
    order: ['Logical and analytical reasoning', 'Numerical ability and quantitative reasoning'],
    skip: ['A question still unclear after 90 seconds.'],
    notes: [
      '+5 right, −1 wrong: a guess pays once you can rule out even one option.',
      'Numerical questions are at Class 8 level: look for the simple route.',
      'The real test also asks general knowledge: keep to the time you planned for this part.'
    ]
  },
  'ipmat-indore': {
    order: ['QA multiple choice', 'QA short answer'],
    skip: ['A multiple-choice question still open after two minutes.', 'A short-answer question you cannot set up: move to the next.'],
    notes: [
      'Each section has its own 40 minutes and closes for good.',
      'Short answers lose nothing when wrong: always type your best answer.',
      'Multiple choice costs 1 for a wrong answer: guess only with two options left.'
    ]
  },
  'cat-dilr': {
    order: ['Logical reasoning sets', 'Data interpretation sets'],
    skip: [
      'A set you cannot start in two minutes of reading: pick another.',
      'The last question of a set when the first ones were hard: it is usually the hardest.'
    ],
    notes: [
      'Spend the first few minutes reading every set, then choose two or three to solve fully.',
      'Typed answers lose nothing when wrong: never leave one blank in a set you have solved.',
      'Two sets done right is a good score.'
    ]
  },
  'gmat-di': {
    order: ['Data sufficiency', 'Two-part analysis', 'Table analysis', 'Graphics interpretation', 'Multi-source reasoning'],
    skip: [
      'A question still open after three minutes: choose your best answer, bookmark it and go on.',
      'A set of sources you cannot sort out after one careful reading: do the other questions first.'
    ],
    notes: [
      'Every part of a question must be right to score: check the second part as carefully as the first.',
      'Data sufficiency: judge each statement alone before you put the two together.',
      'Tables: sort by the column in the statement before you read anything off.',
      'Finish the section: an unanswered question costs more than a wrong one, so guess the last few if you must.',
      'You may change up to three answers in a section when you review it.'
    ]
  },
  'gre-quant': {
    order: ['Section 1', 'Section 2'],
    skip: ['A question still open after two and a half minutes: mark it and come back.'],
    notes: [
      'Quantity A versus B: try simple, extreme and negative values before you pick "cannot be determined".',
      'No penalty for wrong answers: answer every question.',
      'Each section has its own clock; you can move back and forth within a section.'
    ]
  },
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
