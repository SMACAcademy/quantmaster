/**
 * Quantity I vs Quantity II (bank prelims and mains): each quantity is a short
 * arithmetic problem, written as a structured spec, and has one or more
 * possible values. This module turns a spec into
 *   - its wording (`quantityText`), used by the questions and the generators;
 *   - its exact values (`quantityValues`), as fractions, so "equal" means equal;
 *   - the same values found a second way (`quantityCheck`): year by year,
 *     by counting pairs, by searching for roots, and so on;
 * and decides the answer from every pair of values (`relation`), or a second
 * way from the smallest and largest values only (`relationFromBounds`).
 *
 * Spec kinds (all numbers are plain JS numbers):
 *   number        { value } or { n, d }, unit?          a stated number
 *   percentOf     { p, of }                             p% of N
 *   fractionOf    { n, d, of }                          n/d of N
 *   si            { P, r, t }                           simple interest
 *   ci            { P, r, t }                           compound interest, yearly
 *   profitPct     { cp, sp }                            profit per cent
 *   discountSp    { mp, discounts: [] }                 selling price after discounts
 *   ageNow        { a, b, k, c, e }                     A:B = a:b now, c:e after k years; A's age
 *   avgSpeed      { u, v }                              out at u, back at v (km/h)
 *   workTogether  { a, b }                              days for A and B together
 *   mixtureWater  { L, p, q }                           water to add to L litres, p% milk → q% milk
 *   probBoth      { a, b, colours: [ca, cb] }           2 drawn, both of the first colour
 *   probSame      { a, b, colours: [ca, cb] }           2 drawn, the same colour
 *   circleArea    { r }                                 π = 22/7
 *   rectArea      { l, b }
 *   quadRoots     { a, b, c, v? }                       roots of a·v² + b·v + c = 0 (rational)
 *   squareRoots   { n, v? }                             v² = n, so ±√n
 *   linear        { a, b, c, v? }                       a·v + b = c
 *   primesBetween { lo, hi, v? }                        primes strictly between lo and hi
 */

/** The five bank answers, in the papers' order (the same text as the bank-type generators). */
export const QTY_OPTIONS = [
  'Quantity I > Quantity II',
  'Quantity I < Quantity II',
  'Quantity I ≥ Quantity II',
  'Quantity I ≤ Quantity II',
  'Quantity I = Quantity II or the relation cannot be established'
];

/* ------------------------------ exact fractions ------------------------------ */

const gcdInt = (a, b) => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
};

/** A reduced fraction n/d with d > 0. Throws on anything that is not exact. */
export function rat(n, d = 1) {
  if (!Number.isInteger(n) || !Number.isInteger(d) || d === 0) throw new Error(`not an exact fraction: ${n}/${d}`);
  if (d < 0) [n, d] = [-n, -d];
  const g = gcdInt(n, d);
  const r = { n: n / g, d: d / g };
  if (!Number.isSafeInteger(r.n) || !Number.isSafeInteger(r.d)) throw new Error('fraction too large');
  return r;
}
/** A decimal such as 10.5, as an exact fraction. */
export function dec(x) {
  if (Number.isInteger(x)) return rat(x);
  const scaled = Math.round(x * 1e6);
  if (Math.abs(scaled / 1e6 - x) > 1e-12) throw new Error(`more than 6 decimals: ${x}`);
  return rat(scaled, 1e6);
}
const lift = (x) => (typeof x === 'number' ? dec(x) : x);
export const add = (a, b) => ((a = lift(a)), (b = lift(b)), rat(a.n * b.d + b.n * a.d, a.d * b.d));
export const sub = (a, b) => ((a = lift(a)), (b = lift(b)), rat(a.n * b.d - b.n * a.d, a.d * b.d));
export const mul = (a, b) => ((a = lift(a)), (b = lift(b)), rat(a.n * b.n, a.d * b.d));
export const div = (a, b) => ((a = lift(a)), (b = lift(b)), rat(a.n * b.d, a.d * b.n));
export const cmp = (a, b) => Math.sign(sub(a, b).n);
export const toNumber = (a) => a.n / a.d;

