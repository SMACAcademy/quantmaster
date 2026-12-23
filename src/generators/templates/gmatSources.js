/**
 * GMAT multi-source reasoning: two or three sources (an e-mail, rules, a table)
 * on tabs, and three questions that each need more than one of them.
 *
 *   set-gm-travel   a travel policy, a table of trips and an e-mail that changes one rule
 *   set-gm-orders   a stock list, price rules and a table of orders
 */

import { fmt, format } from '../core.js';
import { defineSet } from '../sets.js';

const CONTEXT = 'Use the sources on the tabs to answer the questions. You may need more than one of them.';
const { rupees } = format;
const sum = (list) => list.reduce((s, v) => s + v, 0);
const YES_NO = ['Yes', 'No'];
const yesNo = (value) => (value ? 'Yes' : 'No');

/** The mistakes in a random order, so different ones make the wrong options each time and the answer's rank varies. */
const inOrder = (list, order) => order.map((i) => list[i]).filter(Boolean);
const anyOrder = (rng) => rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]);

/* ------------------------------ a travel policy ------------------------------ */

const PEOPLE = ['Amara', 'Dev', 'Gita', 'Hari', 'Leela', 'Omar', 'Rhea', 'Tarun'];
const METROS = ['Delhi', 'Mumbai', 'Chennai', 'Kolkata'];
const TOWNS = ['Mysuru', 'Nashik', 'Agra', 'Ranchi', 'Kochi'];

/** What the company pays for a trip: hotel up to the limit (raised in one city by the e-mail) plus the daily allowance. */
const limitOf = (s, trip) => (trip.city === s.raisedCity ? s.raised : METROS.includes(trip.city) ? s.metro : s.other);
const paidFor = (s, trip) => trip.nights * Math.min(trip.rate, limitOf(s, trip)) + (trip.nights + 1) * s.meals;

