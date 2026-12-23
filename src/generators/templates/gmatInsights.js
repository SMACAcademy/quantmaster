/**
 * GMAT Data Insights formats (types in utils/questionParts.js):
 *
 *   gm-tp-*  two-part analysis: one list of choices, two linked answers
 *   gm-ta-*  table analysis: a table to sort and three Yes/No statements
 *   gm-gi-*  graphics interpretation: a graph and two sentences to complete
 *   gm-ds-*  two-statement data sufficiency in words, all five answers equally likely
 *
 * Multi-source reasoning is in gmatSources.js. As everywhere, `verify` works the
 * answer out a second way: for two-part questions it also tries every pair of
 * choices, so exactly one pair can be marked right.
 */

import { fmt, nearlyEqual } from '../core.js';
import { DS_CHOICES } from '../../utils/reasoning/sufficiency.js';
import { pickNames } from './reasoningShared.js';

const ascending = (list) => [...new Set(list)].sort((a, b) => a - b);

/**
 * Six numeric choices holding every number in `must`: near misses first, then
 * steps around them. Null when they cannot be made distinct and positive.
 */
function choicesAround(must, near, step, rng, count = 6) {
  const out = new Set(must);
  for (const value of near) if (out.size < count && value > 0 && Number.isInteger(value)) out.add(value);
  for (let i = 0; out.size < count && i < 40; i++) {
    const value = rng.pick(must) + rng.pick([-3, -2, -1, 1, 2, 3]) * step;
    if (value > 0 && Number.isInteger(value)) out.add(value);
  }
  return out.size === count ? ascending([...out]) : null;
}

/** The first result `make` gives in `tries` goes, or null: for graphs whose conditions few random draws meet. */
function firstOf(tries, make) {
  for (let i = 0; i < tries; i++) {
    const result = make();
    if (result) return result;
  }
  return null;
}

/** The ordered pairs of choices that satisfy `holds`. */
const pairsThat = (choices, holds) => choices.flatMap((x) => choices.map((y) => [x, y])).filter(([x, y]) => holds(x, y));

/* ================================ two-part analysis ================================ */

/** A two-part template on numbers. `spec.setup(rng)` gives { x, y, near, step, … }; `spec.holds(p, x, y)` tests a pair. */
function twoPart(spec) {
  const show = spec.show || ((v) => fmt(v));
  return {
    version: 1,
    type: 'two_part',
    tags: ['gmat', 'two-part'],
    ...spec.meta,
    params: (rng) =>
      firstOf(40, () => {
        const p = spec.setup(rng);
        if (!p) return null;
        const choices = p.choices || choicesAround([p.x, p.y], p.near || [], p.step, rng);
        if (!choices || !choices.includes(p.x) || !choices.includes(p.y)) return null;
        if (pairsThat(choices, (x, y) => spec.holds(p, x, y)).length !== 1) return null;
        return { ...p, choices };
      }),
    answer: ({ x, y }) => [show(x), show(y)],
    verify(p, value) {
      const pairs = pairsThat(p.choices, (x, y) => spec.holds(p, x, y));
      return pairs.length === 1 && show(pairs[0][0]) === value[0] && show(pairs[0][1]) === value[1];
    },
    render(p) {
      const text = spec.text(p);
      const options = p.choices.map(show);
      return { ...text, parts: spec.columns(p).map((column) => ({ text: column, options })) };
    }
  };
}