/* ------------------------------ helpers ------------------------------ */

const INR = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const num = (x) => INR.format(x).replace('-', '−');
const minus = (s) => s.replace(/^-/, '−');

/** A fraction as people write it: 224, 2.25, 2/15, −3/2. */
export function ratText(r) {
  if (r.d === 1) return num(r.n);
  // Terminating with at most two decimals: show as a decimal.
  if ((r.n * 100) % r.d === 0) return num(r.n / r.d);
  return `${r.n < 0 ? '−' : ''}${Math.abs(r.n)}/${r.d}`;
}

/** "3 or 4", "11, 13, 17 or 19". */
export function listText(values) {
  const texts = values.map(ratText);
  return texts.length < 2 ? texts.join('') : `${texts.slice(0, -1).join(', ')} or ${texts.at(-1)}`;
}

const isPrime = (n) => {
  if (n < 2) return false;
  for (let k = 2; k * k <= n; k++) if (n % k === 0) return false;
  return true;
};
const choose2 = (n) => (n * (n - 1)) / 2;
const isqrt = (n) => {
  const r = Math.round(Math.sqrt(n));
  return r * r === n ? r : null;
};

/** "2x² − 7x + 6 = 0" */
export function quadraticText(a, b, c, v = 'x') {
  const lead = a === 1 ? `${v}²` : a === -1 ? `−${v}²` : `${minus(String(a))}${v}²`;
  const mid = b === 0 ? '' : ` ${b < 0 ? '−' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}${v}`;
  const end = c === 0 ? '' : ` ${c < 0 ? '−' : '+'} ${Math.abs(c)}`;
  return `${lead}${mid}${end} = 0`;
}
/** "2y − 3 = 5" */
export function linearText(a, b, c, v = 'x') {
  const lead = a === 1 ? v : a === -1 ? `−${v}` : `${minus(String(a))}${v}`;
  const mid = b === 0 ? '' : ` ${b < 0 ? '−' : '+'} ${Math.abs(b)}`;
  return `${lead}${mid} = ${minus(String(c))}`;
}

const pct = (p) => `${num(p)}%`;
const rupees = (x) => `₹${num(x)}`;
const andList = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

/** How a stated number is written, by unit. */
function withUnit(value, unit) {
  const t = ratText(value);
  if (!unit) return t;
  if (unit === '₹') return `₹${t}`;
  if (unit === '%') return `${t}%`;
  return `${t} ${unit}`;
}

/* ------------------------------ the kinds ------------------------------ */

