/**
 * Networks and flow puzzles: a pipeline and a road map to experiment on.
 *
 *   flow    the pipeline of the topic's CAT set: S feeds the tank T through ten
 *           one-way pipes. Two sliders widen or narrow A→D and E→T, and one
 *           pipe can be shut. Every pipe shows "flow / capacity", the full pipes
 *           are marked, and the bottleneck cut is dashed in red.
 *   route   the road map of the topic's road set: travel times in minutes, and
 *           one road can be closed. The quickest route is drawn in the accent
 *           colour, with the number of routes and the least time.
 *
 * The maths is utils/reasoning/networks.js: Edmonds–Karp for the flow (and the
 * cut found by trying every split of the junctions), Dijkstra for the route and
 * route counts added along the arrows.
 * Plot kind: network (components/reasoningPlotsNetworks.js).
 */

import { allRoutes, cheapestRoute, countRoutes, linkName, maxFlow, minCutByEnumeration, routeCost } from '../utils/reasoning/networks.js';

const P = (from, to, value) => ({ from, to, value });

export const PIPES = {
  nodes: [
    { id: 'S', x: 0, y: 1.5 },
    { id: 'A', x: 1.5, y: 0 },
    { id: 'B', x: 1.5, y: 1.5 },
    { id: 'C', x: 1.5, y: 3 },
    { id: 'D', x: 3, y: 0.5 },
    { id: 'E', x: 3, y: 2.5 },
    { id: 'T', x: 4, y: 1.5 }
  ],
  links: [P('S', 'A', 14), P('S', 'B', 12), P('S', 'C', 6), P('A', 'B', 5), P('A', 'D', 8), P('B', 'D', 4), P('B', 'E', 9), P('C', 'E', 7), P('D', 'T', 15), P('E', 'T', 13)]
};

export const ROADS = {
  nodes: [
    { id: 'P', x: 0, y: 1.5 },
    { id: 'A', x: 1, y: 0 },
    { id: 'B', x: 1, y: 3 },
    { id: 'C', x: 2, y: 1.5 },
    { id: 'D', x: 3, y: 0 },
    { id: 'E', x: 3, y: 3 },
    { id: 'Q', x: 4, y: 1.5 }
  ],
  links: [P('P', 'A', 7), P('P', 'B', 4), P('P', 'C', 12), P('A', 'C', 3), P('B', 'C', 4), P('A', 'D', 9), P('C', 'D', 5), P('C', 'E', 4), P('B', 'E', 10), P('D', 'Q', 6), P('E', 'Q', 9), P('C', 'Q', 11)]
};

const SHUT = ['none', 'A→B', 'B→D', 'C→E', 'S→B'];
const CLOSE = ['none', 'B→C', 'C→D', 'C→Q', 'P→B'];
const list = (names) => (names.length ? names.join(', ') : 'none');
const routeText = (path) => path.join('–');

function flowMode(values) {
  const links = PIPES.links.map((l) => {
    const name = linkName(l);
    const value = name === 'A→D' ? values.ad : name === 'E→T' ? values.et : l.value;
    return { ...l, value: values.shut === name ? 0 : value };
  });
  const { value, flows } = maxFlow(links, 'S', 'T');
  const { capacity, cuts } = minCutByEnumeration(links, 'S', 'T');
  // Of several cheapest cuts, show the one nearest the source (the first found).
  const cut = new Set(cuts[0]);
  const cutNames = [...cut].map((i) => linkName(links[i]));
  const full = links.map((l, i) => l.value > 0 && flows[i] === l.value);
  const plotLinks = links.map((l, i) => ({
    from: l.from,
    to: l.to,
    label: l.value === 0 ? 'shut' : `${flows[i]}/${l.value}`,
    state: l.value === 0 ? 'off' : cut.has(i) ? 'cut' : full[i] ? 'full' : null
  }));
  return {
    numbers: { mode: 'flow', maxFlow: value, cutCapacity: capacity, cuts: cuts.length, cut: cutNames, shut: values.shut },
    readouts: [
      { label: 'Maximum flow into T', value: `${value} litres per second` },
      { label: 'Bottleneck cut', value: `${list(cutNames)} = ${capacity}` },
      { label: 'Other cuts as small', value: cuts.length > 1 ? `${cuts.length - 1} more: ${cuts.slice(1).map((c) => c.map((i) => linkName(links[i])).join(', ')).join('; ')}` : 'none' },
      { label: 'Pipes running full', value: list(links.filter((l, i) => full[i]).map(linkName)) }
    ],
    plot: {
      kind: 'network',
      nodes: PIPES.nodes,
      links: plotLinks,
      legend: [
        { state: 'cut', text: 'bottleneck cut' },
        { state: 'full', text: 'running full' },
        { state: 'off', text: 'shut' }
      ],
      summary: `Maximum flow ${value}. Bottleneck cut: ${list(cutNames)}, total ${capacity}. Flows: ${links.map((l, i) => `${linkName(l)} ${flows[i]} of ${l.value}`).join(', ')}.`
    },
    insight:
      cuts.length > 1
        ? `Two or more cuts now have the smallest capacity, ${capacity}: widening a pipe helps only if it lies in all of them.`
        : `Every litre crosses ${list(cutNames)}, and those pipes total ${capacity}, so no flow can beat ${value}. Widen a pipe in that cut and the bottleneck moves.`
  };
}

