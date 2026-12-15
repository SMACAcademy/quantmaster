/**
 * The "hard" tier (Wave 2c): CAT-level questions that join two or more
 * concepts and take 2 to 3 minutes. Each answer is checked a second,
 * independent way: a simulation, a brute-force count or a different formula.
 */

import { fmt, nearlyEqual } from '../core.js';

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const lcm = (a, b) => (a / gcd(a, b)) * b;
const frac = (n, d) => {
  const g = gcd(n, d);
  return `${n / g}/${d / g}`;
};
const minus = (n) => String(n).replace('-', '−');
const sub = (n) => String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]);
const sup = (n) => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
const hours = (n) => `${n} hour${n === 1 ? '' : 's'}`;

const hard = {
  difficulty: 'hard',
  learningStage: 'independent',
  tags: ['cat', 'multi-concept']
};

/* ------------------------------ arithmetic ------------------------------ */

const meetAndFinish = {
  ...hard,
  id: 'hard-tsd-meet-finish',
  version: 1,
  topicId: 'time-speed-distance',
  conceptId: 'tsd-adv-meeting',
  type: 'numerical_input',
  unit: 'km/h',
  formulaIds: ['tsd-relative-speed', 'tsd-adv-meeting-f'],
  estimatedSeconds: 150,
  params(rng) {
    const a = rng.int(1, 4);
    const b = rng.int(1, 5);
    if (a === b) return null;
    const m = rng.pick([1, 1, 2]);
    const u = rng.int(4, 15);
    const t1 = a * a * m;
    const t2 = b * b * m;
    if (t1 > 25 || t2 > 25) return null;
    return { t1, t2, D: (a + b) * u * a * b * m, vA: b * u, vB: a * u, T: a * b * m };
  },
  answer: ({ vA }) => vA,
  // The first train covers all of PQ in (meeting time + t1) hours, and the meeting time is √(t1·t2).
  verify: ({ t1, t2, D }, value) => nearlyEqual(value * (Math.sqrt(t1 * t2) + t1), D),
  render({ t1, t2, D, vA, vB, T }) {
    return {
      question: `Two trains start at the same time, one from P towards Q and the other from Q towards P, and PQ is ${fmt(D)} km. After they meet, the first train takes ${hours(t1)} to reach Q and the second takes ${hours(t2)} to reach P. What is the speed of the first train, in km/h?`,
      explanation: `Speeds are in the ratio √${t2} : √${t1} = ${vA / gcd(vA, vB)} : ${vB / gcd(vA, vB)}. They meet after √(${t1} × ${t2}) = ${T} hours, so the first train covers ${fmt(D)} km in ${T} + ${t1} = ${T + t1} hours: ${fmt(D)} ÷ ${T + t1} = ${vA} km/h.`,
      solutionSteps: [
        `After meeting, each train covers what the other covered before: v₁ × ${t1} = v₂ × T and v₂ × ${t2} = v₁ × T.`,
        `Multiply: T² = ${t1} × ${t2}, so T = ${T} hours; divide: v₁ : v₂ = √${t2} : √${t1}.`,
        `The first train runs ${T} + ${t1} = ${T + t1} hours in all.`,
        `v₁ = ${fmt(D)} ÷ ${T + t1} = ${vA} km/h.`
      ],
      method: 'Meeting time = √(t₁ × t₂); speed ratio = √t₂ : √t₁.',
      hints: ['What does each train cover after the meeting?', 'Write two equations with the meeting time T and multiply them.', 'The first train’s whole journey takes T + t₁ hours.'],
      commonMistakes: ['Taking the speed ratio as t₂ : t₁ without the square roots.', 'Dividing PQ by t₁ alone, forgetting the time before the meeting.']
    };
  }
};

