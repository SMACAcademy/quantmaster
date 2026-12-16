/**
 * Quantity I vs Quantity II (topic quantity-comparison): two short arithmetic
 * problems from different families (percentages, profit, SI/CI, ages, speed,
 * work, mixtures, probability, mensuration, equations, primes), and the five
 * bank answers in their fixed order.
 *
 * Each quantity is a spec from src/utils/quantityComparison.js. The answer is
 * found from the exact values of every pair; verify finds every value again a
 * second way (year by year, by counting pairs, by searching for roots …) and
 * decides from the smallest and largest values only.
 */

import {
  QTY_OPTIONS,
  compareSpecs,
  compareSpecsByCheck,
  listText,
  quantityText,
  quantityUnit,
  quantityValues,
  quantityWork,
  ratText,
  relationReason,
  toNumber
} from '../../utils/quantityComparison.js';

const TABLE_CAPTION = 'Work out both quantities, then compare them';
const QUESTION = 'Compare Quantity I and Quantity II. Which is true?';
const table = (one, two) => ({ caption: TABLE_CAPTION, headers: ['Quantity I', 'Quantity II'], rows: [[quantityText(one), quantityText(two)]] });

/* --------------------------- single-valued families --------------------------- */

const isInt = (x) => Number.isInteger(x);
/** Every divisor-style candidate, shuffled, so aiming does not always pick the same shape. */
const tryEach = (rng, list, make) => {
  for (const item of rng.shuffle(list)) {
    const spec = make(item);
    if (spec) return spec;
  }
  return null;
};

/**
 * draw(rng)       a random problem of the family, with a clean value
 * aim(rng, v)     a problem of the family whose value is exactly v (an integer), or null
 */
