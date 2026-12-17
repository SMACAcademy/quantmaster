/**
 * The hand-written quartiles-percentiles questions in structured form (see
 * tests/quartiles-percentiles.test.js). `texts` must appear in order in the
 * printed question; `kind` says what is asked, and the test answers it again
 * from these numbers (or from the question's own figure) without the topic's
 * utilities:
 *   listIqr / listQ1     quartiles of a raw list by the median of halves (`agree`: every method agrees)
 *   rankBelow            percent strictly below one of `total` with `above` higher
 *   boxIqr               IQR read from the figure's box plot
 *   ruleRange            percent between lo and hi by the 68–95–99.7 rule
 *   ruleCount            that percent of `total`
 *   scatterWords         the words for the figure's correlation
 *   shiftIqr             IQR after x → kx + c
 *   outliers             the values beyond the 1.5 × IQR fences; `sets` maps option text to the values it names
 *   rankFromPercentile   rank from the top for percentile p of `total`
 *   boxClaims            which claim about the figure's plots A and B is true
 *   zPick                which subject has the larger z; `picks` maps option text to the subject it names
 *   panelClosest         which scatter panel has r closest to `target`
 *   transformTriple      median, IQR and SD after x → kx + c, written "m, i and s"
 *   missingX             the x giving the stated IQR, searched over every half-unit in the range
 *   between              candidates strictly between two percentiles
 *   leastOutlier         the least whole x above `above` that is an outlier
 *   zOrder               names by z, best to worst
 *   residualDiff         residual of `second` minus residual of `first` from the line
 *   qcTransform          Quantity A (IQR after x → kx + c) against Quantity B
 */