const KINDS = {
  number: {
    text: (s) => withUnit(s.n !== undefined ? rat(s.n, s.d ?? 1) : dec(s.value), s.unit),
    values: (s) => [s.n !== undefined ? rat(s.n, s.d ?? 1) : dec(s.value)],
    check: (s) => [s.n !== undefined ? s.n / (s.d ?? 1) : s.value]
  },
  percentOf: {
    unit: '',
    text: (s) => `${pct(s.p)} of ${num(s.of)}`,
    values: (s) => [div(mul(s.p, s.of), 100)],
    check: (s) => [(s.of / 100) * s.p]
  },
  fractionOf: {
    text: (s) => `${s.n}/${s.d} of ${num(s.of)}`,
    values: (s) => [mul(rat(s.n, s.d), s.of)],
    check: (s) => [(s.of / s.d) * s.n]
  },
  si: {
    unit: '₹',
    text: (s) => `Simple interest on ${rupees(s.P)} at ${pct(s.r)} a year for ${s.t} years`,
    values: (s) => [div(mul(mul(s.P, s.r), s.t), 100)],
    check: (s) => {
      let interest = 0;
      for (let y = 0; y < s.t; y++) interest += (s.P * s.r) / 100;
      return [interest];
    }
  },
  ci: {
    unit: '₹',
    text: (s) => `Compound interest on ${rupees(s.P)} at ${pct(s.r)} a year for ${s.t} years, compounded yearly`,
    values: (s) => {
      let amount = dec(s.P);
      const factor = div(add(100, s.r), 100);
      for (let y = 0; y < s.t; y++) amount = mul(amount, factor);
      return [sub(amount, s.P)];
    },
    // Year by year: each year's interest is earned on the amount so far.
    check: (s) => {
      let amount = s.P;
      for (let y = 0; y < s.t; y++) amount += (amount * s.r) / 100;
      return [amount - s.P];
    }
  },
  profitPct: {
    unit: '%',
    text: (s) => `The profit per cent on an article bought for ${rupees(s.cp)} and sold for ${rupees(s.sp)}`,
    values: (s) => [div(mul(sub(s.sp, s.cp), 100), s.cp)],
    check: (s) => [(s.sp / s.cp) * 100 - 100]
  },
  discountSp: {
    unit: '₹',
    text: (s) =>
      `The selling price of an article marked at ${rupees(s.mp)} after ${s.discounts.length > 1 ? `successive discounts of ${andList(s.discounts.map(pct))}` : `a discount of ${pct(s.discounts[0])}`}`,
    values: (s) => [s.discounts.reduce((price, d) => mul(price, div(sub(100, d), 100)), dec(s.mp))],
    check: (s) => {
      let price = s.mp;
      for (const d of s.discounts) price -= (price * d) / 100;
      return [price];
    }
  },
  ageNow: {
    unit: 'years',
    text: (s) => `A’s present age in years, if the ages of A and B are in the ratio ${s.a} : ${s.b} now and will be in the ratio ${s.c} : ${s.e} after ${s.k} years`,
    // e(a·x + k) = c(b·x + k), so x = k(c − e) / (a·e − b·c).
    values: (s) => [mul(s.a, div(s.k * (s.c - s.e), s.a * s.e - s.b * s.c))],
    // Try every whole multiplier until the later ratio holds.
    check: (s) => {
      for (let x = 1; x <= 500; x++) if (s.e * (s.a * x + s.k) === s.c * (s.b * x + s.k)) return [s.a * x];
      return [NaN];
    }
  },
  avgSpeed: {
    unit: 'km/h',
    text: (s) => `The average speed in km/h of a car that goes from P to Q at ${num(s.u)} km/h and comes back at ${num(s.v)} km/h`,
    values: (s) => [div(2 * s.u * s.v, s.u + s.v)],
    // Take the distance as u × v km: total distance over total time.
    check: (s) => {
      const D = s.u * s.v;
      return [(2 * D) / (D / s.u + D / s.v)];
    }
  },
  workTogether: {
    unit: 'days',
    text: (s) => `The number of days A and B take to finish a job together, if A alone takes ${s.a} days and B alone takes ${s.b} days`,
    values: (s) => [div(s.a * s.b, s.a + s.b)],
    // Take the job as a × b units: A does b units a day, B does a units a day.
    check: (s) => [(s.a * s.b) / (s.b + s.a)]
  },
  mixtureWater: {
    unit: 'litres',
    text: (s) => `The litres of water to add to ${num(s.L)} litres of milk and water that is ${pct(s.p)} milk, to make it ${pct(s.q)} milk`,
    // The milk stays the same: L·p = (L + w)·q.
    values: (s) => [sub(div(mul(s.L, s.p), s.q), s.L)],
    // Add water a tenth of a litre at a time until the milk share falls to q%.
    check: (s) => {
      const milk = (s.L * s.p) / 100;
      for (let tenths = 0; tenths <= 100000; tenths++) {
        const w = tenths / 10;
        if (Math.abs((milk / (s.L + w)) * 100 - s.q) < 1e-9) return [w];
      }
      return [NaN];
    }
  },
  probBoth: {
    text: (s) => `The probability that both balls are ${s.colours[0]} when 2 balls are drawn at random from a bag of ${s.a} ${s.colours[0]} and ${s.b} ${s.colours[1]} balls`,
    values: (s) => [rat(choose2(s.a), choose2(s.a + s.b))],
    check: (s) => pairCount(s, (i, j) => i < s.a && j < s.a)
  },
  probSame: {
    text: (s) => `The probability that both balls are the same colour when 2 balls are drawn at random from a bag of ${s.a} ${s.colours[0]} and ${s.b} ${s.colours[1]} balls`,
    values: (s) => [rat(choose2(s.a) + choose2(s.b), choose2(s.a + s.b))],
    check: (s) => pairCount(s, (i, j) => i < s.a === j < s.a)
  },
  circleArea: {
    unit: 'cm²',
    text: (s) => `The area in cm² of a circle of radius ${num(s.r)} cm (take π = 22/7)`,
    values: (s) => [mul(rat(22, 7), mul(s.r, s.r))],
    check: (s) => [(22 * s.r * s.r) / 7]
  },
  rectArea: {
    unit: 'cm²',
    text: (s) => `The area in cm² of a rectangle ${num(s.l)} cm long and ${num(s.b)} cm wide`,
    values: (s) => [mul(s.l, s.b)],
    check: (s) => [s.l * s.b]
  },
  quadRoots: {
    text: (s) => `${s.v || 'x'}, where ${quadraticText(s.a, s.b, s.c, s.v || 'x')}`,
    values: (s) => {
      const root = isqrt(s.b * s.b - 4 * s.a * s.c);
      if (root === null) throw new Error(`roots are not rational: ${quadraticText(s.a, s.b, s.c)}`);
      return [rat(-s.b - root, 2 * s.a), rat(-s.b + root, 2 * s.a)];
    },
    // Search p/q (q dividing a) with a·p² + b·p·q + c·q² = 0.
    check: (s) => {
      const found = [];
      for (let q = 1; q <= Math.abs(s.a); q++) {
        if (s.a % q) continue;
        for (let p = -400; p <= 400; p++) if (s.a * p * p + s.b * p * q + s.c * q * q === 0) found.push(p / q);
      }
      return found;
    }
  },
  squareRoots: {
    text: (s) => `${s.v || 'x'}, where ${s.v || 'x'}² = ${num(s.n)}`,
    values: (s) => {
      const root = isqrt(s.n);
      if (root === null) throw new Error(`${s.n} is not a perfect square`);
      return [rat(-root), rat(root)];
    },
    check: (s) => {
      const found = [];
      for (let v = -1000; v <= 1000; v++) if (v * v === s.n) found.push(v);
      return found;
    }
  },
  linear: {
    text: (s) => `${s.v || 'x'}, where ${linearText(s.a, s.b, s.c, s.v || 'x')}`,
    values: (s) => [div(sub(s.c, s.b), s.a)],
    check: (s) => [(s.c - s.b) / s.a]
  },
  primesBetween: {
    text: (s) => `${s.v || 'x'}, where ${s.v || 'x'} is a prime number between ${s.lo} and ${s.hi}`,
    values: (s) => {
      const out = [];
      for (let n = s.lo + 1; n < s.hi; n++) if (isPrime(n)) out.push(rat(n));
      return out;
    },
    // Sieve of Eratosthenes instead of trial division.
    check: (s) => {
      const composite = new Array(s.hi + 1).fill(false);
      for (let i = 2; i * i <= s.hi; i++) if (!composite[i]) for (let j = i * i; j <= s.hi; j += i) composite[j] = true;
      const out = [];
      for (let n = Math.max(2, s.lo + 1); n < s.hi; n++) if (!composite[n]) out.push(n);
      return out;
    }
  }
};