const DAYS = [10, 12, 15, 18, 20, 24, 30, 36, 40, 45, 60];
const leaveEarly = {
  ...hard,
  id: 'hard-tw-leave-early',
  version: 1,
  topicId: 'time-and-work',
  conceptId: 'tw-combined',
  type: 'numerical_input',
  unit: 'days',
  formulaIds: ['tw-combined-formula', 'tw-remaining'],
  estimatedSeconds: 150,
  params(rng) {
    const [a, b, c] = rng.shuffle(DAYS).slice(0, 3);
    const L = lcm(lcm(a, b), c);
    // p/a + x/b + (x − k)/c = 1, in units of the LCM of a, b, c; try the (p, k) pairs in random order.
    const pairs = rng.shuffle([2, 3, 4, 5, 6].flatMap((p) => [1, 2, 3, 4, 5, 6].map((k) => [p, k])));
    for (const [p, k] of pairs) {
      const num = L - (p * L) / a + (k * L) / c;
      const den = L / b + L / c;
      if (num <= 0 || num % den) continue;
      const x = num / den;
      if (x > p && x - k > 0 && x <= 40) return { a, b, c, p, k, x };
    }
    return null;
  },
  answer: ({ x }) => x,
  // Day-by-day: count the work done each day, in units of the LCM, until the job is finished.
  verify: ({ a, b, c, p, k }, value) => {
    const L = lcm(lcm(a, b), c);
    let done = 0;
    for (let day = 1; day <= value; day++) {
      if (day <= p) done += L / a;
      done += L / b;
      if (day <= value - k) done += L / c;
    }
    return done === L;
  },
  render({ a, b, c, p, k, x }) {
    return {
      question: `A, B and C can finish a piece of work in ${a}, ${b} and ${c} days respectively. They start together; A leaves after ${p} days, and C leaves ${k} days before the work is finished. In how many days is the work finished?`,
      explanation: `Let it take x days. A works ${p} days, B works x days, C works x − ${k} days: ${p}/${a} + x/${b} + (x − ${k})/${c} = 1, which gives x = ${x}.`,
      solutionSteps: [
        `Let the work take x days: A works ${p} days, B all x days, C (x − ${k}) days.`,
        `${p}/${a} + x/${b} + (x − ${k})/${c} = 1.`,
        `Multiply by ${lcm(lcm(a, b), c)} (the LCM) and solve: x = ${x}.`,
        `Check: A does ${frac(p, a)}, B ${frac(x, b)}, C ${frac(x - k, c)}; together the whole job.`
      ],
      method: 'Write each person’s share as (days worked) ÷ (days alone) and set the total to 1.',
      hints: ['Call the total time x days and write how long each person works.', 'C works (x − ' + k + ') days.', 'Clear fractions with the LCM of the three times.'],
      commonMistakes: ['Letting C work all x days.', 'Adding the rates of all three for the whole time.']
    };
  }
};

const falseWeight = {
  ...hard,
  id: 'hard-pl-false-weight-discount',
  version: 1,
  topicId: 'profit-loss-discount',
  conceptId: 'pl-applications',
  type: 'numerical_input',
  unit: '%',
  answerDecimals: 2,
  formulaIds: ['pl-markup-discount', 'pl-sc-false-weight'],
  estimatedSeconds: 120,
  params(rng) {
    const m = rng.pick([20, 25, 30, 40, 50, 60]);
    const d = rng.pick([10, 15, 20, 25]);
    const w = rng.pick([800, 840, 875, 900, 960]);
    const profit = ((100 + m) * (100 - d) * 1000) / (100 * w) - 100;
    if (Math.abs(profit * 100 - Math.round(profit * 100)) > 1e-6 || profit <= 0) return null;
    return { m, d, w, profit: Math.round(profit * 100) / 100 };
  },
  answer: ({ profit }) => profit,
  // Follow one sale in paise: the dealer pays for w grams and charges for 1 kg at the discounted price.
  verify: ({ m, d, w }, value) => {
    const costPerKg = 10000; // ₹100 a kg, in paise
    const charged = (costPerKg * (100 + m) * (100 - d)) / 10000;
    const cost = (costPerKg * w) / 1000;
    return nearlyEqual(((charged - cost) / cost) * 100, value);
  },
  render({ m, d, w, profit }) {
    const sp = ((100 + m) * (100 - d)) / 100;
    return {
      question: `A shopkeeper marks his goods ${m}% above cost, gives a discount of ${d}%, and also uses a false weight of ${w} g for every kilogram. What is his profit percentage?`,
      explanation: `On goods costing ₹100 a kg, he charges ${100 + m} × ${(100 - d) / 100} = ₹${fmt(sp)} for each "kilogram", but hands over only ${w} g, which cost him ₹${fmt(w / 10)}. Profit = (${fmt(sp)} − ${fmt(w / 10)}) ÷ ${fmt(w / 10)} × 100 = ${fmt(profit)}%.`,
      solutionSteps: [
        `Take the cost as ₹100 a kg. Marked price ₹${100 + m}; after ${d}% off, he charges ₹${fmt(sp)}.`,
        `He gives ${w} g, which cost him ₹${fmt(w / 10)}.`,
        `Profit % = (${fmt(sp)} − ${fmt(w / 10)}) ÷ ${fmt(w / 10)} × 100 = ${fmt(profit)}%.`
      ],
      method: 'Price the goods he actually hands over, not the weight he claims.',
      hints: ['Assume a cost of ₹100 per kg.', 'What does he charge, after the discount, for one "kilogram"?', 'What do the goods he actually gives cost him?'],
      commonMistakes: ['Adding the markup, discount and weight percentages.', 'Dividing the profit by the selling price instead of the cost.']
    };
  }
};

