/**
 * Maxima, minima and linear programming (maxima-minima).
 *
 * Answers come from utils/optimisation/lp.js (the vertex-or-ends rule, the
 * corner-point method by intersecting every pair of boundary lines, and a
 * full whole-number grid). Each `verify` takes another route: a quadratic or
 * a sum of moduli evaluated point by point across its range, a profit tried
 * at every whole number of price steps, a corner-point answer checked against
 * every whole-number point of the frame (every corner is a whole-number
 * point, so the two must agree), and a whole-number plan rebuilt column by
 * column, taking for each x the largest y every limit allows.
 */

import { fmt, gcd } from '../core.js';
import { cornerMethod, constraintText, integerOptimum, pointText, quadOnRange, piecewiseOnRange } from '../../utils/optimisation/lp.js';

const TOPIC = 'maxima-minima';
const num = (v) => (v < 0 ? `−${fmt(Math.abs(v))}` : fmt(v));
const rupees = (v) => `₹${fmt(v)}`;

/** "2x² − 12x + 23", with proper minus signs. */
function quadratic(a, b, c) {
  const lead = a === 1 ? 'x²' : a === -1 ? '−x²' : `${a < 0 ? '−' : ''}${Math.abs(a)}x²`;
  const mid = b === 0 ? '' : ` ${b < 0 ? '−' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}x`;
  const end = c === 0 ? '' : ` ${c < 0 ? '−' : '+'} ${Math.abs(c)}`;
  return lead + mid + end;
}

/** Every whole-number point of [0, size]² meeting every limit, checked here line by line. */
function gridBest(constraints, { p, q }, sense, size) {
  let best = null;
  for (let x = 0; x <= size; x++) {
    for (let y = 0; y <= size; y++) {
      const ok = constraints.every(({ a, b, op, c }) => (op === '<=' ? a * x + b * y <= c : a * x + b * y >= c));
      if (!ok) continue;
      const z = p * x + q * y;
      if (best === null || (sense === 'max' ? z > best : z < best)) best = z;
    }
  }
  return best;
}

const isWhole = (v) => Math.abs(v - Math.round(v)) < 1e-9;

/** The limit a·x + b·y op c whose boundary passes through two whole-number points, in lowest terms. */
function lineThrough([x1, y1], [x2, y2], op = '<=') {
  let a = y2 - y1;
  let b = x1 - x2;
  if (a < 0 || (a === 0 && b < 0)) [a, b] = [-a, -b];
  const g = gcd(a, b);
  a /= g;
  b /= g;
  return { a, b, op, c: a * x1 + b * y1 };
}
/** Steep (a, b) pairs, a > b; reversed they are shallow. */
const STEEP = [[2, 1], [3, 1], [3, 2], [4, 1], [4, 3], [5, 2], [5, 3]];
const frameFor = (m) => (m <= 8 ? 8 : m <= 10 ? 10 : 12);


const PRODUCTS = [
  { x: 'chairs', y: 'tables', m1: 'cutting', m2: 'polishing' },
  { x: 'shirts', y: 'jackets', m1: 'stitching', m2: 'finishing' },
  { x: 'lamps', y: 'fans', m1: 'assembly', m2: 'testing' },
  { x: 'bookshelves', y: 'cabinets', m1: 'machine A', m2: 'machine B' }
];

