/**
 * The hand-written class-venn questions in structured form (see
 * tests/class-venn.test.js). `texts` must appear in order in the printed
 * context and question; the rest says what is being asked:
 *   relation  how the pair `names` sits; the keyed option is that sentence
 *   diagram   which panel shows the classes `names`
 *   apart     which two of `names` have nothing in common
 *   region    the number written in the region inside `inside` and outside `outside`
 *   number    the number written in the region where the whole number `value` lies
 *   count     how many people are inside `inside` and outside `outside`
 *             (or in `exactly` that many circles)
 *   reverse   which option's classes the single unlabelled panel shows
 */

export const questions = [
  { id: 'class-venn-q-001', kind: 'relation', names: ['Mangoes', 'Fruits'], texts: ['Mangoes', 'Fruits'] },
  { id: 'class-venn-q-002', kind: 'relation', names: ['Nurses', 'Women'], texts: ['Nurses', 'Women'] },
  { id: 'class-venn-q-003', kind: 'relation', names: ['Even numbers', 'Prime numbers'], texts: ['Even numbers', 'Prime numbers'] },
  { id: 'class-venn-q-004', kind: 'diagram', names: ['Dogs', 'Mammals', 'Animals'], texts: ['Which diagram', 'Dogs, Mammals, Animals'] },
  { id: 'class-venn-q-005', kind: 'diagram', names: ['Squares', 'Circles', 'Triangles'], texts: ['Which diagram', 'Squares, Circles, Triangles'] },
  { id: 'class-venn-q-006', kind: 'diagram', names: ['Tea', 'Coffee', 'Beverages'], texts: ['Which diagram', 'Tea, Coffee, Beverages'] },
  { id: 'class-venn-q-007', kind: 'diagram', names: ['Sparrows', 'Birds', 'Snakes'], texts: ['Which diagram', 'Sparrows, Birds, Snakes'] },
  { id: 'class-venn-q-008', kind: 'diagram', names: ['Doctors', 'Women', 'Mothers'], texts: ['Which diagram', 'Doctors, Women, Mothers'] },
  { id: 'class-venn-q-009', kind: 'diagram', names: ['Men', 'Doctors', 'Women'], texts: ['Which diagram', 'Men, Doctors, Women'] },
  { id: 'class-venn-q-010', kind: 'diagram', names: ['Doctors', 'Women', 'Human beings'], texts: ['Which diagram', 'Doctors, Women, Human beings'] },
  { id: 'class-venn-q-011', kind: 'diagram', names: ['Multiples of 4', 'Even numbers', 'Prime numbers'], texts: ['Which diagram', 'Multiples of 4, Even numbers, Prime numbers'] },
  { id: 'class-venn-q-012', kind: 'apart', names: ['Even numbers', 'Prime numbers', 'Odd numbers'], texts: ['Even numbers, Prime numbers and Odd numbers', 'nothing in common'] },
  { id: 'class-venn-q-013', kind: 'region', names: ['Women', 'Mothers', 'Doctors'], inside: ['Women', 'Doctors'], outside: ['Mothers'], texts: ['women doctors', 'not mothers'] },
  { id: 'class-venn-q-014', kind: 'count', names: ['Singers', 'Dancers'], exactly: 1, texts: ['sing or dance', 'not both'] },
  { id: 'class-venn-q-015', kind: 'diagram', names: ['Mothers', 'Women', 'Parents'], texts: ['Which diagram', 'Mothers, Women, Parents'] },
  { id: 'class-venn-q-016', kind: 'diagram', names: ['Squares', 'Rectangles', 'Rhombuses'], texts: ['Which diagram', 'Squares, Rectangles, Rhombuses'] },
  { id: 'class-venn-q-017', kind: 'diagram', names: ['Multiples of 9', 'Multiples of 3', 'Prime numbers'], texts: ['Which diagram', 'Multiples of 9, Multiples of 3, Prime numbers'] },
  { id: 'class-venn-q-018', kind: 'reverse', texts: ['Which group of classes', 'diagram'] },
  { id: 'class-venn-q-019', kind: 'count', names: ['Women', 'Mothers', 'Doctors'], inside: ['Women'], outside: ['Doctors'], texts: ['100 people', 'women', 'not doctors'] },
  { id: 'class-venn-q-020', kind: 'count', names: ['Singers', 'Dancers', 'Actors'], exactly: 2, texts: ['sing, dance or act', 'exactly two'] },
  { id: 'class-venn-q-021', kind: 'number', names: ['Multiples of 4', 'Even numbers', 'Prime numbers'], value: 2, texts: ['Multiples of 4, Even numbers and Prime numbers', 'the number 2'] }
];