const doubleReplacement = {
  ...hard,
  id: 'hard-mix-double-replacement',
  version: 1,
  topicId: 'mixtures-alligation',
  conceptId: 'mix-replacement',
  type: 'numerical_input',
  unit: 'litres',
  answerDecimals: 2,
  formulaIds: ['mix-replacement-formula', 'mix-component'],
  estimatedSeconds: 120,
  params(rng) {
    const V = rng.pick([40, 50, 60, 80, 90, 100, 120]);
    const [p, q] = rng.pick([[3, 1], [4, 1], [5, 3], [7, 3], [3, 2], [5, 1]]);
    const x = rng.pick([4, 5, 6, 8, 10, 12, 15, 20]);
    if (x >= V / 2 || (V * p) % (p + q)) return null;
    const milk = ((V * p) / (p + q)) * (1 - x / V) ** 2;
    if (Math.abs(milk * 100 - Math.round(milk * 100)) > 1e-6) return null;
    return { V, p, q, x, M0: (V * p) / (p + q), milk: Math.round(milk * 100) / 100 };
  },
  answer: ({ milk }) => milk,
  // Pour it out twice: each time x litres leave in the current milk : water proportion.
  verify: ({ V, p, q, x }, value) => {
    let milk = (V * p) / (p + q);
    let water = V - milk;
    for (let i = 0; i < 2; i++) {
      milk -= (milk * x) / V;
      water -= (water * x) / V;
      water += x;
    }
    return nearlyEqual(milk + water, V) && nearlyEqual(milk, value);
  },
  render({ V, p, q, x, M0, milk }) {
    return {
      question: `A vessel holds ${V} litres of milk and water in the ratio ${p} : ${q}. ${x} litres of the mixture are taken out and replaced with water, and this is done once more. How many litres of milk are in the vessel now?`,
      explanation: `Milk at the start = ${V} × ${p}/${p + q} = ${fmt(M0)} litres. Each replacement keeps (1 − ${x}/${V}) of the milk, so milk now = ${fmt(M0)} × (${V - x}/${V})² = ${fmt(milk)} litres.`,
      solutionSteps: [`Milk at the start: ${fmt(M0)} litres.`, `Each time, ${x}/${V} of the mixture leaves, so ${V - x}/${V} of the milk stays.`, `${fmt(M0)} × (${V - x}/${V})² = ${fmt(milk)} litres.`],
      method: 'After n replacements, milk = initial milk × (1 − x/V)ⁿ; the starting ratio only sets the initial milk.',
      hints: ['How much milk is there at the start?', 'What fraction of the milk survives one replacement?', 'Apply it twice.'],
      commonMistakes: ['Applying the replacement formula to the whole vessel (all milk) instead of the milk part.', 'Subtracting x litres of milk each time instead of x litres of mixture.']
    };
  }
};

const RATES = [[11, 10], [6, 5], [5, 4], [21, 20]];
const twoInstalments = {
  ...hard,
  id: 'hard-ci-two-instalments',
  version: 1,
  topicId: 'compound-interest',
  conceptId: 'ci-adv-emi-compound',
  type: 'numerical_input',
  formulaIds: ['ci-adv-emi-pv-f', 'ci-amount'],
  estimatedSeconds: 130,
  params(rng) {
    const [N, D] = rng.pick(RATES);
    const unit = D * (N + D);
    const k = rng.int(1, 40);
    const P = unit * k * (unit % 100 === 0 ? 1 : 100 / gcd(unit, 100));
    if (P < 4000 || P > 250000) return null;
    return { N, D, P, rate: ((N - D) * 100) / D, X: (P * N * N) / (D * (N + D)) };
  },
  answer: ({ X }) => X,
  // Run the loan: add a year's interest, take off the instalment, twice; nothing should be left.
  verify: ({ N, D, P }, value) => {
    let balance = P;
    for (let year = 0; year < 2; year++) balance = (balance * N) / D - value;
    return Math.abs(balance) < 1e-6;
  },
  render({ P, rate, X, N, D }) {
    return {
      question: `A loan of ₹${fmt(P)} at ${rate}% a year compound interest is repaid in two equal yearly instalments, the first at the end of the first year. How much is each instalment, in ₹?`,
      explanation: `The instalments' present values add up to the loan: X/${fmt(N / D)} + X/${fmt(N / D)}² = ${fmt(P)}. So X = ${fmt(P)} × (${N}/${D})² ÷ (1 + ${N}/${D}) = ₹${fmt(X)}.`,
      solutionSteps: [
        `Bring each instalment back to today: X ÷ ${fmt(N / D)} and X ÷ ${fmt(N / D)}².`,
        `X × (${D}/${N} + ${D * D}/${N * N}) = ${fmt(P)}.`,
        `X = ${fmt(P)} × ${N * N}/${D * (N + D)} = ₹${fmt(X)}.`,
        `Check: ${fmt(P)} grows to ${fmt((P * N) / D)}, minus ${fmt(X)} leaves ${fmt((P * N) / D - X)}, which grows to exactly ${fmt(X)}.`
      ],
      method: 'Loan = sum of the instalments’ present values.',
      hints: ['What is each instalment worth today?', 'Divide the first by (1 + r) and the second by (1 + r)².', 'Set the two present values equal to the loan.'],
      commonMistakes: ['Splitting the two-year amount into two halves.', 'Using simple interest on the instalments.']
    };
  }
};