const FAMILIES = {
  percentOf: {
    draw: (rng) => ({ kind: 'percentOf', p: rng.pick([5, 10, 12, 15, 20, 25, 30, 35, 40, 45, 60, 75]), of: 20 * rng.int(5, 60) }),
    aim: (rng, v) =>
      tryEach(rng, [5, 8, 10, 12, 15, 16, 20, 24, 25, 30, 35, 40, 45, 60, 64, 75], (p) => {
        const of = (100 * v) / p;
        return isInt(of) && of >= 40 && of <= 5000 && of !== v ? { kind: 'percentOf', p, of } : null;
      })
  },
  fractionOf: {
    draw: (rng) => {
      const [n, d] = rng.pick([[1, 4], [3, 4], [2, 5], [3, 5], [3, 8], [5, 8], [2, 3], [5, 6], [4, 7], [5, 9]]);
      return { kind: 'fractionOf', n, d, of: d * rng.int(10, 120) };
    },
    aim: (rng, v) =>
      tryEach(rng, [[1, 4], [3, 4], [2, 5], [3, 5], [3, 8], [5, 8], [2, 3], [5, 6], [4, 7], [5, 9]], ([n, d]) => {
        const of = (v * d) / n;
        return isInt(of) && of <= 5000 ? { kind: 'fractionOf', n, d, of } : null;
      })
  },
  si: {
    draw: (rng) => ({ kind: 'si', P: 1000 * rng.int(2, 20), r: rng.pick([4, 5, 6, 8, 10, 12, 15]), t: rng.int(2, 5) }),
    aim: (rng, v) =>
      tryEach(rng, [4, 5, 6, 8, 10, 12, 15].flatMap((r) => [2, 3, 4, 5].map((t) => [r, t])), ([r, t]) => {
        const P = (100 * v) / (r * t);
        return isInt(P / 100) && P >= 1000 && P <= 60000 ? { kind: 'si', P, r, t } : null;
      })
  },
  ci: {
    draw: (rng) => {
      const r = rng.pick([5, 10, 20]);
      const t = r === 5 ? 2 : rng.int(2, 3);
      return { kind: 'ci', P: (r === 5 ? 400 : 1000) * rng.int(2, 20), r, t };
    },
    aim: () => null
  },
  profitPct: {
    draw: (rng) => {
      const cp = 40 * rng.int(3, 40);
      const p = rng.pick([5, 10, 12.5, 15, 20, 25, 30, 40, 50]);
      return { kind: 'profitPct', cp, sp: (cp * (100 + p)) / 100 };
    },
    aim: (rng, v) => {
      if (v <= 0 || v > 100) return null;
      return tryEach(rng, [40, 80, 120, 200, 240, 300, 400, 500, 600, 800, 1000, 1200], (cp) => {
        const sp = (cp * (100 + v)) / 100;
        return isInt(sp) ? { kind: 'profitPct', cp, sp } : null;
      });
    }
  },
  discountSp: {
    draw: (rng) => {
      const mp = 100 * rng.int(5, 60);
      const discounts = rng.chance(0.5) ? [rng.pick([10, 15, 20, 25, 30, 40])] : [rng.pick([10, 20, 25, 30]), rng.pick([5, 10, 20])];
      return { kind: 'discountSp', mp, discounts };
    },
    aim: (rng, v) =>
      tryEach(rng, [10, 15, 20, 25, 30, 40, 50], (d) => {
        const mp = (v * 100) / (100 - d);
        return isInt(mp / 10) && mp <= 50000 ? { kind: 'discountSp', mp, discounts: [d] } : null;
      })
  },
  ageNow: {
    draw: (rng) => ageSpec(rng, rng.int(2, 9)),
    aim: (rng, v) => (isInt(v) && v >= 8 && v <= 80 ? ageSpec(rng, null, v) : null)
  },
  avgSpeed: {
    draw: (rng) => rng.pick(SPEED_PAIRS),
    aim: (rng, v) => tryEach(rng, SPEED_PAIRS, (s) => (toNumber(quantityValues(s)[0]) === v ? s : null))
  },
  workTogether: {
    draw: (rng) => rng.pick(WORK_PAIRS),
    aim: (rng, v) => tryEach(rng, WORK_PAIRS, (s) => (toNumber(quantityValues(s)[0]) === v ? s : null))
  },
  mixtureWater: {
    draw: (rng) => rng.pick(MIXTURES),
    aim: (rng, v) => tryEach(rng, MIXTURES, (s) => (toNumber(quantityValues(s)[0]) === v ? s : null))
  },
  circleArea: {
    draw: (rng) => ({ kind: 'circleArea', r: 7 * rng.int(1, 5) }),
    aim: (rng, v) => {
      const r = Math.round(Math.sqrt((7 * v) / 22));
      return r > 0 && (22 * r * r) / 7 === v ? { kind: 'circleArea', r } : null;
    }
  },
  probBoth: {
    draw: (rng) => ({ kind: 'probBoth', a: rng.int(2, 7), b: rng.int(2, 7), colours: rng.pick(COLOURS) }),
    aim: () => null
  },
  probSame: {
    draw: (rng) => ({ kind: 'probSame', a: rng.int(2, 7), b: rng.int(2, 7), colours: rng.pick(COLOURS) }),
    aim: () => null
  },
  rectArea: {
    draw: (rng) => ({ kind: 'rectArea', l: rng.int(8, 40), b: rng.int(5, 30) }),
    aim: (rng, v) =>
      tryEach(rng, Array.from({ length: 36 }, (_, i) => i + 5), (b) => {
        const l = v / b;
        return isInt(l) && l > b && l <= 90 ? { kind: 'rectArea', l, b } : null;
      })
  }
};

const COLOURS = [['red', 'blue'], ['red', 'green'], ['white', 'black'], ['blue', 'yellow']];

/** A's age a·m now, with B at b·m; the ratio after k years printed in lowest terms. */
function ageSpec(rng, m, target = null) {
  const gcd = (x, y) => (y ? gcd(y, x % y) : x);
  const ratios = rng.shuffle([[2, 3], [3, 4], [3, 5], [4, 5], [4, 7], [5, 6], [5, 7], [5, 8], [2, 5], [3, 7]]);
  for (const [a, b] of ratios) {
    const mult = target === null ? m : target / a;
    if (!isInt(mult) || mult < 2) continue;
    for (const k of rng.shuffle([2, 3, 4, 5, 6, 8, 10, 12])) {
      const A = a * mult + k;
      const B = b * mult + k;
      const g = gcd(A, B);
      const [c, e] = [A / g, B / g];
      if (e <= 15 && (c !== a || e !== b)) return { kind: 'ageNow', a, b, k, c, e };
    }
  }
  return null;
}

