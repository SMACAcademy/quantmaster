/**
 * Networks and flow puzzles (utils/reasoning/networks.js).
 *
 *   nf-gen-junction   one junction, two pipes in and two out, one flow missing
 *   nf-gen-maxflow    a six-node pipeline whose bottleneck is inside the network
 *   nf-gen-cheapest   the least time on a seven-town road map
 *   nf-gen-routes     routes across a grid of one-way streets, some closed, a
 *                     diagonal or two added
 *   set-nf-roads      one road map, four questions: least time, number of
 *                     routes, least time with a road closed, routes within a time
 *   set-nf-pipes      one pipeline, four questions: maximum flow, a burst pipe,
 *                     a widened pipe, the pipe that can be shut with no loss
 *
 * Answers are built with one method and `verify` re-solves with another:
 * Edmonds–Karp against the cheapest cut over every split of the junctions,
 * Dijkstra against every route listed, route counts added along the arrows
 * against every route listed (or counted with a time budget), a missing flow
 * against the balance at the junction with the value put back.
 */

import { defineSet } from '../sets.js';
import { allRoutes, cheapestRoute, countRoutes, imbalance, linkName, maxFlow, minCutByEnumeration, routeCost } from '../../utils/reasoning/networks.js';

const TOPIC = 'networks-flows';
const sum = (list) => list.reduce((a, v) => a + v, 0);
const L = (from, to, value) => ({ from, to, value });
const text = (path) => path.join('→');

/** A network figure from solver links: each link labelled with its value (or `labels[name]`). */
function figureOf(nodes, links, { labels = {}, states = {}, caption, what }) {
  return {
    type: 'network',
    nodes,
    links: links.map((l) => ({ from: l.from, to: l.to, label: String(labels[linkName(l)] ?? l.value), ...(states[linkName(l)] ? { state: states[linkName(l)] } : {}) })),
    ...(caption ? { caption } : {}),
    ariaSummary: `${what}: ${links.map((l) => `${l.from} to ${l.to} ${labels[linkName(l)] ?? l.value}`).join(', ')}.`
  };
}

/** Max flow re-solved as the cheapest cut (every split of the junctions). */
const cutValue = (links, s, t) => minCutByEnumeration(links, s, t).capacity;
/** Least route cost re-solved by listing every route. */
const leastByListing = (links, s, t) => Math.min(...allRoutes(links, s, t).map((r) => routeCost(links, r)));
/** Routes from s to t costing at most `budget`, counted by recursion on (node, budget left): no route list. */
function countWithin(links, s, t, budget) {
  const go = (v, left) => {
    if (left < 0) return 0;
    if (v === t) return 1;
    return links.filter((l) => l.from === v).reduce((acc, l) => acc + go(l.to, left - l.value), 0);
  };
  return go(s, budget);
}

/* =============================== junction =============================== */

const JUNCTION_NODES = [
  { id: 'A', x: 0, y: 0 },
  { id: 'B', x: 0, y: 2 },
  { id: 'J', x: 2, y: 1 },
  { id: 'C', x: 4, y: 0 },
  { id: 'D', x: 4, y: 2 }
];

const junctionTemplate = {
  id: 'nf-gen-junction',
  version: 1,
  topicId: TOPIC,
  conceptId: 'nf-conservation',
  difficulty: 'easy',
  type: 'single_choice',
  formulaIds: ['nf-balance-f'],
  estimatedSeconds: 35,
  params(rng) {
    const a = rng.int(8, 45);
    const b = rng.int(8, 45);
    const c = rng.int(6, a + b - 6);
    const d = a + b - c;
    const links = [L('A', 'J', a), L('B', 'J', b), L('J', 'C', c), L('J', 'D', d)];
    const hidden = rng.int(0, 3);
    if (new Set(links.map((l) => l.value)).size < 4) return null;
    return { links, hidden, unit: rng.pick(['litres per minute', 'tonnes per hour', 'cars per minute']) };
  },
  answer: ({ links, hidden }) => links[hidden].value,
  distractors({ links, hidden }) {
    const into = hidden < 2;
    const same = links.filter((l, i) => i !== hidden && (i < 2) === into).map((l) => l.value);
    const other = links.filter((l, i) => (i < 2) !== into).map((l) => l.value);
    return [
      { value: sum(other), why: 'forgot the other link on the same side of J' },
      { value: sum(other) + sum(same), why: 'added every known flow' },
      { value: Math.abs(other[0] - sum(same)), why: 'left out one link on the other side' },
      { value: Math.abs(other[1] - sum(same)), why: 'left out one link on the other side' }
    ];
  },
  verify: ({ links, hidden }, value) => imbalance(links.map((l, i) => (i === hidden ? { ...l, value } : l))).J === 0,
  render({ links, hidden, unit }) {
    const h = links[hidden];
    const into = hidden < 2;
    const ins = links.slice(0, 2);
    const outs = links.slice(2);
    const known = (list) => list.filter((l) => l !== h);
    const sideKnown = sum(known(into ? ins : outs).map((l) => l.value));
    const otherSide = sum((into ? outs : ins).map((l) => l.value));
    return {
      question: `The figure shows flows in ${unit} along one-way links, in the directions of the arrows. Nothing is stored or lost at the junction J. What is the flow x on the link ${linkName(h)}?`,
      figure: figureOf(JUNCTION_NODES, links, { labels: { [linkName(h)]: 'x' }, caption: `Flows in ${unit}`, what: 'Flows at junction J' }),
      explanation: `At J, total in = total out. ${into ? `Out of J: ${outs.map((l) => l.value).join(' + ')} = ${otherSide}. In: ${sideKnown} + x.` : `Into J: ${ins.map((l) => l.value).join(' + ')} = ${otherSide}. Out: ${sideKnown} + x.`} So x = ${otherSide} − ${sideKnown} = ${h.value}. ${otherSide} would forget the other link on the same side of J; adding every number treats an outflow as an inflow; leaving out one link on the other side gives a difference that is too small.`,
      solutionSteps: [`${into ? 'Total out' : 'Total in'}: ${otherSide}.`, `${into ? 'Known in' : 'Known out'}: ${sideKnown}.`, `x = ${otherSide} − ${sideKnown} = ${h.value}.`],
      method: 'At a junction, total in = total out.',
      hints: ['Which links bring flow into J, and which take it away?', `The ${into ? 'outflows' : 'inflows'} total ${otherSide}.`],
      commonMistakes: ['Taking the total of the other side as the flow in one link.', 'Leaving out one of the links.']
    };
  }
};