/* -------------------------------- algebra -------------------------------- */

const fourthPowers = {
  ...hard,
  id: 'hard-qe-fourth-powers',
  version: 1,
  topicId: 'quadratic-equations',
  conceptId: 'qe-sumproduct',
  type: 'numerical_input',
  formulaIds: ['qe-sumprod-f', 'qe-formula-f'],
  estimatedSeconds: 120,
  params(rng) {
    const r1 = rng.int(-7, 7);
    const r2 = rng.int(-7, 7);
    if (r1 === r2 || r1 === 0 || r2 === 0 || r1 + r2 === 0) return null;
    const p = r1 + r2;
    const q = r1 * r2;
    return { p, q, T: p ** 3 - 3 * p * q, s2: p * p - 2 * q, roots: [r1, r2] };
  },
  answer: ({ s2, q }) => s2 * s2 - 2 * q * q,
  // Find q from the cubes, solve the quadratic with the formula, and add the fourth powers.
  verify: ({ p, T }, value) => {
    const q = (p ** 3 - T) / (3 * p);
    const disc = Math.sqrt(p * p - 4 * q);
    return nearlyEqual(((p + disc) / 2) ** 4 + ((p - disc) / 2) ** 4, value);
  },
  render({ p, q, T, s2 }) {
    return {
      question: `The roots α and β of x² − px + q = 0 satisfy α + β = ${minus(p)} and α³ + β³ = ${minus(T)}. What is α⁴ + β⁴?`,
      explanation: `α³ + β³ = (α + β)³ − 3αβ(α + β), so ${minus(T)} = ${minus(p ** 3)} − 3q × ${minus(p)} and q = ${minus(q)}. Then α² + β² = ${minus(p)}² − 2 × ${minus(q)} = ${s2}, and α⁴ + β⁴ = ${s2}² − 2 × (${minus(q)})² = ${minus(s2 * s2 - 2 * q * q)}.`,
      solutionSteps: [`α³ + β³ = p³ − 3pq gives q = (p³ − ${minus(T)}) ÷ 3p = ${minus(q)}.`, `α² + β² = p² − 2q = ${s2}.`, `α⁴ + β⁴ = (α² + β²)² − 2q² = ${minus(s2 * s2 - 2 * q * q)}.`],
      method: 'Never find the roots: climb from p and q with the identities.',
      hints: ['Write α³ + β³ in terms of α + β and αβ.', 'Find αβ first.', 'α⁴ + β⁴ = (α² + β²)² − 2(αβ)².'],
      commonMistakes: ['Using (α² + β²)² as the answer, forgetting − 2(αβ)².', 'Sign errors when p is negative.']
    };
  }
};

const apBlocks = {
  ...hard,
  id: 'hard-ap-block-sums',
  version: 1,
  topicId: 'arithmetic-progression',
  conceptId: 'ap-applications',
  type: 'numerical_input',
  formulaIds: ['ap-sum-formula', 'ap-nth'],
  estimatedSeconds: 120,
  params(rng) {
    const a = rng.int(-30, 40);
    const d = rng.pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7]);
    const k = rng.int(21, 45);
    return { a, d, k, A: 10 * a + 45 * d, B: 10 * a + 145 * d };
  },
  answer: ({ a, d, k }) => a + (k - 1) * d,
  // The block averages are the terms at positions 5.5 and 15.5, which give d and then term k.
  verify: ({ A, B, k }, value) => {
    const d = (B / 10 - A / 10) / 10;
    return nearlyEqual(A / 10 + (k - 5.5) * d, value);
  },
  render({ a, d, k, A, B }) {
    return {
      question: `In an arithmetic progression, the sum of the first 10 terms is ${minus(A)} and the sum of the next 10 terms is ${minus(B)}. What is the ${k}th term?`,
      explanation: `Each of the next 10 terms is 10d more than its partner in the first 10, so ${minus(B)} − ${minus(A)} = 100d and d = ${minus(d)}. From 10a + 45d = ${minus(A)}, a = ${minus(a)}. The ${k}th term = ${minus(a)} + ${k - 1} × ${minus(d)} = ${minus(a + (k - 1) * d)}.`,
      solutionSteps: [`Second block − first block = 100d: d = (${minus(B)} − ${minus(A)}) ÷ 100 = ${minus(d)}.`, `S₁₀ = 10a + 45d = ${minus(A)}, so a = ${minus(a)}.`, `T${k} = a + ${k - 1}d = ${minus(a + (k - 1) * d)}.`],
      method: 'Blocks of equal length in an AP differ by (block length)² × d.',
      hints: ['How does each term in the second block compare with its partner in the first?', 'The two block sums differ by 100d.', 'Then use S₁₀ = 10a + 45d to find a.'],
      commonMistakes: ['Taking the sum of the first 20 terms as ' + minus(B) + '.', 'Using (B − A) ÷ 10 for d.']
    };
  }
};