/** Probability by listing every pair of balls: a of the first colour (numbered first), then b. */
function pairCount(s, wanted) {
  let hits = 0;
  let all = 0;
  const n = s.a + s.b;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      all++;
      if (wanted(i, j)) hits++;
    }
  }
  return [hits / all];
}

export const QUANTITY_KINDS = Object.keys(KINDS);

const kindOf = (spec) => {
  const kind = KINDS[spec?.kind];
  if (!kind) throw new Error(`unknown quantity kind: ${spec?.kind}`);
  return kind;
};

/** The quantity in words, as it is printed. */
export const quantityText = (spec) => kindOf(spec).text(spec);

/** The unit a stated number of this kind is given in (₹, %, days …), or ''. */
export const quantityUnit = (spec) => (spec.kind === 'number' ? spec.unit || '' : kindOf(spec).unit || '');

/** Every possible value, exact, distinct and in increasing order. */
export function quantityValues(spec) {
  const values = kindOf(spec).values(spec);
  if (!values.length) throw new Error(`no values: ${quantityText(spec)}`);
  const sorted = values.slice().sort(cmp);
  return sorted.filter((v, i) => i === 0 || cmp(v, sorted[i - 1]) !== 0);
}

/** The values found a second way, as plain numbers in increasing order. */
export function quantityCheck(spec) {
  return [...new Set(kindOf(spec).check(spec).map((v) => Math.round(v * 1e9) / 1e9))].sort((a, b) => a - b);
}

