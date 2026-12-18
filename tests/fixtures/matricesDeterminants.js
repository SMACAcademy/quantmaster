/**
 * The hand-written matrices-determinants questions in structured form (see
 * tests/matrices-determinants.test.js). `texts` must appear in order in the
 * printed question; `kind` says what is asked, and the test answers it again
 * from these numbers, or from the matrices drawn in the question's figure,
 * with its own arithmetic (determinants by summing over permutations, inverses
 * by Gauss–Jordan elimination on fractions):
 *   order        the order of AB for A of order `a` and B of order `b`
 *   combo        p·A + q·B for the figure's A and B (`coef: [p, q]`)
 *   det          the figure's determinant
 *   symmetricX   the option x that makes the figure's mirror entries equal (`e12`, `e21` as functions of x)
 *   product      AB for the figure's A and B
 *   trace        the trace of the figure's matrix
 *   inverse      the option X with AX = XA = I
 *   detScale     det(k Aᵀ) for an n × n A with det A = d
 *   singularK    the option naming exactly the k (searched over whole numbers) that make the figure's det 0
 *   cramer2      D, Dx and Dy for the system `rows` = `rhs`
 *   power        the figure's matrix to the power n
 *   adjDet       det(adj A) for an actual n × n matrix with det A = d
 *   skewSum      the sum of the figure's lettered entries when the matrix is skew-symmetric
 *   detExpr      det(2AᵀB⁻¹) for actual 3 × 3 matrices with det A = dA, det B = dB
 *   cramerDet    the determinant with column `col` of `rows` replaced by `rhs`
 *   infinite     the option naming exactly the k for which the two equations are the same line
 *   onePlusPower (I + A)ⁿ for the figure's A
 *   inverseEntry the entry of the figure's A⁻¹ at `at` (row, column from 0)
 *   rowOps       det B for B built by row operations from an actual A with det A = d
 *   symPart      the option P that is symmetric with A − P skew-symmetric
 */

export const questions = [
  { id: 'matrices-determinants-q-001', kind: 'order', a: [3, 2], b: [2, 4], texts: ['3 × 2', '2 × 4', 'order of the product AB'] },
  { id: 'matrices-determinants-q-002', kind: 'combo', coef: [2, -1], texts: ['2A − B'] },
  { id: 'matrices-determinants-q-003', kind: 'det', texts: ['determinant shown'] },
  { id: 'matrices-determinants-q-004', kind: 'symmetricX', e12: (x) => x + 2, e21: (x) => 2 * x - 3, texts: ['value of x', 'symmetric'] },
  { id: 'matrices-determinants-q-005', kind: 'product', texts: ['product AB'] },
  { id: 'matrices-determinants-q-006', kind: 'trace', texts: ['trace'] },
  { id: 'matrices-determinants-q-007', kind: 'inverse', texts: ['inverse'] },
  { id: 'matrices-determinants-q-008', kind: 'det', texts: ['determinant shown'] },
  { id: 'matrices-determinants-q-009', kind: 'detScale', n: 3, k: 3, d: -2, texts: ['3 × 3', 'det A = −2', 'det(3Aᵀ)'] },
  { id: 'matrices-determinants-q-010', kind: 'singularK', entries: (k) => [[k, 4], [3, k - 4]], texts: ['values of k', 'singular'] },
  { id: 'matrices-determinants-q-011', kind: 'cramer2', rows: [[2, 3], [5, -1]], rhs: [7, 9], texts: ['2x + 3y = 7', '5x − y = 9', 'D, Dx and Dy'] },
  { id: 'matrices-determinants-q-012', kind: 'power', n: 10, texts: ['A¹⁰'] },
  { id: 'matrices-determinants-q-013', kind: 'adjDet', n: 3, d: 5, texts: ['3 × 3', 'det A = 5', 'det(adj A)'] },
  { id: 'matrices-determinants-q-014', kind: 'skewSum', letters: ['p', 'q', 'r', 's', 't'], texts: ['skew-symmetric', 'p + q + r + s + t'] },
  { id: 'matrices-determinants-q-015', kind: 'detExpr', dA: 2, dB: -3, texts: ['3 × 3', 'det A = 2', 'det B = −3', 'det(2AᵀB⁻¹)'] },
  { id: 'matrices-determinants-q-016', kind: 'cramerDet', rows: [[1, 1, 1], [1, -1, 2], [2, 1, -1]], rhs: [6, 5, 1], col: 2, texts: ['x + y + z = 6', 'x − y + 2z = 5', '2x + y − z = 1', 'What is Dz?'] },
  { id: 'matrices-determinants-q-017', kind: 'infinite', eqs: (k) => [[k, 2, 5], [3, k - 1, 5]], texts: ['kx + 2y = 5', '3x + (k − 1)y = 5', 'infinitely many'] },
  { id: 'matrices-determinants-q-018', kind: 'onePlusPower', n: 3, texts: ['A² = A', '(I + A)³'] },
  { id: 'matrices-determinants-q-019', kind: 'inverseEntry', at: [0, 2], texts: ['row 1, column 3 of A⁻¹'] },
  { id: 'matrices-determinants-q-020', kind: 'rowOps', d: 6, texts: ['det A = 6', 'R₂, 3R₁ and R₃ − 2R₁', 'det B'] },
  { id: 'matrices-determinants-q-021', kind: 'symPart', texts: ['P is symmetric', 'Q is skew-symmetric', 'What is P?'] }
];