const twoPartTemplates = [
  twoPart({
    meta: { id: 'gm-tp-investment', topicId: 'simple-interest', conceptId: 'si-applications', difficulty: 'medium', formulaIds: ['si-basic'], estimatedSeconds: 120 },
    setup(rng) {
      const x = rng.int(4, 26) * 1000;
      const y = rng.int(4, 26) * 1000;
      const [r1, r2] = rng.pick([[5, 8], [6, 9], [6, 10], [7, 11], [8, 12], [5, 9]]);
      if (x === y) return null;
      const total = x + y;
      return { x, y, r1, r2, total, interest: (x * r1 + y * r2) / 100, near: [total / 2], step: 1000 };
    },
    holds: ({ total, interest, r1, r2 }, x, y) => x + y === total && nearlyEqual((x * r1 + y * r2) / 100, interest),
    show: (v) => `₹${fmt(v)}`,
    columns: ({ r1, r2 }) => [`Amount at ${r1}%`, `Amount at ${r2}%`],
    text: ({ x, y, r1, r2, total, interest }) => ({
      context: `Farah puts ₹${fmt(total)} into two deposits for one year. One pays simple interest at ${r1}% a year and the other at ${r2}% a year. At the end of the year the two deposits together earn ₹${fmt(interest)} in interest.`,
      question: 'Select the amount put into each deposit.',
      explanation: `If all ₹${fmt(total)} earned ${r1}%, the interest would be ₹${fmt((total * r1) / 100)}. The extra ₹${fmt(interest - (total * r1) / 100)} comes from the ${r2 - r1}% more that the second deposit pays, so that deposit is ₹${fmt(y)} and the other is ₹${fmt(x)}.`,
      solutionSteps: [`All at ${r1}%: ₹${fmt((total * r1) / 100)}.`, `Extra interest: ₹${fmt(interest)} − ₹${fmt((total * r1) / 100)} = ₹${fmt(interest - (total * r1) / 100)}.`, `Amount at ${r2}% = extra ÷ ${r2 - r1}% = ₹${fmt(y)}.`, `Amount at ${r1}% = ₹${fmt(total)} − ₹${fmt(y)} = ₹${fmt(x)}.`],
      method: 'Suppose all the money earns the lower rate; the extra interest shows how much earns the higher one.',
      hints: ['The two answers must add up to the total invested.', `What would the interest be if all of it earned ${r1}%?`],
      commonMistakes: ['Picking two amounts that add up correctly but swapping the rates.']
    })
  }),

  twoPart({
    meta: { id: 'gm-tp-stream', topicId: 'boats-streams', conceptId: 'bs-solve', difficulty: 'medium', formulaIds: ['bs-solve-f'], estimatedSeconds: 110 },
    setup(rng) {
      const x = rng.int(9, 24);
      const y = rng.int(2, 7);
      const t1 = rng.int(2, 4);
      const t2 = rng.int(2, 5);
      return { x, y, t1, t2, down: (x + y) * t1, up: (x - y) * t2, near: rng.shuffle([x + y, x - y, x + 2, x + 4, y + 2]).slice(0, 3), step: 1 };
    },
    holds: ({ down, up, t1, t2 }, x, y) => (x + y) * t1 === down && (x - y) * t2 === up,
    show: (v) => `${v} km/hr`,
    columns: () => ['Boat in still water', 'Stream'],
    text: ({ x, y, t1, t2, down, up }) => ({
      context: `A ferry covers ${down} km downstream in ${t1} hours and ${up} km upstream in ${t2} hours. Its speed in still water and the speed of the stream do not change.`,
      question: 'Select the speed of the ferry in still water and the speed of the stream.',
      explanation: `Downstream the ferry makes ${down} ÷ ${t1} = ${x + y} km/hr and upstream ${up} ÷ ${t2} = ${x - y} km/hr. Half the sum is the ferry’s own speed, ${x} km/hr; half the difference is the stream, ${y} km/hr.`,
      solutionSteps: [`Downstream speed = ${down} ÷ ${t1} = ${x + y} km/hr.`, `Upstream speed = ${up} ÷ ${t2} = ${x - y} km/hr.`, `Ferry = (${x + y} + ${x - y}) ÷ 2 = ${x} km/hr.`, `Stream = (${x + y} − ${x - y}) ÷ 2 = ${y} km/hr.`],
      method: 'Half the sum of the two speeds is the boat; half the difference is the stream.',
      hints: ['Find the speed each way first.', 'The stream adds to the boat’s speed one way and takes away the same amount the other way.'],
      commonMistakes: ['Choosing the downstream speed as the speed in still water: the list includes it on purpose.']
    })
  }),

  twoPart({
    meta: { id: 'gm-tp-charges', topicId: 'linear-equations', conceptId: 'le-word', difficulty: 'medium', formulaIds: ['le-word-f'], estimatedSeconds: 110 },
    setup(rng) {
      const x = rng.int(6, 24) * 5;
      const y = rng.int(3, 14) * 5;
      const a = rng.int(2, 6);
      const b = a + rng.int(3, 6);
      if (x === y) return null;
      return { x, y, a, b, costA: x + a * y, costB: x + b * y, near: [Math.round((x + a * y) / a / 5) * 5, x + y], step: 5 };
    },
    holds: ({ a, b, costA, costB }, x, y) => x + a * y === costA && x + b * y === costB,
    show: (v) => `₹${v}`,
    columns: () => ['Fixed charge', 'Charge per kg'],
    text: ({ x, y, a, b, costA, costB }) => ({
      context: `A courier company charges a fixed amount for each parcel plus an amount for every kilogram. A ${a} kg parcel costs ₹${costA} and a ${b} kg parcel costs ₹${costB}.`,
      question: 'Select the fixed charge and the charge per kilogram.',
      explanation: `The second parcel is ${b - a} kg heavier and costs ₹${costB - costA} more, so each kilogram costs ₹${y}. The ${a} kg parcel then has ₹${a * y} for weight, leaving a fixed charge of ₹${x}.`,
      solutionSteps: [`Extra weight: ${b} − ${a} = ${b - a} kg; extra cost: ₹${costB} − ₹${costA} = ₹${costB - costA}.`, `Per kg: ₹${costB - costA} ÷ ${b - a} = ₹${y}.`, `Fixed: ₹${costA} − ${a} × ₹${y} = ₹${x}.`],
      method: 'Subtract the two bills: the fixed charge cancels and leaves only the weight.',
      hints: ['What is the same in both bills?', 'The difference between the bills is due to weight alone.'],
      commonMistakes: ['Dividing one bill by its weight, which spreads the fixed charge over the kilograms.']
    })
  }),

  twoPart({
    meta: { id: 'gm-tp-catch-up', topicId: 'linear-equations', conceptId: 'le-word', difficulty: 'complex', formulaIds: ['le-word-f'], estimatedSeconds: 140 },
    setup(rng) {
      const n = rng.int(4, 10);
      const gap = rng.int(3, 12) * 10; // x − y
      const y = rng.int(4, 20) * 10;
      const x = y + gap;
      const small = rng.int(20, 60) * 100;
      const choices = new Set([x, y]);
      for (let i = 0; choices.size < 6 && i < 40; i++) choices.add(rng.int(3, 34) * 10);
      return { x, y, n, small, big: small + n * gap, choices: ascending([...choices]) };
    },
    holds: ({ small, big, n }, x, y) => small + n * x === big + n * y,
    columns: () => ['Added each year in Asha Nagar', 'Added each year in Bel Park'],
    text: ({ x, y, n, small, big }) => ({
      context: `Asha Nagar has ${fmt(small)} residents and Bel Park has ${fmt(big)}. Each adds the same number of residents every year as in the year before. In exactly ${n} years the two will have equal numbers of residents.`,
      question: 'Select the number added each year in Asha Nagar and the number added each year in Bel Park that are together consistent with this. Make only two selections, one in each column.',
      explanation: `Asha Nagar has to make up ${fmt(big)} − ${fmt(small)} = ${fmt(big - small)} residents in ${n} years, so it must add ${(big - small) / n} more a year than Bel Park. Only ${x} and ${y} in the list differ by ${(big - small) / n}, with Asha Nagar the larger.`,
      solutionSteps: [`Gap now: ${fmt(big)} − ${fmt(small)} = ${fmt(big - small)}.`, `It closes in ${n} years, so by ${(big - small) / n} a year.`, `The pair that differs by ${(big - small) / n}: ${x} and ${y}.`, `The smaller town adds the larger number: Asha Nagar ${x}, Bel Park ${y}.`],
      method: 'You cannot find either number alone: find the relation between them, then scan the list for the pair that fits.',
      hints: ['How fast must the gap between the two close?', 'Look for two numbers in the list with that difference.'],
      commonMistakes: ['Giving the larger number to the town that is already larger.', 'Trying to find each number separately.']
    })
  }),

  twoPart({
    meta: { id: 'gm-tp-machines', topicId: 'time-and-work', conceptId: 'tw-combined', difficulty: 'complex', formulaIds: ['tw-combined-formula'], estimatedSeconds: 140 },
    setup(rng) {
      const x = rng.int(8, 30) * 5;
      const y = rng.int(8, 30) * 5;
      if (x === y) return null;
      const h = rng.int(2, 6);
      const p = rng.int(2, 7);
      const q = rng.int(2, 7);
      if (p === q) return null;
      return { x, y, h, p, q, together: (x + y) * h, apart: x * p + y * q, near: [(x + y) / 2], step: 5 };
    },
    holds: ({ h, p, q, together, apart }, x, y) => (x + y) * h === together && x * p + y * q === apart,
    show: (v) => `${v}`,
    columns: () => ['Machine A, bottles an hour', 'Machine B, bottles an hour'],
    text: ({ x, y, h, p, q, together, apart }) => ({
      context: `Machines A and B fill bottles, each at its own steady rate. Running together for ${h} hours they fill ${fmt(together)} bottles. On another day A runs alone for ${p} hours and then B runs alone for ${q} hours, and they fill ${fmt(apart)} bottles.`,
      question: 'Select the rate of machine A and the rate of machine B.',
      explanation: `Together they fill ${fmt(together)} ÷ ${h} = ${x + y} bottles an hour. With A at a and B at ${x + y} − a, ${p}a + ${q}(${x + y} − a) = ${fmt(apart)}, which gives a = ${x} and so B = ${y}.`,
      solutionSteps: [`A + B = ${fmt(together)} ÷ ${h} = ${x + y}.`, `${p}A + ${q}B = ${fmt(apart)}.`, `${Math.min(p, q)}(A + B) = ${fmt(Math.min(p, q) * (x + y))}, so the other ${Math.abs(p - q)} hours of ${p > q ? 'A' : 'B'} fill ${fmt(apart - Math.min(p, q) * (x + y))}.`, `${p > q ? 'A' : 'B'} = ${p > q ? x : y} and ${p > q ? 'B' : 'A'} = ${p > q ? y : x}.`],
      method: 'Keep only the pairs with the right total rate, then test them in the second fact.',
      hints: ['What do the two machines fill together in one hour?', 'Which pairs in the list add up to that?'],
      commonMistakes: ['Stopping at a pair that adds up correctly without checking the second day.', 'Swapping A and B.']
    })
  }),

  twoPart({
    meta: { id: 'gm-tp-groups', topicId: 'averages', conceptId: 'avg-combined', difficulty: 'medium', formulaIds: ['avg-combined-formula'], estimatedSeconds: 120 },
    setup(rng) {
      const x = rng.int(4, 18) * 2;
      const y = rng.int(4, 18) * 2;
      if (x === y) return null;
      const m1 = rng.int(55, 75);
      const m2 = m1 + rng.int(4, 15);
      const mean = (x * m1 + y * m2) / (x + y);
      if (!nearlyEqual(mean * 10, Math.round(mean * 10))) return null;
      return { x, y, m1, m2, mean: Math.round(mean * 10) / 10, total: x + y, near: [(x + y) / 2], step: 2 };
    },
    holds: ({ total, mean, m1, m2 }, x, y) => x + y === total && nearlyEqual((x * m1 + y * m2) / (x + y), mean),
    show: (v) => `${v}`,
    columns: () => ['Employees in Sales', 'Employees in Support'],
    text: ({ x, y, m1, m2, mean, total }) => ({
      context: `All ${total} employees of a company’s Sales and Support teams took a course test. The average score was ${m1} in Sales, ${m2} in Support and ${fmt(mean)} over both teams.`,
      question: 'Select the number of employees in Sales and the number in Support.',
      explanation: `The overall average is ${fmt(mean - m1)} above Sales and ${fmt(m2 - mean)} below Support, so the team sizes are in the ratio ${fmt(m2 - mean)} : ${fmt(mean - m1)}. Sharing ${total} in that ratio gives ${x} in Sales and ${y} in Support.`,
      solutionSteps: [`Distance from Sales: ${fmt(mean)} − ${m1} = ${fmt(mean - m1)}.`, `Distance from Support: ${m2} − ${fmt(mean)} = ${fmt(m2 - mean)}.`, `Sales : Support = ${fmt(m2 - mean)} : ${fmt(mean - m1)}.`, `Of ${total}: ${x} and ${y}.`],
      method: 'The overall average sits nearer the bigger team; the distances, swapped, give the ratio.',
      hints: ['Which team is the overall average closer to? That team is bigger.', 'The two answers add up to the total.'],
      commonMistakes: ['Using the distances the wrong way round, which swaps the two teams.']
    })
  }),

  twoPart({
    meta: { id: 'gm-tp-markup', topicId: 'profit-loss-discount', conceptId: 'pl-applications', difficulty: 'complex', formulaIds: ['pl-markup-discount'], estimatedSeconds: 150 },
    setup(rng) {
      const pool = [5, 10, 15, 20, 25, 30, 35, 40, 50, 60, 75, 80];
      const x = rng.pick(pool.filter((v) => v >= 20));
      const y = rng.pick(pool.filter((v) => v <= 40));
      if (x === y) return null;
      const gain = ((100 + x) * (100 - y)) / 100 - 100;
      if (gain <= 0 || !Number.isInteger(gain)) return null;
      const choices = new Set([x, y]);
      for (let i = 0; choices.size < 6 && i < 40; i++) choices.add(rng.pick(pool));
      return { x, y, gain, choices: ascending([...choices]) };
    },
    holds: ({ gain }, x, y) => (100 + x) * (100 - y) === 100 * (100 + gain),
    show: (v) => `${v}%`,
    columns: () => ['Markup', 'Discount'],
    text: ({ x, y, gain }) => ({
      context: `A shop marks every item up by a fixed percentage of its cost and then sells it at a fixed percentage discount on the marked price. On every item it makes a profit of exactly ${gain}% of the cost.`,
      question: 'Select the markup and the discount that are together consistent with this. Make only two selections, one in each column.',
      explanation: `Take a cost of ₹100. A markup of ${x}% makes the price ₹${100 + x}, and ${y}% off that is ₹${fmt(((100 + x) * y) / 100)}, so the item sells for ₹${100 + gain}: a profit of ${gain}%. No other pair in the list gives this.`,
      solutionSteps: [`With a cost of 100, the selling price must be ${100 + gain}.`, `So (100 + markup) × (100 − discount) = ${fmt(100 * (100 + gain))}.`, `${100 + x} × ${100 - y} = ${fmt((100 + x) * (100 - y))}: markup ${x}%, discount ${y}%.`],
      method: 'Take the cost as 100. For each markup in the list, ask what discount brings the price down to the target.',
      hints: ['Suppose the item costs ₹100. What must it sell for?', 'The discount is taken on the marked price, not on the cost.'],
      commonMistakes: [`Choosing two percentages that simply differ by ${gain}.`]
    })
  })
];