const travelSet = defineSet({
  id: 'set-gm-travel',
  version: 1,
  topicId: 'di-caselet',
  conceptId: 'csl-multistep',
  difficulty: 'complex',
  name: 'Travel policy: three sources',
  tags: ['multi-source'],
  shared(rng) {
    const people = rng.shuffle(PEOPLE).slice(0, 5).sort();
    const raisedCity = rng.pick(METROS);
    const others = rng.shuffle(METROS.filter((c) => c !== raisedCity)).slice(0, 2);
    const cities = rng.shuffle([raisedCity, ...others, ...rng.shuffle(TOWNS).slice(0, 2)]);
    const metro = rng.int(8, 11) * 500;
    const other = metro - rng.int(2, 4) * 500;
    const raised = metro + rng.int(2, 3) * 500;
    const meals = rng.int(3, 6) * 200;
    const trips = people.map((name, i) => {
      const base = cities[i] === raisedCity ? rng.pick([metro + 500, raised, raised + 500]) : METROS.includes(cities[i]) ? metro + rng.int(-2, 2) * 500 : other + rng.int(-2, 2) * 500;
      return { name, city: cities[i], nights: rng.int(2, 5), rate: base };
    });
    return { trips, metro, other, raised, raisedCity, meals };
  },
  stimulus: (s) => ({
    context: CONTEXT,
    sources: [
      {
        title: 'Policy',
        text: `The company pays for a hotel up to ${rupees(s.metro)} a night in Delhi, Mumbai, Chennai and Kolkata, and up to ${rupees(s.other)} a night in every other city. If a room costs more than the limit, the employee pays the difference.\nThe company also pays a meal allowance of ${rupees(s.meals)} for each day of a trip. A trip has one more day than it has nights.`
      },
      { title: 'E-mail', text: `From: Accounts\nTo: All employees\n\nHotels in ${s.raisedCity} are unusually costly this month because of a trade fair. For ${s.raisedCity} only, the hotel limit is raised to ${rupees(s.raised)} a night. Everything else in the policy stays as it is.` },
      { title: 'Trips', table: { headers: ['Employee', 'City', 'Nights', 'Hotel, per night (₹)'], rows: s.trips.map((x) => [x.name, x.city, x.nights, fmt(x.rate)]) } }
    ]
  }),
  parts: [
    {
      key: 'within',
      type: 'statement_table',
      tags: ['gmat', 'multi-source'],
      formulaIds: ['csl-organize-f'],
      estimatedSeconds: 150,
      pick(s, rng) {
        // The raised city is always asked about: it needs all three sources.
        const raisedAt = s.trips.findIndex((x) => x.city === s.raisedCity);
        const rest = rng.shuffle(s.trips.map((_, i) => i).filter((i) => i !== raisedAt)).slice(0, 2);
        const asked = rng.shuffle([raisedAt, ...rest]);
        const truths = asked.map((i) => s.trips[i].rate <= limitOf(s, s.trips[i]));
        return new Set(truths).size === 2 ? { asked } : null;
      },
      answer: (s) => s.asked.map((i) => yesNo(s.trips[i].rate <= limitOf(s, s.trips[i]))),
      // Paid in full means nothing is left for the employee to pay.
      verify: (s, value) => s.asked.every((i, n) => yesNo(s.trips[i].nights * s.trips[i].rate + (s.trips[i].nights + 1) * s.meals === paidFor(s, s.trips[i])) === value[n]),
      render(s) {
        const lines = s.asked.map((i) => {
          const x = s.trips[i];
          return `${x.name}: ${x.city} has a limit of ${rupees(limitOf(s, x))}${x.city === s.raisedCity ? ' (raised by the e-mail)' : ''}; the room cost ${rupees(x.rate)}. ${yesNo(x.rate <= limitOf(s, x))}.`;
        });
        return {
          question: 'For each employee, choose Yes if the company pays the full cost of the hotel room; otherwise choose No.',
          parts: s.asked.map((i) => ({ text: s.trips[i].name, options: YES_NO })),
          explanation: `Compare each room with the limit for its city. ${lines.join(' ')}`,
          solutionSteps: lines,
          method: 'For each person: find the city, find that city’s limit, then check whether another source changes it.',
          hints: ['Which kind of city did each person visit?', 'One source changes the limit for one city.'],
          commonMistakes: ['Using the limit in the policy for the city the e-mail is about.']
        };
      }
    },
    {
      key: 'claim',
      type: 'single_choice',
      tags: ['gmat', 'multi-source'],
      optionCount: 5,
      optionsAscending: true,
      formulaIds: ['csl-derived-f'],
      estimatedSeconds: 130,
      pick(s, rng) {
        const over = s.trips.map((x, i) => [x, i]).filter(([x]) => x.rate > limitOf(s, x));
        return over.length ? { who: rng.pick(over)[1], order: anyOrder(rng) } : null;
      },
      answer: (s) => paidFor(s, s.trips[s.who]),
      formatValue: rupees,
      distractors(s) {
        const x = s.trips[s.who];
        const slips = [
          { value: x.nights * x.rate + (x.nights + 1) * s.meals, why: 'paid the full room cost, over the limit' },
          { value: x.nights * (limitOf(s, x) + s.meals), why: 'counted one day too few for meals' },
          { value: x.nights * limitOf(s, x), why: 'left out the meal allowance' },
          { value: x.nights * (METROS.includes(x.city) ? s.other : s.metro) + (x.nights + 1) * s.meals, why: 'used the limit for the other kind of city' },
          { value: (x.nights + 1) * (limitOf(s, x) + s.meals), why: 'counted one night too many' },
          { value: (x.nights + 1) * (x.rate + s.meals), why: 'counted one night too many, at the full room cost' },
          { value: paidFor(s, x) + s.meals, why: 'counted one day too many for meals' },
          { value: x.nights * limitOf(s, x) + s.meals, why: 'counted meals for one day only' }
        ];
        return inOrder(slips, s.order);
      },
      verify(s, value) {
        // The whole bill less what the employee has to pay.
        const x = s.trips[s.who];
        const own = x.nights * (x.rate - limitOf(s, x));
        return value === x.nights * x.rate + (x.nights + 1) * s.meals - own;
      },
      render(s) {
        const x = s.trips[s.who];
        const limit = limitOf(s, x);
        return {
          question: `How much does the company pay in all for ${x.name}’s hotel and meals?`,
          explanation: `${x.name}’s room in ${x.city} cost ${rupees(x.rate)}, over the limit of ${rupees(limit)}, so the company pays ${rupees(limit)} for each of ${x.nights} nights: ${rupees(limit * x.nights)}. The trip has ${x.nights + 1} days, so meals come to ${rupees((x.nights + 1) * s.meals)}. In all, ${rupees(paidFor(s, x))}.`,
          solutionSteps: [`Hotel: ${x.nights} × ${rupees(limit)} = ${rupees(limit * x.nights)} (the limit, not the room’s cost).`, `Meals: ${x.nights + 1} days × ${rupees(s.meals)} = ${rupees((x.nights + 1) * s.meals)}.`, `Total: ${rupees(paidFor(s, x))}.`],
          method: 'Take the smaller of the room’s cost and the limit, then add meals for one more day than there are nights.',
          hints: ['Is the room above the limit for that city?', 'How many days does the meal allowance cover?'],
          commonMistakes: ['Paying the full cost of a room that is over the limit.', 'Counting meals for the nights instead of the days.']
        };
      }
    },
    {
      key: 'own',
      type: 'single_choice',
      tags: ['gmat', 'multi-source'],
      optionCount: 5,
      optionsAscending: true,
      formulaIds: ['csl-derived-f'],
      estimatedSeconds: 140,
      pick: (s, rng) => ({ order: anyOrder(rng) }),
      answer: (s) => sum(s.trips.map((x) => x.nights * Math.max(0, x.rate - limitOf(s, x)))),
      formatValue: rupees,
      distractors(s) {
        const policy = (x) => (METROS.includes(x.city) ? s.metro : s.other);
        const over = s.trips.map((x) => Math.max(0, x.rate - limitOf(s, x)));
        const real = sum(s.trips.map((x, i) => x.nights * over[i]));
        const slips = [
          { value: sum(s.trips.map((x) => x.nights * Math.max(0, x.rate - policy(x)))), why: 'missed the change in the e-mail' },
          { value: sum(over), why: 'counted each excess for one night only' },
          { value: sum(s.trips.map((x, i) => (x.nights + 1) * over[i])), why: 'counted days instead of nights' },
          { value: real + 500, why: 'one night’s excess too many' },
          { value: real + 1500, why: 'an excess of three nights too many' },
          { value: real - 500, why: 'one night’s excess too few' },
          { value: real - 1000, why: 'missed an excess of two nights' },
          { value: sum(s.trips.map((x, i) => (x.nights - 1) * over[i])), why: 'counted one night too few' }
        ].filter(({ value }) => value > 0);
        return inOrder(slips, s.order);
      },
      verify(s, value) {
        const billed = sum(s.trips.map((x) => x.nights * x.rate + (x.nights + 1) * s.meals));
        return value > 0 && value === billed - sum(s.trips.map((x) => paidFor(s, x)));
      },
      render(s) {
        const over = s.trips.filter((x) => x.rate > limitOf(s, x));
        const lines = over.map((x) => `${x.name} (${x.city}): ${x.nights} × (${rupees(x.rate)} − ${rupees(limitOf(s, x))}) = ${rupees(x.nights * (x.rate - limitOf(s, x)))}.`);
        const total = sum(over.map((x) => x.nights * (x.rate - limitOf(s, x))));
        return {
          question: 'How much do the five employees have to pay themselves, in all, for their hotel rooms?',
          explanation: `Only rooms above the limit cost the employees anything. ${lines.join(' ')} In all, ${rupees(total)}.`,
          solutionSteps: [...lines, `Total: ${rupees(total)}.`],
          method: 'Find the rooms above their limit; for each, multiply the excess by the nights.',
          hints: ['Employees within the limit pay nothing.', 'Remember the city whose limit was raised.'],
          commonMistakes: ['Letting a room below the limit cancel part of one above it.', 'Using the old limit for the city in the e-mail.']
        };
      }
    }
  ]
});