const logQuadratic = {
  ...hard,
  id: 'hard-lg-quadratic',
  version: 1,
  topicId: 'logarithms',
  conceptId: 'lg-solve',
  type: 'numerical_input',
  formulaIds: ['lg-laws-f', 'lg-solve-f'],
  estimatedSeconds: 120,
  params(rng) {
    const b = rng.pick([2, 3, 5, 6]);
    const n = rng.int(2, b === 2 ? 7 : 4);
    const N = b ** n;
    if (N < 30) return null;
    const pairs = [];
    for (let v = 1; v * v < N; v++) if (N % v === 0) pairs.push([N / v, v]);
    const [u, v] = rng.pick(pairs);
    if (u - v < 1 || u > 2000) return null;
    return { b, n, N, u, v, k: u - v };
  },
  answer: ({ u }) => u,
  // Substitute: the logs must be defined and add up to n.
  verify: ({ b, n, k }, value) => value - k > 0 && nearlyEqual((Math.log(value) + Math.log(value - k)) / Math.log(b), n),
  render({ b, n, N, u, v, k }) {
    return {
      question: `If log${sub(b)} x + log${sub(b)} (x − ${k}) = ${n}, what is x?`,
      explanation: `Add the logs: log${sub(b)} [x(x − ${k})] = ${n}, so x² − ${k}x = ${N}, i.e. (x − ${u})(x + ${v}) = 0. At x = −${v} the logs are not defined, so x = ${u}.`,
      solutionSteps: [`log a + log b = log ab: x(x − ${k}) = ${b}${sup(n)} = ${N}.`, `x² − ${k}x − ${N} = 0 factorises as (x − ${u})(x + ${v}) = 0.`, `Reject x = −${v} (log of a negative number); x = ${u}.`],
      method: 'Combine the logs, solve the quadratic, then reject any root at which a log is not defined.',
      hints: ['Use log a + log b = log ab.', `Turn it into x(x − ${k}) = ${b}${sup(n)}.`, 'Check both roots in the original equation.'],
      commonMistakes: ['Keeping the negative root.', `Writing x(x − ${k}) = ${b} × ${n}.`]
    };
  }
};

/* ---------------------------- number system ---------------------------- */

const MODULI = [[5, 7], [7, 11], [7, 13], [11, 13], [5, 11], [3, 13], [5, 13], [3, 17]];
const modPow = (a, n, m) => {
  let result = 1n;
  let base = BigInt(a) % BigInt(m);
  let e = BigInt(n);
  const M = BigInt(m);
  while (e > 0n) {
    if (e & 1n) result = (result * base) % M;
    base = (base * base) % M;
    e >>= 1n;
  }
  return Number(result);
};
const powerRemainder = {
  ...hard,
  id: 'hard-rm-crt-power',
  version: 1,
  topicId: 'remainders',
  conceptId: 'rm-crt',
  type: 'numerical_input',
  formulaIds: ['rm-fermat-f', 'rm-crt-f'],
  estimatedSeconds: 150,
  params(rng) {
    const [p1, p2] = rng.pick(MODULI);
    const m = p1 * p2;
    const a = rng.int(2, 30);
    if (a % p1 === 0 || a % p2 === 0) return null;
    const n = rng.int(100, 999);
    const r1 = modPow(a % p1, n % (p1 - 1), p1);
    const r2 = modPow(a % p2, n % (p2 - 1), p2);
    let r = r1;
    while (r % p2 !== r2) r += p1;
    return { p1, p2, m, a, n, r1, r2, r };
  },
  answer: ({ r }) => r,
  // Straight modular exponentiation, with no Fermat or CRT.
  verify: ({ a, n, m }, value) => modPow(a, n, m) === value,
  render({ p1, p2, m, a, n, r1, r2, r }) {
    return {
      question: `What is the remainder when ${a}${sup(n)} is divided by ${m}?`,
      explanation: `${m} = ${p1} × ${p2}. By Fermat, ${a}${sup(n)} ≡ ${a % p1}${sup(n % (p1 - 1))} ≡ ${r1} (mod ${p1}) and ≡ ${a % p2}${sup(n % (p2 - 1))} ≡ ${r2} (mod ${p2}). The number below ${m} that leaves ${r1} on division by ${p1} and ${r2} on division by ${p2} is ${r}.`,
      solutionSteps: [
        `Split ${m} = ${p1} × ${p2} (co-prime).`,
        `Mod ${p1}: the powers repeat every ${p1 - 1}; ${n} leaves ${n % (p1 - 1)}, giving ${r1}.`,
        `Mod ${p2}: the powers repeat every ${p2 - 1}; ${n} leaves ${n % (p2 - 1)}, giving ${r2}.`,
        `List ${r1}, ${r1 + p1}, ${r1 + 2 * p1}, … until one leaves ${r2} on division by ${p2}: ${r}.`
      ],
      method: 'Fermat on each prime factor, then join the two remainders (Chinese remainder theorem).',
      hints: [`Factorise ${m}.`, 'Use aᵖ⁻¹ ≡ 1 (mod p) for each prime.', 'Find the number below ' + m + ' that fits both remainders.'],
      commonMistakes: [`Using ${m} − 1 as the cycle length (${m} is not prime).`, 'Stopping after one prime factor.']
    };
  }
};