/* A logic question in two parts: who must come before, and who after, one speaker. */

const permutations = (list) => (list.length < 2 ? [list] : list.flatMap((x, i) => permutations([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [x, ...rest])));
const ORDERS = permutations([0, 1, 2, 3, 4, 5]);

/** From "a before b" facts: reach[a][b] is true when a must come before b. */
function mustPrecede(facts, n) {
  const reach = Array.from({ length: n }, () => Array(n).fill(false));
  for (const [a, b] of facts) reach[a][b] = true;
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (reach[i][k] && reach[k][j]) reach[i][j] = true;
  return reach;
}

twoPartTemplates.push({
  id: 'gm-tp-speakers',
  version: 1,
  topicId: 'order-ranking',
  conceptId: 'or-compare',
  difficulty: 'complex',
  type: 'two_part',
  tags: ['gmat', 'two-part'],
  formulaIds: ['or-compare-f'],
  estimatedSeconds: 140,
  params(rng) {
    const names = pickNames(rng, 6);
    const order = rng.shuffle([0, 1, 2, 3, 4, 5]);
    const facts = [];
    for (let i = 0; facts.length < 5 && i < 30; i++) {
      const [i1, i2] = ascending([rng.int(0, 5), rng.int(0, 5)]);
      if (i2 === undefined) continue;
      const fact = [order[i1], order[i2]];
      if (!facts.some(([a, b]) => a === fact[0] && b === fact[1])) facts.push(fact);
    }
    // No fact that follows from the others, and everyone is mentioned.
    if (facts.length < 5 || facts.some((fact) => mustPrecede(facts.filter((f) => f !== fact), 6)[fact[0]][fact[1]])) return null;
    if (new Set(facts.flat()).size < 6) return null;
    const reach = mustPrecede(facts, 6);
    const one = (test) => {
      const found = [0, 1, 2, 3, 4, 5].filter(test);
      return found.length === 1 ? found[0] : null;
    };
    const targets = [0, 1, 2, 3, 4, 5]
      .map((t) => ({ target: t, before: one((i) => reach[i][t]), after: one((i) => reach[t][i]) }))
      .filter(({ before, after }) => before !== null && after !== null);
    if (!targets.length) return null;
    return { names, facts, turned: facts.map(() => rng.chance(0.5)), ...rng.pick(targets) };
  },
  answer: ({ names, before, after }) => [names[before], names[after]],
  verify({ names, facts, target }, [before, after]) {
    // Every running order allowed by the facts, checked one by one.
    const allowed = ORDERS.filter((order) => facts.every(([a, b]) => order.indexOf(a) < order.indexOf(b)));
    const always = (test) => names.filter((_, i) => i !== target && allowed.every((order) => test(order.indexOf(i), order.indexOf(target))));
    const first = always((i, t) => i < t);
    const last = always((i, t) => i > t);
    return allowed.length > 1 && first.length === 1 && last.length === 1 && first[0] === before && last[0] === after;
  },
  render({ names, facts, turned, target, before, after }) {
    const options = names.filter((_, i) => i !== target).sort((a, b) => a.localeCompare(b));
    const said = facts.map(([a, b], i) => (turned[i] ? `${names[b]} speaks after ${names[a]}.` : `${names[a]} speaks before ${names[b]}.`));
    return {
      context: `Six people, ${names.slice(0, 5).join(', ')} and ${names[5]}, will each give one talk, one after another.\n${said.join(' ')}`,
      question: `Select the one person who must speak before ${names[target]} and the one person who must speak after ${names[target]}, whatever the final order.`,
      parts: [
        { text: `Must be before ${names[target]}`, options },
        { text: `Must be after ${names[target]}`, options }
      ],
      explanation: `Write the facts as arrows from earlier to later and follow the arrows through ${names[target]}. The only person with a path to ${names[target]} is ${names[before]}, and the only person ${names[target]} has a path to is ${names[after]}. Everyone else can be placed on either side.`,
      solutionSteps: [`Turn every fact the same way round: ${facts.map(([a, b]) => `${names[a]} → ${names[b]}`).join(', ')}.`, `Arrows leading to ${names[target]}: only from ${names[before]}.`, `Arrows leading from ${names[target]}: only to ${names[after]}.`],
      method: 'Write every fact as "earlier → later" and follow the chains; no arrow between two people means either order is possible.',
      hints: ['Write each fact as an arrow from the earlier speaker to the later one.', `Which arrows touch ${names[target]}?`],
      commonMistakes: ['Assuming that two people who are not linked by the facts have a fixed order.', 'Reading "speaks after" the wrong way round.']
    };
  }
});

/* ================================ table analysis ================================ */

const THEMES = [
  {
    id: 'gm-ta-cities',
    difficulty: 'medium',
    one: 'city',
    many: 'cities',
    names: ['Arvali', 'Benur', 'Chandol', 'Devgarh', 'Edapur', 'Firoza', 'Gomti', 'Harsil', 'Indrani', 'Jamuna', 'Kesar', 'Lohana'],
    intro: 'The table shows, for nine cities, the population in lakh, the share of homes with an internet connection, the number of city buses and the average time to get to work.',
    head: 'City',
    columns: [
      { label: 'Population (lakh)', name: 'population', range: [6, 95] },
      { label: 'Homes online (%)', name: 'share of homes online', range: [31, 88] },
      { label: 'City buses', name: 'number of city buses', range: [12, 96], times: 10 },
      { label: 'Time to work (min)', name: 'average time to work', range: [18, 66] }
    ]
  },
  {
    id: 'gm-ta-products',
    difficulty: 'medium',
    one: 'product',
    many: 'products',
    names: ['Desk lamp', 'Kettle', 'Backpack', 'Blender', 'Wall clock', 'Toaster', 'Speaker', 'Water bottle', 'Headset', 'Umbrella', 'Yoga mat', 'Table fan'],
    intro: 'The table shows, for nine products of an online shop, last month’s units sold, the price, the share of orders returned and the number of customer reviews.',
    head: 'Product',
    columns: [
      { label: 'Units sold', name: 'number of units sold', range: [21, 98], times: 10 },
      { label: 'Price (₹)', name: 'price', range: [15, 160], times: 20 },
      { label: 'Returned (%)', name: 'share of orders returned', range: [2, 24] },
      { label: 'Reviews', name: 'number of reviews', range: [14, 190] }
    ]
  },
  {
    id: 'gm-ta-airports',
    difficulty: 'complex',
    one: 'airport',
    many: 'airports',
    names: ['Alder', 'Birch', 'Cedar', 'Dune', 'Elm', 'Fern', 'Grove', 'Heath', 'Iris', 'Juniper', 'Kelp', 'Lark'],
    intro: 'The table shows, for nine airports, the flights in one day, the share of flights that left on time, the passengers in thousands and the average delay of late flights.',
    head: 'Airport',
    columns: [
      { label: 'Flights', name: 'number of flights', range: [42, 390] },
      { label: 'On time (%)', name: 'share of flights on time', range: [51, 94] },
      { label: 'Passengers (thousand)', name: 'number of passengers', range: [5, 68] },
      { label: 'Average delay (min)', name: 'average delay', range: [11, 74] }
    ]
  }
];

/*
 * Statements about columns x and y. Each has its wording and two ways of judging
 * it from the rows: `sort` (as a learner does, with the table sorted) and `count`
 * (comparing every row with every other).
 */
const column = (rows, i) => rows.map((row) => row[i]);
const beats = (values, v) => values.filter((w) => w > v).length;
const byColumn = (rows, i) => [...rows].sort((a, b) => a[i] - b[i]);
const STATEMENTS = {
  topAboveMedian: {
    make: () => ({}),
    text: ({ x, y, th }) => `The ${th.one} with the highest ${x.name} has ${withArticle(y.name)} above the median for the nine ${th.many}.`,
    sort: (rows, { i, j }) => byColumn(rows, i)[8][j] > byColumn(rows, j)[4][j],
    count: (rows, { i, j }) => beats(column(rows, j), rows.find((r) => beats(column(rows, i), r[i]) === 0)[j]) < 4,
    why: (rows, { i, j, x, y }) => {
      const top = byColumn(rows, i)[8];
      return `Sorted by ${x.label}, the last row is ${top.name}, with ${y.label} ${fmt(top[j])}; the median of that column is ${fmt(byColumn(rows, j)[4][j])}.`;
    }
  },
  lowestHasHighest: {
    make: () => ({}),
    text: ({ x, y, th }) => `The ${th.one} with the lowest ${x.name} is among the three with the highest ${y.name}.`,
    sort: (rows, { i, j }) => byColumn(rows, j).slice(6).includes(byColumn(rows, i)[0]),
    count: (rows, { i, j }) => beats(column(rows, j), rows.find((r) => beats(column(rows, i), r[i]) === 8)[j]) < 3,
    why: (rows, { i, j, x, y }) => {
      const low = byColumn(rows, i)[0];
      return `The lowest ${x.name} is ${low.name}’s. The three highest in ${y.label} are ${byColumn(rows, j).slice(6).map((r) => r.name).join(', ')}.`;
    }
  },
  mostAbove: {
    make: (rows, { i }, rng) => ({ k: cutBetween(byColumn(rows, i).map((r) => r[i]), rng.pick([3, 4, 5])) }),
    text: ({ x, th, k }) => `More than half of the ${th.many} have ${withArticle(x.name)} greater than ${fmt(k)}.`,
    sort: (rows, { i, k }) => byColumn(rows, i)[4][i] > k,
    count: (rows, { i, k }) => rows.filter((r) => r[i] > k).length >= 5,
    why: (rows, { i, x, k }) => `${rows.filter((r) => r[i] > k).length} of the 9 have ${x.label} over ${fmt(k)}; more than half means at least 5.`
  },
  allTop: {
    make: (rows, { i, j }, rng) => ({ k: cutBetween(byColumn(rows, j).map((r) => r[j]), rng.pick([1, 2, 3])) }),
    text: ({ x, y, th, k }) => `Each of the three ${th.many} with the highest ${x.name} has ${withArticle(y.name)} greater than ${fmt(k)}.`,
    sort: (rows, { i, j, k }) => byColumn(rows, i).slice(6).every((r) => r[j] > k),
    count: (rows, { i, j, k }) => rows.filter((r) => beats(column(rows, i), r[i]) < 3 && r[j] <= k).length === 0,
    why: (rows, { i, j, y, k }) => `Those three have ${y.label} of ${byColumn(rows, i).slice(6).map((r) => `${fmt(r[j])} (${r.name})`).join(', ')}, against ${fmt(k)}.`
  },
  twoConditions: {
    make: (rows, { i, j }, rng) => {
      const a = cutBetween(byColumn(rows, i).map((r) => r[i]), rng.pick([3, 4]));
      const b = cutBetween(byColumn(rows, j).map((r) => r[j]), rng.pick([4, 5]));
      if (a === null || b === null) return { k: null };
      const real = rows.filter((r) => r[i] > a && r[j] < b).length;
      const n = rng.chance(0.5) ? real : real + rng.pick([-1, 1]);
      return { k: a, k2: b, n: n < 2 ? null : n };
    },
    text: ({ x, y, th, k, k2, n }) => `Exactly ${n} of the ${th.many} have both ${withArticle(x.name)} greater than ${fmt(k)} and ${withArticle(y.name)} less than ${fmt(k2)}.`,
    sort: (rows, { i, j, k, k2, n }) => byColumn(rows, i).filter((r) => r[i] > k).filter((r) => r[j] < k2).length === n,
    count: (rows, { i, j, k, k2, n }) => 9 - rows.filter((r) => r[i] <= k || r[j] >= k2).length === n,
    why: (rows, { i, j, k, k2 }) => {
      const found = rows.filter((r) => r[i] > k && r[j] < k2).map((r) => r.name);
      return `${found.length} meet both conditions${found.length ? `: ${found.join(', ')}` : ''}.`;
    }
  }
};

function withArticle(name) {
  return `${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name}`;
}

/** A round number strictly between the values ranked `rank − 1` and `rank` (0-based) in an ascending list, or null. */
function cutBetween(sorted, rank) {
  const [low, high] = [sorted[rank - 1], sorted[rank]];
  for (const unit of [100, 50, 20, 10, 5]) {
    const k = Math.ceil((low + 1) / unit) * unit;
    if (k > low && k < high) return k;
  }
  return null;
}

const tableTemplates = THEMES.map((th) => ({
  id: th.id,
  version: 1,
  topicId: 'di-tables',
  conceptId: 'di-comparison',
  difficulty: th.difficulty,
  type: 'statement_table',
  tags: ['gmat', 'table-analysis'],
  formulaIds: ['di-share'],
  estimatedSeconds: 150,
  params(rng) {
    const names = rng.shuffle(th.names).slice(0, 9).sort((a, b) => a.localeCompare(b));
    const columns = th.columns.map(({ range: [low, high], times = 1 }) => {
      const values = new Set();
      while (values.size < 9) values.add(rng.int(low, high) * times);
      return rng.shuffle([...values]);
    });
    const rows = names.map((name, r) => ({ name, ...columns.map((c) => c[r]) }));
    const statements = [];
    for (const kind of rng.shuffle(Object.keys(STATEMENTS))) {
      if (statements.length === 3) break;
      const [i, j] = rng.shuffle([0, 1, 2, 3]);
      const extra = STATEMENTS[kind].make(rows, { i, j }, rng);
      if (Object.values(extra).includes(null)) continue;
      statements.push({ kind, i, j, ...extra });
    }
    if (statements.length < 3) return null;
    // Never three the same: a learner who has settled two should still have to read the third.
    const truths = statements.map((s) => STATEMENTS[s.kind].sort(rows, s));
    if (new Set(truths).size < 2) return null;
    return { rows, statements };
  },
  answer: ({ rows, statements }) => statements.map((s) => (STATEMENTS[s.kind].sort(rows, s) ? 'Yes' : 'No')),
  verify: ({ rows, statements }, value) => statements.every((s, n) => (STATEMENTS[s.kind].count(rows, s) ? 'Yes' : 'No') === value[n]),
  render({ rows, statements }) {
    const full = statements.map((s) => ({ ...s, x: th.columns[s.i], y: th.columns[s.j], th }));
    const lines = full.map((s, n) => `${n + 1}. ${STATEMENTS[s.kind].why(rows, s)} ${STATEMENTS[s.kind].sort(rows, s) ? 'Yes' : 'No'}.`);
    return {
      context: th.intro,
      question: 'For each statement, choose Yes if the table shows that it is true; otherwise choose No.',
      table: { headers: [th.head, ...th.columns.map((c) => c.label)], rows: rows.map((r) => [r.name, ...th.columns.map((_, i) => fmt(r[i]))]), sortable: true },
      parts: full.map((s) => ({ text: STATEMENTS[s.kind].text(s), options: ['Yes', 'No'] })),
      explanation: `Sort the table by the column each statement asks about, then read off the answer. ${lines.join(' ')}`,
      solutionSteps: lines.map((line) => line.slice(3)),
      method: 'Sort by the column in the statement first: highest, lowest, median (the fifth of nine) and "how many above" can then be read straight off.',
      hints: ['Use the "Sort by" menu on the column the statement is about.', 'The median of nine values is the fifth one when they are in order.'],
      commonMistakes: ['Reading the middle row of the table as given, instead of the middle value after sorting.', 'Answering Yes because it sounds likely, not because the table shows it.']
    };
  }
}));

/* ================================ graphics interpretation ================================ */

/** The option nearest to `value`, or null unless it is close (within a fifth of itself) and clearly nearer than the next. */
function closest(value, options, share = 0.3) {
  const order = [...options].sort((a, b) => Math.abs(a - value) - Math.abs(b - value));
  const off = Math.abs(order[0] - value);
  return off <= order[0] / 5 && off <= share * Math.abs(order[1] - value) ? order[0] : null;
}
/** "≈ 1.33", or "= 1.5" when the rounded value is exact. */
const about = (value, decimals = 2) => `${nearlyEqual(value, Number(value.toFixed(decimals))) ? '=' : '≈'} ${fmt(value, decimals)}`;
const YEARS = ['2020', '2021', '2022', '2023', '2024'];
const listOf = (labels, values) => labels.map((l, i) => `${l} ${fmt(values[i])}`).join(', ');
const strictlyFirst = (values) => {
  const top = Math.max(...values);
  return values.filter((v) => v === top).length === 1 ? values.indexOf(top) : -1;
};

const graphicsTemplates = [
  {
    id: 'gm-gi-bars',
    version: 1,
    topicId: 'di-bar-graphs',
    conceptId: 'bg-share',
    difficulty: 'medium',
    type: 'fill_blanks',
    tags: ['gmat', 'graphics'],
    formulaIds: ['bg-share-f'],
    estimatedSeconds: 120,
    params: (rng) =>
      firstOf(60, () => {
        const a = YEARS.map(() => rng.int(4, 18) * 10);
        const b = YEARS.map(() => rng.int(4, 18) * 10);
        const at = rng.int(0, 4);
        const totals = a.map((v, i) => v + b[i]);
        const rises = totals.slice(1).map((v, i) => v - totals[i]);
        const best = strictlyFirst(rises);
        if (best < 0 || rises[best] <= 0) return null;
        const share = closest((100 * a[at]) / totals[at], [20, 35, 50, 65, 80]);
        return share === null ? null : { a, b, at, share, best };
      }),
    answer: ({ share, best }) => [`${share}%`, `${YEARS[best]} to ${YEARS[best + 1]}`],
    verify({ a, b, at }, [share, span]) {
      const near = [20, 35, 50, 65, 80].every((s) => Math.abs(100 * a[at] - parseInt(share, 10) * (a[at] + b[at])) <= Math.abs(100 * a[at] - s * (a[at] + b[at])));
      const to = YEARS.indexOf(span.slice(-4));
      const rise = (i) => a[i] + b[i] - a[i - 1] - b[i - 1];
      return near && [1, 2, 3, 4].every((i) => i === to || rise(i) < rise(to));
    },
    render({ a, b, at, share, best }) {
      const totals = a.map((v, i) => v + b[i]);
      return {
        context: 'The graph shows the units of two models of bicycle, City and Trail, that a factory sold each year.',
        question: 'Complete each sentence with the option that makes it most accurate.',
        chart: {
          type: 'bar',
          title: 'Bicycles sold',
          caption: 'Bicycles sold',
          unit: '',
          categories: YEARS,
          series: [{ label: 'City', data: a }, { label: 'Trail', data: b }],
          ariaSummary: `Bicycles sold each year. City: ${listOf(YEARS, a)}. Trail: ${listOf(YEARS, b)}.`
        },
        parts: [
          { text: `In ${YEARS[at]}, City made up closest to ____ of all the bicycles sold.`, options: ['20%', '35%', '50%', '65%', '80%'] },
          { text: 'Total sales of the two models rose by the most from ____.', options: YEARS.slice(1).map((y, i) => `${YEARS[i]} to ${y}`) }
        ],
        explanation: `In ${YEARS[at]} City sold ${a[at]} of ${totals[at]}: ${a[at]} ÷ ${totals[at]} ${about((100 * a[at]) / totals[at], 0)}%, closest to ${share}%. The totals are ${listOf(YEARS, totals)}, and the biggest rise is ${totals[best + 1] - totals[best]}, from ${YEARS[best]} to ${YEARS[best + 1]}.`,
        solutionSteps: [`${YEARS[at]}: ${a[at]} + ${b[at]} = ${totals[at]} in all.`, `${a[at]} ÷ ${totals[at]} ${about((100 * a[at]) / totals[at], 0)}% → ${share}%.`, `Totals: ${listOf(YEARS, totals)}.`, `Biggest rise: ${YEARS[best]} to ${YEARS[best + 1]} (+${totals[best + 1] - totals[best]}).`],
        method: 'Read the options first: they are far apart, so a rough reading of the bars is enough.',
        hints: ['A share is a part of the total: add the two bars first.', 'Write down the five totals, then the four changes.'],
        commonMistakes: ['Comparing one bar with the other instead of with the total.', 'Looking for the tallest pair of bars instead of the biggest rise.']
      };
    }
  },

  {
    id: 'gm-gi-lines',
    version: 1,
    topicId: 'di-line-graphs',
    conceptId: 'lng-growth',
    difficulty: 'complex',
    type: 'fill_blanks',
    tags: ['gmat', 'graphics'],
    formulaIds: ['lng-growth-f'],
    estimatedSeconds: 130,
    params: (rng) =>
      firstOf(60, () => {
        const walk = (start, steps) => steps.reduce((out, s) => [...out, out[out.length - 1] + s], [start]);
        const a = walk(rng.int(4, 12) * 10, YEARS.slice(1).map(() => rng.pick([-3, -2, -1, 1, 2, 3, 4, 5, 6]) * 10));
        const b = walk(rng.int(10, 16) * 10, YEARS.slice(1).map(() => rng.int(-2, 3) * 10));
        if (a.some((v) => v < 30 || v > 240) || b.some((v) => v < 60 || v > 240)) return null;
        const growth = a.slice(1).map((v, i) => (v - a[i]) / a[i]);
        const best = strictlyFirst(growth);
        const steps = a.slice(1).map((v, i) => v - a[i]);
        // The trap must be there: the steepest line is not (only) where the percentage is highest.
        if (best < 0 || strictlyFirst(steps) === best || growth.some((g, i) => i !== best && growth[best] - g < 0.04) || growth[best] <= 0) return null;
        const ratio = closest(b[4] / a[4], [0.5, 1, 1.5, 2, 3], 0.4);
        return ratio === null ? null : { a, b, best, ratio };
      }),
    answer: ({ best, ratio }) => [YEARS[best + 1], `${ratio}`],
    verify({ a, b }, [year, ratio]) {
      const k = YEARS.indexOf(year);
      // Compare growth by cross-multiplying, without working out a percentage.
      const top = [1, 2, 3, 4].every((i) => i === k || (a[k] - a[k - 1]) * a[i - 1] > (a[i] - a[i - 1]) * a[k - 1]);
      return top && [0.5, 1, 1.5, 2, 3].every((r) => Math.abs(b[4] - Number(ratio) * a[4]) <= Math.abs(b[4] - r * a[4]));
    },
    render({ a, b, best, ratio }) {
      const growth = a.slice(1).map((v, i) => (100 * (v - a[i])) / a[i]);
      return {
        context: 'The graph shows the number of members, at the end of each year, of a swimming club and a running club.',
        question: 'Complete each sentence with the option that makes it most accurate.',
        chart: {
          type: 'line',
          title: 'Club members',
          caption: 'Club members',
          unit: '',
          categories: YEARS,
          series: [{ label: 'Swimming', data: a }, { label: 'Running', data: b }],
          ariaSummary: `Members at the end of each year. Swimming: ${listOf(YEARS, a)}. Running: ${listOf(YEARS, b)}.`
        },
        parts: [
          { text: 'The percentage increase in the swimming club’s members over the year before was greatest in ____.', options: YEARS.slice(1) },
          { text: 'At the end of 2024 the running club had closest to ____ times as many members as the swimming club.', options: ['0.5', '1', '1.5', '2', '3'] }
        ],
        explanation: `The swimming club changed by ${growth.map((g, i) => `${g > 0 ? '+' : '−'}${fmt(Math.abs(g), 0)}% in ${YEARS[i + 1]}`).join(', ')}, so the greatest percentage increase was in ${YEARS[best + 1]}, although the club gained at least as many members in another year. At the end of 2024, ${b[4]} ÷ ${a[4]} ${about(b[4] / a[4])}, closest to ${ratio}.`,
        solutionSteps: [`Swimming: ${listOf(YEARS, a)}.`, `Change on the year before: ${growth.map((g, i) => `${YEARS[i + 1]} ${g > 0 ? '+' : '−'}${fmt(Math.abs(g), 0)}%`).join(', ')}.`, `Greatest: ${YEARS[best + 1]}.`, `2024: ${b[4]} ÷ ${a[4]} ${about(b[4] / a[4])} → ${ratio}.`],
        method: 'Percentage growth is the rise divided by where it started: a small rise from a low start can beat a big rise from a high one.',
        hints: ['Divide each rise by the value before it, not by the value after.', 'Read both lines at 2024 and divide.'],
        commonMistakes: ['Choosing the steepest part of the line, which shows the greatest rise in members, not in percent.']
      };
    }
  },

  {
    id: 'gm-gi-combo',
    version: 1,
    topicId: 'di-mixed-radar',
    conceptId: 'dmr-combo',
    difficulty: 'complex',
    type: 'fill_blanks',
    tags: ['gmat', 'graphics'],
    formulaIds: ['dmr-combo-f'],
    estimatedSeconds: 140,
    params: (rng) =>
      firstOf(60, () => {
        const sales = YEARS.map(() => rng.int(4, 18) * 10);
        const margin = YEARS.map(() => rng.int(2, 9) * 5);
        const profit = sales.map((v, i) => (v * margin[i]) / 100);
        const best = strictlyFirst(profit);
        // The trap: neither the tallest bar nor the highest margin settles it.
        if (best < 0 || strictlyFirst(sales) === best || strictlyFirst(margin) === best) return null;
        if (profit.some((v, i) => i !== best && profit[best] - v < 1)) return null;
        const from = rng.int(0, 3);
        const ratio = closest((100 * profit[from + 1]) / profit[from], [50, 75, 100, 150, 200], 0.4);
        return ratio === null ? null : { sales, margin, best, from, ratio };
      }),
    answer: ({ best, ratio }) => [YEARS[best], `${ratio}%`],
    verify({ sales, margin, from }, [year, ratio]) {
      const k = YEARS.indexOf(year);
      const p = (i) => sales[i] * margin[i];
      const top = [0, 1, 2, 3, 4].every((i) => i === k || p(i) < p(k));
      return top && [50, 75, 100, 150, 200].every((r) => Math.abs(100 * p(from + 1) - parseInt(ratio, 10) * p(from)) <= Math.abs(100 * p(from + 1) - r * p(from)));
    },
    render({ sales, margin, best, from, ratio }) {
      const profit = sales.map((v, i) => (v * margin[i]) / 100);
      return {
        context: 'The bars show a company’s sales each year in ₹ crore, and the line shows its profit as a percentage of that year’s sales.',
        question: 'Complete each sentence with the option that makes it most accurate.',
        chart: {
          type: 'combo',
          title: 'Sales and profit margin',
          caption: 'Sales (₹ crore) and profit margin (% of sales)',
          unit: '₹ crore',
          categories: YEARS,
          series: [{ label: 'Sales (₹ crore)', kind: 'bar', data: sales }, { label: 'Profit (% of sales)', kind: 'line', data: margin }],
          ariaSummary: `Sales in ₹ crore: ${listOf(YEARS, sales)}. Profit as a percentage of sales: ${listOf(YEARS, margin)}.`
        },
        parts: [
          { text: 'The company’s profit in rupees was greatest in ____.', options: YEARS },
          { text: `Its profit in ${YEARS[from + 1]} was closest to ____ of its profit in ${YEARS[from]}.`, options: ['50%', '75%', '100%', '150%', '200%'] }
        ],
        explanation: `Profit is sales × margin: ${YEARS.map((y, i) => `${y} ₹${fmt(profit[i], 1)} crore`).join(', ')}. The greatest is in ${YEARS[best]}. In ${YEARS[from + 1]} it was ${fmt(profit[from + 1], 1)} ÷ ${fmt(profit[from], 1)} ${about((100 * profit[from + 1]) / profit[from], 0)}% of the ${YEARS[from]} profit, closest to ${ratio}%.`,
        solutionSteps: [...YEARS.map((y, i) => `${y}: ${sales[i]} × ${margin[i]}% = ${fmt(profit[i], 1)}.`), `Greatest: ${YEARS[best]}.`, `${fmt(profit[from + 1], 1)} ÷ ${fmt(profit[from], 1)} ${about((100 * profit[from + 1]) / profit[from], 0)}% → ${ratio}%.`],
        method: 'The line is a percentage of the bar, so multiply the two readings before comparing years.',
        hints: ['Is profit in rupees shown anywhere on the graph, or do you have to work it out?', 'Multiply each bar by its own percentage.'],
        commonMistakes: ['Choosing the year with the highest point on the line: that is the highest margin, not the most profit.', 'Choosing the tallest bar.']
      };
    }
  },

  {
    id: 'gm-gi-pie',
    version: 1,
    topicId: 'di-pie-charts',
    conceptId: 'pch-compare',
    difficulty: 'medium',
    type: 'fill_blanks',
    tags: ['gmat', 'graphics'],
    formulaIds: ['pch-value-f'],
    estimatedSeconds: 110,
    params: (rng) =>
      firstOf(60, () => {
        const shares = [0, 1, 2, 3].map(() => rng.int(2, 8) * 5);
        shares.push(100 - shares.reduce((s, v) => s + v, 0));
        if (shares[4] < 5 || shares[4] > 40 || new Set(shares).size < 5) return null;
        const total = rng.pick([40, 60, 80, 120, 200]);
        const [i, j, k] = rng.shuffle([0, 1, 2, 3, 4]);
        if (shares[i] <= shares[j]) return null;
        const gap = ((shares[i] - shares[j]) * total) / 100;
        const more = closest((100 * (shares[k] + shares[i])) / shares[j], [100, 200, 300, 500, 800], 0.4);
        if (more === null || !Number.isInteger(gap)) return null;
        const options = rng.shuffle([gap * 2, gap / 2, shares[i] - shares[j], gap + total / 20, gap + total / 10, gap - total / 20, gap - total / 10]).filter((v) => v > 0 && v !== gap && Number.isInteger(v));
        const wrong = [...new Set(options)].slice(0, 3);
        return wrong.length < 3 ? null : { shares, total, i, j, k, gap, more, gaps: ascending([gap, ...wrong]) };
      }),
    answer: ({ gap, more }) => [`₹${gap} lakh`, `${more}%`],
    verify({ shares, total, i, j, k }, [gap, more]) {
      const money = shares.map((s) => (s / 100) * total);
      return nearlyEqual(money[i] - money[j], Number(gap.replace(/[^\d.]/g, ''))) && [100, 200, 300, 500, 800].every((r) => Math.abs((100 * (money[i] + money[k])) / money[j] - parseInt(more, 10)) <= Math.abs((100 * (money[i] + money[k])) / money[j] - r) + 1e-9);
    },
    render({ shares, total, i, j, k, gap, more, gaps }) {
      const heads = ['Salaries', 'Rent', 'Travel', 'Equipment', 'Training'];
      return {
        context: `The chart shows how a small company spent its budget of ₹${total} lakh last year.`,
        question: 'Complete each sentence with the option that makes it most accurate.',
        chart: {
          type: 'pie',
          title: 'Budget by head',
          caption: 'Budget by head (%)',
          unit: '%',
          categories: heads,
          series: [{ label: 'Share of budget', data: shares }],
          ariaSummary: `Share of the budget, in percent: ${listOf(heads, shares)}.`
        },
        parts: [
          { text: `The company spent ____ more on ${heads[i].toLowerCase()} than on ${heads[j].toLowerCase()}.`, options: gaps.map((v) => `₹${v} lakh`) },
          { text: `Spending on ${heads[i].toLowerCase()} and ${heads[k].toLowerCase()} together was closest to ____ of spending on ${heads[j].toLowerCase()}.`, options: ['100%', '200%', '300%', '500%', '800%'] }
        ],
        explanation: `${heads[i]} took ${shares[i]}% and ${heads[j].toLowerCase()} ${shares[j]}%, a gap of ${shares[i] - shares[j]}% of ₹${total} lakh = ₹${gap} lakh. ${heads[i]} and ${heads[k].toLowerCase()} together took ${shares[i] + shares[k]}%, which is ${shares[i] + shares[k]} ÷ ${shares[j]} ${about((100 * (shares[i] + shares[k])) / shares[j], 0)}% of the ${heads[j].toLowerCase()} share, closest to ${more}%.`,
        solutionSteps: [`Gap: ${shares[i]}% − ${shares[j]}% = ${shares[i] - shares[j]}%.`, `${shares[i] - shares[j]}% of ₹${total} lakh = ₹${gap} lakh.`, `Together: ${shares[i]}% + ${shares[k]}% = ${shares[i] + shares[k]}%.`, `${shares[i] + shares[k]} ÷ ${shares[j]} ${about((100 * (shares[i] + shares[k])) / shares[j], 0)}% → ${more}%.`],
        method: 'Compare shares directly: the budget cancels in the second sentence and is needed only in the first.',
        hints: ['A difference in percent of the budget still has to be turned into rupees.', '"Percent of" compares with the last thing named.'],
        commonMistakes: ['Giving the gap in percentage points as if it were lakh.']
      };
    }
  },

  {
    id: 'gm-gi-scatter',
    version: 1,
    topicId: 'quartiles-percentiles',
    conceptId: 'qp-scatter',
    difficulty: 'medium',
    type: 'fill_blanks',
    tags: ['gmat', 'graphics'],
    formulaIds: ['qp-scatter-f'],
    estimatedSeconds: 110,
    params: (rng) =>
      firstOf(60, () => {
        const up = rng.chance(0.5);
        const slope = (up ? 1 : -1) * rng.int(4, 7);
        const intercept = up ? rng.int(10, 25) : rng.int(75, 92);
        const xs = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).concat(rng.shuffle([2, 4, 6, 8]).slice(0, 2)).sort((p, q) => p - q);
        const points = [];
        for (const x of xs) {
          // Clearly above or below the line, so the dots can be counted by eye.
          const y = Math.round(intercept + slope * x) + (rng.chance(0.5) ? 1 : -1) * rng.int(7, 15);
          if (y < 3 || y > 97 || points.some(([a, b]) => a === x && Math.abs(b - y) < 8)) return null;
          points.push([x, y]);
        }
        const above = points.filter(([x, y]) => y > intercept + slope * x).length;
        if (above < 3 || above > 8) return null;
        const low = above - rng.int(0, 3);
        return { up, slope, intercept, points, above, counts: [low, low + 1, low + 2, low + 3] };
      }),
    answer: ({ up, above }) => [up ? 'positive' : 'negative', String(above)],
    verify({ points, slope, intercept }, [sign, above]) {
      const mean = (list) => list.reduce((s, v) => s + v, 0) / list.length;
      const [mx, my] = [mean(points.map((p) => p[0])), mean(points.map((p) => p[1]))];
      const together = points.reduce((s, [x, y]) => s + (x - mx) * (y - my), 0);
      return (together > 0 ? 'positive' : 'negative') === sign && points.length - points.filter(([x, y]) => y < intercept + slope * x).length === Number(above);
    },
    render({ up, slope, intercept, points, above, counts }) {
      const other = up ? 'Test score' : 'Mistakes in the test';
      return {
        context: `Each dot is one of ${points.length} students: the hours of practice in a week, and ${up ? 'the score in a test' : 'the number of mistakes in a test'} at the end of it. The line is the trend line.`,
        question: 'Complete each sentence with the option that makes it most accurate.',
        figure: {
          type: 'scatter',
          x: { min: 0, max: 10, step: 2, label: 'Hours of practice' },
          y: { min: 0, max: 100, step: 20, label: other },
          points,
          line: { intercept, slope },
          caption: `${other} against hours of practice`,
          ariaSummary: `Scatter plot of ${points.length} students, hours then ${other.toLowerCase()}: ${points.map(([x, y]) => `(${x}, ${y})`).join(', ')}. Trend line: ${other.toLowerCase()} = ${intercept} ${slope < 0 ? '−' : '+'} ${Math.abs(slope)} × hours.`
        },
        parts: [
          { text: `The relationship between hours of practice and ${other.toLowerCase()} is ____.`, options: ['positive', 'negative', 'neither positive nor negative'] },
          { text: `The number of students with ${up ? 'a higher score' : 'more mistakes'} than the trend line predicts for their hours is ____.`, options: counts.map(String) }
        ],
        explanation: `The trend line ${up ? 'rises' : 'falls'} from left to right, so the relationship is ${up ? 'positive' : 'negative'}. A dot above the line is a student with ${up ? 'a higher score' : 'more mistakes'} than the line predicts; there are ${above} of them.`,
        solutionSteps: [`The line ${up ? 'rises' : 'falls'} to the right: ${up ? 'positive' : 'negative'}.`, `Dots above the line: ${points.filter(([x, y]) => y > intercept + slope * x).map(([x, y]) => `(${x}, ${y})`).join(', ')}.`, `That is ${above}.`],
        method: 'The slope of the line gives the sign; above the line means more than predicted.',
        hints: ['Does the line go up or down as you move right?', 'Count the dots above the line, not those high up in the graph.'],
        commonMistakes: ['Counting the dots in the upper half of the graph instead of those above the line.']
      };
    }
  },

  {
    id: 'gm-gi-venn',
    version: 1,
    topicId: 'venn-diagrams',
    conceptId: 'vd-word',
    difficulty: 'medium',
    type: 'fill_blanks',
    tags: ['gmat', 'graphics'],
    formulaIds: ['vd-regions-f'],
    estimatedSeconds: 110,
    params: (rng) =>
      firstOf(60, () => {
        const shares = { '1/5': [1, 5], '1/4': [1, 4], '1/3': [1, 3], '1/2': [1, 2], '2/3': [2, 3], '3/4': [3, 4] };
        const [one, given] = rng.shuffle(Object.keys(shares));
        const n = rng.pick([40, 48, 60, 72, 80, 90, 96, 100, 120]);
        const tea = (n * shares[one][0]) / shares[one][1];
        const ab = (tea * shares[given][0]) / shares[given][1];
        if (!Number.isInteger(tea) || !Number.isInteger(ab) || n - tea < 8) return null;
        const b = rng.int(3, n - tea - 3);
        return { a: tea - ab, b, ab, none: n - tea - b, one, given };
      }),
    answer: ({ one, given }) => [one, given],
    verify({ a, b, ab, none }, [one, given]) {
      const [p, q] = one.split('/').map(Number);
      const [r, s] = given.split('/').map(Number);
      return (a + ab) * q === p * (a + b + ab + none) && ab * s === r * (a + ab);
    },
    render({ a, b, ab, none, one, given }) {
      const n = a + b + ab + none;
      const options = ['1/5', '1/4', '1/3', '1/2', '2/3', '3/4'];
      return {
        context: `The diagram shows how many of the ${n} people in an office drink tea, coffee, both or neither.`,
        question: 'Complete each sentence with the option that makes it accurate.',
        figure: { type: 'venn', sets: ['Tea', 'Coffee'], regions: { a, b, ab, none }, caption: `${n} people in an office`, ariaSummary: `Two overlapping circles, Tea and Coffee. Tea only ${a}, coffee only ${b}, both ${ab}, neither ${none}.` },
        parts: [
          { text: 'If one person is chosen at random from the office, the probability that the person drinks tea is ____.', options },
          { text: 'If one person is chosen at random from the tea drinkers, the probability that the person also drinks coffee is ____.', options }
        ],
        explanation: `Tea drinkers are ${a} + ${ab} = ${a + ab} of the ${n} people: ${a + ab}/${n} = ${one}. Of those ${a + ab}, ${ab} also drink coffee: ${ab}/${a + ab} = ${given}.`,
        solutionSteps: [`Everyone: ${a} + ${ab} + ${b} + ${none} = ${n}.`, `Tea drinkers: ${a} + ${ab} = ${a + ab}; ${a + ab}/${n} = ${one}.`, `Of the ${a + ab} tea drinkers, ${ab} drink both: ${ab}/${a + ab} = ${given}.`],
        method: 'Decide first who the person is chosen from: that number goes underneath.',
        hints: ['Tea drinkers include those who drink both.', 'In the second sentence, only the tea drinkers are left.'],
        commonMistakes: ['Leaving the overlap out of the tea drinkers.', 'Dividing by everyone in the second sentence.']
      };
    }
  }
];