function routeMode(values) {
  const links = ROADS.links.filter((l) => linkName(l) !== values.close);
  const best = cheapestRoute(links, 'P', 'Q');
  const count = countRoutes(links, 'P', 'Q');
  const routes = allRoutes(links, 'P', 'Q');
  const ties = routes.filter((r) => routeCost(links, r) === best.cost).length;
  const onPath = new Set(best.path.slice(1).map((v, k) => `${best.path[k]}→${v}`));
  const plotLinks = ROADS.links.map((l) => {
    const name = linkName(l);
    return { from: l.from, to: l.to, label: String(l.value), state: name === values.close ? 'off' : onPath.has(name) ? 'path' : null };
  });
  return {
    numbers: { mode: 'route', least: best.cost, path: best.path, routes: count, ties, close: values.close },
    readouts: [
      { label: 'Least time P to Q', value: `${best.cost} minutes` },
      { label: 'Quickest route', value: `${routeText(best.path)}${ties > 1 ? ` (and ${ties - 1} more as quick)` : ''}` },
      { label: 'Routes from P to Q', value: String(count) },
      { label: 'Closed road', value: values.close === 'none' ? 'none' : values.close }
    ],
    plot: {
      kind: 'network',
      nodes: ROADS.nodes,
      links: plotLinks,
      legend: [
        { state: 'path', text: 'quickest route' },
        { state: 'off', text: 'closed' }
      ],
      summary: `Quickest route ${routeText(best.path)}, ${best.cost} minutes; ${count} routes in all${values.close === 'none' ? '' : `, with ${values.close} closed`}.`
    },
    insight:
      values.close === 'none'
        ? 'The direct road P→C (12) loses to P→B→C (8): label each town with its least time instead of trusting the first road.'
        : `With ${values.close} closed there are ${count} routes. The quickest time ${best.cost === 19 ? 'stays 19: another route was just as quick' : `rises to ${best.cost}, because every 19-minute route used the closed road`}.`
  };
}

export const networkFlowLab = {
  id: 'network-flow-lab',
  topicId: 'networks-flows',
  title: 'Pipes and roads: bottlenecks and detours',
  summary: 'Widen or shut pipes and watch the maximum flow and its bottleneck cut move; close a road and watch the quickest route find a detour.',
  controls: [
    {
      id: 'mode',
      label: 'Network',
      type: 'choice',
      options: [
        { id: 'flow', label: 'Pipeline' },
        { id: 'route', label: 'Road map' }
      ],
      default: 'flow'
    },
    { id: 'ad', label: 'Capacity of A→D', type: 'range', min: 0, max: 20, step: 1, default: 8, showWhen: { mode: 'flow' } },
    { id: 'et', label: 'Capacity of E→T', type: 'range', min: 0, max: 24, step: 1, default: 13, showWhen: { mode: 'flow' } },
    {
      id: 'shut',
      label: 'Shut a pipe',
      type: 'choice',
      options: SHUT.map((id) => ({ id, label: id === 'none' ? 'None' : id })),
      default: 'none',
      showWhen: { mode: 'flow' }
    },
    {
      id: 'close',
      label: 'Close a road',
      type: 'choice',
      options: CLOSE.map((id) => ({ id, label: id === 'none' ? 'None' : id })),
      default: 'none',
      showWhen: { mode: 'route' }
    }
  ],
  compute(values) {
    return values.mode === 'route' ? routeMode(values) : flowMode(values);
  },
  tasks: [
    {
      id: 'thirty',
      prompt: 'Widen A→D and E→T until 30 litres per second reach T. Why is widening only one of them not enough?',
      check: (values, n) => n.mode === 'flow' && n.maxFlow >= 30,
      solution: { mode: 'flow', ad: 12, et: 18, shut: 'none' }
    },
    {
      id: 'spare',
      prompt: 'With the pipes as they start, shut one pipe without losing any of the 25 litres per second.',
      check: (values, n) => n.mode === 'flow' && values.shut !== 'none' && values.ad === 8 && values.et === 13 && n.maxFlow === 25,
      solution: { mode: 'flow', ad: 8, et: 13, shut: 'A→B' }
    },
    {
      id: 'detour',
      prompt: 'On the road map, close one road so that the quickest trip from P to Q takes 21 minutes.',
      check: (values, n) => n.mode === 'route' && n.least === 21,
      solution: { mode: 'route', close: 'B→C' }
    }
  ]
};

export const networkFlowSims = [networkFlowLab];
