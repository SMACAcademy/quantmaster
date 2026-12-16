/**
 * The hand-written Quantity I vs Quantity II questions, in structured form.
 *
 * Each entry gives the question's id and its two quantities as specs (the
 * shapes are listed at the top of src/utils/quantityComparison.js). The test
 * prints each spec with the same function the generators use, checks that the
 * question's table shows exactly that wording, works out every possible value
 * of each quantity (exactly, and again a second way) and checks the keyed
 * answer against the relation over every pair.
 */

const id = (n) => `quantity-comparison-q-${String(n).padStart(3, '0')}`;
const number = (value, unit) => ({ kind: 'number', value, ...(unit ? { unit } : {}) });
const fraction = (n, d) => ({ kind: 'number', n, d });

export const SETS = [
  // Easy
  { id: id(1), one: { kind: 'percentOf', p: 40, of: 750 }, two: { kind: 'fractionOf', n: 3, d: 8, of: 840 } },
  { id: id(2), one: { kind: 'percentOf', p: 35, of: 640 }, two: { kind: 'percentOf', p: 64, of: 350 } },
  { id: id(3), one: { kind: 'profitPct', cp: 400, sp: 460 }, two: number(12, '%') },
  { id: id(4), one: { kind: 'workTogether', a: 12, b: 24 }, two: number(9, 'days') },
  { id: id(5), one: { kind: 'squareRoots', n: 49 }, two: number(7) },
  { id: id(6), one: { kind: 'circleArea', r: 7 }, two: { kind: 'rectArea', l: 14, b: 11 } },
  { id: id(7), one: { kind: 'avgSpeed', u: 40, v: 60 }, two: number(49, 'km/h') },
  { id: id(8), one: { kind: 'squareRoots', n: 64 }, two: number(-8) },
  // Medium
  { id: id(9), one: { kind: 'ci', P: 10000, r: 10, t: 2 }, two: { kind: 'si', P: 10000, r: 10.5, t: 2 } },
  { id: id(10), one: { kind: 'quadRoots', a: 1, b: -9, c: 20 }, two: { kind: 'linear', a: 2, b: -3, c: 5, v: 'y' } },
  { id: id(11), one: { kind: 'ageNow', a: 3, b: 5, k: 6, c: 2, e: 3 }, two: number(20, 'years') },
  { id: id(12), one: { kind: 'mixtureWater', L: 60, p: 80, q: 75 }, two: { kind: 'mixtureWater', L: 40, p: 90, q: 80 } },
  { id: id(13), one: { kind: 'probBoth', a: 4, b: 6, colours: ['red', 'blue'] }, two: fraction(1, 8) },
  { id: id(14), one: { kind: 'primesBetween', lo: 10, hi: 20 }, two: number(15) },
  { id: id(15), one: { kind: 'discountSp', mp: 2000, discounts: [20, 10] }, two: { kind: 'discountSp', mp: 2000, discounts: [30] } },
  { id: id(16), one: { kind: 'workTogether', a: 10, b: 15 }, two: { kind: 'quadRoots', a: 1, b: -13, c: 42, v: 'y' } },
  // Complex
  { id: id(17), one: { kind: 'ci', P: 12500, r: 8, t: 2 }, two: { kind: 'si', P: 13000, r: 8, t: 2 } },
  { id: id(18), one: { kind: 'quadRoots', a: 1, b: -7, c: 12 }, two: { kind: 'workTogether', a: 6, b: 12 } },
  { id: id(19), one: { kind: 'primesBetween', lo: 20, hi: 30 }, two: { kind: 'avgSpeed', u: 20, v: 30 } },
  { id: id(20), one: { kind: 'ci', P: 8000, r: 5, t: 3 }, two: { kind: 'si', P: 8000, r: 5.25, t: 3 } },
  { id: id(21), one: { kind: 'circleArea', r: 14 }, two: { kind: 'rectArea', l: 25, b: 24 } },
  { id: id(22), one: { kind: 'probSame', a: 5, b: 3, colours: ['red', 'green'] }, two: fraction(1, 2) },
  { id: id(23), one: { kind: 'ageNow', a: 5, b: 7, k: 8, c: 3, e: 4 }, two: { kind: 'squareRoots', n: 1600, v: 'y' } },
  { id: id(24), one: { kind: 'mixtureWater', L: 75, p: 60, q: 50 }, two: { kind: 'quadRoots', a: 1, b: -32, c: 255, v: 'y' } }
];