/* ================================ data sufficiency in words ================================ */

/*
 * Two unknown whole numbers x and y, both from 1 up. A fact is a line
 * p·x + q·y = r, or a comparison with a number. What a set of facts settles is
 * found by trying every x and y up to a limit; verify uses the equations instead.
 */
const LIMIT = 160;
const holdsFact = (f, x, y) => {
  const v = f.p * x + f.q * y;
  return f.sign === '=' ? v === f.r : f.sign === '>' ? v > f.r : v < f.r;
};

/** The different answers to `ask(x, y)` that remain, stopping at two. */
function remaining(facts, ask) {
  const found = new Set();
  for (let x = 1; x <= LIMIT; x++) {
    for (let y = 1; y <= LIMIT; y++) {
      if (facts.every((f) => holdsFact(f, x, y))) {
        found.add(ask(x, y));
        if (found.size > 1) return 2;
      }
    }
  }
  return found.size;
}

/** A pair that fits the facts but answers the question differently from (x, y), as near to it as can be. */
function otherCase(facts, ask, x, y) {
  let best = null;
  for (let u = 1; u <= LIMIT; u++) {
    for (let v = 1; v <= LIMIT; v++) {
      const far = Math.abs(u - x) + Math.abs(v - y);
      if ((!best || far < best.far) && ask(u, v) !== ask(x, y) && facts.every((f) => holdsFact(f, u, v))) best = { far, pair: [u, v] };
    }
  }
  return best.pair;
}

