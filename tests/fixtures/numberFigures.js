/**
 * The hand-written number-figures questions in structured form. The content
 * file (src/data/content/number-figures.json) was built from these; the test
 * (tests/number-figures.test.js) solves each printed figure again with the
 * whole rule catalogue and checks that `rule` (reading and rule id) is the
 * only rule that fits, that it gives the keyed option and no other.
 *
 *   figure   the figure as printed (without type, caption and ariaSummary)
 *   answer   the value of "?"
 *   wrongs   the three wrong options, each with the mistake that gives it
 *   rule     'reading rule-id' of the one rule that fits
 */

export const questions = [
  /* ------------------------------ easy ------------------------------ */
  {
    id: 'number-figures-q-001',
    difficulty: 'easy',
    conceptId: 'nf-matrix',
    question: 'Find the missing number in the matrix.',
    figure: { layout: 'grid', grid: [[4, 6, 24], [7, 3, 21], [5, 8, '?']] },
    rule: 'rows 3:prod',
    answer: 40,
    wrongs: [
      { value: 13, why: 'adds 5 + 8; adding does not give 24 in row 1 (4 + 6 = 10)' },
      { value: 18, why: 'continues the third column 24, 21 as going down by 3; the columns follow no rule of their own' },
      { value: 35, why: 'multiplies 5 × 7, taking a number from the row above' }
    ],
    hints: ['How can 4 and 6 make 24?', 'Check the same operation on 7 and 3.'],
    method: 'Find what turns the first two numbers into the third in row 1, check it in row 2, then use it in row 3.'
  },
  {
    id: 'number-figures-q-002',
    difficulty: 'easy',
    conceptId: 'nf-circle',
    question: 'The circle is cut into eight sectors. Which number should replace the question mark?',
    figure: { layout: 'circle', sectors: [3, 5, 6, 4, 9, 25, 36, '?'] },
    rule: 'opposite 2:sq',
    answer: 16,
    wrongs: [
      { value: 8, why: 'doubles 4; doubling 3 would give 6, not the 9 opposite it' },
      { value: 12, why: 'multiplies by 3, because 3 × 3 = 9 in the first pair; but 5 × 3 is 15, not the 25 opposite 5' },
      { value: 49, why: 'carries on the squares 9, 25, 36 with the next square, 7²; but each square sits opposite its own number, and the ? is opposite 4' }
    ],
    hints: ['Compare each number with the one directly opposite it.', '3 is opposite 9 and 5 is opposite 25.'],
    method: 'In a circle with an even number of sectors, pair each number with the one opposite it.'
  },
  {
    id: 'number-figures-q-003',
    difficulty: 'easy',
    conceptId: 'nf-centre',
    question: 'Each triangle has a number at every corner and one in the middle. Find the missing number.',
    figure: { layout: 'row', figures: [{ shape: 'triangle', corners: [3, 5, 4], centre: 12 }, { shape: 'triangle', corners: [6, 2, 7], centre: 15 }, { shape: 'triangle', corners: [8, 5, 9], centre: '?' }] },
    rule: 'figures 4:sum',
    answer: 22,
    wrongs: [
      { value: 13, why: 'adds only two corners, 8 + 5' },
      { value: 18, why: 'continues the middle numbers 12, 15 as if they went up by 3; each centre comes from its own corners' },
      { value: 360, why: 'multiplies the corners; 3 × 5 × 4 = 60, not 12' }
    ],
    hints: ['How do 3, 5 and 4 make 12?', 'Check the same idea on 6, 2 and 7.'],
    method: 'Work out each centre from its own three corners, and test the rule on both complete triangles.'
  },
  {
    id: 'number-figures-q-004',
    difficulty: 'easy',
    conceptId: 'nf-matrix',
    question: 'The numbers in each row of the matrix follow the same rule. Find the missing number.',
    figure: { layout: 'grid', grid: [[8, 5, 7], [6, 9, 5], [4, 12, '?']] },
    rule: 'rows total3',
    answer: 4,
    wrongs: [
      { value: 16, why: 'adds 4 + 12, treating the third number as the sum of the other two (8 + 5 is 13, not 7)' },
      { value: 6, why: 'halves 12, as if the third number were half the second; half of 5 is not 7' },
      { value: 3, why: 'continues the third column 7, 5, 3; the columns have no rule, each row adds up to 20' }
    ],
    hints: ['Add the numbers in row 1, then in row 2.', 'What must the last number be for row 3 to make the same total?'],
    method: 'When no operation turns two numbers into the third, add each row: a fixed total is a common rule.'
  },
  {
    id: 'number-figures-q-005',
    difficulty: 'easy',
    conceptId: 'nf-matrix',
    question: 'Find the missing number. The rule works down the columns.',
    figure: { layout: 'grid', grid: [[5, 8, 6], [7, 2, 9], [12, 10, '?']] },
    rule: 'cols 3:sum',
    answer: 15,
    wrongs: [
      { value: 8, why: 'continues the bottom row 12, 10 as going down by 2' },
      { value: 54, why: 'multiplies 6 × 9; 5 × 7 is 35, not 12' },
      { value: 3, why: 'subtracts 9 − 6; 7 − 5 is 2, not 12' }
    ],
    hints: ['Look at the first column: 5, 7 and 12.', 'Does the second column work the same way?'],
    method: 'The bottom number of each column comes from the two above it.'
  },
  {
    id: 'number-figures-q-006',
    difficulty: 'easy',
    conceptId: 'nf-circle',
    question: 'Which number replaces the question mark in the circle?',
    figure: { layout: 'circle', sectors: [4, 7, 9, 8, 14, '?'] },
    rule: 'opposite 2:mul',
    answer: 18,
    wrongs: [
      { value: 13, why: 'adds 4, since 4 + 4 = 8; but 7 + 4 is 11, not the 14 opposite 7' },
      { value: 81, why: 'squares 9; 4² is 16, not the 8 opposite 4' },
      { value: 21, why: 'continues 7, 14, 21 in the second pair; the rule is "double", so 9 doubles to 18' }
    ],
    hints: ['4 is opposite 8, and 7 is opposite 14.', 'What do you do to 4 to get 8, and to 7 to get 14?'],
    method: 'Pair each sector with the one opposite it and find one operation that fits every complete pair.'
  },
  {
    id: 'number-figures-q-007',
    difficulty: 'easy',
    conceptId: 'nf-centre',
    question: 'The number in the middle of each square comes from the numbers at its corners. Find the missing number.',
    figure: { layout: 'row', figures: [{ shape: 'square', corners: [2, 4, 3, 5], centre: 14 }, { shape: 'square', corners: [6, 1, 4, 7], centre: 18 }, { shape: 'square', corners: [7, 2, 5, 8], centre: '?' }] },
    rule: 'figures 5:sum',
    answer: 22,
    wrongs: [
      { value: 14, why: 'adds only three corners, 7 + 2 + 5' },
      { value: 560, why: 'multiplies the corners; 2 × 4 × 3 × 5 is 120, not 14' },
      { value: 15, why: 'adds 7 + 8, the two left corners only' }
    ],
    hints: ['Add the four corners of the first square.', 'Is the second square the same?'],
    method: 'Test the simplest rule first: the four corners added.'
  },

  /* ------------------------------ medium ------------------------------ */
  {
    id: 'number-figures-q-008',
    difficulty: 'medium',
    conceptId: 'nf-matrix',
    question: 'Find the missing number in the matrix.',
    figure: { layout: 'grid', grid: [[4, 5, 19], [6, 3, 17], [7, 2, '?']] },
    rule: 'rows 3:prodk',
    answer: 13,
    wrongs: [
      { value: 14, why: 'multiplies 7 × 2 and forgets to subtract 1' },
      { value: 9, why: 'adds 7 + 2; 4 + 5 is 9, not 19' },
      { value: 15, why: 'continues the third column 19, 17, 15; the column only happens to fall by 2 once' }
    ],
    hints: ['4 × 5 = 20. How far is 20 from 19?', 'Check the same thing with 6 × 3.'],
    method: 'When the third number is close to the product, look for "product plus or minus a fixed number".'
  },
  {
    id: 'number-figures-q-009',
    difficulty: 'medium',
    conceptId: 'nf-matrix',
    question: 'Find the missing number in the matrix.',
    figure: { layout: 'grid', grid: [[2, 3, 13], [4, 1, 17], [5, 2, '?']] },
    rule: 'rows 3:sumsq',
    answer: 29,
    wrongs: [
      { value: 49, why: 'squares the sum, (5 + 2)²; (2 + 3)² is 25, not 13' },
      { value: 21, why: 'takes the column 13, 17 as going up by 4' },
      { value: 27, why: 'squares 5 and adds 2 (5² + 2); 2² + 3 is 7, not 13' }
    ],
    hints: ['13 = 4 + 9. Where do 4 and 9 come from?', 'Square both numbers in row 2 and add.'],
    method: 'Squares are a common rule: 13 = 2² + 3², 17 = 4² + 1².'
  },
  {
    id: 'number-figures-q-010',
    difficulty: 'medium',
    conceptId: 'nf-centre',
    question: 'Find the missing number in the third triangle.',
    figure: { layout: 'row', figures: [{ shape: 'triangle', corners: [4, 3, 5], centre: 7 }, { shape: 'triangle', corners: [6, 2, 4], centre: 8 }, { shape: 'triangle', corners: [5, 7, 9], centre: '?' }] },
    rule: 'figures 4:pms:012',
    answer: 26,
    wrongs: [
      { value: 21, why: 'adds all three corners; 4 + 3 + 5 is 12, not 7' },
      { value: 38, why: 'multiplies the top by the bottom left and takes off the bottom right (5 × 9 − 7); 4 × 5 − 3 is 17, not 7' },
      { value: 44, why: 'multiplies the top and bottom right and adds the bottom left (5 × 7 + 9); 4 × 3 + 5 is 17, not 7' }
    ],
    hints: ['The centre is small, so something is taken away. Try top × bottom right first.', '4 × 3 = 12, and 12 − 5 = 7.'],
    method: 'Try the usual mixed rules (a × b − c, a × b + c, (a + b) × c) with the corners in each order, and keep the one that fits both triangles.'
  },
  {
    id: 'number-figures-q-011',
    difficulty: 'medium',
    conceptId: 'nf-circle',
    question: 'Each circle has four numbers round the edge and one in the middle. Find the missing number.',
    figure: { layout: 'row', figures: [{ shape: 'circle', sectors: [6, 4, 8, 2], centre: 10 }, { shape: 'circle', sectors: [9, 5, 3, 7], centre: 12 }, { shape: 'circle', sectors: [8, 6, 11, 5], centre: '?' }] },
    rule: 'figures 5:halfsum',
    answer: 15,
    wrongs: [
      { value: 30, why: 'adds the four numbers and forgets to halve; 6 + 4 + 8 + 2 is 20, the centre is 10' },
      { value: 14, why: 'continues the centres 10, 12, 14; each centre comes from its own circle' },
      { value: 19, why: 'adds two opposite numbers, 8 + 11; 6 + 8 is 14, not 10' }
    ],
    hints: ['Add the four outer numbers of the first circle. How does the total compare with 10?', 'Check the second circle: 9 + 5 + 3 + 7.'],
    method: 'When the centre is smaller than the sum, try half the sum (or the sum minus a fixed number).'
  },
  {
    id: 'number-figures-q-012',
    difficulty: 'medium',
    conceptId: 'nf-matrix',
    question: 'Find the missing number. Each row follows the same rule.',
    figure: { layout: 'grid', grid: [[2, 3, 4, 20], [5, 1, 3, 18], [4, 2, 6, '?']] },
    rule: 'rows 4:spm:012',
    answer: 36,
    wrongs: [
      { value: 48, why: 'multiplies all three, 4 × 2 × 6; 2 × 3 × 4 is 24, not 20' },
      { value: 12, why: 'adds all three, 4 + 2 + 6; 2 + 3 + 4 is 9, not 20' },
      { value: 32, why: 'works (2 + 6) × 4, the right two added; (3 + 4) × 2 is 14, not 20' }
    ],
    hints: ['20 = 5 × 4. Where can 5 come from in 2, 3, 4?', 'Add the first two numbers and multiply by the third.'],
    method: 'With three numbers and a result, try (first + second) × third and its cousins, and check every row.'
  },
  {
    id: 'number-figures-q-013',
    difficulty: 'medium',
    conceptId: 'nf-circle',
    question: 'The circle is cut into eight sectors. Find the missing number.',
    figure: { layout: 'circle', sectors: [3, 5, 8, 6, 7, 11, 17, '?'] },
    rule: 'opposite 2:twice',
    answer: 13,
    wrongs: [
      { value: 12, why: 'doubles 6 and forgets to add 1' },
      { value: 36, why: 'squares 6; 3² is 9, not the 7 opposite 3' },
      { value: 25, why: 'carries on 7, 11, 17 as if the gaps (4, 6) grew by 2; each number comes from the one opposite it, not from its neighbour' }
    ],
    hints: ['3 is opposite 7, 5 is opposite 11 and 8 is opposite 17.', 'Double each number and compare.'],
    method: 'Pair opposite sectors. When neither "add" nor "multiply" alone fits, try "double, then add or take away".'
  },
  {
    id: 'number-figures-q-014',
    difficulty: 'medium',
    conceptId: 'nf-centre',
    question: 'In each square, the number in the middle comes from the corners in the same way. Find the missing number.',
    figure: { layout: 'row', figures: [{ shape: 'square', corners: [6, 2, 5, 3], centre: 24 }, { shape: 'square', corners: [7, 4, 3, 2], centre: 13 }, { shape: 'square', corners: [8, 3, 4, 5], centre: '?' }] },
    rule: 'figures 5:pmp:0213',
    answer: 17,
    wrongs: [
      { value: 20, why: 'adds the four corners; 6 + 2 + 5 + 3 is 16, not 24' },
      { value: 47, why: 'adds the two diagonal products, 8 × 4 + 3 × 5; for the first square that gives 36, not 24' },
      { value: 4, why: 'takes the bottom-row product from the top-row product (8 × 3 − 4 × 5); for the first square 6 × 2 − 5 × 3 is −3, not 24' }
    ],
    hints: ['Multiply along the diagonals: 6 × 5 and 2 × 3.', '30 − 6 = 24. Does the second square agree?'],
    method: 'For a square, try products along the diagonals or along the sides, added or subtracted.'
  },

  /* ------------------------------ complex ------------------------------ */
  {
    id: 'number-figures-q-015',
    difficulty: 'complex',
    conceptId: 'nf-matrix',
    question: 'Find the missing number in the matrix.',
    figure: { layout: 'grid', grid: [[23, 41, 10], [35, 62, 16], [47, 58, '?']] },
    rule: 'rows 3:digits',
    answer: 24,
    wrongs: [
      { value: 105, why: 'adds the numbers, 47 + 58; 23 + 41 is 64, not 10' },
      { value: 11, why: 'subtracts 58 − 47; 41 − 23 is 18, not 10' },
      { value: 22, why: 'continues the column 10, 16 as going up by 6' }
    ],
    hints: ['The result is small, so the rule does not use the numbers whole.', 'Add the digits: 2 + 3 + 4 + 1.'],
    method: 'When two-digit numbers give a small result, try adding (or multiplying) the digits.'
  },
  {
    id: 'number-figures-q-016',
    difficulty: 'complex',
    conceptId: 'nf-centre',
    question: 'The three triangles follow the same rule. Find the missing number, which is at a corner this time.',
    figure: { layout: 'row', figures: [{ shape: 'triangle', corners: [2, 3, 4], centre: 20 }, { shape: 'triangle', corners: [5, 1, 3], centre: 18 }, { shape: 'triangle', corners: [4, '?', 2], centre: 16 }] },
    rule: 'figures 4:spm:012',
    answer: 4,
    wrongs: [
      { value: 10, why: 'takes the centre as the sum of the corners (4 + 10 + 2 = 16); 2 + 3 + 4 is 9, not 20' },
      { value: 2, why: 'takes the centre as the product of the corners (4 × 2 × 2 = 16); 2 × 3 × 4 is 24, not 20' },
      { value: 12, why: 'drops the × 2 and solves 4 + ? = 16' }
    ],
    hints: ['In the first triangle, 20 = (2 + 3) × 4.', 'For the third: (4 + ?) × 2 = 16.'],
    method: 'Find the rule from the complete figures, then work it backwards: (4 + ?) × 2 = 16, so 4 + ? = 8.'
  },
  {
    id: 'number-figures-q-017',
    difficulty: 'complex',
    conceptId: 'nf-centre',
    question: 'Find the missing number in the third square.',
    figure: { layout: 'row', figures: [{ shape: 'square', corners: [3, 4, 2, 5], centre: 22 }, { shape: 'square', corners: [6, 2, 3, 3], centre: 21 }, { shape: 'square', corners: [5, 7, 4, '?'], centre: 47 }] },
    rule: 'figures 5:pp:0123',
    answer: 3,
    wrongs: [
      { value: 31, why: 'takes the centre as the sum of the corners (5 + 7 + 4 + 31 = 47); 3 + 4 + 2 + 5 is 14, not 22' },
      { value: 12, why: 'subtracts 35 from 47 and stops, forgetting to divide by the 4' },
      { value: 8, why: 'multiplies the top pair but adds the bottom pair (5 × 7 + 4 + ? = 47); in the first square 3 × 4 + 2 + 5 is 19, not 22' }
    ],
    hints: ['In the first square: 3 × 4 = 12 and 2 × 5 = 10.', 'So 5 × 7 + 4 × ? = 47.'],
    method: 'Products of the top pair and the bottom pair, added. Solve 35 + 4 × ? = 47.'
  },
  {
    id: 'number-figures-q-018',
    difficulty: 'complex',
    conceptId: 'nf-circle',
    question: 'The circle is cut into eight sectors. Which number should replace the question mark?',
    figure: { layout: 'circle', sectors: [2, 3, 4, 5, 7, 26, 63, '?'] },
    rule: 'opposite 2:cubek',
    answer: 124,
    wrongs: [
      { value: 24, why: 'squares 5 and takes 1 (5² − 1); 2² − 1 is 3, not the 7 opposite 2' },
      { value: 125, why: 'cubes 5 and forgets to take away 1' },
      { value: 118, why: 'continues 7, 26, 63 as if the gaps (19, 37) grew by 18 each time; each number comes from the one opposite it' }
    ],
    hints: ['2 is opposite 7, 3 is opposite 26 and 4 is opposite 63.', 'Think of 8, 27 and 64.'],
    method: 'Numbers just below a cube (7, 26, 63) point to "cube, then subtract 1".'
  },
  {
    id: 'number-figures-q-019',
    difficulty: 'complex',
    conceptId: 'nf-matrix',
    question: 'Find the missing number. The rule works down each column.',
    figure: { layout: 'grid', grid: [[4, 6, 3], [7, 10, 2], [9, 26, '?']] },
    rule: 'cols 3:sqminus:01',
    answer: 7,
    wrongs: [
      { value: 5, why: 'adds 3 + 2; in the first column 4 + 7 is 11, not 9' },
      { value: 1, why: 'subtracts 3 − 2; 4 − 7 is not 9' },
      { value: 11, why: 'squares 3 and adds 2; 4² + 7 is 23, not 9' }
    ],
    hints: ['Square the top number of each column and compare with the bottom.', '16 − 7 = 9 and 36 − 10 = 26.'],
    method: 'Bottom = top² − middle. For the third column: 3² − 2.'
  },
  {
    id: 'number-figures-q-020',
    difficulty: 'complex',
    conceptId: 'nf-matrix',
    question: 'Find the missing number. Each row follows the same rule.',
    figure: { layout: 'grid', grid: [[2, 1, 3, 14], [4, 3, 1, 26], [5, 2, 4, '?']] },
    rule: 'rows 4:sumsq',
    answer: 45,
    wrongs: [
      { value: 121, why: 'squares the sum, (5 + 2 + 4)²; (2 + 1 + 3)² is 36, not 14' },
      { value: 40, why: 'multiplies the three, 5 × 2 × 4; 2 × 1 × 3 is 6, not 14' },
      { value: 38, why: 'continues the last column 14, 26 as going up by 12' }
    ],
    hints: ['14 = 4 + 1 + 9.', 'Square each number in the row and add.'],
    method: 'Small numbers with a much larger result suggest squares: 2² + 1² + 3² = 14.'
  },
  {
    id: 'number-figures-q-021',
    difficulty: 'complex',
    conceptId: 'nf-centre',
    question: 'Look at the three circles. Find the missing number.',
    figure: { layout: 'row', figures: [{ shape: 'circle', sectors: [3, 5, 2, 7] }, { shape: 'circle', sectors: [4, 1, 6, 3] }, { shape: 'circle', sectors: [7, 6, 8, '?'] }] },
    rule: 'across 3:sum',
    answer: 10,
    wrongs: [
      { value: 4, why: 'subtracts 7 − 3; in the first sector 4 − 3 is 1, not 7' },
      { value: 21, why: 'multiplies 7 × 3, the matching sectors; 3 × 4 is 12, not 7' },
      { value: 5, why: 'adds the wrong pair, the third sector of circle 1 and the last of circle 2 (2 + 3); each sector adds to the one in the same place' }
    ],
    hints: ['Compare the same sector in the three circles: 3, 4 and 7.', 'Each sector of the third circle is the sum of the matching sectors of the first two.'],
    method: 'When the figures have no centre, compare them place by place: here circle 3 = circle 1 + circle 2.'
  }
];