export const maximaMinimaTemplates = [
  /* ----------------------- a quadratic held to a range ----------------------- */
  {
    id: 'mm-gen-quad-range',
    version: 1,
    topicId: TOPIC,
    conceptId: 'mm-quadratic',
    difficulty: 'medium',
    type: 'numerical_input',
    formulaIds: ['mm-range-f', 'mm-vertex-f'],
    estimatedSeconds: 70,
    params(rng) {
      const a = rng.pick([1, 1, -1, -1, 2, -2]);
      const h = rng.int(-2, 8);
      const k = rng.int(-12, 20);
      const lo = rng.int(h - 5, h + 3);
      const hi = lo + rng.int(2, 6);
      const b = -2 * a * h;
      const c = a * h * h + k;
      if (Math.abs(c) > 99 || b === 0 || h === lo || h === hi) return null;
      // Ask for the extreme the vertex does not give when it is inside, or either one when it is outside.
      const inside = h > lo && h < hi;
      const ask = inside ? (a > 0 ? 'max' : 'min') : rng.pick(['max', 'min']);
      return { a, b, c, h, k, lo, hi, ask };
    },
    answer: ({ a, b, c, lo, hi, ask }) => quadOnRange({ a, b, c }, lo, hi)[ask],
    // Every half-unit from lo to hi, straight from a·x² + b·x + c.
    verify({ a, b, c, lo, hi, ask }, value) {
      const ys = [];
      for (let x = lo; x <= hi + 1e-9; x += 0.5) ys.push(a * x * x + b * x + c);
      return (ask === 'max' ? Math.max(...ys) : Math.min(...ys)) === value;
    },
    render({ a, b, c, h, k, lo, hi, ask }) {
      const f = (x) => a * x * x + b * x + c;
      const word = ask === 'max' ? 'largest' : 'smallest';
      const inside = h > lo && h < hi;
      const value = quadOnRange({ a, b, c }, lo, hi)[ask];
      const at = f(lo) === value ? lo : hi;
      const opens = a > 0 ? 'upward, so the vertex is the least value' : 'downward, so the vertex is the greatest value';
      return {
        question: `f(x) = ${quadratic(a, b, c)}. What is the ${word} value of f(x) for ${num(lo)} ≤ x ≤ ${num(hi)}?`,
        explanation: `The parabola opens ${opens}; its vertex is at x = −b ÷ 2a = ${num(h)}, where f = ${num(k)}. ${inside ? `The vertex is inside the range but gives the other extreme, so the ${word} value is at an end.` : `x = ${num(h)} is outside the range, so f only ${f(hi) > f(lo) ? 'rises' : 'falls'} from x = ${num(lo)} to x = ${num(hi)} and both extremes are at the ends.`} f(${num(lo)}) = ${num(f(lo))} and f(${num(hi)}) = ${num(f(hi))}, so the ${word} value is ${num(value)}, at x = ${num(at)}.`,
        solutionSteps: [`Vertex at x = ${num(h)}, f = ${num(k)} (${inside ? 'inside' : 'outside'} the range).`, `Ends: f(${num(lo)}) = ${num(f(lo))}, f(${num(hi)}) = ${num(f(hi))}.`, `The ${word} of the candidates: ${num(value)}.`],
        method: 'Check both ends, and the vertex if it lies inside the range.',
        hints: [`Where is the vertex, and is it inside ${num(lo)} ≤ x ≤ ${num(hi)}?`, `Work out f(${num(lo)}) and f(${num(hi)}).`],
        commonMistakes: [`Giving the vertex value ${num(k)} without checking whether it is the ${word} value on this range.`, 'Giving the x at which the extreme happens instead of the value of f.']
      };
    }
  },

  /* ------------------------------ best price ------------------------------ */
  {
    id: 'mm-gen-price-profit',
    version: 1,
    topicId: TOPIC,
    conceptId: 'mm-word',
    difficulty: 'medium',
    type: 'numerical_input',
    formulaIds: ['mm-price-f', 'mm-sc-price-midpoint'],
    unit: '₹',
    estimatedSeconds: 90,
    params(rng) {
      const dp = rng.pick([1, 2, 5, 10]);
      const m = rng.pick([2, 4, 5, 10, 20]);
      const km = rng.int(2, 16);
      const best = rng.int(1, 12);
      const kz = km + 2 * best;
      const cost = dp * rng.int(2, 30);
      const p0 = cost + km * dp;
      const n0 = kz * m;
      if (n0 > 2000 || p0 > 2000) return null;
      const item = rng.pick(['notebooks', 'cups of tea', 'movie tickets', 'plates of biryani', 'T-shirts', 'phone covers']);
      return { dp, m, cost, p0, n0, kz, item, ask: rng.pick(['price', 'profit']) };
    },
    answer({ dp, m, cost, p0, n0, ask }) {
      // The profit parabola is zero at price = cost and when sales reach zero; its peak is midway.
      const zero = p0 + (n0 / m) * dp;
      const price = (cost + zero) / 2;
      return ask === 'price' ? price : (price - cost) * (n0 - ((price - p0) / dp) * m);
    },
    // Try every whole number of price rises until sales reach zero.
    verify({ dp, m, cost, p0, n0, kz, ask }, value) {
      let best = -Infinity;
      let price = null;
      let ties = 0;
      for (let k = 0; k <= kz; k++) {
        const profit = (p0 + k * dp - cost) * (n0 - k * m);
        if (profit > best) [best, price, ties] = [profit, p0 + k * dp, 1];
        else if (profit === best) ties += 1;
      }
      return ties === 1 && (ask === 'price' ? price : best) === value;
    },
    render({ dp, m, cost, p0, n0, kz, item, ask }) {
      const zero = p0 + kz * dp;
      const price = (cost + zero) / 2;
      const k = (price - p0) / dp;
      const sold = n0 - k * m;
      const profit = (price - cost) * sold;
      return {
        question: `A stall sells ${fmt(n0)} ${item} a day at ${rupees(p0)} each. Each ${rupees(dp)} rise in price loses ${m} sales a day, and each one costs the stall ${rupees(cost)}. ${ask === 'price' ? 'At what price is the daily profit largest?' : 'What is the largest possible daily profit?'}`,
        explanation: `After k rises the price is ${rupees(p0)} + ${dp}k and sales are ${fmt(n0)} − ${m}k. Profit = (price − ${cost}) × sales, which is zero at price ${rupees(cost)} (no margin) and at ${rupees(zero)} (no sales, k = ${kz}). A parabola peaks midway between its zeros: price (${cost} + ${zero}) ÷ 2 = ${rupees(price)}, which is k = ${k} rises. Sales are then ${fmt(sold)} and profit ${rupees(price - cost)} × ${fmt(sold)} = ${rupees(profit)}.`,
        solutionSteps: [`Zero profit at ${rupees(cost)} and at ${rupees(zero)}.`, `Best price = (${cost} + ${zero}) ÷ 2 = ${rupees(price)}.`, `Sales ${fmt(sold)}, profit ${rupees(profit)}.`],
        method: 'Profit = margin × sales; the peak is midway between the two zero-profit prices.',
        hints: ['At what price does the margin become zero? At what price do sales become zero?', 'The best price is midway between those two prices.'],
        commonMistakes: [`Leaving out the ${rupees(cost)} cost, which finds the price for the largest revenue instead.`, `Halving the distance from today's price ${rupees(p0)} instead of from the cost.`]
      };
    }
  },

  /* ----------------------- corner-point method: maximum ----------------------- */
  {
    id: 'mm-gen-lp-corner',
    version: 1,
    topicId: TOPIC,
    conceptId: 'mm-lp-region',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['mm-corner-f'],
    formatValue: (v) => fmt(v),
    estimatedSeconds: 90,
    params(rng) {
      // Build the region from its corners: (X0, 0), the crossing (u, v) and (0, Y0), all whole numbers.
      const u = rng.int(2, 7);
      const v = rng.int(2, 7);
      const X0 = u + rng.int(1, 5);
      const Y0 = v + rng.int(1, 5);
      // The crossing stands well clear of the line joining the two axis corners, so the region is not a sliver.
      if (u / X0 + v / Y0 < 1.2 || X0 > 12 || Y0 > 12) return null;
      const constraints = [lineThrough([X0, 0], [u, v]), lineThrough([0, Y0], [u, v])];
      if (constraints.some(({ a, b }) => a > 9 || b > 9)) return null;
      if (rng.chance(0.35)) {
        // A third limit x ≤ X cutting the corner (X0, 0) off.
        const X = rng.int(u + 1, X0 - 1);
        if (X <= u || X >= X0) return null;
        constraints.push({ a: 1, b: 0, op: '<=', c: X });
      }
      const corners = cornerMethod(constraints, { p: 1, q: 1 }).corners;
      if (corners.length !== constraints.length + 2) return null;
      if (!corners.every(([x, y]) => isWhole(x) && isWhole(y))) return null;
      const p = rng.int(1, 9);
      const q = rng.int(1, 9);
      if (gcd(p, q) !== 1) return null;
      const lp = cornerMethod(constraints, { p, q }, 'max');
      if (lp.bestCorners.length !== 1) return null;
      const frame = frameFor(Math.max(...corners.flat()));
      return { constraints, p, q, frame };
    },
    answer: ({ constraints, p, q }) => cornerMethod(constraints, { p, q }, 'max').best,
    distractors({ constraints, p, q }) {
      const lp = cornerMethod(constraints, { p, q }, 'max');
      const xMax = Math.max(...lp.corners.map((c) => c[0]));
      const yMax = Math.max(...lp.corners.map((c) => c[1]));
      return [
        { value: p * xMax + q * yMax, why: 'the largest x and the largest y taken together' },
        ...lp.corners.map((pt, i) => ({ value: lp.values[i], why: `the value at ${pointText(pt)}` })).filter((d) => d.value > 0).sort((m, n) => n.value - m.value)
      ];
    },
    // Every whole-number point of the frame (all corners are whole-number points).
    verify: ({ constraints, p, q, frame }, value) => gridBest(constraints, { p, q }, 'max', frame) === value,
    render({ constraints, p, q, frame }) {
      const lp = cornerMethod(constraints, { p, q }, 'max');
      const list = constraints.map(constraintText).join(', ');
      const table = lp.corners.map((pt, i) => `${pointText(pt)} → ${fmt(lp.values[i])}`).join(', ');
      const best = pointText(lp.bestCorners[0]);
      return {
        question: `The figure shows the region given by ${list}, x ≥ 0 and y ≥ 0. What is the maximum value of Z = ${p === 1 ? '' : p}x + ${q === 1 ? '' : q}y on this region?`,
        figure: {
          type: 'feasible',
          x: { max: frame, step: 2 },
          y: { max: frame, step: 2 },
          constraints,
          caption: 'The feasible region',
          ariaSummary: `A shaded region bounded by ${list} and the axes, with corners ${lp.corners.map(pointText).join(', ')}.`
        },
        explanation: `A linear Z is largest at a corner of the region. Corners and Z = ${p}x + ${q}y: ${table}. The largest is ${fmt(lp.best)}, at ${best}.`,
        solutionSteps: [`Corners: ${lp.corners.map(pointText).join(', ')}.`, `Z at each: ${lp.values.map((z) => fmt(z)).join(', ')}.`, `Maximum ${fmt(lp.best)} at ${best}.`],
        method: 'Corner-point method: evaluate Z at every corner and take the largest.',
        hints: ['The maximum is at a corner. List the corners first.', 'A corner between two slanting lines comes from solving their equations together.'],
        commonMistakes: ['Taking the largest x and the largest y together, a point outside the region.', 'Stopping at the first corner checked instead of comparing all of them.']
      };
    }
  },

  /* ----------------------- corner-point method: minimum ----------------------- */
  {
    id: 'mm-gen-lp-min',
    version: 1,
    topicId: TOPIC,
    conceptId: 'mm-lp-region',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['mm-unbounded-f', 'mm-corner-f'],
    formatValue: (v) => rupees(v),
    estimatedSeconds: 100,
    params(rng) {
      // The open region's corners (0, Y0), the crossing (u, v) and (X0, 0), all whole numbers.
      const u = rng.int(2, 6);
      const v = rng.int(2, 6);
      const X0 = u + rng.int(2, 8);
      const Y0 = v + rng.int(2, 8);
      if (u / X0 + v / Y0 > 0.8 || X0 > 12 || Y0 > 12) return null;
      const constraints = [lineThrough([0, Y0], [u, v], '>='), lineThrough([X0, 0], [u, v], '>=')];
      if (constraints.some(({ a, b }) => a > 9 || b > 9)) return null;
      const corners = cornerMethod(constraints, { p: 1, q: 1 }, 'min').corners;
      if (corners.length !== 3) return null;
      // Costs whose ratio lies between the slopes of the two lines, so the crossing is cheapest.
      const q = 5 * rng.int(2, 12);
      const lo = Math.floor(((v / (X0 - u)) * q) / 5) + 1;
      const hi = Math.ceil((((Y0 - v) / u) * q) / 5) - 1;
      if (lo > hi) return null;
      const p = 5 * rng.int(lo, hi);
      const lp = cornerMethod(constraints, { p, q }, 'min');
      if (lp.bestCorners.length !== 1 || lp.bestCorners[0][0] === 0 || lp.bestCorners[0][1] === 0) return null;
      const frame = frameFor(Math.max(...corners.flat()));
      return { constraints, p, q, frame, names: rng.pick([['A', 'B'], ['P', 'Q'], ['G', 'H']]) };
    },
    answer: ({ constraints, p, q }) => cornerMethod(constraints, { p, q }, 'min').best,
    distractors({ constraints, p, q }) {
      const lp = cornerMethod(constraints, { p, q }, 'min');
      // The cheapest way to meet one need alone (on an axis), which misses the other.
      const alone = constraints.map(({ a, b, c }) => Math.min((p * c) / a, (q * c) / b));
      return [
        ...lp.corners.map((pt, i) => ({ value: lp.values[i], why: `the cost at ${pointText(pt)}` })),
        ...alone.filter(isWhole).map((value) => ({ value, why: 'meets only one of the two needs' })),
        { value: q * lp.bestCorners[0][0] + p * lp.bestCorners[0][1], why: 'the two prices swapped' }
      ];
    },
    verify: ({ constraints, p, q, frame }, value) => gridBest(constraints, { p, q }, 'min', frame) === value,
    render({ constraints, p, q, frame, names: [X, Y] }) {
      const lp = cornerMethod(constraints, { p, q }, 'min');
      const [n1, n2] = constraints;
      const table = lp.corners.map((pt, i) => `${pointText(pt)} → ${rupees(lp.values[i])}`).join(', ');
      return {
        question: `A mix uses x kg of ${X} and y kg of ${Y}. Each kg of ${X} gives ${n1.a} units of vitamin and ${n2.a} of mineral; each kg of ${Y} gives ${n1.b} of vitamin and ${n2.b} of mineral. The mix needs at least ${n1.c} units of vitamin and ${n2.c} of mineral. ${X} costs ${rupees(p)} a kg and ${Y} ${rupees(q)} a kg. What is the least cost of a mix that meets both needs?`,
        figure: {
          type: 'feasible',
          x: { max: frame, step: 2 },
          y: { max: frame, step: 2 },
          constraints: [
            { ...n1, label: `${constraintText(n1)} (vitamin)` },
            { ...n2, label: `${constraintText(n2)} (mineral)` }
          ],
          caption: 'Mixes that meet both needs (the region goes on beyond the frame)',
          ariaSummary: `An open region above the lines ${constraintText(n1).replace('≥', '=')} and ${constraintText(n2).replace('≥', '=')}, with corners ${lp.corners.map(pointText).join(', ')}.`
        },
        explanation: `Needs: ${constraintText(n1)} and ${constraintText(n2)}. The region is open, but both costs are positive, so the least cost is at a corner. Cost ${p}x + ${q}y at the corners: ${table}. The least is ${rupees(lp.best)} at ${pointText(lp.bestCorners[0])}.`,
        solutionSteps: [`Vitamin: ${constraintText(n1)}. Mineral: ${constraintText(n2)}.`, `Corners: ${lp.corners.map(pointText).join(', ')}.`, `Cost at each: ${lp.values.map(rupees).join(', ')}. Least ${rupees(lp.best)}.`],
        method: 'A positive cost over an "at least" region is least at a corner.',
        hints: ['Write one "at least" inequality for each need.', 'Find where the two lines cross, then compare the cost at the three corners.'],
        commonMistakes: ['A cheaper mix that meets only one of the two needs.', 'Using only one ingredient (a corner on an axis) without checking the crossing point.']
      };
    }
  },

  /* ------------------------- whole-number production ------------------------- */
  {
    id: 'mm-gen-lp-integer',
    version: 1,
    topicId: TOPIC,
    conceptId: 'mm-lp-integer',
    difficulty: 'complex',
    type: 'numerical_input',
    formulaIds: ['mm-integer-f', 'mm-corner-f'],
    unit: '₹',
    estimatedSeconds: 150,
    params(rng) {
      // One steep and one shallow limit, crossing inside the frame, and a profit
      // line whose slope lies between theirs, so the crossing is the best corner.
      const [a1, b1] = rng.pick(STEEP);
      const [b2, a2] = rng.pick(STEEP);
      const c1 = rng.int(12, 40);
      const c2 = rng.int(12, 40);
      if (!(c1 / a1 < c2 / a2 && c2 / b2 < c1 / b1)) return null;
      const qq = rng.int(3, 9);
      const lo = Math.floor((qq * a2) / b2) + 1;
      const hi = Math.ceil((qq * a1) / b1) - 1;
      if (lo > hi) return null;
      const p = rng.int(lo, hi) * 10;
      const q = qq * 10;
      const constraints = [
        { a: a1, b: b1, op: '<=', c: c1 },
        { a: a2, b: b2, op: '<=', c: c2 }
      ];
      const lp = cornerMethod(constraints, { p, q }, 'max');
      if (lp.corners.length !== 4 || lp.bestCorners.length !== 1) return null;
      const [x, y] = lp.bestCorners[0];
      if (isWhole(x) || isWhole(y) || x < 1 || y < 1) return null;
      const whole = integerOptimum(constraints, { p, q }, 'max', 40);
      const down = p * Math.floor(x) + q * Math.floor(y);
      // Only plans where rounding the corner down is not the answer.
      if (whole.at.length !== 1 || whole.best === down) return null;
      // The best whole plan lies near the corner, off the axes.
      const [wx, wy] = whole.at[0];
      if (wx < 1 || wy < 1 || Math.abs(wx - x) + Math.abs(wy - y) > 4) return null;
      return { constraints, p, q, names: rng.pick(PRODUCTS) };
    },
    answer: ({ constraints, p, q }) => integerOptimum(constraints, { p, q }, 'max', 40).best,
    // Column by column: for each x, the largest whole y every limit allows.
    verify({ constraints, p, q }, value) {
      let best = -Infinity;
      for (let x = 0; x <= 40; x++) {
        const y = Math.min(...constraints.map(({ a, b, c }) => Math.floor((c - a * x) / b + 1e-9)));
        if (y < 0) break;
        best = Math.max(best, p * x + q * y);
      }
      return best === value;
    },
    render({ constraints, p, q, names }) {
      const [l1, l2] = constraints;
      const lp = cornerMethod(constraints, { p, q }, 'max');
      const [x, y] = lp.bestCorners[0];
      const whole = integerOptimum(constraints, { p, q }, 'max', 40);
      const [wx, wy] = whole.at[0];
      const down = [Math.floor(x), Math.floor(y)];
      const fx = Number(x.toFixed(2));
      const fy = Number(y.toFixed(2));
      return {
        question: `A unit makes x ${names.x} and y ${names.y} a week. Each of the ${names.x} needs ${l1.a} hour${l1.a > 1 ? 's' : ''} of ${names.m1} and ${l2.a} hour${l2.a > 1 ? 's' : ''} of ${names.m2}; each of the ${names.y} needs ${l1.b} hour${l1.b > 1 ? 's' : ''} of ${names.m1} and ${l2.b} hour${l2.b > 1 ? 's' : ''} of ${names.m2}. There are ${l1.c} hours of ${names.m1} and ${l2.c} hours of ${names.m2} a week, and only whole items can be made. The profit is ${rupees(p)} on each of the ${names.x} and ${rupees(q)} on each of the ${names.y}. What is the largest possible weekly profit?`,
        explanation: `Limits: ${constraintText(l1)} and ${constraintText(l2)}. The best corner is where the lines cross, at about (${fmt(fx)}, ${fmt(fy)}), worth about ${rupees(Math.round(lp.best))}, but it is not a whole-number plan. Rounding down to ${pointText(down)} gives ${rupees(p * down[0] + q * down[1])}, which is allowed but not the best. Checking whole-number points near the corner along the two lines, the best is ${pointText([wx, wy])}: ${names.m1} ${l1.a * wx + l1.b * wy} ≤ ${l1.c} and ${names.m2} ${l2.a * wx + l2.b * wy} ≤ ${l2.c}, profit ${rupees(whole.best)}.`,
        solutionSteps: [`${names.m1}: ${constraintText(l1)}; ${names.m2}: ${constraintText(l2)}.`, `Best corner ≈ (${fmt(fx)}, ${fmt(fy)}), not whole.`, `Rounding down: ${pointText(down)} → ${rupees(p * down[0] + q * down[1])}.`, `Best whole plan ${pointText([wx, wy])} → ${rupees(whole.best)}.`],
        method: 'Use the fractional corner as a ceiling, then check whole points near it along the binding lines.',
        hints: ['Find the corner where the two lines cross. Is it a whole-number point?', 'Check whole points one step either side of the corner along each line.'],
        commonMistakes: ['Giving the profit at the fractional corner, which needs part of an item.', 'Rounding the corner down and stopping there.']
      };
    }
  },

  /* ------------------------- a sum of moduli on a range ------------------------- */
  {
    id: 'mm-gen-modulus-range',
    version: 1,
    topicId: TOPIC,
    conceptId: 'mm-piecewise',
    difficulty: 'medium',
    type: 'numerical_input',
    formulaIds: ['mm-piecewise-f'],
    estimatedSeconds: 80,
    params(rng) {
      const a = rng.int(0, 5);
      const b = a + rng.int(2, 6);
      const c = b + rng.int(2, 6);
      const ask = rng.pick(['min', 'min', 'max']);
      let lo;
      let hi;
      if (ask === 'min') {
        // The middle point b, where the sum is least overall, is left out of the range.
        if (rng.chance(0.5)) {
          lo = b + rng.int(1, 3);
          hi = lo + rng.int(2, 5);
        } else {
          hi = b - rng.int(1, 3);
          lo = hi - rng.int(2, 5);
        }
      } else {
        lo = rng.int(a - 3, b);
        hi = rng.int(b + 1, c + 3);
      }
      return { pts: [a, b, c], lo, hi, ask };
    },
    answer({ pts, lo, hi, ask }) {
      const f = (x) => pts.reduce((s, p) => s + Math.abs(x - p), 0);
      return piecewiseOnRange(f, pts, lo, hi)[ask];
    },
    // Every quarter-unit across the range, the distances added one by one.
    verify({ pts, lo, hi, ask }, value) {
      const ys = [];
      for (let x = lo; x <= hi + 1e-9; x += 0.25) {
        let s = 0;
        for (const p of pts) s += x > p ? x - p : p - x;
        ys.push(s);
      }
      return (ask === 'max' ? Math.max(...ys) : Math.min(...ys)) === value;
    },
    render({ pts: [a, b, c], lo, hi, ask }) {
      const f = (x) => Math.abs(x - a) + Math.abs(x - b) + Math.abs(x - c);
      const term = (p) => (p === 0 ? '|x|' : `|x − ${p}|`);
      const expr = `${term(a)} + ${term(b)} + ${term(c)}`;
      const word = ask === 'max' ? 'largest' : 'least';
      const value = piecewiseOnRange(f, [a, b, c], lo, hi)[ask];
      const inner = [a, b, c].filter((p) => p > lo && p < hi);
      const cands = [lo, ...inner, hi];
      return {
        question: `What is the ${word} value of ${expr} for ${num(lo)} ≤ x ≤ ${num(hi)}?`,
        explanation: `${expr} is made of straight pieces with corners at x = ${a}, ${b} and ${c}, so its ${word} value on a range is at a corner inside the range or at an end. ${ask === 'min' ? `Over all x the sum of distances is least at the middle point x = ${b} (value ${f(b)}), but ${b} is outside the range. ` : ''}Candidates: ${cands.map((x) => `f(${num(x)}) = ${f(x)}`).join(', ')}. The ${word} is ${value}.`,
        solutionSteps: [`Corners at ${a}, ${b}, ${c}; range ${num(lo)} to ${num(hi)}.`, `Values: ${cands.map((x) => `f(${num(x)}) = ${f(x)}`).join(', ')}.`, `${word[0].toUpperCase()}${word.slice(1)}: ${value}.`],
        method: 'A bent line is extreme only at a corner or an end of the range.',
        hints: [`Which of the corners x = ${a}, ${b} and ${c} lie inside the range?`, 'Work out the sum at the ends of the range and at any corner inside it.'],
        commonMistakes: [`Using the middle point x = ${b} even when the range leaves it out.`, 'Giving the x at which the extreme happens instead of the value.']
      };
    }
  }
];