/** Pairs whose answers are whole numbers, found once by search. */
const SPEED_PAIRS = [];
for (let u = 10; u <= 120; u += 5) {
  for (let v = u + 5; v <= 120; v += 5) if ((2 * u * v) % (u + v) === 0) SPEED_PAIRS.push({ kind: 'avgSpeed', u, v });
}
const WORK_PAIRS = [];
for (let a = 3; a <= 60; a++) {
  for (let b = a + 1; b <= 90; b++) if ((a * b) % (a + b) === 0) WORK_PAIRS.push({ kind: 'workTogether', a, b });
}
const MIXTURES = [];
for (let L = 10; L <= 120; L += 5) {
  for (const p of [50, 60, 70, 75, 80, 90]) {
    for (const q of [40, 50, 60, 70, 75, 80]) {
      if (q < p && (L * p) % q === 0 && (L * p) / q - L <= 60) MIXTURES.push({ kind: 'mixtureWater', L, p, q });
    }
  }
}

const SINGLE = Object.keys(FAMILIES);
const AIMABLE = SINGLE.filter((f) => !['ci', 'probBoth', 'probSame'].includes(f));

/** A stated number with the unit of the quantity it is compared with. */
const stated = (value, like) => {
  const unit = quantityUnit(like);
  return { kind: 'number', value, ...(unit ? { unit } : {}) };
};

/** A gap that is noticeable but not obvious: about 2 to 8% of the value, at least 1. */
function gap(rng, value) {
  const base = Math.max(1, Math.round(Math.abs(value) * rng.pick([0.02, 0.04, 0.05, 0.08])));
  return base;
}

/** Fractions a probability is compared with, in increasing order. */
const SIMPLE_FRACTIONS = [[1, 10], [1, 8], [1, 6], [1, 5], [1, 4], [1, 3], [2, 5], [1, 2], [3, 5], [2, 3], [3, 4], [4, 5]];

/* --------------------------- many-valued quantities --------------------------- */

function drawMany(rng, v) {
  const pick = rng.pick(['roots', 'roots', 'square', 'primes']);
  if (pick === 'roots') {
    const r1 = rng.int(-6, 18);
    const r2 = r1 + rng.int(1, 6);
    if (rng.chance(0.25)) {
      // 2v² with one half root: roots r1 and h/2 (h odd).
      const h = 2 * r1 + rng.pick([1, 3, 5, 7]);
      return { kind: 'quadRoots', a: 2, b: -(2 * r1 + h), c: r1 * h, v };
    }
    return { kind: 'quadRoots', a: 1, b: -(r1 + r2), c: r1 * r2, v };
  }
  if (pick === 'square') return { kind: 'squareRoots', n: rng.int(2, 30) ** 2, v };
  const lo = rng.int(5, 80);
  return { kind: 'primesBetween', lo, hi: lo + rng.int(6, 14), v };
}

/** A single value placed against the set {lo … hi} to give the target answer (from Quantity I's side). */
function placeAgainst(rng, values, target) {
  const lo = values[0];
  const hi = values.at(-1);
  if (target === QTY_OPTIONS[0]) return lo - rng.int(1, 4);
  if (target === QTY_OPTIONS[1]) return hi + rng.int(1, 4);
  if (target === QTY_OPTIONS[2]) return lo;
  if (target === QTY_OPTIONS[3]) return hi;
  // Cannot be established: strictly between the extremes, or equal to a middle value.
  const inside = [];
  for (let x = Math.ceil(lo); x <= Math.floor(hi); x++) if (x > lo && x < hi) inside.push(x);
  return inside.length ? rng.pick(inside) : null;
}

