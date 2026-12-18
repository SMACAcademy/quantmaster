/**
 * Matrices and determinants (matrices-determinants).
 *
 * Answers come from utils/matrices.js (cofactor expansion, the adjugate,
 * Cramer's rule, the pattern for powers). Each `verify` takes another route:
 * determinants by fraction row reduction, a product rebuilt column by column
 * as a combination of A's columns, an inverse checked by multiplying back to
 * I, a singular k checked by row reduction at k and at k + 1, a Cramer answer
 * against the solution the system was built from, a power by repeated
 * multiplication, and a determinant rule against actual matrices built with
 * those determinants.
 *
 * Matrices in options use the topic's text notation, [2, −1; 0, 3] (row by
 * row, rows separated by semicolons); matrices in questions are drawn.
 */

import {
  adjugate,
  cramer,
  det,
  detByElimination,
  equalM,
  feq,
  fmul,
  frac,
  identity,
  inverse,
  matText,
  mulM,
  numText,
  parseMat,
  parseNum,
  scaleM,
  transpose,
  withColumn
} from '../../utils/matrices.js';

const TOPIC = 'matrices-determinants';
const N = numText;
/** A number in brackets when negative, for products written out: 3 × (−2). */
const B = (x) => (typeof x === 'number' && x < 0 ? `(${N(x)})` : N(x));
const nonZero = (rng, lo, hi) => {
  let v = 0;
  while (v === 0) v = rng.int(lo, hi);
  return v;
};
const randomMatrix = (rng, n, m, lo, hi) => Array.from({ length: n }, () => Array.from({ length: m }, () => rng.int(lo, hi)));
const figure = (items, caption, ariaSummary) => ({ type: 'matrix', items, caption, ariaSummary });
const spoken = (m) => m.map((row, i) => `row ${i + 1}: ${row.map((x) => (typeof x === 'number' && x < 0 ? `minus ${-x}` : String(x))).join(', ')}`).join('; ');
const SUP = { 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const sup = (n) => String(n).split('').map((d) => ({ 0: '⁰', 1: '¹', ...SUP })[d]).join('');

/** A matrix product rebuilt column by column: column j of AB = Σ b_kj × (column k of A). */
function productByColumns(a, b) {
  const cols = b[0].map((_, j) => a.map((row) => row.reduce((sum, x, k) => sum + x * b[k][j], 0)));
  return a.map((_, i) => cols.map((col) => col[i]));
}

/** A^n by multiplying n times, one factor at a time. */
function powerByRepeats(a, n) {
  let m = identity(a.length);
  for (let i = 0; i < n; i++) m = productByColumns(m, a);
  return m;
}

export const matricesTemplates = [
  {
    id: 'mx-gen-det2',
    version: 1,
    topicId: TOPIC,
    conceptId: 'mx-determinants',
    difficulty: 'easy',
    type: 'numerical_input',
    formulaIds: ['mx-det2-f'],
    estimatedSeconds: 30,
    params(rng) {
      const m = [[nonZero(rng, -9, 9), nonZero(rng, -9, 9)], [nonZero(rng, -9, 9), nonZero(rng, -9, 9)]];
      if (m[0][0] * m[1][1] === m[0][1] * m[1][0]) return null;
      return { m };
    },
    answer: ({ m }) => det(m),
    verify: ({ m }, value) => feq(detByElimination(m), value),
    render({ m }) {
      const [[a, b], [c, d]] = m;
      const D = det(m);
      return {
        question: 'Evaluate the determinant shown.',
        figure: figure([{ rows: m, det: true }], 'A 2 × 2 determinant', `A determinant with ${spoken(m)}.`),
        explanation: `ad − bc = ${B(a)} × ${B(d)} − ${B(b)} × ${B(c)} = ${N(a * d)} − ${B(b * c)} = ${N(D)}.`,
        solutionSteps: [`ad = ${B(a)} × ${B(d)} = ${N(a * d)}.`, `bc = ${B(b)} × ${B(c)} = ${N(b * c)}.`, `ad − bc = ${N(D)}.`],
        method: 'Main diagonal product minus the other diagonal product.',
        hints: ['|a b; c d| = ad − bc.', `ad = ${N(a * d)}; now find bc and subtract it.`],
        commonMistakes: ['Subtracting the wrong way round (bc − ad).', 'Adding the two products, or losing a minus sign when multiplying negatives.']
      };
    }
  },
  {
    id: 'mx-gen-det3',
    version: 1,
    topicId: TOPIC,
    conceptId: 'mx-determinants',
    difficulty: 'medium',
    type: 'numerical_input',
    formulaIds: ['mx-det3-f'],
    estimatedSeconds: 75,
    params(rng) {
      const m = randomMatrix(rng, 3, 3, -3, 6);
      // A zero or two keeps it a fair exam calculation.
      const zeros = m.flat().filter((x) => x === 0).length;
      if (zeros < 1 || zeros > 3 || m[0].every((x) => x === 0)) return null;
      const D = det(m);
      if (D === 0 || Math.abs(D) > 150) return null;
      return { m };
    },
    answer: ({ m }) => det(m),
    verify: ({ m }, value) => feq(detByElimination(m), value),
    render({ m }) {
      const [[a, b, c], [d, e, f], [g, h, i]] = m;
      const m1 = e * i - f * h;
      const m2 = d * i - f * g;
      const m3 = d * h - e * g;
      const D = det(m);
      return {
        question: 'Evaluate the determinant shown.',
        figure: figure([{ rows: m, det: true }], 'A 3 × 3 determinant', `A determinant with ${spoken(m)}.`),
        explanation: `Expand along the first row with the signs + − +: ${B(a)} × (${B(e)} × ${B(i)} − ${B(f)} × ${B(h)}) − ${B(b)} × (${B(d)} × ${B(i)} − ${B(f)} × ${B(g)}) + ${B(c)} × (${B(d)} × ${B(h)} − ${B(e)} × ${B(g)}) = ${B(a)} × ${B(m1)} − ${B(b)} × ${B(m2)} + ${B(c)} × ${B(m3)} = ${N(D)}.`,
        solutionSteps: [`Minors along row 1: ${N(m1)}, ${N(m2)}, ${N(m3)}.`, `${B(a)} × ${B(m1)} − ${B(b)} × ${B(m2)} + ${B(c)} × ${B(m3)}.`, `= ${N(a * m1)} ${b * m2 > 0 ? '−' : '+'} ${N(Math.abs(b * m2))} ${c * m3 < 0 ? '−' : '+'} ${N(Math.abs(c * m3))} = ${N(D)}.`],
        method: 'Expand along a row with the chequerboard signs + − +.',
        hints: ['Strike out each first-row entry\'s row and column; the 2 × 2 determinant left is its minor.', 'The signs along the first row are + − +.'],
        commonMistakes: ['Forgetting the minus sign on the middle term.', 'Multiplying only the main diagonal.']
      };
    }
  },
  {
    id: 'mx-gen-product',
    version: 1,
    topicId: TOPIC,
    conceptId: 'mx-operations',
    difficulty: 'easy',
    type: 'single_choice',
    formulaIds: ['mx-product-f'],
    estimatedSeconds: 55,
    params(rng) {
      const a = randomMatrix(rng, 2, 2, -3, 5);
      const b = randomMatrix(rng, 2, 2, -3, 5);
      if ([...a.flat(), ...b.flat()].filter((x) => x === 0).length > 2) return null;
      return { a, b };
    },
    answer: ({ a, b }) => matText(mulM(a, b)),
    distractors: ({ a, b }) => [
      { value: matText(mulM(b, a)), why: 'BA, the product in the other order' },
      { value: matText(a.map((row, i) => row.map((x, j) => x * b[i][j]))), why: 'matching entries multiplied' },
      { value: matText(mulM(a, transpose(b))), why: 'rows of A times rows of B' },
      { value: matText(mulM(transpose(a), b)), why: 'columns of A times columns of B' }
    ],
    verify: ({ a, b }, value) => equalM(parseMat(value), productByColumns(a, b)),
    render({ a, b }) {
      const p = mulM(a, b);
      const entry = (i, j) => `${B(a[i][0])} × ${B(b[0][j])} + ${B(a[i][1])} × ${B(b[1][j])} = ${N(p[i][j])}`;
      return {
        question: 'For the matrices A and B shown, what is the product AB?',
        figure: figure([{ label: 'A', rows: a }, { label: 'B', rows: b }], 'Two 2 × 2 matrices', `A has ${spoken(a)}. B has ${spoken(b)}.`),
        explanation: `Each entry of AB is a row of A times a column of B. Row 1: ${entry(0, 0)} and ${entry(0, 1)}. Row 2: ${entry(1, 0)} and ${entry(1, 1)}. So AB = ${matText(p)}. BA = ${matText(mulM(b, a))} is the other order.`,
        solutionSteps: [`Row 1 of A with the columns of B: ${N(p[0][0])}, ${N(p[0][1])}.`, `Row 2 of A with the columns of B: ${N(p[1][0])}, ${N(p[1][1])}.`, `AB = ${matText(p)}.`],
        method: 'Row of the first times column of the second, multiplied in pairs and added.',
        hints: ['The entry in row i, column j of AB uses row i of A and column j of B.', `Top-left: ${B(a[0][0])} × ${B(b[0][0])} + ${B(a[0][1])} × ${B(b[1][0])}.`],
        commonMistakes: ['Multiplying matching entries, or rows by rows.', 'Working out BA: matrix products depend on the order.']
      };
    }
  },
  {
    id: 'mx-gen-inverse',
    version: 1,
    topicId: TOPIC,
    conceptId: 'mx-inverse',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['mx-inverse2-f', 'mx-det2-f'],
    estimatedSeconds: 60,
    params(rng) {
      // ad − bc = ±1 keeps the inverse whole.
      const s = rng.pick([1, -1]);
      const a = nonZero(rng, -5, 7);
      const b = nonZero(rng, -6, 6);
      const c = nonZero(rng, -6, 6);
      if ((s + b * c) % a !== 0) return null;
      const d = (s + b * c) / a;
      if (d === 0 || Math.abs(d) > 12) return null;
      const m = [[a, b], [c, d]];
      if (equalM(inverse(m), transpose(m))) return null;
      return { m };
    },
    answer: ({ m }) => matText(inverse(m)),
    distractors: ({ m }) => {
      const [[a, b], [c, d]] = m;
      const D = det(m);
      return [
        { value: matText(scaleM(frac(1, D), [[a, -b], [-c, d]])), why: 'negated the off-diagonal entries but did not swap the diagonal' },
        { value: matText(scaleM(frac(1, D), [[d, b], [c, a]])), why: 'swapped the diagonal but kept the signs' },
        { value: matText(transpose(m)), why: 'the transpose' },
        { value: matText([[d, -b], [-c, a]]), why: 'the adjoint, not divided by the determinant' }
      ];
    },
    verify: ({ m }, value) => {
      const x = parseMat(value);
      return equalM(mulM(m, x), identity(2)) && equalM(mulM(x, m), identity(2));
    },
    render({ m }) {
      const [[a, b], [c, d]] = m;
      const D = det(m);
      const inv = inverse(m);
      return {
        question: 'What is the inverse of the matrix A shown?',
        figure: figure([{ label: 'A', rows: m }], 'A 2 × 2 matrix', `A has ${spoken(m)}.`),
        explanation: `det A = ${B(a)} × ${B(d)} − ${B(b)} × ${B(c)} = ${N(D)}. Swap the diagonal entries and change the signs of the other two: adj A = ${matText([[d, -b], [-c, a]])}. Divide by det A = ${N(D)}: A⁻¹ = ${matText(inv)}. Check: A × A⁻¹ = I.${D === -1 ? ' Dividing by −1 changes every sign, so the adjoint alone is not the inverse here.' : ''}`,
        solutionSteps: [`det A = ${N(D)}.`, `adj A = ${matText([[d, -b], [-c, a]])}.`, `A⁻¹ = adj A ÷ ${N(D)} = ${matText(inv)}.`],
        method: 'Swap the diagonal, negate the other two, divide by ad − bc.',
        hints: ['Find det A = ad − bc first.', 'For [a, b; c, d] the inverse is [d, −b; −c, a] ÷ (ad − bc).'],
        commonMistakes: ['Negating without swapping the diagonal, or swapping without negating.', 'Forgetting to divide by the determinant, which matters when it is −1.']
      };
    }
  },
  {
    id: 'mx-gen-singular-k',
    version: 1,
    topicId: TOPIC,
    conceptId: 'mx-equations',
    difficulty: 'medium',
    type: 'numerical_input',
    formulaIds: ['mx-singular-f', 'mx-det3-f'],
    estimatedSeconds: 80,
    params(rng) {
      const m = randomMatrix(rng, 3, 3, -3, 6);
      const r = rng.int(0, 2);
      const c = rng.int(0, 2);
      // det is linear in the k entry: det = k × C_rc + (det with that entry 0).
      const zeroed = m.map((row, i) => row.map((x, j) => (i === r && j === c ? 0 : x)));
      const withOne = m.map((row, i) => row.map((x, j) => (i === r && j === c ? 1 : x)));
      const rest = det(zeroed);
      const slope = det(withOne) - rest;
      if (slope === 0 || rest % slope !== 0) return null;
      const k = -rest / slope;
      if (k === 0 || Math.abs(k) > 12) return null;
      return { m: zeroed, r, c, k };
    },
    answer: ({ k }) => k,
    verify: ({ m, r, c }, value) => {
      const at = (v) => m.map((row, i) => row.map((x, j) => (i === r && j === c ? v : x)));
      return feq(detByElimination(at(value)), 0) && !feq(detByElimination(at(value + 1)), 0);
    },
    render({ m, r, c, k }) {
      const shown = m.map((row, i) => row.map((x, j) => (i === r && j === c ? 'k' : x)));
      const withOne = m.map((row, i) => row.map((x, j) => (i === r && j === c ? 1 : x)));
      const rest = det(m);
      const slope = det(withOne) - rest;
      const sign = (r + c) % 2 ? '−' : '+';
      return {
        question: 'For what value of k is the matrix shown singular?',
        figure: figure([{ rows: shown }], 'A 3 × 3 matrix with one unknown entry', `A matrix with ${spoken(shown)}.`),
        explanation: `A singular matrix has determinant 0. k sits in row ${r + 1}, column ${c + 1}, so the determinant is k times its cofactor (sign ${sign}) plus the rest: det = ${N(slope)}k ${rest < 0 ? '−' : '+'} ${N(Math.abs(rest))}. Setting ${N(slope)}k ${rest < 0 ? '−' : '+'} ${N(Math.abs(rest))} = 0 gives k = ${N(k)}.`,
        solutionSteps: [`The cofactor of k is ${N(slope)}.`, `With k = 0 the determinant is ${N(rest)}.`, `det = ${N(slope)}k ${rest < 0 ? '−' : '+'} ${N(Math.abs(rest))} = 0, so k = ${N(k)}.`],
        method: 'Write the determinant in terms of k, set it to 0, solve.',
        hints: ['Singular means the determinant is 0.', 'Expand along the row or column that contains k: the determinant is a linear expression in k.'],
        commonMistakes: ['Forgetting the sign (−1)^(i+j) of the cofactor of k.', 'Setting an entry to zero instead of the determinant.']
      };
    }
  },
  {
    id: 'mx-gen-cramer',
    version: 1,
    topicId: TOPIC,
    conceptId: 'mx-equations',
    difficulty: 'complex',
    type: 'numerical_input',
    formulaIds: ['mx-cramer-f', 'mx-det3-f'],
    estimatedSeconds: 110,
    params(rng) {
      const m = randomMatrix(rng, 3, 3, -3, 4);
      if (m.some((row) => row.filter((x) => x === 0).length > 1)) return null;
      const D = det(m);
      if (D === 0 || Math.abs(D) > 40) return null;
      const solution = [rng.int(-4, 5), rng.int(-4, 5), rng.int(-4, 5)];
      const v = m.map((row) => row.reduce((s, x, j) => s + x * solution[j], 0));
      const which = rng.int(0, 2);
      // A zero answer would make Cramer's rule look like a trick.
      if (solution[which] === 0) return null;
      return { m, v, solution, which, ask: rng.pick(['value', 'det']) };
    },
    answer: ({ m, v, which, ask }) => {
      const { D, Ds } = cramer(m, v);
      return ask === 'det' ? Ds[which] : Ds[which] / D;
    },
    verify: ({ m, v, solution, which, ask }, value) => {
      // The system was built from `solution`: it must fit every equation, and D ≠ 0 makes it the only one.
      const fits = m.every((row, i) => row.reduce((s, x, j) => s + x * solution[j], 0) === v[i]);
      const D = detByElimination(m);
      if (!fits || feq(D, 0)) return false;
      return ask === 'det' ? feq(fmul(D, solution[which]), value) : value === solution[which];
    },
    render({ m, v, which, ask }) {
      const names = ['x', 'y', 'z'];
      const term = (x, name, first) => (x === 0 ? '' : `${first ? (x < 0 ? '−' : '') : x < 0 ? ' − ' : ' + '}${Math.abs(x) === 1 ? '' : Math.abs(x)}${name}`);
      const equation = (row, i) => {
        let text = '';
        row.forEach((x, j) => {
          text += term(x, names[j], text === '');
        });
        return `${text} = ${N(v[i])}`;
      };
      const eqs = m.map(equation);
      const { D, Ds } = cramer(m, v);
      const name = names[which];
      const Dname = `D${name}`;
      const replaced = withColumn(m, which, v);
      const question =
        ask === 'det'
          ? `The system ${eqs[0]}, ${eqs[1]} and ${eqs[2]} is solved by Cramer's rule. ${Dname} is the determinant of the coefficients with the ${name}-column replaced by the constants. What is ${Dname}?`
          : `Solve the system ${eqs[0]}, ${eqs[1]} and ${eqs[2]} (Cramer's rule is one way). What is the value of ${name}?`;
      return {
        question,
        explanation: `D = det ${matText(m)} = ${N(D)}. ${Dname} replaces the ${name}-column with the constants (${v.map(N).join(', ')}): ${Dname} = det ${matText(replaced)} = ${N(Ds[which])}. So ${name} = ${Dname} ÷ D = ${N(Ds[which])} ÷ ${B(D)} = ${N(Ds[which] / D)}.${ask === 'det' ? ` The question asks for ${Dname} itself: ${N(Ds[which])}.` : ''}`,
        solutionSteps: [`D = ${N(D)}.`, `${Dname} = ${N(Ds[which])}.`, `${name} = ${Dname} ÷ D = ${N(Ds[which] / D)}.`],
        method: 'D from the coefficients; replace one column with the constants for each variable.',
        hints: [`Write the coefficient matrix; its determinant is D = ${N(D)}.`, `${Dname} has the constants in the ${['first', 'second', 'third'][which]} column.`],
        commonMistakes: ['Putting the constants in the wrong column.', ask === 'det' ? `Giving ${name} = ${Dname} ÷ D instead of ${Dname}.` : 'Dividing D by the variable\'s determinant instead of the other way round.']
      };
    }
  },
  {
    id: 'mx-gen-power',
    version: 1,
    topicId: TOPIC,
    conceptId: 'mx-powers',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['mx-power-f', 'mx-product-f'],
    estimatedSeconds: 60,
    params(rng) {
      const kind = rng.pick(['upper', 'lower', 'jordan']);
      if (kind === 'jordan') {
        const k = rng.pick([2, 3, -1, -2]);
        const n = rng.int(3, Math.abs(k) === 3 ? 4 : 5);
        return { kind, m: [[k, 1], [0, k]], k, n };
      }
      const a = nonZero(rng, -5, 6);
      const n = rng.pick([5, 6, 8, 10, 12, 15, 20, 25, 50]);
      if (Math.abs(a) === 1) return null;
      return { kind, m: kind === 'upper' ? [[1, a], [0, 1]] : [[1, 0], [a, 1]], a, n };
    },
    answer: ({ kind, a, k, n }) => {
      if (kind === 'jordan') return matText([[k ** n, n * k ** (n - 1)], [0, k ** n]]);
      return matText(kind === 'upper' ? [[1, n * a], [0, 1]] : [[1, 0], [n * a, 1]]);
    },
    distractors: ({ kind, m, a, k, n }) => {
      if (kind === 'jordan') {
        return [
          { value: matText([[k ** n, 1], [0, k ** n]]), why: 'raised each entry to the power' },
          { value: matText([[k ** n, n * k ** n], [0, k ** n]]), why: 'n kⁿ in the corner' },
          { value: matText([[k ** n, (n - 1) * k ** (n - 1)], [0, k ** n]]), why: 'one factor short in the corner' },
          { value: matText(scaleM(n, m)), why: 'nA' }
        ];
      }
      const place = (x) => (kind === 'upper' ? [[1, x], [0, 1]] : [[1, 0], [x, 1]]);
      return [
        Math.abs(a) ** n < 1e5 ? { value: matText(place(a ** n)), why: 'raised each entry to the power' } : { value: matText(place(-n * a)), why: 'the wrong sign in the corner' },
        { value: matText(scaleM(n, m)), why: 'nA' },
        { value: matText(place((n - 1) * a)), why: 'one step short' },
        { value: matText(place((n + 1) * a)), why: 'one step too many' }
      ];
    },
    verify: ({ m, n }, value) => equalM(parseMat(value), powerByRepeats(m, n)),
    render({ kind, m, a, k, n }) {
      const sq = mulM(m, m);
      const cube = mulM(sq, m);
      const result = parseMat(this.answer({ kind, a, k, n }));
      return {
        question: `For the matrix A shown, what is A${sup(n)}?`,
        figure: figure([{ label: 'A', rows: m }], 'A 2 × 2 matrix', `A has ${spoken(m)}.`),
        explanation:
          kind === 'jordan'
            ? `A² = ${matText(sq)} and A³ = ${matText(cube)}. The diagonal entries are powers of ${N(k)}, and the corner is n × ${B(k)}ⁿ⁻¹: A${sup(n)} = ${matText(result)}. Raising each entry to the power gets the corner wrong, because the 1 is added in at every step.`
            : `A² = ${matText(sq)} and A³ = ${matText(cube)}: each multiplication adds ${N(a)} to the corner entry, so Aⁿ has n × ${B(a)} there and A${sup(n)} = ${matText(result)}. Raising the entry to the power (${B(a)}${sup(n)}) works only for diagonal matrices.`,
        solutionSteps: [`A² = ${matText(sq)}.`, `A³ = ${matText(cube)}.`, `Pattern: A${sup(n)} = ${matText(result)}.`],
        method: 'Square once or twice, spot the pattern, jump to the power.',
        hints: ['Work out A² and A³.', 'Watch how the corner entry grows with each extra factor of A.'],
        commonMistakes: ['Raising every entry to the power.', 'Multiplying A by n, or counting one step too few.']
      };
    }
  },
  {
    id: 'mx-gen-det-props',
    version: 1,
    topicId: TOPIC,
    conceptId: 'mx-determinants',
    difficulty: 'complex',
    type: 'single_choice',
    formulaIds: ['mx-props-f', 'mx-adj-f'],
    estimatedSeconds: 70,
    params(rng) {
      const n = rng.pick([2, 3]);
      const dA = nonZero(rng, -5, 6);
      const dB = nonZero(rng, -4, 5);
      if (Math.abs(dA) === 1 || Math.abs(dB) === 1) return null;
      const s = rng.pick([2, 3, -2]);
      const kind = rng.pick(['kAT', 'kAB', 'adj', 'kAinv', 'ABinv']);
      // Triangular matrices with those determinants, for the check.
      const tri = (d) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? (i === 0 ? d : 1) : j > i ? rng.int(-3, 3) : 0)));
      return { n, dA, dB, s, kind, A: tri(dA), B: tri(dB) };
    },
    answer: ({ n, dA, dB, s, kind }) => {
      const sn = s ** n;
      const value = {
        kAT: frac(sn * dA),
        kAB: frac(sn * dA * dB),
        adj: frac(dA ** (n - 1)),
        kAinv: frac(sn, dA),
        ABinv: frac(dA, dB)
      }[kind];
      return N(value);
    },
    distractors: ({ n, dA, dB, s, kind }) => {
      const list = {
        kAT: [[s * dA, `${N(s)} only once`], [-(s ** n) * dA, 'a sign change for the transpose'], [s ** (n - 1) * dA, `${N(s)} to the power ${n - 1}`], [frac(s ** n, dA), 'divided by det A']],
        kAB: [[s * dA * dB, `${N(s)} only once`], [s ** n * (dA + dB), 'added the determinants'], [-(s ** n) * dA * dB, 'a sign slip'], [frac(s ** n * dA, dB), 'divided by det B']],
        adj: [[dA, 'the same as det A'], [dA ** n, `(det A)${sup(n)}`], [frac(1, dA), 'det(A⁻¹)'], [dA ** (n - 1) * -1, 'a sign slip']],
        kAinv: [[frac(s, dA), `${N(s)} only once`], [s ** n * dA, 'det A instead of 1 ÷ det A'], [frac(1, s ** n * dA), 'took the reciprocal of everything'], [frac(-(s ** n), dA), 'a sign slip']],
        ABinv: [[dA * dB, 'det B instead of 1 ÷ det B'], [frac(dB, dA), 'upside down'], [frac(-dA, dB), 'a sign slip'], [dA - dB, 'subtracted the determinants']]
      }[kind];
      return list.map(([v, why]) => ({ value: N(typeof v === 'number' ? frac(v) : v), why }));
    },
    verify: ({ s, kind, A, B }, value) => {
      const expr = {
        kAT: () => scaleM(s, transpose(A)),
        kAB: () => mulM(scaleM(s, A), B),
        adj: () => adjugate(A),
        kAinv: () => scaleM(s, inverse(A)),
        ABinv: () => mulM(A, inverse(B))
      }[kind]();
      return feq(detByElimination(expr), parseNum(value));
    },
    render({ n, dA, dB, s, kind }) {
      const sn = s ** n;
      const ask = { kAT: `det(${N(s)}Aᵀ)`, kAB: `det(${N(s)}AB)`, adj: 'det(adj A)', kAinv: `det(${N(s)}A⁻¹)`, ABinv: 'det(AB⁻¹)' }[kind];
      const answer = this.answer({ n, dA, dB, s, kind });
      const usesB = kind === 'kAB' || kind === 'ABinv';
      const scalar = `A scalar ${N(s)} multiplies all ${n} rows, so it contributes ${B(s)}${sup(n)} = ${N(sn)}.`;
      const why = {
        kAT: `${scalar} det(Aᵀ) = det A = ${N(dA)}. So ${ask} = ${N(sn)} × ${B(dA)} = ${answer}.`,
        kAB: `${scalar} det(AB) = det A × det B = ${B(dA)} × ${B(dB)}. So ${ask} = ${N(sn)} × ${B(dA)} × ${B(dB)} = ${answer}.`,
        adj: `A × adj A = (det A) I; taking determinants, det A × det(adj A) = (det A)${sup(n)}, so det(adj A) = ${n === 2 ? 'det A' : `(det A)${sup(n - 1)} = ${B(dA)}${sup(n - 1)}`} = ${answer}.`,
        kAinv: `${scalar} det(A⁻¹) = 1 ÷ det A = 1 ÷ ${B(dA)}. So ${ask} = ${N(sn)} ÷ ${B(dA)} = ${answer}.`,
        ABinv: `det(AB⁻¹) = det A × det(B⁻¹) = ${B(dA)} ÷ ${B(dB)} = ${answer}.`
      }[kind];
      return {
        question: `A${usesB ? ' and B are' : ' is'} ${n} × ${n} ${usesB ? 'matrices' : 'matrix'} with det A = ${N(dA)}${usesB ? ` and det B = ${N(dB)}` : ''}. What is ${ask}?`,
        explanation: why,
        solutionSteps: why.split(/(?<=\.) /),
        method: 'det(kA) = kⁿ det A, det(AB) = det A det B, det(Aᵀ) = det A, det(A⁻¹) = 1 ÷ det A, det(adj A) = (det A)ⁿ⁻¹.',
        hints: ['Split the determinant into one factor for each part of the expression.', `A scalar in front of a ${n} × ${n} matrix comes out to the power ${n}.`],
        commonMistakes: ['Taking a scalar out only once instead of n times.', 'Using det B where the expression has B⁻¹, or det A for adj A.']
      };
    }
  }
];