const one = (spec) => ratText(quantityValues(spec)[0]);
const C2 = (n) => `${n}C2 = ${choose2(n)}`;

/** The working for a quantity, in one sentence ending in its value(s). */
export function quantityWork(spec) {
  const s = spec;
  const v = s.v || 'x';
  switch (s.kind) {
    case 'number':
      return `It is given: ${quantityText(s)}.`;
    case 'percentOf':
      return `${pct(s.p)} of ${num(s.of)} = ${num(s.of)} × ${num(s.p)} ÷ 100 = ${one(s)}.`;
    case 'fractionOf':
      return `${s.n}/${s.d} of ${num(s.of)} = ${num(s.of)} ÷ ${s.d} × ${s.n} = ${one(s)}.`;
    case 'si':
      return `SI = P × R × T ÷ 100 = ${num(s.P)} × ${num(s.r)} × ${s.t} ÷ 100 = ₹${one(s)}.`;
    case 'ci':
      return `CI = P × (1 + R/100)^${s.t} − P = ${num(s.P)} × (${ratText(div(add(100, s.r), 100))})^${s.t} − ${num(s.P)} = ₹${one(s)}.`;
    case 'profitPct':
      return `Profit = ${num(s.sp)} − ${num(s.cp)} = ₹${num(s.sp - s.cp)}, and ${num(s.sp - s.cp)} ÷ ${num(s.cp)} × 100 = ${one(s)}%.`;
    case 'discountSp':
      return `${num(s.mp)}${s.discounts.map((d) => ` × ${num(100 - d)}/100`).join('')} = ₹${one(s)}.`;
    case 'ageNow': {
      const x = toNumber(div(s.k * (s.c - s.e), s.a * s.e - s.b * s.c));
      return `Take the ages as ${s.a}m and ${s.b}m. (${s.a}m + ${s.k}) : (${s.b}m + ${s.k}) = ${s.c} : ${s.e} gives m = ${num(x)}, so A is ${one(s)} years old.`;
    }
    case 'avgSpeed':
      return `For equal distances, average speed = 2uv ÷ (u + v) = 2 × ${num(s.u)} × ${num(s.v)} ÷ ${num(s.u + s.v)} = ${one(s)} km/h.`;
    case 'workTogether':
      return `Together = ab ÷ (a + b) = ${s.a} × ${s.b} ÷ ${s.a + s.b} = ${one(s)} days.`;
    case 'mixtureWater': {
      const milk = toNumber(div(mul(s.L, s.p), 100));
      return `Milk = ${num(milk)} litres and stays the same. At ${pct(s.q)} milk the total must be ${num(milk)} ÷ ${num(s.q / 100)} = ${ratText(div(mul(s.L, s.p), s.q))} litres, so add ${one(s)} litres of water.`;
    }
    case 'probBoth':
      return `${C2(s.a)} ways to pick two ${s.colours[0]} balls out of ${C2(s.a + s.b)} ways to pick any two: ${choose2(s.a)}/${choose2(s.a + s.b)} = ${one(s)}.`;
    case 'probSame':
      return `Both ${s.colours[0]}: ${C2(s.a)}; both ${s.colours[1]}: ${C2(s.b)}; any two: ${C2(s.a + s.b)}. (${choose2(s.a)} + ${choose2(s.b)})/${choose2(s.a + s.b)} = ${one(s)}.`;
    case 'circleArea':
      return `πr² = 22/7 × ${num(s.r)} × ${num(s.r)} = ${one(s)} cm².`;
    case 'rectArea':
      return `${num(s.l)} × ${num(s.b)} = ${one(s)} cm².`;
    case 'quadRoots':
      return `${quadraticText(s.a, s.b, s.c, v)} gives ${v} = ${listText(quantityValues(s))}.`;
    case 'squareRoots':
      return `${v}² = ${num(s.n)} gives ${v} = ±${num(Math.sqrt(s.n))}, that is ${listText(quantityValues(s))}.`;
    case 'linear':
      return `${linearText(s.a, s.b, s.c, v)} gives ${v} = (${minus(String(s.c))} ${s.b < 0 ? '+' : '−'} ${Math.abs(s.b)}) ÷ ${minus(String(s.a))} = ${one(s)}.`;
    case 'primesBetween':
      return `The primes between ${s.lo} and ${s.hi} are ${listText(quantityValues(s)).replace(/ or /, ' and ')}, so ${v} can be any of them.`;
    default:
      throw new Error(`unknown quantity kind: ${s.kind}`);
  }
}