/** A single-valued quantity with exactly this value: a problem when one fits, else the plain number. */
function singleFor(rng, value, like, preferProblem) {
  if (preferProblem && isInt(value) && value > 0) {
    for (const family of rng.shuffle(AIMABLE)) {
      const spec = FAMILIES[family].aim(rng, value);
      if (spec) return spec;
    }
  }
  return { kind: 'number', value, ...(quantityUnit(like) ? { unit: quantityUnit(like) } : {}) };
}

/* ------------------------------- explanations ------------------------------- */

function explain(one, two) {
  const ones = quantityValues(one);
  const twos = quantityValues(two);
  const answer = compareSpecs(one, two);
  const many = ones.length > 1 || twos.length > 1;
  const steps = [`Quantity I: ${quantityWork(one)}`, `Quantity II: ${quantityWork(two)}`];
  if (many) {
    steps.push(`Compare every value: Quantity I is ${listText(ones)}; Quantity II is ${listText(twos)}.`);
  } else {
    steps.push(`Compare ${ratText(ones[0])} with ${ratText(twos[0])}.`);
  }
  steps.push(`${relationReason(ones, twos)[0].toUpperCase()}${relationReason(ones, twos).slice(1)}: ${answer}.`);
  return {
    answer,
    steps,
    explanation: `Quantity I = ${listText(ones)} and Quantity II = ${listText(twos)}. Since ${relationReason(ones, twos)}, the answer is "${answer}".`
  };
}

const base = {
  topicId: 'quantity-comparison',
  type: 'single_choice',
  optionOrder: QTY_OPTIONS,
  optionCount: 5,
  formatValue: (v) => v,
  tags: ['bank'],
  answer: ({ one, two }) => compareSpecs(one, two),
  distractors: () => QTY_OPTIONS.map((value) => ({ value, why: 'a different relation' })),
  // Every value found again a second way, compared by the extremes only.
  verify: ({ one, two }, value) => compareSpecsByCheck(one, two) === value
};

/** Aim at each reachable answer evenly. */
function aimAt(rng, targets, draw) {
  const target = rng.pick(targets);
  for (let i = 0; i < 40; i++) {
    const p = draw(target);
    if (p && compareSpecs(p.one, p.two) === target) return p;
  }
  return null;
}
const ONE_EACH = [QTY_OPTIONS[0], QTY_OPTIONS[1], QTY_OPTIONS[4]];