/* ------------------------------ stock and orders ------------------------------ */

const ITEMS = ['Chairs', 'Desks', 'Lamps', 'Shelves', 'Stools', 'Cabinets'];
const SHOPS = ['Metro Mart', 'Home Hub', 'City Stores', 'Style Point'];

/** An order's bill: the goods, less the discount for its size, plus delivery unless the goods (after discount) reach the free limit. */
function bill(s, order) {
  const goods = order.units * s.stock[order.item].price;
  const off = order.units >= s.big ? s.bigOff : order.units >= s.small ? s.smallOff : 0;
  const net = (goods * (100 - off)) / 100;
  return { goods, off, net, delivery: net >= s.free ? 0 : s.delivery, total: net + (net >= s.free ? 0 : s.delivery) };
}
const orderedOf = (s, item) => sum(s.orders.filter((o) => o.item === item).map((o) => o.units));

const ordersSet = defineSet({
  id: 'set-gm-orders',
  version: 1,
  topicId: 'di-caselet',
  conceptId: 'csl-multistep',
  difficulty: 'complex',
  name: 'Stock and orders: three sources',
  tags: ['multi-source'],
  shared(rng) {
    const names = rng.shuffle(ITEMS).slice(0, 4).sort();
    const stock = names.map((name) => ({ name, units: rng.int(8, 30) * 5, price: rng.int(4, 24) * 100, reorder: rng.int(3, 9) * 5 }));
    const small = rng.pick([20, 25, 30]);
    const big = small * 2;
    const [smallOff, bigOff] = rng.pick([[5, 10], [5, 15], [10, 20]]);
    const free = rng.int(3, 6) * 10000;
    const delivery = rng.int(2, 6) * 250;
    // One item is ordered twice, so its stock has to be checked against the two together.
    const twice = rng.int(0, 3);
    const other = rng.shuffle([0, 1, 2, 3].filter((i) => i !== twice)).slice(0, 2);
    const items = rng.shuffle([twice, twice, ...other]);
    const orders = rng.shuffle(SHOPS).map((shop, i) => ({ shop, item: items[i], units: rng.int(3, 14) * 5 }));
    return { stock, small, big, smallOff, bigOff, free, delivery, orders, twice };
  },
  stimulus: (s) => ({
    context: CONTEXT,
    sources: [
      { title: 'Stock', table: { headers: ['Item', 'In stock', 'Price each (₹)', 'Reorder level'], rows: s.stock.map((x) => [x.name, x.units, fmt(x.price), x.reorder]) } },
      {
        title: 'Terms of sale',
        text: `An order of ${s.small} to ${s.big - 1} units gets ${s.smallOff}% off the price of the goods; an order of ${s.big} units or more gets ${s.bigOff}% off.\nDelivery costs ${rupees(s.delivery)} an order. It is free when the goods, after any discount, come to ${rupees(s.free)} or more.\nWhen the stock of an item falls below its reorder level, the warehouse must buy more of it.`
      },
      { title: 'Orders', table: { headers: ['Shop', 'Item', 'Units'], rows: s.orders.map((o) => [o.shop, s.stock[o.item].name, o.units]) } }
    ]
  }),
  parts: [
    {
      key: 'reorder',
      type: 'statement_table',
      tags: ['gmat', 'multi-source'],
      formulaIds: ['csl-organize-f'],
      estimatedSeconds: 150,
      pick(s, rng) {
        // Every order can be filled, so "falls below" is about the reorder level alone.
        if (s.stock.some((x, i) => orderedOf(s, i) > x.units)) return null;
        const asked = rng.shuffle([s.twice, ...rng.shuffle([0, 1, 2, 3].filter((i) => i !== s.twice)).slice(0, 2)]);
        const truths = asked.map((i) => s.stock[i].units - orderedOf(s, i) < s.stock[i].reorder);
        return new Set(truths).size === 2 ? { asked } : null;
      },
      answer: (s) => s.asked.map((i) => yesNo(s.stock[i].units - orderedOf(s, i) < s.stock[i].reorder)),
      verify(s, value) {
        const left = s.stock.map((x) => x.units);
        for (const o of s.orders) left[o.item] -= o.units;
        return s.asked.every((i, n) => (left[i] >= s.stock[i].reorder ? 'No' : 'Yes') === value[n]);
      },
      render(s) {
        const lines = s.asked.map((i) => {
          const x = s.stock[i];
          const out = orderedOf(s, i);
          return `${x.name}: ${x.units} − ${out} = ${x.units - out} left, against a reorder level of ${x.reorder}. ${yesNo(x.units - out < x.reorder)}.`;
        });
        return {
          question: 'All four orders are filled from stock. For each item, choose Yes if the warehouse must then buy more of it; otherwise choose No.',
          parts: s.asked.map((i) => ({ text: s.stock[i].name, options: YES_NO })),
          explanation: `Take every order for the item away from its stock and compare what is left with the reorder level. ${lines.join(' ')}`,
          solutionSteps: lines,
          method: 'For each item: stock − all orders for it, then compare with the reorder level.',
          hints: ['One item appears in two orders.', '"Below" the level: exactly at the level is not below it.'],
          commonMistakes: ['Taking away only one of the two orders for the same item.']
        };
      }
    },
    {
      key: 'bill',
      type: 'single_choice',
      tags: ['gmat', 'multi-source'],
      optionCount: 5,
      optionsAscending: true,
      formulaIds: ['csl-derived-f'],
      estimatedSeconds: 140,
      pick(s, rng) {
        const good = s.orders.map((_, i) => i).filter((i) => bill(s, s.orders[i]).off > 0);
        return good.length ? { at: rng.pick(good), order: anyOrder(rng) } : null;
      },
      answer: (s) => bill(s, s.orders[s.at]).total,
      formatValue: rupees,
      distractors(s) {
        const b = bill(s, s.orders[s.at]);
        const otherOff = b.off === s.bigOff ? s.smallOff : s.bigOff;
        const slips = [
          { value: b.net + (b.delivery ? 0 : s.delivery), why: b.delivery ? 'left out the delivery charge' : 'added a delivery charge that is waived' },
          { value: b.goods + b.delivery, why: 'left out the discount' },
          { value: (b.goods * (100 - otherOff)) / 100 + b.delivery, why: 'used the discount for the other size of order' },
          { value: ((b.goods + s.delivery) * (100 - b.off)) / 100, why: 'took the discount off the delivery charge too' },
          { value: b.goods + s.delivery, why: 'left out the discount and charged delivery' },
          { value: (b.goods * (100 - otherOff)) / 100 + (b.delivery ? 0 : s.delivery), why: 'wrong discount and wrong delivery' },
          { value: b.net - s.delivery, why: 'took the delivery charge off the bill' }
        ];
        return inOrder(slips, s.order);
      },
      verify(s, value) {
        const o = s.orders[s.at];
        const off = [[s.big, s.bigOff], [s.small, s.smallOff], [0, 0]].find(([from]) => o.units >= from)[1];
        const each = s.stock[o.item].price - (s.stock[o.item].price * off) / 100;
        const goods = each * o.units;
        return Math.abs(value - goods - (goods < s.free ? s.delivery : 0)) < 1e-6;
      },
      render(s) {
        const o = s.orders[s.at];
        const b = bill(s, o);
        const x = s.stock[o.item];
        return {
          question: `What is the total bill for the order from ${o.shop}?`,
          explanation: `${o.units} ${x.name.toLowerCase()} at ${rupees(x.price)} cost ${rupees(b.goods)}. An order of ${o.units} units gets ${b.off}% off, leaving ${rupees(b.net)}. That is ${b.delivery ? 'under' : 'at least'} ${rupees(s.free)}, so delivery ${b.delivery ? `adds ${rupees(b.delivery)}` : 'is free'}: ${rupees(b.total)}.`,
          solutionSteps: [`Goods: ${o.units} × ${rupees(x.price)} = ${rupees(b.goods)}.`, `Discount for ${o.units} units: ${b.off}%, leaving ${rupees(b.net)}.`, `Delivery: ${b.delivery ? `${rupees(b.net)} is under ${rupees(s.free)}, so ${rupees(b.delivery)}` : `free, since ${rupees(b.net)} is at least ${rupees(s.free)}`}.`, `Bill: ${rupees(b.total)}.`],
          method: 'Goods, then discount, then delivery, in that order: the free-delivery test uses the discounted amount.',
          hints: ['Which discount does an order of this size get?', 'Compare the amount after discount with the free-delivery limit.'],
          commonMistakes: ['Testing the full price, not the discounted one, against the free-delivery limit.', 'Taking the discount off the delivery charge.']
        };
      }
    },
    {
      key: 'value',
      type: 'single_choice',
      tags: ['gmat', 'multi-source'],
      optionCount: 5,
      optionsAscending: true,
      formulaIds: ['csl-derived-f'],
      estimatedSeconds: 130,
      pick: (s, rng) => ({ order: anyOrder(rng) }),
      answer: (s) => sum(s.orders.map((o) => bill(s, o).goods - bill(s, o).net)),
      formatValue: rupees,
      distractors(s) {
        const goods = sum(s.orders.map((o) => bill(s, o).goods));
        const real = sum(s.orders.map((o) => bill(s, o).goods - bill(s, o).net));
        const slips = [
          { value: (goods * s.smallOff) / 100, why: 'used the smaller discount on every order' },
          { value: (goods * s.bigOff) / 100, why: 'used the larger discount on every order' },
          { value: real + s.delivery, why: 'counted a delivery charge as a discount' },
          { value: sum(s.orders.map((o) => (bill(s, o).off ? (bill(s, o).goods * s.smallOff) / 100 : 0))), why: 'gave every discounted order the smaller discount' },
          { value: real + 2 * s.delivery, why: 'counted two delivery charges as discounts' },
          { value: real - s.delivery, why: 'took a delivery charge off the discount' },
          { value: sum(s.orders.map((o) => (o.units >= s.big ? (bill(s, o).goods * s.bigOff) / 100 : 0))), why: 'missed the smaller discount' }
        ].filter(({ value }) => value > 0);
        return inOrder(slips, s.order);
      },
      verify(s, value) {
        const total = s.orders.reduce((acc, o) => acc + (o.units >= s.big ? s.bigOff : o.units >= s.small ? s.smallOff : 0) * o.units * s.stock[o.item].price, 0);
        return value > 0 && Math.abs(value * 100 - total) < 1e-6;
      },
      render(s) {
        const lines = s.orders.map((o) => {
          const b = bill(s, o);
          return `${o.shop}: ${o.units} units, ${b.off ? `${b.off}% of ${rupees(b.goods)} = ${rupees(b.goods - b.net)}` : 'too few for a discount'}.`;
        });
        const total = sum(s.orders.map((o) => bill(s, o).goods - bill(s, o).net));
        return {
          question: 'What is the total discount given on the four orders?',
          explanation: `Work out the discount order by order. ${lines.join(' ')} In all, ${rupees(total)}.`,
          solutionSteps: [...lines, `Total: ${rupees(total)}.`],
          method: 'The size of each order decides its discount, so take the orders one at a time.',
          hints: ['Two orders for the same item are still two orders: do not add their units.', 'Delivery has nothing to do with the discount.'],
          commonMistakes: ['Adding the units of two shops’ orders to reach a bigger discount.']
        };
      }
    }
  ]
});

export const GMAT_SETS = [travelSet, ordersSet];
export const gmatSourceTemplates = GMAT_SETS.flatMap((set) => set.parts);