/** The answer from every pair of values (exact). */
export function relation(ones, twos) {
  const signs = ones.flatMap((a) => twos.map((b) => cmp(a, b)));
  if (signs.every((s) => s > 0)) return QTY_OPTIONS[0];
  if (signs.every((s) => s < 0)) return QTY_OPTIONS[1];
  if (signs.every((s) => s === 0)) return QTY_OPTIONS[4];
  if (signs.every((s) => s >= 0)) return QTY_OPTIONS[2];
  if (signs.every((s) => s <= 0)) return QTY_OPTIONS[3];
  return QTY_OPTIONS[4];
}

const EPS = 1e-9;
/** The answer a second way, from the smallest and largest values only (plain numbers). */
export function relationFromBounds(ones, twos) {
  const lo1 = Math.min(...ones);
  const hi1 = Math.max(...ones);
  const lo2 = Math.min(...twos);
  const hi2 = Math.max(...twos);
  const same = (a, b) => Math.abs(a - b) <= EPS;
  if (lo1 > hi2 + EPS) return QTY_OPTIONS[0];
  if (hi1 < lo2 - EPS) return QTY_OPTIONS[1];
  if (same(lo1, hi1) && same(lo2, hi2) && same(lo1, lo2)) return QTY_OPTIONS[4];
  // A tie at the meeting point, with nothing crossing over.
  if (same(lo1, hi2)) return QTY_OPTIONS[2];
  if (same(hi1, lo2)) return QTY_OPTIONS[3];
  return QTY_OPTIONS[4];
}

/** The answer for two specs, exact. */
export const compareSpecs = (one, two) => relation(quantityValues(one), quantityValues(two));

/** The answer for two specs, found the second way. */
export const compareSpecsByCheck = (one, two) => relationFromBounds(quantityCheck(one), quantityCheck(two));

/** Why the answer holds, in one clause. */
export function relationReason(ones, twos) {
  const answer = relation(ones, twos);
  if (answer === QTY_OPTIONS[0]) return 'every value of Quantity I is greater than every value of Quantity II';
  if (answer === QTY_OPTIONS[1]) return 'every value of Quantity I is less than every value of Quantity II';
  if (answer === QTY_OPTIONS[2]) return 'Quantity I is never below Quantity II, and the two can be equal';
  if (answer === QTY_OPTIONS[3]) return 'Quantity I is never above Quantity II, and the two can be equal';
  if (ones.length === 1 && twos.length === 1) return 'the two quantities are equal';
  return 'one possible value of Quantity I is above Quantity II and another is not, so no single relation holds';
}