const countPairs = {
  ...hard,
  id: 'hard-is-count-condition',
  version: 1,
  topicId: 'integer-solutions',
  conceptId: 'is-count',
  type: 'numerical_input',
  formulaIds: ['is-step-f', 'is-count-f'],
  estimatedSeconds: 120,
  params(rng) {
    const a = rng.int(2, 9);
    const b = rng.int(2, 11);
    if (a === b || gcd(a, b) !== 1) return null;
    const N = rng.int(60, 400);
    const cond = rng.pick(['x > y', 'x < y', 'both even']);
    let x0 = null;
    for (let x = 1; x * a < N; x++) if ((N - a * x) % b === 0) { x0 = x; break; }
    if (x0 === null) return null;
    const sols = [];
    for (let x = x0; a * x < N; x += b) sols.push([x, (N - a * x) / b]);
    const keep = sols.filter(([x, y]) => (cond === 'x > y' ? x > y : cond === 'x < y' ? x < y : x % 2 === 0 && y % 2 === 0));
    if (sols.length < 3 || keep.length === 0 || keep.length === sols.length) return null;
    return { a, b, N, cond, x0, all: sols.length, count: keep.length, first: sols[0], last: sols[sols.length - 1] };
  },
  answer: ({ count }) => count,
  // Brute force over every x.
  verify: ({ a, b, N, cond }, value) => {
    let n = 0;
    for (let x = 1; x < N; x++) {
      const rest = N - a * x;
      if (rest <= 0 || rest % b) continue;
      const y = rest / b;
      if (cond === 'x > y' ? x > y : cond === 'x < y' ? x < y : x % 2 === 0 && y % 2 === 0) n++;
    }
    return n === value;
  },
  render({ a, b, N, cond, all, count, first, last }) {
    const condText = cond === 'both even' ? 'x and y are both even' : cond.replace('>', 'is greater than').replace('<', 'is less than');
    return {
      question: `How many pairs of positive integers (x, y) satisfy ${a}x + ${b}y = ${N}, where ${condText}?`,
      explanation: `The first solution is (${first[0]}, ${first[1]}); x rises by ${b} and y falls by ${a} each step, down to (${last[0]}, ${last[1]}): ${all} solutions in all. Of these, ${count} have ${condText}.`,
      solutionSteps: [
        `Find one solution: (${first[0]}, ${first[1]}).`,
        `Step: x → x + ${b}, y → y − ${a}; the last positive one is (${last[0]}, ${last[1]}), so there are ${all}.`,
        `Keep those where ${condText}: ${count}.`
      ],
      method: 'One solution, then step by the other coefficient; count the steps that meet the condition.',
      hints: ['Find the smallest x that makes y a whole number.', `x goes up in steps of ${b}, y down in steps of ${a}.`, 'List or count the solutions that meet the condition.'],
      commonMistakes: ['Counting solutions with x or y equal to 0.', 'Forgetting the extra condition.']
    };
  }
};

/* ----------------------------- modern maths ----------------------------- */