export const quantityComparisonTemplates = [
  {
    ...base,
    id: 'qtc-gen-stated',
    version: 1,
    conceptId: 'qtc-just-enough',
    difficulty: 'easy',
    formulaIds: ['qtc-options-f', 'qtc-families-f'],
    estimatedSeconds: 40,
    params(rng) {
      return aimAt(rng, ONE_EACH, (target) => {
        const one = FAMILIES[rng.pick(SINGLE)].draw(rng);
        if (!one) return null;
        const exact = quantityValues(one)[0];
        const v = toNumber(exact);
        let two;
        if (v < 1) {
          // A probability: compare with a simple fraction just below or above it, or with itself.
          const below = SIMPLE_FRACTIONS.filter(([n, d]) => n / d < v - 1e-9).at(-1);
          const above = SIMPLE_FRACTIONS.find(([n, d]) => n / d > v + 1e-9);
          const [n, d] = target === QTY_OPTIONS[0] ? below || [] : target === QTY_OPTIONS[1] ? above || [] : [exact.n, exact.d];
          if (n === undefined) return null;
          two = { kind: 'number', n, d };
        } else {
          const d = gap(rng, v);
          const value = target === QTY_OPTIONS[0] ? v - d : target === QTY_OPTIONS[1] ? v + d : v;
          if (value <= 0) return null;
          // Keep the stated number clean: whole, or at most two decimals like the quantity.
          two = stated(Math.round(value * 100) / 100, one);
        }
        return rng.chance(0.3) ? { one: two, two: one } : { one, two };
      });
    },
    render({ one, two }) {
      const { steps, explanation } = explain(one, two);
      return {
        question: QUESTION,
        table: table(one, two),
        explanation,
        solutionSteps: steps,
        method: 'Work out the problem side; the other side is already a number. Stop as soon as the order is clear.',
        hints: ['Only one side needs working out.', 'Write down the formula for that quantity and put the numbers in.'],
        commonMistakes: ['Choosing "cannot be established" when both quantities have one value each and are different.', 'Using the wrong formula for the quantity (for example the simple mean of two speeds).']
      };
    }
  },
  {
    ...base,
    id: 'qtc-gen-two-problems',
    version: 1,
    conceptId: 'qtc-families',
    difficulty: 'medium',
    formulaIds: ['qtc-options-f', 'qtc-families-f'],
    estimatedSeconds: 60,
    params(rng) {
      return aimAt(rng, ONE_EACH, (target) => {
        const f1 = rng.pick(SINGLE.filter((f) => !f.startsWith('prob')));
        const one = FAMILIES[f1].draw(rng);
        if (!one) return null;
        const v = toNumber(quantityValues(one)[0]);
        if (!isInt(v)) return null;
        const d = gap(rng, v);
        const value = target === QTY_OPTIONS[0] ? v - d : target === QTY_OPTIONS[1] ? v + d : v;
        if (value <= 0) return null;
        for (const f2 of rng.shuffle(AIMABLE.filter((f) => f !== f1))) {
          const two = FAMILIES[f2].aim(rng, value);
          if (two) return rng.chance(0.5) ? { one, two } : { one: two, two: one };
        }
        return null;
      });
    },
    render({ one, two }) {
      const { steps, explanation } = explain(one, two);
      return {
        question: QUESTION,
        table: table(one, two),
        explanation,
        solutionSteps: steps,
        method: 'Work out each quantity with its own formula, only as far as you need to see which is larger.',
        hints: ['Name the formula for each quantity before computing anything.', 'Both have one value, so the answer is >, < or "=".'],
        commonMistakes: ['Answering ≥ or ≤ when each quantity has exactly one value.', 'Mixing up the formula of one family with another (CI with SI, profit on SP instead of CP).']
      };
    }
  },
  {
    ...base,
    id: 'qtc-gen-many-values',
    version: 1,
    conceptId: 'qtc-multi',
    difficulty: 'complex',
    formulaIds: ['qtc-options-f', 'qtc-multi-f'],
    estimatedSeconds: 75,
    params(rng) {
      return aimAt(rng, QTY_OPTIONS, (target) => {
        // The many-valued side is Quantity I or II; aim from Quantity I's side and mirror if it is II.
        const manyFirst = rng.chance(0.6);
        const many = drawMany(rng, manyFirst ? 'x' : 'y');
        let values;
        try {
          values = quantityValues(many).map(toNumber);
        } catch {
          return null;
        }
        if (values.length < 2) return null;
        const mirror = { [QTY_OPTIONS[0]]: QTY_OPTIONS[1], [QTY_OPTIONS[1]]: QTY_OPTIONS[0], [QTY_OPTIONS[2]]: QTY_OPTIONS[3], [QTY_OPTIONS[3]]: QTY_OPTIONS[2], [QTY_OPTIONS[4]]: QTY_OPTIONS[4] };
        const value = placeAgainst(rng, values, manyFirst ? target : mirror[target]);
        if (value === null) return null;
        const single = singleFor(rng, value, many, rng.chance(0.75));
        return manyFirst ? { one: many, two: single } : { one: single, two: many };
      });
    },
    render({ one, two }) {
      const { steps, explanation } = explain(one, two);
      return {
        question: QUESTION,
        table: table(one, two),
        explanation,
        solutionSteps: steps,
        method: 'List every possible value of each quantity. Compare the smallest of one with the largest of the other: a tie at the edge gives ≥ or ≤, a value on both sides gives "cannot be established".',
        hints: ['One quantity has more than one possible value: find all of them.', 'Check where the single value sits: below all of them, above all of them, touching one end, or in between?'],
        commonMistakes: ['Using only one root (or only the positive square root).', 'Answering > or < when one possible value ties with the other quantity.']
      };
    }
  }
];

// For tests: the families, so they can be checked one by one.
export const QTC_FAMILIES = FAMILIES;