/** The same count, walking along the first equation (each x gives at most one y) and further out. */
function remainingAlong(facts, ask) {
  const line = facts.find((f) => f.sign === '=');
  const found = new Set();
  for (let t = 1; t <= 500 && found.size < 2; t++) {
    const pairs = !line ? Array.from({ length: 80 }, (_, i) => [t, i + 1]) : line.q === 0 ? (t === 1 ? Array.from({ length: 500 }, (_, i) => [line.r / line.p, i + 1]) : []) : [[t, (line.r - line.p * t) / line.q]];
    for (const [x, y] of pairs) {
      if (Number.isInteger(x) && Number.isInteger(y) && x >= 1 && y >= 1 && facts.every((f) => holdsFact(f, x, y))) found.add(ask(x, y));
    }
  }
  return Math.min(found.size, 2);
}

const choiceFrom = (one, two, both) => (one && two ? 3 : one ? 0 : two ? 1 : both ? 2 : 4);

/** One data-sufficiency template: `spec.facts(rng, x, y)` offers facts true of the hidden pair, `spec.ask` is the question. */
function dataSufficiency(spec) {
  const judge = (count, { first, second }) => choiceFrom(count([first], spec.ask) === 1, count([second], spec.ask) === 1, count([first, second], spec.ask) === 1);
  return {
    version: 1,
    topicId: 'data-sufficiency',
    type: 'single_choice',
    optionCount: 5,
    optionOrder: DS_CHOICES,
    tags: ['gmat', 'data-sufficiency-words'],
    ...spec.meta,
    params(rng) {
      const target = rng.int(0, 4);
      for (let i = 0; i < 60; i++) {
        const [x, y] = spec.hidden(rng);
        const [first, second] = rng.shuffle(spec.facts(rng, x, y));
        if (first.text === second.text) continue;
        // "Not even together" is trivial when neither statement mentions one of the two numbers.
        if (target === 4 && (![first, second].some((f) => f.p) || ![first, second].some((f) => f.q))) continue;
        if (judge(remainingAlong, { first, second }) !== target) continue;
        return { x, y, first, second, target };
      }
      return null;
    },
    answer: ({ target }) => DS_CHOICES[target],
    distractors: ({ target }) => DS_CHOICES.filter((_, i) => i !== target).map((value) => ({ value, why: 'misjudged a statement alone or the two together' })),
    verify: (p, value) => DS_CHOICES[judge(remaining, p)] === value,
    render(p) {
      const { x, y, first, second, target } = p;
      const says = (n, facts) => {
        if (remaining(facts, spec.ask) === 1) return `${n} ${facts.length > 1 ? 'settle' : 'settles'} it: ${spec.settled(x, y)}.`;
        // Two cases that fit the facts and answer the question differently: the true one and the nearest other.
        const other = otherCase(facts, spec.ask, x, y);
        return `${n} ${facts.length > 1 ? 'do' : 'does'} not settle it: ${spec.cases([x, y], other)}.`;
      };
      const lines = [says('Statement (1) alone', [first]), says('Statement (2) alone', [second])];
      if (![0, 1, 3].includes(target)) lines.push(says('The two together', [first, second]));
      return {
        context: spec.context,
        question: `${spec.question} (1) ${first.text} (2) ${second.text}`,
        explanation: `Judge each statement on its own before putting them together. ${lines.join(' ')} ${DS_CHOICES[target]}`,
        solutionSteps: lines,
        method: spec.method,
        hints: ['Cover statement (2) and ask only whether (1) is enough. Then do the same the other way round.', spec.hint],
        commonMistakes: spec.mistakes
      };
    }
  };
}