export const questions = [
  { id: 'quartiles-percentiles-q-001', kind: 'listIqr', data: [21, 9, 16, 4, 25, 13, 9, 21], agree: true, texts: ['21, 9, 16, 4, 25, 13, 9, 21', 'interquartile range'] },
  { id: 'quartiles-percentiles-q-002', kind: 'listQ1', data: [23, 12, 29, 18, 31, 15, 34, 20, 18, 25, 29], agree: true, texts: ['23, 12, 29, 18, 31, 15, 34, 20, 18, 25, 29', 'first quartile'] },
  { id: 'quartiles-percentiles-q-003', kind: 'rankBelow', total: 40, above: 9, texts: ['class of 40', 'exactly 9 scored higher', 'below her'] },
  { id: 'quartiles-percentiles-q-004', kind: 'boxIqr', texts: ['box plot', 'interquartile range'] },
  { id: 'quartiles-percentiles-q-005', kind: 'ruleRange', mean: 160, sd: 8, lo: 152, hi: 168, texts: ['mean 160 cm', 'standard deviation 8 cm', 'between 152 cm and 168 cm'] },
  { id: 'quartiles-percentiles-q-006', kind: 'scatterWords', texts: ['scatter plot', 'phone use', 'sleep'] },
  { id: 'quartiles-percentiles-q-007', kind: 'shiftIqr', q1: 14, q3: 26, k: 1, c: 5, texts: ['first quartile 14', 'third quartile 26', '5 is added to every value'] },
  {
    id: 'quartiles-percentiles-q-008',
    kind: 'outliers',
    data: [15, 2, 9, 31, 12, 8, 23, 10, 15, 9, 13],
    agree: true,
    sets: { '31 only': [31], '2, 23 and 31': [2, 23, 31], 'No time is an outlier': [], '2 and 31': [2, 31] },
    texts: ['15, 2, 9, 31, 12, 8, 23, 10, 15, 9, 13', '1.5 × IQR']
  },
  { id: 'quartiles-percentiles-q-009', kind: 'rankFromPercentile', total: 2400, p: 92.5, texts: ['2,400 candidates', 'percentile is 92.5', 'rank from the top'] },
  {
    id: 'quartiles-percentiles-q-010',
    kind: 'boxClaims',
    claims: {
      'Class B has the higher median but the smaller IQR.': (a, b) => b.median > a.median && b.q3 - b.q1 < a.q3 - a.q1,
      'Class A has the higher median.': (a, b) => a.median > b.median,
      'Class B has the larger IQR, since its whiskers are longer.': (a, b) => b.q3 - b.q1 > a.q3 - a.q1,
      'Class A has the larger range.': (a, b) => a.max - a.min > b.max - b.min
    },
    texts: ['box plots', 'two classes']
  },
  {
    id: 'quartiles-percentiles-q-011',
    kind: 'zPick',
    subjects: { Physics: { x: 82, mu: 70, sd: 8 }, Chemistry: { x: 88, mu: 76, sd: 6 } },
    picks: {
      'Chemistry: 2 standard deviations above the mean, against 1.5 in Physics': 'Chemistry',
      'Physics, because 82 ÷ 70 is more than 88 ÷ 76': 'Physics',
      'Equally well: she is 12 marks above the mean in both': 'equal',
      'Physics, because its standard deviation is larger': 'Physics'
    },
    texts: ['82 in Physics', 'mean was 70', 'standard deviation 8', '88 in Chemistry', 'mean was 76', 'standard deviation 6']
  },
  { id: 'quartiles-percentiles-q-012', kind: 'ruleRange', mean: 500, sd: 100, lo: 400, hi: 700, texts: ['mean 500', 'standard deviation 100', 'between 400 and 700'] },
  { id: 'quartiles-percentiles-q-013', kind: 'panelClosest', target: -0.9, texts: ['closest to −0.9'] },
  { id: 'quartiles-percentiles-q-014', kind: 'transformTriple', median: 40, iqr: 12, sd: 5, k: 3, c: -10, texts: ['median 40', 'interquartile range 12', 'standard deviation 5', 'multiplied by 3', '10 is subtracted'] },
  { id: 'quartiles-percentiles-q-015', kind: 'missingX', known: [3, 5, 8, 11, 13, 16, 24], range: [16, 24], iqr: 12, texts: ['3, 5, 8, 11, 13, 16, x, 24', '16 < x < 24', 'interquartile range is 12'] },
  { id: 'quartiles-percentiles-q-016', kind: 'between', total: 1200, pA: 85, pB: 60, texts: ['1,200 candidates', 'percentile is 85', 'Bala\'s is 60'] },
  { id: 'quartiles-percentiles-q-017', kind: 'leastOutlier', data: [12, 15, 18, 20, 22, 25, 27, 30, 33], above: 33, texts: ['12, 15, 18, 20, 22, 25, 27, 30, 33 and x', 'greater than 33', '1.5 × IQR'] },
  {
    id: 'quartiles-percentiles-q-018',
    kind: 'zOrder',
    people: [
      ['Arjun', 78, 66, 8],
      ['Bhavna', 640, 560, 50],
      ['Chitra', 32, 25, 4]
    ],
    texts: ['Arjun scored 78 (exam mean 66, standard deviation 8)', 'Bhavna scored 640 (mean 560, SD 50)', 'Chitra scored 32 (mean 25, SD 4)']
  },
  { id: 'quartiles-percentiles-q-019', kind: 'ruleCount', total: 2000, mean: 1200, sd: 150, lo: 900, hi: 1350, texts: ['2,000 bulbs', 'mean 1,200 hours', 'standard deviation 150 hours', 'between 900 and 1,350 hours'] },
  { id: 'quartiles-percentiles-q-020', kind: 'residualDiff', intercept: 40, slope: 5, first: [6, 62], second: [8, 84], texts: ['score = 40 + 5 × hours', 'studied 6 hours and scored 62', 'studied 8 hours and scored 84'] },
  { id: 'quartiles-percentiles-q-021', kind: 'qcTransform', q1: 12, q3: 30, k: -2, c: 50, quantityB: 36, texts: ['first quartile 12', 'third quartile 30', '50 − 2x'] }
];