const bayesBags = {
  ...hard,
  id: 'hard-prob-bayes-bags',
  version: 1,
  topicId: 'probability',
  conceptId: 'prob-adv-conditional',
  type: 'single_choice',
  optionCount: 4,
  formulaIds: ['prob-adv-conditional-f', 'prob-adv-total-f'],
  estimatedSeconds: 130,
  formatValue: (v) => v,
  params(rng) {
    const k = rng.int(1, 5);
    const r1 = rng.int(1, 7);
    const b1 = rng.int(1, 7);
    const r2 = rng.int(1, 7);
    const b2 = rng.int(1, 7);
    const n1 = r1 + b1;
    const n2 = r2 + b2;
    const num = k * r1 * n2;
    const den = k * r1 * n2 + (6 - k) * r2 * n1;
    if (gcd(num, den) === num) return null;
    return { k, r1, b1, r2, b2, n1, n2, num, den };
  },
  answer: ({ num, den }) => frac(num, den),
  distractors: ({ k, r1, r2, n1, n2, num, den }) => [
    { value: frac(k * r1 * n2, 6 * n1 * n2), why: 'P(bag A and red), not divided by P(red)' },
    { value: frac(den, 6 * n1 * n2), why: 'P(red), the total probability' },
    { value: frac(r1, r1 + r2), why: 'compared the red balls only' },
    { value: frac(k, 6), why: 'the chance of choosing bag A before the draw' },
    { value: frac(den - num, den), why: 'the chance it came from bag B' }
  ],
  // Count every (die face, ball) outcome, weighting each ball so both bags count equally per face.
  verify: ({ k, r1, b1, r2, b2 }, value) => {
    const n1 = r1 + b1;
    const n2 = r2 + b2;
    let redA = 0;
    let red = 0;
    for (let face = 1; face <= 6; face++) {
      const bag = face <= k ? { r: r1, n: n1 } : { r: r2, n: n2 };
      const weight = (n1 * n2) / bag.n;
      for (let ball = 0; ball < bag.n; ball++) {
        if (ball < bag.r) {
          red += weight;
          if (face <= k) redA += weight;
        }
      }
    }
    return frac(redA, red) === value;
  },
  render({ k, r1, b1, r2, b2, n1, n2, num, den }) {
    const pick = k === 1 ? 'shows 1' : `shows ${k} or less`;
    return {
      question: `Bag A has ${r1} red and ${b1} blue balls; bag B has ${r2} red and ${b2} blue balls. A die is thrown: if it ${pick}, a ball is drawn from bag A, otherwise from bag B. The ball drawn is red. What is the probability that it came from bag A?`,
      explanation: `P(A and red) = ${k}/6 × ${r1}/${n1}; P(B and red) = ${6 - k}/6 × ${r2}/${n2}. P(A | red) = P(A and red) ÷ [P(A and red) + P(B and red)] = ${frac(num, den)}.`,
      solutionSteps: [`P(bag A) = ${k}/6, P(bag B) = ${6 - k}/6.`, `P(A and red) = ${k}/6 × ${r1}/${n1}; P(B and red) = ${6 - k}/6 × ${r2}/${n2}.`, `P(A | red) = ${k * r1 * n2} ÷ (${k * r1 * n2} + ${(6 - k) * r2 * n1}) = ${frac(num, den)}.`],
      method: 'Bayes: the share of all "red" chances that pass through bag A.',
      hints: ['Find the chance of "bag A and red" and of "bag B and red".', 'Their sum is the chance of red.', 'Divide the bag-A part by the total.'],
      commonMistakes: ['Giving P(A and red) without dividing by P(red).', 'Ignoring the die and comparing red balls only.']
    };
  }
};

/* ------------------------- geometry and mensuration ------------------------- */

const TRIPLES = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [12, 16, 20], [7, 24, 25], [4, 3, 5], [8, 6, 10], [12, 5, 13], [15, 8, 17], [12, 9, 15]];
const hollowed = {
  ...hard,
  id: 'hard-td-hollowed-cylinder',
  version: 1,
  topicId: 'mensuration-3d',
  conceptId: 'td-cone',
  type: 'numerical_input',
  formulaIds: ['td-cylinder-f', 'td-cone-f'],
  estimatedSeconds: 140,
  params(rng) {
    const [r, h0, l] = rng.pick(TRIPLES);
    const both = rng.chance(0.5);
    // One cone of height h, or a cone of height h/2 from each end (then h = 2 × h0).
    const h = both ? 2 * h0 : h0;
    const k = both ? 2 * r * h + 2 * r * l : 2 * r * h + r * r + r * l;
    return { r, h, l, both, k };
  },
  answer: ({ k }) => k,
  // Add up the faces numerically, with the slant height from Pythagoras, and divide by π.
  verify: ({ r, h, both }, value) => {
    const coneH = both ? h / 2 : h;
    const slant = Math.hypot(r, coneH);
    const side = 2 * Math.PI * r * h;
    const area = both ? side + 2 * Math.PI * r * slant : side + Math.PI * r * r + Math.PI * r * slant;
    return nearlyEqual(area / Math.PI, value, 1e-6);
  },
  render({ r, h, l, both, k }) {
    const what = both
      ? `From each end, a cone of radius ${r} cm and height ${h / 2} cm is hollowed out.`
      : `A cone of the same radius and height is hollowed out of it, from one end.`;
    return {
      question: `A solid cylinder has radius ${r} cm and height ${h} cm. ${what} The total surface area of the remaining solid is kπ cm². What is k?`,
      explanation: both
        ? `Remaining surface: the curved side 2π × ${r} × ${h} and two cone surfaces π × ${r} × ${l} (slant √(${r}² + ${h / 2}²) = ${l}). k = ${2 * r * h} + ${2 * r * l} = ${k}.`
        : `Remaining surface: the curved side 2π × ${r} × ${h}, the flat end π × ${r}², and the cone's surface π × ${r} × ${l} (slant √(${r}² + ${h}²) = ${l}). k = ${2 * r * h} + ${r * r} + ${r * l} = ${k}.`,
      solutionSteps: both
        ? [`Slant height of each cone: √(${r}² + ${h / 2}²) = ${l}.`, `Curved side: 2πrh = ${2 * r * h}π.`, `Both ends are now cone hollows: 2 × πrl = ${2 * r * l}π.`, `k = ${k}.`]
        : [`Slant height: √(${r}² + ${h}²) = ${l}.`, `Curved side ${2 * r * h}π; the untouched end ${r * r}π.`, `The hollow adds the cone's curved surface ${r * l}π and removes one flat end.`, `k = ${k}.`],
      method: 'List the faces you could paint on the remaining solid: the hollow replaces a flat end with a cone’s curved surface.',
      hints: ['Which faces of the cylinder are still there?', 'What surface does the hollow add?', 'Find the slant height with Pythagoras.'],
      commonMistakes: ['Keeping both flat ends of the cylinder.', 'Using the cone’s height instead of its slant height.']
    };
  }
};