const eq = (p, q, r, text) => ({ p, q, r, sign: '=', text });

const sufficiencyTemplates = [
  dataSufficiency({
    meta: { id: 'gm-ds-prices', conceptId: 'dsq-combined', difficulty: 'medium', formulaIds: ['dsq-combined-f'], estimatedSeconds: 110 },
    context: 'At a stationery shop every pen has the same price and every notebook has the same price, each a whole number of rupees.',
    question: 'What is the price of a pen?',
    ask: (x) => x,
    hidden: (rng) => [rng.int(4, 30), rng.int(12, 60)],
    settled: (x) => `a pen costs ₹${x}`,
    cases: ([x, y], [u, v]) => `a pen at ₹${x} with a notebook at ₹${y} fits, and so does a pen at ₹${u} with a notebook at ₹${v}`,
    facts(rng, x, y) {
      const [a, b] = [rng.int(2, 5), rng.int(1, 4)];
      const k = rng.int(2, 4);
      return [
        eq(a, b, a * x + b * y, `${a} pens and ${b} notebook${b > 1 ? 's' : ''} cost ₹${a * x + b * y}.`),
        eq(k * a, k * b, k * (a * x + b * y), `${k * a} pens and ${k * b} notebooks cost ₹${k * (a * x + b * y)}.`),
        eq(1, 1, x + y, `A pen and a notebook together cost ₹${x + y}.`),
        eq(1, -1, x - y, `A notebook costs ₹${y - x} more than a pen.`),
        eq(a + 1, 0, (a + 1) * x, `${a + 1} pens cost ₹${(a + 1) * x}.`),
        eq(1, 0, x, `A box of 10 pens costs ₹${10 * x}, the same as 10 pens bought one by one.`),
        { p: 0, q: 1, r: y - 3, sign: '>', text: `A notebook costs more than ₹${y - 3}.` },
        eq(0, 1, y, `A notebook costs ₹${y}.`)
      ].filter((f) => y > x || f.q !== -1);
    },
    method: 'Count equations against unknowns, then check for the exceptions: a repeated equation adds nothing, and whole-number prices can settle a single equation.',
    hint: 'Does the second statement say anything the first does not, or is it the same equation multiplied up?',
    mistakes: ['Counting two statements as two equations when one is only a multiple of the other.', 'Forgetting that prices are whole numbers, which can leave only one possibility.']
  }),
  dataSufficiency({
    meta: { id: 'gm-ds-ages', conceptId: 'dsq-combined', difficulty: 'complex', formulaIds: ['dsq-combined-f'], estimatedSeconds: 120 },
    context: 'Nila and her brother Omar were both born on 1 January, in different years. Their ages are counted in whole years.',
    question: 'How many years older than Omar is Nila?',
    ask: (x, y) => x - y,
    hidden: (rng) => {
      const y = rng.int(6, 30);
      return [y + rng.int(2, 18), y];
    },
    settled: (x, y) => `Nila is ${x - y} years older`,
    cases: ([x, y], [u, v]) => `ages of ${x} and ${y} fit, and so do ${u} and ${v}, with a different gap`,
    facts(rng, x, y) {
      const k = rng.int(2, 6);
      const later = [2, 3].find((m) => (x - m * y) % (m - 1) === 0 && (x - m * y) / (m - 1) > 0);
      return [
        eq(1, 1, x + y, `The sum of their ages is ${x + y}.`),
        eq(1, 0, x, `Nila is ${x} years old.`),
        eq(0, 1, y, `In ${k} years Omar will be ${y + k}.`),
        eq(1, -1, x - y, `When Omar was born, Nila was ${x - y}.`),
        eq(1, 1, x + y, `In ${k} years the sum of their ages will be ${x + y + 2 * k}.`),
        eq(1, -1, x - y, `In ${k} years Nila will be ${x - y} years older than Omar is then.`),
        ...(later ? [eq(1, -later, x - later * y, `In ${(x - later * y) / (later - 1)} years Nila will be ${later === 2 ? 'twice' : 'three times'} as old as Omar.`)] : [])
      ];
    },
    method: 'The question asks for a difference, so you may not need either age. Ask what each statement says about the difference.',
    hint: 'The gap between two people’s ages never changes.',
    mistakes: ['Deciding a statement is not enough because it does not give both ages: only the difference is asked for.', 'Counting the same sum, written for a later year, as new information.']
  }),
  dataSufficiency({
    meta: { id: 'gm-ds-compare', conceptId: 'dsq-strategy', difficulty: 'complex', formulaIds: ['dsq-strategy-f'], estimatedSeconds: 120 },
    context: 'A theatre sold at least one adult ticket and at least one child ticket for a show.',
    question: 'Did it sell more adult tickets than child tickets?',
    ask: (x, y) => x > y,
    hidden: (rng) => [rng.int(5, 60), rng.int(5, 60)],
    settled: (x, y) => (x > y ? 'the answer is yes' : 'the answer is a definite no'),
    cases: (one, two) => {
      const [yes, no] = one[0] > one[1] ? [one, two] : [two, one];
      return `${yes[0]} adult and ${yes[1]} child tickets fit and give yes; ${no[0]} and ${no[1]} fit and give no`;
    },
    facts(rng, x, y) {
      const total = x + y;
      const low = Math.max(1, x - rng.int(1, 12));
      const high = y + rng.int(1, 12);
      return [
        eq(1, 1, total, `It sold ${total} tickets in all.`),
        { p: 1, q: 0, r: low, sign: '>', text: `It sold more than ${low} adult ticket${low === 1 ? '' : 's'}.` },
        { p: 0, q: 1, r: high, sign: '<', text: `It sold fewer than ${high} child tickets.` },
        eq(1, 0, x, `It sold ${x} adult tickets.`),
        ...(x > y ? [{ p: 1, q: -1, r: 0, sign: '>', text: 'More than half of the tickets it sold were adult tickets.' }] : []),
        ...(x > 2 * y ? [{ p: 1, q: -2, r: 0, sign: '>', text: 'It sold more than twice as many adult tickets as child tickets.' }] : []),
        ...(y > 2 * x ? [{ p: -2, q: 1, r: 0, sign: '>', text: 'It sold more than twice as many child tickets as adult tickets.' }] : []),
        eq(1, -1, x - y, x === y ? 'It sold the same number of adult and child tickets.' : `The number of adult tickets was ${Math.abs(x - y)} ${x > y ? 'more' : 'less'} than the number of child tickets.`)
      ];
    },
    method: 'For a yes/no question, a definite "no" is as good as a definite "yes". Look for one case of each: if you can find both, the statement is not enough.',
    hint: 'Try to find one pair of numbers that gives "yes" and another that gives "no".',
    mistakes: ['Treating a definite "no" as not sufficient.', 'Testing only one pair of numbers.']
  })
];

export const gmatInsightsTemplates = [...twoPartTemplates, ...tableTemplates, ...graphicsTemplates, ...sufficiencyTemplates];