/* =============================== max flow =============================== */

const SIX_NODES = [
  { id: 'S', x: 0, y: 1.5 },
  { id: 'A', x: 1, y: 0 },
  { id: 'B', x: 1, y: 3 },
  { id: 'C', x: 3, y: 0 },
  { id: 'D', x: 3, y: 3 },
  { id: 'T', x: 4, y: 1.5 }
];
const SIX_LINKS = [['S', 'A'], ['S', 'B'], ['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['C', 'T'], ['D', 'T']];

/** The widest single route (its narrowest pipe), over every route. */
const widestRoute = (links, s, t) => Math.max(...allRoutes(links, s, t).map((r) => Math.min(...r.slice(1).map((v, k) => links.find((l) => l.from === r[k] && l.to === v).value))));
const outOf = (links, v) => sum(links.filter((l) => l.from === v).map((l) => l.value));
const into = (links, v) => sum(links.filter((l) => l.to === v).map((l) => l.value));

function flowText(links, flows) {
  return links.map((l, i) => `${linkName(l)} ${flows[i]}`).join(', ');
}

const maxFlowTemplate = {
  id: 'nf-gen-maxflow',
  version: 1,
  topicId: TOPIC,
  conceptId: 'nf-maxflow',
  difficulty: 'medium',
  type: 'single_choice',
  formulaIds: ['nf-cut-f', 'nf-bottleneck-f'],
  estimatedSeconds: 80,
  params(rng) {
    const links = SIX_LINKS.map(([from, to]) => L(from, to, rng.int(2, 15)));
    const { value } = maxFlow(links, 'S', 'T');
    // The bottleneck must be inside the network, not simply the pipes at S or at T.
    if (value === outOf(links, 'S') || value === into(links, 'T')) return null;
    if (widestRoute(links, 'S', 'T') === value) return null;
    return { links };
  },
  answer: ({ links }) => maxFlow(links, 'S', 'T').value,
  distractors: ({ links }) => [
    { value: outOf(links, 'S'), why: 'everything that can leave S' },
    { value: into(links, 'T'), why: 'everything that can enter T' },
    { value: widestRoute(links, 'S', 'T'), why: 'the widest single route on its own' },
    { value: maxFlow(links, 'S', 'T').value + 1, why: 'pushed one unit too many' }
  ],
  verify: ({ links }, value) => cutValue(links, 'S', 'T') === value,
  render({ links }) {
    const { value, flows } = maxFlow(links, 'S', 'T');
    const cut = minCutByEnumeration(links, 'S', 'T').cuts[0].map((i) => links[i]);
    return {
      question: 'The numbers are the capacities of one-way pipes in litres per second. What is the maximum flow, in litres per second, from S to T?',
      figure: figureOf(SIX_NODES, links, { caption: 'Capacities in litres per second', what: 'Pipe capacities' }),
      explanation: `Every route from S to T uses one of the pipes ${cut.map(linkName).join(', ')}, which together carry ${cut.map((l) => l.value).join(' + ')} = ${value}, so no more than ${value} can get through. A flow of ${value} is possible: ${flowText(links, flows)}. ${outOf(links, 'S')} is all that can leave S and ${into(links, 'T')} all that can enter T, but the bottleneck lies in between; ${widestRoute(links, 'S', 'T')} is the widest single route, and other routes add to it.`,
      solutionSteps: [`Bottleneck cut: ${cut.map((l) => `${linkName(l)} ${l.value}`).join(', ')} = ${value}.`, `A flow that fills it: ${flowText(links, flows)}.`, `Maximum flow = ${value}.`],
      method: 'Find a cut that every route crosses and a flow that fills it.',
      hints: ['How much can reach C, and how much can reach D?', 'Look for a set of pipes that every route must use one of.'],
      commonMistakes: ['Taking the capacity leaving S or entering T.', 'Stopping at the single widest route.']
    };
  }
};

/* =============================== road map =============================== */

const ROAD_NODES = [
  { id: 'P', x: 0, y: 1.5 },
  { id: 'A', x: 1, y: 0 },
  { id: 'B', x: 1, y: 3 },
  { id: 'C', x: 2, y: 1.5 },
  { id: 'D', x: 3, y: 0 },
  { id: 'E', x: 3, y: 3 },
  { id: 'Q', x: 4, y: 1.5 }
];
const ROAD_LINKS = [['P', 'A'], ['P', 'B'], ['P', 'C'], ['A', 'C'], ['B', 'C'], ['A', 'D'], ['C', 'D'], ['C', 'E'], ['B', 'E'], ['D', 'Q'], ['E', 'Q'], ['C', 'Q']];
const DROPPABLE = ['P→C', 'C→Q', 'A→D', 'B→E', 'C→D', 'C→E'];

/** Follow the quickest road out of each town in turn (the greedy mistake). */
function greedyCost(links, s, t) {
  let v = s;
  let cost = 0;
  const seen = new Set([s]);
  while (v !== t) {
    const next = links.filter((l) => l.from === v && !seen.has(l.to)).sort((x, y) => x.value - y.value)[0];
    if (!next) return null;
    cost += next.value;
    v = next.to;
    seen.add(v);
  }
  return cost;
}
/** Least cost among the routes with the fewest roads. */
function fewestRoadsCost(links, s, t) {
  const routes = allRoutes(links, s, t);
  const fewest = Math.min(...routes.map((r) => r.length));
  return Math.min(...routes.filter((r) => r.length === fewest).map((r) => routeCost(links, r)));
}

function roadMap(rng) {
  const drop = new Set(rng.shuffle(DROPPABLE).slice(0, rng.int(0, 2)));
  const links = ROAD_LINKS.filter(([f, t]) => !drop.has(`${f}→${t}`)).map(([from, to]) => L(from, to, rng.int(2, 12)));
  if (!cheapestRoute(links, 'P', 'Q')) return null;
  return links;
}
const roadFigure = (links, states = {}) => figureOf(ROAD_NODES, links, { states, caption: 'Travel times in minutes', what: 'One-way roads with times in minutes' });

const cheapestTemplate = {
  id: 'nf-gen-cheapest',
  version: 1,
  topicId: TOPIC,
  conceptId: 'nf-routes',
  difficulty: 'medium',
  type: 'single_choice',
  formulaIds: ['nf-cheapest-f'],
  estimatedSeconds: 75,
  params(rng) {
    const links = roadMap(rng);
    if (!links) return null;
    const best = cheapestRoute(links, 'P', 'Q').cost;
    // The tempting shortcuts must miss.
    if (greedyCost(links, 'P', 'Q') === best && fewestRoadsCost(links, 'P', 'Q') === best) return null;
    return { links };
  },
  answer: ({ links }) => cheapestRoute(links, 'P', 'Q').cost,
  distractors({ links }) {
    const costs = [...new Set(allRoutes(links, 'P', 'Q').map((r) => routeCost(links, r)))].sort((a, b) => a - b);
    return [
      { value: greedyCost(links, 'P', 'Q'), why: 'took the quickest road out of each town in turn' },
      { value: fewestRoadsCost(links, 'P', 'Q'), why: 'took the route with the fewest roads' },
      ...costs.slice(1, 5).map((value) => ({ value, why: 'a slower route' }))
    ];
  },
  verify: ({ links }, value) => leastByListing(links, 'P', 'Q') === value,
  render({ links }) {
    const best = cheapestRoute(links, 'P', 'Q');
    const greedy = greedyCost(links, 'P', 'Q');
    const fewest = fewestRoadsCost(links, 'P', 'Q');
    return {
      question: 'The numbers on the one-way roads are travel times in minutes. What is the least time, in minutes, to travel from P to Q?',
      figure: roadFigure(links),
      explanation: `Label each town with its least time from P, along the arrows. The quickest route is ${text(best.path)}, taking ${best.cost} minutes. ${greedy === best.cost ? '' : `Taking the quickest road out of each town in turn gives ${greedy}. `}${fewest === best.cost ? '' : `The route with the fewest roads takes ${fewest}. `}Every other route is slower.`,
      solutionSteps: [`Label the towns in order of the arrows with their least times.`, `Q's label: ${best.cost}, by ${text(best.path)}.`],
      method: 'Label each town with the least time to reach it.',
      hints: ['What is the quickest way to reach C? Compare its roads in.', 'Q takes the smallest of (label of a town feeding it + that road).'],
      commonMistakes: ['Taking the quickest road out of each town in turn.', 'Choosing the route with the fewest roads.']
    };
  }
};

/* =============================== street grid =============================== */

const GRID_NODES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'].map((id, k) => ({ id, x: (k % 3) * 2, y: Math.floor(k / 3) * 1.5 }));
const GRID_LINKS = [['A', 'B'], ['B', 'C'], ['D', 'E'], ['E', 'F'], ['G', 'H'], ['H', 'I'], ['A', 'D'], ['D', 'G'], ['B', 'E'], ['E', 'H'], ['C', 'F'], ['F', 'I']];
const DIAGONALS = [['A', 'E'], ['B', 'F'], ['D', 'H'], ['E', 'I']];

const routesTemplate = {
  id: 'nf-gen-routes',
  version: 1,
  topicId: TOPIC,
  conceptId: 'nf-counting',
  difficulty: 'easy',
  type: 'single_choice',
  formulaIds: ['nf-count-f'],
  estimatedSeconds: 50,
  params(rng) {
    const closed = new Set(rng.shuffle(GRID_LINKS.map(([f, t]) => `${f}→${t}`)).slice(0, rng.int(0, 2)));
    const diagonals = rng.shuffle(DIAGONALS).slice(0, rng.int(closed.size ? 0 : 1, 2));
    const links = [...GRID_LINKS.filter(([f, t]) => !closed.has(`${f}→${t}`)), ...diagonals].map(([from, to]) => L(from, to, 1));
    const n = countRoutes(links, 'A', 'I');
    if (!n || n < 2 || n === 6) return null;
    return { links };
  },
  answer: ({ links }) => countRoutes(links, 'A', 'I'),
  distractors({ links }) {
    const n = countRoutes(links, 'A', 'I');
    const feeders = links.filter((l) => l.to === 'I').map((l) => countRoutes(links, 'A', l.from));
    return [
      { value: 6, why: 'the count for the full grid, ignoring the changes' },
      { value: links.length, why: 'counted streets, not routes' },
      { value: Math.max(...feeders), why: 'added only one of the streets into I' },
      { value: n - 1, why: 'missed one route' },
      { value: n + 1, why: 'counted one route twice' }
    ];
  },
  verify: ({ links }, value) => allRoutes(links, 'A', 'I').length === value,
  render({ links }) {
    const n = countRoutes(links, 'A', 'I');
    const labels = GRID_NODES.map((v) => `${v.id} ${countRoutes(links, 'A', v.id) ?? 0}`);
    const missing = GRID_LINKS.filter(([f, t]) => !links.some((l) => l.from === f && l.to === t)).map(([f, t]) => `${f}→${t}`);
    const diagonals = links.filter((l) => DIAGONALS.some(([f, t]) => f === l.from && t === l.to)).map(linkName);
    return {
      question: `The figure shows one-way streets between junctions A to I; each can be used only in the direction of its arrow.${missing.length ? ` Some streets of the grid are missing.` : ''}${diagonals.length ? ` There ${diagonals.length === 1 ? 'is a diagonal street' : 'are diagonal streets'} too.` : ''} How many different routes are there from A to I?`,
      figure: { type: 'network', nodes: GRID_NODES, links: links.map((l) => ({ from: l.from, to: l.to })), caption: 'One-way streets', ariaSummary: `One-way streets: ${links.map((l) => `${l.from} to ${l.to}`).join(', ')}.` },
      explanation: `Write beside each junction the number of routes that reach it: the sum of the numbers at the junctions with a street into it. ${labels.join(', ')}. So ${n} routes reach I. 6 is the count for the full grid${missing.length ? `, but ${missing.join(' and ')} ${missing.length === 1 ? 'is' : 'are'} missing` : ''}${diagonals.length ? `${missing.length ? ' and' : ', but'} the diagonal${diagonals.length === 1 ? '' : 's'} ${diagonals.join(' and ')} add routes` : ''}. ${links.length} is the number of streets. Using only one of the streets into I leaves out routes.`,
      solutionSteps: [`Start with A = 1.`, `Add along the arrows: ${labels.join(', ')}.`, `I = ${n}.`],
      method: 'Routes into a junction = the sum of the routes into the junctions that feed it.',
      hints: ['Write 1 at A and work along the arrows.', 'Each junction adds up the numbers at the junctions with a street into it.'],
      commonMistakes: ['Using the full-grid count when streets are missing or added.', 'Counting streets instead of routes.']
    };
  }
};

/* =============================== road set =============================== */

const ROAD_CONTEXT = 'The figure shows one-way roads between seven towns, P, A, B, C, D, E and Q, with the travel time on each road in minutes. A road can be used only in the direction of its arrow. Each question is separate: start from the network as shown every time.';

const roadSet = defineSet({
  id: 'set-nf-roads',
  version: 1,
  topicId: TOPIC,
  conceptId: 'nf-routes',
  difficulty: 'medium',
  name: 'Road map: seven towns, four questions',
  shared(rng) {
    const links = roadMap(rng);
    if (!links) return null;
    const best = cheapestRoute(links, 'P', 'Q').cost;
    const routes = allRoutes(links, 'P', 'Q');
    if (routes.length < 6) return null;
    // A road that every quickest route uses, and whose closure leaves a route.
    const quickest = routes.filter((r) => routeCost(links, r) === best);
    const onAll = links.filter((l) => quickest.every((r) => r.some((v, k) => k > 0 && r[k - 1] === l.from && v === l.to)));
    const closable = rng.shuffle(onAll).find((l) => cheapestRoute(links.filter((m) => m !== l), 'P', 'Q'));
    if (!closable) return null;
    // A time limit that some routes meet exactly, so "at most" matters.
    const costs = routes.map((r) => routeCost(links, r));
    const limit = rng.shuffle([1, 2, 3, 4, 5, 6].map((e) => best + e)).find((lim) => {
      const within = costs.filter((c) => c <= lim).length;
      return within >= 2 && within < costs.length && costs.includes(lim);
    });
    if (!limit) return null;
    return { links, close: linkName(closable), limit };
  },
  stimulus: ({ links }) => ({ context: ROAD_CONTEXT, figure: roadFigure(links) }),
  parts: [
    {
      key: 'least',
      type: 'single_choice',
      formulaIds: ['nf-cheapest-f'],
      estimatedSeconds: 75,
      answer: ({ links }) => cheapestRoute(links, 'P', 'Q').cost,
      distractors({ links }) {
        const costs = [...new Set(allRoutes(links, 'P', 'Q').map((r) => routeCost(links, r)))].sort((a, b) => a - b);
        return [
          { value: greedyCost(links, 'P', 'Q'), why: 'greedy' },
          { value: fewestRoadsCost(links, 'P', 'Q'), why: 'fewest roads' },
          ...costs.slice(1, 5).map((value) => ({ value, why: 'a slower route' }))
        ];
      },
      verify: ({ links }, value) => leastByListing(links, 'P', 'Q') === value,
      render({ links }) {
        const best = cheapestRoute(links, 'P', 'Q');
        return {
          question: 'What is the least time, in minutes, to travel from P to Q?',
          explanation: `Label each town with its least time from P, along the arrows; Q gets ${best.cost}, by ${text(best.path)}. Taking the quickest road out of each town in turn gives ${greedyCost(links, 'P', 'Q')}, and the route with the fewest roads ${fewestRoadsCost(links, 'P', 'Q')}; every other route is slower than ${best.cost}.`,
          solutionSteps: ['Label each town with its least time from P.', `Q: ${best.cost}, by ${text(best.path)}.`],
          method: 'Label each town with the least time to reach it.',
          hints: ['Find the quickest way to reach C first.', 'Q takes the smallest of (label of a feeder + its road).'],
          commonMistakes: ['Taking the quickest road out of each town in turn.', 'Choosing the route with the fewest roads.']
        };
      }
    },
    {
      key: 'count',
      conceptId: 'nf-counting',
      type: 'single_choice',
      formulaIds: ['nf-count-f', 'nf-through-f'],
      estimatedSeconds: 75,
      answer: ({ links }) => countRoutes(links, 'P', 'Q'),
      distractors: ({ links }) => {
        const n = countRoutes(links, 'P', 'Q');
        const viaC = countRoutes(links, 'P', 'C') * countRoutes(links, 'C', 'Q');
        return [
          { value: viaC, why: 'only the routes through C' },
          { value: n - viaC, why: 'only the routes avoiding C' },
          { value: links.length, why: 'counted roads' },
          { value: n - 1, why: 'missed a route' },
          { value: n + 1, why: 'counted a route twice' }
        ];
      },
      verify: ({ links }, value) => allRoutes(links, 'P', 'Q').length === value,
      render({ links }) {
        const n = countRoutes(links, 'P', 'Q');
        const counts = ['A', 'B', 'C', 'D', 'E'].map((v) => `${v} ${countRoutes(links, 'P', v)}`);
        const toC = countRoutes(links, 'P', 'C');
        const fromC = countRoutes(links, 'C', 'Q');
        return {
          question: 'How many different routes are there from P to Q?',
          explanation: `Routes into each town, adding along the arrows: ${counts.join(', ')}, and Q ${n}. Check: ${toC} routes reach C and ${fromC} go on from C, so ${toC * fromC} pass through C, and ${n - toC * fromC} avoid it. ${toC * fromC === n ? '' : `${toC * fromC} counts only the routes through C. `}${links.length} is the number of roads, not routes.`,
          solutionSteps: [`P 1; ${counts.join(', ')}.`, `Q = ${n}.`, `Check: ${toC} × ${fromC} through C plus ${n - toC * fromC} avoiding C.`],
          method: 'Add the route counts along the arrows.',
          hints: ['How many routes reach C?', 'Q is reached from D, E and possibly C: add their counts.'],
          commonMistakes: ['Counting only the routes through C.', 'Counting roads instead of routes.']
        };
      }
    },
    {
      key: 'closed',
      conceptId: 'nf-whatif',
      type: 'single_choice',
      formulaIds: ['nf-whatif-f', 'nf-cheapest-f'],
      estimatedSeconds: 80,
      answer: ({ links, close }) => cheapestRoute(links.filter((l) => linkName(l) !== close), 'P', 'Q').cost,
      distractors({ links, close }) {
        const left = links.filter((l) => linkName(l) !== close);
        const costs = [...new Set(allRoutes(left, 'P', 'Q').map((r) => routeCost(left, r)))].sort((a, b) => a - b);
        return [
          { value: cheapestRoute(links, 'P', 'Q').cost, why: 'kept the old least time' },
          { value: greedyCost(left, 'P', 'Q'), why: 'greedy on the routes left' },
          ...costs.slice(1, 5).map((value) => ({ value, why: 'a slower route that remains' }))
        ];
      },
      verify: ({ links, close }, value) => leastByListing(links.filter((l) => linkName(l) !== close), 'P', 'Q') === value,
      render({ links, close }) {
        const before = cheapestRoute(links, 'P', 'Q');
        const after = cheapestRoute(links.filter((l) => linkName(l) !== close), 'P', 'Q');
        return {
          question: `The road ${close} is closed. What is now the least time, in minutes, from P to Q?`,
          explanation: `Before the closure the least time was ${before.cost}, and every route that fast used ${close}, so the answer must change. Relabel the towns without ${close}: Q now gets ${after.cost}, by ${text(after.path)}. ${before.cost} keeps a route that needs the closed road; the other options are slower routes that remain.`,
          solutionSteps: [`Old least time ${before.cost}: every such route uses ${close}.`, `Relabel without ${close}.`, `New least time ${after.cost}, by ${text(after.path)}.`],
          method: 'If every best route used the closed road, relabel the towns without it.',
          hints: [`Does every quickest route use ${close}?`, 'Find the quickest way to each town again without that road.'],
          commonMistakes: ['Keeping the old least time.', 'Avoiding the town at the end of the closed road altogether instead of reaching it another way.']
        };
      }
    },
    {
      key: 'within',
      conceptId: 'nf-routes',
      type: 'single_choice',
      formulaIds: ['nf-cheapest-f', 'nf-count-f'],
      estimatedSeconds: 90,
      answer: ({ links, limit }) => allRoutes(links, 'P', 'Q').filter((r) => routeCost(links, r) <= limit).length,
      distractors({ links, limit }) {
        const costs = allRoutes(links, 'P', 'Q').map((r) => routeCost(links, r));
        return [
          { value: costs.filter((c) => c < limit).length, why: 'read "at most" as "less than"' },
          { value: costs.filter((c) => c <= limit + 1).length, why: 'one minute too generous' },
          { value: costs.length, why: 'every route' },
          { value: costs.filter((c) => c <= limit).length + 1, why: 'one too many' }
        ];
      },
      verify: ({ links, limit }, value) => countWithin(links, 'P', 'Q', limit) === value,
      render({ links, limit }) {
        const listed = allRoutes(links, 'P', 'Q')
          .map((r) => ({ r, c: routeCost(links, r) }))
          .sort((a, b) => a.c - b.c);
        const ok = listed.filter((x) => x.c <= limit);
        return {
          question: `How many routes from P to Q take at most ${limit} minutes?`,
          explanation: `List the routes with their times: ${listed.map((x) => `${text(x.r)} ${x.c}`).join(', ')}. ${ok.length} of them take at most ${limit} minutes. "At most ${limit}" includes routes of exactly ${limit} minutes.`,
          solutionSteps: [`Times: ${listed.map((x) => x.c).join(', ')}.`, `At most ${limit}: ${ok.length}.`],
          method: 'Split the routes at C (time to C plus time from C), then add the routes that avoid C.',
          hints: ['How long does it take to reach C by each road into it?', 'And from C to Q by each way out?'],
          commonMistakes: ['Reading "at most" as "less than".', 'Missing routes that avoid C.']
        };
      }
    }
  ]
});

/* =============================== pipeline set =============================== */

const PIPE_NODES = [
  { id: 'S', x: 0, y: 1.5 },
  { id: 'A', x: 1.5, y: 0 },
  { id: 'B', x: 1.5, y: 1.5 },
  { id: 'C', x: 1.5, y: 3 },
  { id: 'D', x: 3, y: 0.5 },
  { id: 'E', x: 3, y: 2.5 },
  { id: 'T', x: 4, y: 1.5 }
];
const PIPE_LINKS = [['S', 'A'], ['S', 'B'], ['S', 'C'], ['A', 'B'], ['A', 'D'], ['B', 'D'], ['B', 'E'], ['C', 'E'], ['D', 'T'], ['E', 'T']];
const PIPE_CONTEXT = 'Water is pumped from the source S to the tank T through the one-way pipes shown. The number on each pipe is its capacity in litres per second. No water is stored or lost at any junction, and as much water as needed is available at S. Each question is separate: start from the network as shown every time.';

const without = (links, name) => links.filter((l) => linkName(l) !== name);
const widened = (links, name, k) => links.map((l) => (linkName(l) === name ? { ...l, value: l.value + k } : l));
const flowOf = (links) => maxFlow(links, 'S', 'T').value;

const pipeSet = defineSet({
  id: 'set-nf-pipes',
  version: 1,
  topicId: TOPIC,
  conceptId: 'nf-maxflow',
  difficulty: 'complex',
  name: 'Pipeline: seven junctions, four questions',
  shared(rng) {
    // Wide pipes at S and at T, so the bottleneck usually lies inside the network.
    const links = PIPE_LINKS.map(([from, to]) => L(from, to, to === 'T' ? rng.int(9, 20) : from === 'S' ? rng.int(6, 16) : rng.int(3, 12)));
    const f = flowOf(links);
    if (f === outOf(links, 'S') || f === into(links, 'T')) return null;
    const names = links.map(linkName);
    const loss = (name) => f - flowOf(without(links, name));
    // A burst pipe whose loss is not simply its whole capacity.
    const burst = rng.shuffle(names).find((n) => loss(n) > 0 && loss(n) !== links.find((l) => linkName(l) === n).value);
    // A widened pipe that helps, but by less than the widening.
    let k = 0;
    let widen = null;
    for (const n of rng.shuffle(names)) {
      k = rng.int(3, 8);
      const g = flowOf(widened(links, n, k)) - f;
      if (g > 0 && g < k) {
        widen = n;
        break;
      }
    }
    const spare = names.filter((n) => loss(n) === 0);
    const needed = names.filter((n) => loss(n) > 0);
    if (!burst || !widen || spare.length < 1 || needed.length < 3) return null;
    return { links, burst, widen, k, spare: rng.pick(spare), needed: rng.shuffle(needed).slice(0, 3) };
  },
  stimulus: ({ links }) => ({ context: PIPE_CONTEXT, figure: figureOf(PIPE_NODES, links, { caption: 'Capacities in litres per second', what: 'Pipe capacities in litres per second' }) }),
  parts: [
    {
      key: 'max',
      type: 'single_choice',
      formulaIds: ['nf-cut-f', 'nf-bottleneck-f'],
      estimatedSeconds: 100,
      answer: ({ links }) => flowOf(links),
      distractors: ({ links }) => [
        { value: outOf(links, 'S'), why: 'all that can leave S' },
        { value: into(links, 'T'), why: 'all that can enter T' },
        { value: widestRoute(links, 'S', 'T'), why: 'the widest single route' },
        { value: flowOf(links) + 1, why: 'one too many' }
      ],
      verify: ({ links }, value) => cutValue(links, 'S', 'T') === value,
      render({ links }) {
        const { value, flows } = maxFlow(links, 'S', 'T');
        const cut = minCutByEnumeration(links, 'S', 'T').cuts[0].map((i) => links[i]);
        return {
          question: 'What is the maximum flow, in litres per second, that can reach T?',
          explanation: `Every route from S to T crosses the pipes ${cut.map(linkName).join(', ')}, which carry ${cut.map((l) => l.value).join(' + ')} = ${value} at most. A flow of ${value} fills them: ${flowText(links, flows)}. ${outOf(links, 'S')} is all that can leave S and ${into(links, 'T')} all that can enter T, but the bottleneck is in between.`,
          solutionSteps: [`Bottleneck cut: ${cut.map((l) => `${linkName(l)} ${l.value}`).join(', ')} = ${value}.`, `A flow of ${value}: ${flowText(links, flows)}.`],
          method: 'Find a bottleneck cut, then a flow that fills it.',
          hints: ['How much can reach D, and how much can reach E?', 'How much can each of them pass on to T?'],
          commonMistakes: ['Taking the capacity leaving S or entering T.', 'Stopping at the single widest route.']
        };
      }
    },
    {
      key: 'burst',
      conceptId: 'nf-whatif',
      type: 'single_choice',
      formulaIds: ['nf-whatif-f', 'nf-cut-f'],
      estimatedSeconds: 100,
      answer: ({ links, burst }) => flowOf(without(links, burst)),
      distractors: ({ links, burst }) => [
        { value: flowOf(links), why: 'assumed the water reroutes' },
        { value: flowOf(links) - links.find((l) => linkName(l) === burst).value, why: 'subtracted the whole capacity' },
        { value: flowOf(without(links, burst)) + 1, why: 'one too many' },
        { value: flowOf(without(links, burst)) - 1, why: 'one too few' }
      ],
      verify: ({ links, burst }, value) => cutValue(without(links, burst), 'S', 'T') === value,
      render({ links, burst }) {
        const left = without(links, burst);
        const { value, flows } = maxFlow(left, 'S', 'T');
        const cut = minCutByEnumeration(left, 'S', 'T').cuts[0].map((i) => left[i]);
        const cap = links.find((l) => linkName(l) === burst).value;
        return {
          question: `The pipe ${burst} bursts and is shut off. What is now the maximum flow, in litres per second, into T?`,
          explanation: `Without ${burst}, every route crosses ${cut.map(linkName).join(', ')}: ${cut.map((l) => l.value).join(' + ')} = ${value}, and a flow of ${value} is possible (${flowText(left, flows)}). The old maximum, ${flowOf(links)}, assumes the lost water can be rerouted; ${flowOf(links) - cap} subtracts the burst pipe's whole capacity, ${cap}, although part of it was spare or can be rerouted.`,
          solutionSteps: [`Remove ${burst}.`, `New bottleneck: ${cut.map((l) => `${linkName(l)} ${l.value}`).join(', ')} = ${value}.`, `A flow of ${value} fills it.`],
          method: 'Re-find the bottleneck without the burst pipe.',
          hints: [`Where did the water in ${burst} go, and can it go another way?`, 'Find a cut of the new network and a flow that fills it.'],
          commonMistakes: ['Assuming the lost flow simply reroutes.', 'Subtracting the burst pipe\'s whole capacity.']
        };
      }
    },
    {
      key: 'widen',
      conceptId: 'nf-whatif',
      type: 'single_choice',
      formulaIds: ['nf-whatif-f', 'nf-cut-f'],
      estimatedSeconds: 110,
      answer: ({ links, widen, k }) => flowOf(widened(links, widen, k)),
      distractors: ({ links, widen, k }) => [
        { value: flowOf(links) + k, why: 'added the whole widening' },
        { value: flowOf(links), why: 'assumed no change' },
        { value: flowOf(widened(links, widen, k)) + 1, why: 'one too many' },
        { value: flowOf(widened(links, widen, k)) - 1, why: 'one too few' }
      ],
      verify: ({ links, widen, k }, value) => cutValue(widened(links, widen, k), 'S', 'T') === value,
      render({ links, widen, k }) {
        const wide = widened(links, widen, k);
        const { value, flows } = maxFlow(wide, 'S', 'T');
        const cut = minCutByEnumeration(wide, 'S', 'T').cuts[0].map((i) => wide[i]);
        const old = links.find((l) => linkName(l) === widen).value;
        return {
          question: `The pipe ${widen} is replaced by a wider one of capacity ${old + k}. What is now the maximum flow, in litres per second, into T?`,
          explanation: `The old maximum was ${flowOf(links)}. With ${widen} at ${old + k}, the bottleneck moves to ${cut.map(linkName).join(', ')}: ${cut.map((l) => l.value).join(' + ')} = ${value}, and a flow of ${value} fills it (${flowText(wide, flows)}). ${flowOf(links) + k} adds the whole widening, but another cut stops the flow first; ${flowOf(links)} ignores that ${widen} was part of the old bottleneck.`,
          solutionSteps: [`Old maximum: ${flowOf(links)}.`, `Widen ${widen} to ${old + k}.`, `New bottleneck: ${cut.map((l) => `${linkName(l)} ${l.value}`).join(', ')} = ${value}.`],
          method: 'After widening, look for the next bottleneck.',
          hints: [`Was ${widen} in the old bottleneck cut?`, 'Which cut stops the flow now?'],
          commonMistakes: ['Adding the whole widening to the old answer.', 'Assuming widening changes nothing.']
        };
      }
    },
    {
      key: 'spare',
      conceptId: 'nf-whatif',
      type: 'single_choice',
      formulaIds: ['nf-whatif-f', 'nf-cut-f'],
      estimatedSeconds: 110,
      formatValue: (v) => v,
      answer: ({ spare }) => spare,
      distractors: ({ links, needed }) => needed.map((n) => ({ value: n, why: `shutting it lowers the flow to ${flowOf(without(links, n))}` })),
      verify: ({ links }, value) => cutValue(without(links, value), 'S', 'T') === cutValue(links, 'S', 'T'),
      render({ links, spare, needed }) {
        const f = flowOf(links);
        const { flows } = maxFlow(without(links, spare), 'S', 'T');
        return {
          question: 'Which one of these pipes could be shut without reducing the maximum flow into T?',
          explanation: `The maximum flow is ${f}. Without ${spare} it is still ${f}: ${flowText(without(links, spare), flows)}. ${needed.map((n) => `Shutting ${n} lowers it to ${flowOf(without(links, n))}.`).join(' ')}`,
          solutionSteps: [`Maximum flow: ${f}.`, `Without ${spare}: still ${f}.`, ...needed.map((n) => `Without ${n}: ${flowOf(without(links, n))}.`)],
          method: 'A pipe is spare if some maximum flow does not use it.',
          hints: ['Find a maximum flow first.', 'Can the same total be sent while leaving one of these pipes empty?'],
          commonMistakes: ['Thinking every pipe that carries water in one solution is needed.', 'Shutting the smallest pipe without checking.']
        };
      }
    }
  ]
});

export const NETWORK_SETS = [roadSet, pipeSet];

export const networkFlowTemplates = [junctionTemplate, maxFlowTemplate, cheapestTemplate, routesTemplate, ...roadSet.parts, ...pipeSet.parts];