const lineTriangle = {
  ...hard,
  id: 'hard-cg-triangle-lines',
  version: 1,
  topicId: 'coordinate-geometry',
  conceptId: 'cg-lineeq',
  type: 'numerical_input',
  unit: 'square units',
  answerDecimals: 1,
  formulaIds: ['cg-lineeq-f', 'cg-sc-area'],
  estimatedSeconds: 150,
  params(rng) {
    const P = () => [rng.int(-6, 8), rng.int(-6, 8)];
    const pts = [P(), P(), P()];
    const twice = Math.abs(pts[0][0] * (pts[1][1] - pts[2][1]) + pts[1][0] * (pts[2][1] - pts[0][1]) + pts[2][0] * (pts[0][1] - pts[1][1]));
    if (twice < 8 || twice > 120) return null;
    const line = ([x1, y1], [x2, y2]) => {
      let a = y2 - y1;
      let b = x1 - x2;
      let c = a * x1 + b * y1;
      const g = gcd(gcd(a, b), c) || 1;
      [a, b, c] = [a / g, b / g, c / g];
      if (a < 0 || (a === 0 && b < 0)) [a, b, c] = [-a, -b, -c];
      return { a, b, c };
    };
    const lines = [line(pts[0], pts[1]), line(pts[1], pts[2]), line(pts[2], pts[0])];
    return { pts, lines, area: twice / 2 };
  },
  answer: ({ area }) => area,
  // Intersect the lines from their equations, then take half the cross product.
  verify: ({ lines }, value) => {
    const meet = (l, m) => {
      const det = l.a * m.b - m.a * l.b;
      return [(l.c * m.b - m.c * l.b) / det, (l.a * m.c - m.a * l.c) / det];
    };
    const [A, B, C] = [meet(lines[0], lines[2]), meet(lines[0], lines[1]), meet(lines[1], lines[2])];
    const cross = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
    return nearlyEqual(Math.abs(cross) / 2, value);
  },
  render({ pts, lines, area }) {
    const eq = ({ a, b, c }) => {
      const xs = a === 0 ? '' : `${a === 1 ? '' : a}x`;
      const ys = b === 0 ? '' : `${xs ? (b < 0 ? ' − ' : ' + ') : b < 0 ? '−' : ''}${Math.abs(b) === 1 ? '' : Math.abs(b)}y`;
      return `${xs}${ys} = ${minus(c)}`;
    };
    const pt = ([x, y]) => `(${minus(x)}, ${minus(y)})`;
    return {
      question: `What is the area of the triangle formed by the lines ${eq(lines[0])}, ${eq(lines[1])} and ${eq(lines[2])}?`,
      explanation: `Solving the lines in pairs gives the vertices ${pts.map(pt).join(', ')}. Area = ½ |x₁(y₂ − y₃) + x₂(y₃ − y₁) + x₃(y₁ − y₂)| = ${fmt(area)} square units.`,
      solutionSteps: [`Intersect each pair of lines: ${pts.map(pt).join(', ')}.`, `Apply ½ |x₁(y₂ − y₃) + x₂(y₃ − y₁) + x₃(y₁ − y₂)|.`, `Area = ${fmt(area)}.`],
      method: 'Vertices from pairs of lines, then the determinant (shoelace) formula.',
      hints: ['Each vertex lies on two of the lines.', 'Solve each pair of equations.', 'Use the shoelace formula on the three vertices.'],
      commonMistakes: ['Forgetting the ½.', 'Dropping the absolute value when the sum is negative.']
    };
  }
};

export const catHardTemplates = [meetAndFinish, leaveEarly, falseWeight, doubleReplacement, twoInstalments, fourthPowers, apBlocks, logQuadratic, powerRemainder, countPairs, bayesBags, hollowed, lineTriangle];
