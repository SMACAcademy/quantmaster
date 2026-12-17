/**
 * Networks and flow puzzles: the solvers (utils/reasoning/networks.js), the
 * network figure, the generators and sets, the simulation and every
 * hand-written question.
 *
 * Each hand-written question (tests/fixtures/networksFlows.js) is answered
 * again from its own figure by code written for this test: maximum flow by
 * depth-first augmenting paths, least cost by Bellman–Ford, routes by listing,
 * missing flows by trying every whole-number value at every junction. The
 * keyed option must be the only option with that answer.
 */

import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';

import { getTemplate, generateSet, questionSetsFor } from '../src/generators/index.js';
import { buildInstance } from '../src/generators/engine.js';
import { getSimulation } from '../src/simulations/index.js';
import { initialValues, run, solvedTasks } from '../src/simulations/core.js';
import { questionRepository, levelRepository } from '../src/repositories/contentRepository.js';
import { allRoutes, cheapestRoute, countRoutes, imbalance, maxFlow, minCutByEnumeration, networkFigureProblems, networkLayout } from '../src/utils/reasoning/networks.js';
import { renderNetwork } from '../src/components/networkFigure.js';
import { drawFinalReasoningPlot } from '../src/components/reasoningPlotsFinal.js';
import { createRng } from '../src/generators/core.js';
import { questions as FIXTURE } from './fixtures/networksFlows.js';

const TOPIC = 'networks-flows';

/* ----------------------- the test's own solvers ----------------------- */

const isNum = (label) => /^\d+$/.test(String(label ?? ''));
const edges = (figure) => figure.links.map((l) => ({ from: l.from, to: l.to, value: Number(l.label) }));
const nameOf = (e) => `${e.from}→${e.to}`;
const parse = (name) => {
  const [from, to] = name.split('→');
  return { from, to };
};

/** Maximum flow by repeatedly finding any augmenting path depth-first (Ford–Fulkerson). */
function ffFlow(list, s, t) {
  const cap = new Map();
  const key = (u, v) => `${u}|${v}`;
  const nodes = new Set([s, t]);
  for (const e of list) {
    cap.set(key(e.from, e.to), (cap.get(key(e.from, e.to)) || 0) + e.value);
    if (!cap.has(key(e.to, e.from))) cap.set(key(e.to, e.from), 0);
    nodes.add(e.from);
    nodes.add(e.to);
  }
  let total = 0;
  for (;;) {
    const seen = new Set([s]);
    const dfs = (u, limit) => {
      if (u === t) return limit;
      for (const v of nodes) {
        const c = cap.get(key(u, v)) || 0;
        if (c > 0 && !seen.has(v)) {
          seen.add(v);
          const got = dfs(v, Math.min(limit, c));
          if (got > 0) {
            cap.set(key(u, v), c - got);
            cap.set(key(v, u), (cap.get(key(v, u)) || 0) + got);
            return got;
          }
        }
      }
      return 0;
    };
    const pushed = dfs(s, Infinity);
    if (!pushed) return total;
    total += pushed;
  }
}

/** Least total cost by Bellman–Ford. */
function bellman(list, s, t) {
  const dist = new Map([[s, 0]]);
  for (let round = 0; round < 20; round++) {
    for (const e of list) {
      if (dist.has(e.from) && (!dist.has(e.to) || dist.get(e.from) + e.value < dist.get(e.to))) dist.set(e.to, dist.get(e.from) + e.value);
    }
  }
  return dist.get(t);
}

/** Every route from s to t (no node twice), with its cost. */
function routes(list, s, t) {
  const out = [];
  const go = (path, cost) => {
    const u = path[path.length - 1];
    if (u === t) return out.push({ path, cost });
    for (const e of list) if (e.from === u && !path.includes(e.to)) go([...path, e.to], cost + e.value);
  };
  go([s], 0);
  return out;
}

/**
 * All whole-number fillings of the unknown labels (links and outside arrows)
 * that balance every junction. Each unknown runs 0..200 (from `atLeast`);
 * a junction is checked as soon as all its numbers are known.
 */
function fillings(figure, atLeast = 0) {
  const terms = [];
  for (const l of figure.links) terms.push({ label: l.label, plus: l.to, minus: l.from });
  for (const n of figure.nodes) if (n.ext) terms.push({ label: n.ext.label, plus: n.ext.dir === 'in' ? n.id : null, minus: n.ext.dir === 'out' ? n.id : null });
  const unknowns = [...new Set(terms.filter((x) => !isNum(x.label)).map((x) => x.label))];
  const solutions = [];
  const value = (x, got) => (isNum(x.label) ? Number(x.label) : got[x.label]);
  const balanced = (node, got) => {
    let net = 0;
    for (const x of terms) {
      if (x.plus !== node && x.minus !== node) continue;
      const v = value(x, got);
      if (v === undefined) return true;
      net += x.plus === node ? v : -v;
    }
    return net === 0;
  };
  // Only junctions balance: a node with something flowing in and something flowing out.
  const junctions = figure.nodes.map((n) => n.id).filter((id) => terms.some((x) => x.plus === id) && terms.some((x) => x.minus === id));
  const go = (k, got) => {
    if (!junctions.every((id) => balanced(id, got))) return;
    if (k === unknowns.length) return solutions.push({ ...got });
    for (let v = atLeast; v <= 200; v++) go(k + 1, { ...got, [unknowns[k]]: v });
  };
  go(0, {});
  return solutions;
}

function solve(spec, q) {
  const f = q.figure;
  const base = () => edges(f).filter((e) => !(spec.drop || []).includes(nameOf(e))).map((e) => ({ ...e, value: spec.set?.[nameOf(e)] ?? e.value }));
  switch (spec.kind) {
    case 'unknown': {
      const values = [...new Set(fillings(f, spec.atLeast || 0).map((s) => s[spec.ask]))];
      if (spec.want === 'max') return Math.max(...values);
      expect(values, spec.id).toHaveLength(1);
      return values[0];
    }
    case 'count':
      return routes(base(), spec.s, spec.t).length;
    case 'through':
      return routes(base(), spec.s, spec.t).filter((r) => r.path.includes(spec.via)).length;
    case 'least':
      if (spec.before !== undefined) expect(bellman(edges(f).map((e) => ({ ...e, value: e.value })), spec.s, spec.t), `${spec.id}: before the closure`).toBe(spec.before);
      return bellman(base(), spec.s, spec.t);
    case 'within':
      return routes(base(), spec.s, spec.t).filter((r) => r.cost <= spec.limit).length;
    case 'flow':
      return ffFlow(base(), spec.s, spec.t);
    case 'widenPick': {
      const now = ffFlow(base(), spec.s, spec.t);
      const raise = q.options.filter((o) => ffFlow(base().map((e) => (nameOf(e) === o.text ? { ...e, value: e.value + spec.by } : e)), spec.s, spec.t) > now);
      expect(raise, spec.id).toHaveLength(1);
      return raise[0].text;
    }
    case 'closePick': {
      const now = ffFlow(base(), spec.s, spec.t);
      const spare = q.options.filter((o) => ffFlow(base().filter((e) => nameOf(e) !== o.text), spec.s, spec.t) === now);
      expect(spare, spec.id).toHaveLength(1);
      return spare[0].text;
    }
    case 'addPick': {
      const gains = q.options.map((o) => ({ text: o.text, flow: ffFlow([...base(), { ...parse(o.text), value: spec.value }], spec.s, spec.t) })).sort((a, b) => b.flow - a.flow);
      expect(gains[0].flow, `${spec.id}: a clear winner`).toBeGreaterThan(gains[1].flow);
      for (const o of q.options) expect(base().some((e) => nameOf(e) === o.text), `${spec.id}: ${o.text} is a new pipe`).toBe(false);
      return gains[0].text;
    }
    default:
      throw new Error(`unknown kind ${spec.kind}`);
  }
}

const num = (text) => Number(String(text).replace(/[^\d.-]/g, ''));
function inOrder(text, parts) {
  let from = 0;
  for (const part of parts) {
    const at = text.indexOf(part, from);
    if (at < 0) return part;
    from = at + part.length;
  }
  return null;
}

/* A stand-in for the DOM: enough for svgEl and el to build a tree we can search. */
class FakeNode {
  constructor(tag) {
    this.tagName = tag;
    this.attrs = {};
    this.children = [];
    this.textContent = '';
    this.style = { setProperty: (k, v) => (this.style[k] = v) };
    this.classList = { add: (...names) => (this.attrs.class = [this.attrs.class, ...names].filter(Boolean).join(' ')) };
  }
  setAttribute(k, v) {
    this.attrs[k] = v;
  }
  appendChild(child) {
    this.children.push(child);
    return child;
  }
}
const all = (node, test) => [...(test(node) ? [node] : []), ...node.children.flatMap((ch) => (ch instanceof FakeNode ? all(ch, test) : []))];
const byTag = (node, tag) => all(node, (n) => n.tagName === tag);
const byClass = (node, cls) => all(node, (n) => String(n.attrs.class || '').split(' ').includes(cls));
function useFakeDom() {
  beforeAll(() => {
    vi.stubGlobal('Node', FakeNode);
    vi.stubGlobal('document', { createElementNS: (ns, tag) => new FakeNode(tag), createElement: (tag) => new FakeNode(tag), createTextNode: (text) => ({ text }) });
  });
  afterAll(() => vi.unstubAllGlobals());
}

/* ------------------------------ solvers ------------------------------ */

function randomNetwork(rng, n) {
  const ids = ['S', 'A', 'B', 'C', 'D', 'E', 'T'].slice(0, n - 1).concat('T');
  const list = [];
  for (let i = 0; i < ids.length; i++) {
    for (let j = 0; j < ids.length; j++) {
      if (i === j || ids[j] === 'S' || ids[i] === 'T') continue;
      // Mostly forward links, so routes exist; now and then a backward one (a cycle).
      if ((j > i && rng.chance(0.55)) || (j < i && rng.chance(0.12))) list.push({ from: ids[i], to: ids[j], value: rng.int(1, 12) });
    }
  }
  return list.filter((e, k) => !list.slice(0, k).some((f) => (f.from === e.to && f.to === e.from)));
}

describe('network solvers', () => {
  it('maximum flow (Edmonds–Karp) equals the cheapest cut and the test’s depth-first flow on random networks', () => {
    const rng = createRng(7);
    for (let k = 0; k < 300; k++) {
      const list = randomNetwork(rng, rng.int(4, 7));
      const { value, flows } = maxFlow(list, 'S', 'T');
      expect(value).toBe(ffFlow(list, 'S', 'T'));
      expect(value).toBe(minCutByEnumeration(list, 'S', 'T').capacity);
      // The flow it reports is a real flow: within capacity and balanced at every junction.
      list.forEach((e, i) => {
        expect(flows[i]).toBeGreaterThanOrEqual(0);
        expect(flows[i]).toBeLessThanOrEqual(e.value);
      });
      const bal = imbalance(list.map((e, i) => ({ ...e, value: flows[i] })));
      for (const [v, net] of Object.entries(bal)) if (v !== 'S' && v !== 'T') expect(net).toBe(0);
    }
  });

  it('cheapest route (Dijkstra) agrees with Bellman–Ford and the list of routes', () => {
    const rng = createRng(11);
    for (let k = 0; k < 300; k++) {
      const list = randomNetwork(rng, rng.int(4, 7));
      const best = cheapestRoute(list, 'S', 'T');
      const listed = routes(list, 'S', 'T');
      if (!listed.length) {
        expect(best).toBeNull();
        continue;
      }
      expect(best.cost).toBe(bellman(list, 'S', 'T'));
      expect(best.cost).toBe(Math.min(...listed.map((r) => r.cost)));
    }
  });

  it('counts routes by adding along the arrows, the same as listing them; refuses a network with a cycle', () => {
    const rng = createRng(13);
    let cyclic = 0;
    for (let k = 0; k < 300; k++) {
      const list = randomNetwork(rng, rng.int(4, 7));
      const n = countRoutes(list, 'S', 'T');
      if (n === null) cyclic += 1;
      else expect(n).toBe(routes(list, 'S', 'T').length);
      expect(allRoutes(list, 'S', 'T').length).toBe(routes(list, 'S', 'T').length);
    }
    expect(cyclic).toBeGreaterThan(0);
  });
});

/* ------------------------------ figure ------------------------------ */

describe('network figures', () => {
  useFakeDom();
  const good = {
    type: 'network',
    nodes: [
      { id: 'S', x: 0, y: 1, ext: { dir: 'in', label: '40', side: 'left' } },
      { id: 'A', x: 2, y: 0 },
      { id: 'B', x: 2, y: 2 },
      { id: 'T', x: 4, y: 1, ext: { dir: 'out', label: '?', side: 'right' } }
    ],
    links: [
      { from: 'S', to: 'A', label: '12' },
      { from: 'S', to: 'B', label: 'x', state: 'cut' },
      { from: 'A', to: 'T', label: '7' },
      { from: 'B', to: 'T', label: '9', state: 'path' }
    ],
    ariaSummary: 'test'
  };

  it('draws a clear network: every node, every arrow, every label', () => {
    expect(networkFigureProblems(good)).toEqual([]);
    const svg = renderNetwork(good);
    expect(byTag(svg, 'circle')).toHaveLength(4);
    expect(byTag(svg, 'polygon')).toHaveLength(6);
    const texts = byTag(svg, 'text').map((t) => t.textContent);
    for (const label of ['12', 'x', '7', '9', '40', '?', 'S', 'A', 'B', 'T']) expect(texts).toContain(label);
    expect(byClass(svg, 'net-link--cut')).toHaveLength(1);
    // Everything sits inside the frame.
    const lay = networkLayout(good);
    const { minX, minY, width, height } = lay.frame;
    for (const n of lay.nodes) {
      expect(n.x - 16).toBeGreaterThanOrEqual(minX);
      expect(n.y + 16).toBeLessThanOrEqual(minY + height);
      expect(n.x + 16).toBeLessThanOrEqual(minX + width);
    }
  });

  it('refuses crossing links, links through a node, two links on one pair, long labels and nodes off the grid', () => {
    const bad = (patch) => networkFigureProblems({ ...good, ...patch });
    expect(bad({ links: [...good.links, { from: 'A', to: 'B', label: '3' }, { from: 'S', to: 'T', label: '5' }] }).some((p) => p.includes('crosses'))).toBe(true);
    expect(bad({ links: [...good.links, { from: 'T', to: 'A', label: '2' }] }).some((p) => p.includes('two links'))).toBe(true);
    expect(
      networkFigureProblems({ ...good, nodes: [...good.nodes, { id: 'M', x: 2, y: 1 }], links: [...good.links, { from: 'A', to: 'B', label: '3' }] }).some((p) => p.includes('passes too close'))
    ).toBe(true);
    expect(bad({ links: [{ from: 'S', to: 'A', label: '12345678' }] })[0]).toMatch(/7 characters/);
    expect(bad({ nodes: [...good.nodes.slice(0, 3), { id: 'T', x: 5, y: 1 }] }).some((p) => p.includes('x must be'))).toBe(true);
    expect(bad({ links: [...good.links.slice(0, 3), { from: 'B', to: 'Q', label: '1' }] }).some((p) => p.includes('does not exist'))).toBe(true);
    expect(renderNetwork({ ...good, links: [...good.links, { from: 'T', to: 'A' }] })).toBeNull();
  });

  it('keeps every figure of the topic narrow enough to read on a phone', () => {
    for (const q of questionRepository.getByTopic(TOPIC)) {
      expect(networkFigureProblems(q.figure), q.id).toEqual([]);
      expect(networkLayout(q.figure).frame.width, q.id).toBeLessThanOrEqual(400);
    }
  });
});

/* ------------------------- hand-written questions ------------------------- */

describe('hand-written networks-flows questions', () => {
  for (const spec of FIXTURE) {
    it(`${spec.id}: the printed question is the one solved, and the keyed answer is the only one`, () => {
      const q = questionRepository.getById(spec.id);
      expect(q, spec.id).toBeTruthy();
      expect(inOrder(`${q.context || ''}\n${q.question}`, spec.texts), spec.id).toBeNull();
      expect(networkFigureProblems(q.figure), spec.id).toEqual([]);
      // Every closed link in the question is dashed in the figure, and only those.
      expect(q.figure.links.filter((l) => l.state === 'off').map((l) => `${l.from}→${l.to}`), spec.id).toEqual(spec.kind === 'least' && spec.before !== undefined ? spec.drop : []);
      const answer = solve(spec, q);
      const matching = typeof answer === 'number' ? q.options.filter((o) => num(o.text) === answer) : q.options.filter((o) => o.text === answer);
      expect(matching.map((o) => o.text), spec.id).toHaveLength(1);
      expect(q.correctAnswer, spec.id).toEqual([matching[0].id]);
      expect(new Set(q.options.map((o) => o.text)).size).toBe(q.options.length);
      expect(q.commonMistakes.length, spec.id).toBe(2);
      // The explanation goes through every wrong option.
      for (const o of q.options) expect(q.explanation, `${spec.id}: ${o.text}`).toContain(o.text);
    });
  }

  it('agree with the topic’s own solvers', () => {
    const fig = (id) => questionRepository.getById(id).figure;
    const ls = (id) => edges(fig(id));
    expect(maxFlow(ls('networks-flows-q-008'), 'S', 'T').value).toBe(14);
    expect(minCutByEnumeration(ls('networks-flows-q-015'), 'S', 'T').capacity).toBe(25);
    expect(cheapestRoute(ls('networks-flows-q-011'), 'P', 'Q').cost).toBe(19);
    expect(countRoutes(ls('networks-flows-q-012'), 'P', 'Q')).toBe(11);
    expect(countRoutes(fig('networks-flows-q-021').links.map((l) => ({ ...l, value: 1 })), 'S', 'T')).toBe(21);
  });

  it('print two sets on one figure: four road questions and five pipeline questions', () => {
    const qs = questionRepository.getByTopic(TOPIC);
    const groups = new Map();
    for (const q of qs) {
      const key = JSON.stringify([q.context, q.figure]);
      groups.set(key, [...(groups.get(key) || []), q.id]);
    }
    const sets = [...groups.values()].filter((g) => g.length > 1).map((g) => g.length).sort();
    expect(sets).toEqual([4, 5]);
  });

  it('cover the topic: 7 of each difficulty, every answer letter at least 3 times, and a lesson with checks and the simulation', () => {
    const qs = questionRepository.getByTopic(TOPIC);
    expect(qs.map((q) => q.id).filter((id) => !FIXTURE.some((s) => s.id === id))).toEqual([]);
    for (const d of ['easy', 'medium', 'complex']) expect(qs.filter((q) => q.difficulty === d).length, d).toBe(7);
    for (const letter of ['a', 'b', 'c', 'd']) expect(qs.filter((q) => q.correctAnswer[0] === letter).length, letter).toBeGreaterThanOrEqual(3);
    const lesson = levelRepository.getById(`${TOPIC}-level-0`).lesson.blocks;
    expect(lesson.filter((b) => b.type === 'check').length).toBeGreaterThanOrEqual(3);
    expect(lesson.some((b) => b.type === 'simulation' && b.simulationId === 'network-flow-lab')).toBe(true);
  });
});

/* ------------------------------ generators ------------------------------ */

function each(templateId, seeds, check) {
  const template = getTemplate(templateId);
  let built = 0;
  for (let seed = 1; built < seeds && seed < seeds * 6; seed++) {
    const { question } = buildInstance(template, seed);
    if (!question) continue;
    built += 1;
    expect(networkFigureProblems(question.figure), `${templateId} ${seed}`).toEqual([]);
    check(question, question.parameters);
  }
  expect(built, templateId).toBe(seeds);
}
function onlyKeyed(q, answer) {
  const match = typeof answer === 'number' ? q.options.filter((o) => num(o.text) === answer) : q.options.filter((o) => o.text === answer);
  expect(match.map((o) => o.id)).toEqual(q.correctAnswer);
}

describe('networks-flows generators', () => {
  it('nf-gen-junction: the balance at J, solved from the figure', () => {
    each('nf-gen-junction', 80, (q) => onlyKeyed(q, solve({ kind: 'unknown', ask: 'x' }, q)));
  });

  it('nf-gen-maxflow: depth-first flow from the printed capacities, below both the source and sink totals', () => {
    each('nf-gen-maxflow', 80, (q) => {
      const list = edges(q.figure);
      const f = ffFlow(list, 'S', 'T');
      expect(f).toBeLessThan(list.filter((e) => e.from === 'S').reduce((a, e) => a + e.value, 0));
      expect(f).toBeLessThan(list.filter((e) => e.to === 'T').reduce((a, e) => a + e.value, 0));
      onlyKeyed(q, f);
    });
  });

  it('nf-gen-cheapest: Bellman–Ford from the printed times', () => {
    each('nf-gen-cheapest', 80, (q) => onlyKeyed(q, bellman(edges(q.figure), 'P', 'Q')));
  });

  it('nf-gen-routes: routes listed one by one', () => {
    each('nf-gen-routes', 80, (q) => onlyKeyed(q, routes(q.figure.links.map((l) => ({ ...l, value: 1 })), 'A', 'I').length));
  });

  it('set-nf-roads: every part from one printed road map', () => {
    each('set-nf-roads.least', 40, (q) => onlyKeyed(q, bellman(edges(q.figure), 'P', 'Q')));
    each('set-nf-roads.count', 40, (q) => onlyKeyed(q, routes(edges(q.figure), 'P', 'Q').length));
    each('set-nf-roads.closed', 40, (q, p) => {
      const list = edges(q.figure);
      expect(q.question).toContain(p.close);
      const after = bellman(list.filter((e) => nameOf(e) !== p.close), 'P', 'Q');
      expect(after).toBeGreaterThan(bellman(list, 'P', 'Q'));
      onlyKeyed(q, after);
    });
    each('set-nf-roads.within', 40, (q, p) => {
      expect(q.question).toContain(`at most ${p.limit} minutes`);
      onlyKeyed(q, routes(edges(q.figure), 'P', 'Q').filter((r) => r.cost <= p.limit).length);
    });
  });

  it('set-nf-pipes: every part from one printed pipeline', () => {
    each('set-nf-pipes.max', 30, (q) => onlyKeyed(q, ffFlow(edges(q.figure), 'S', 'T')));
    each('set-nf-pipes.burst', 30, (q, p) => {
      expect(q.question).toContain(`The pipe ${p.burst} bursts`);
      onlyKeyed(q, ffFlow(edges(q.figure).filter((e) => nameOf(e) !== p.burst), 'S', 'T'));
    });
    each('set-nf-pipes.widen', 30, (q, p) => {
      const list = edges(q.figure).map((e) => (nameOf(e) === p.widen ? { ...e, value: e.value + p.k } : e));
      expect(q.question).toContain(`${p.widen} is replaced by a wider one of capacity ${list.find((e) => nameOf(e) === p.widen).value}`);
      onlyKeyed(q, ffFlow(list, 'S', 'T'));
    });
    each('set-nf-pipes.spare', 30, (q) => {
      const list = edges(q.figure);
      const f = ffFlow(list, 'S', 'T');
      const spare = q.options.filter((o) => ffFlow(list.filter((e) => nameOf(e) !== o.text), 'S', 'T') === f);
      expect(spare).toHaveLength(1);
      onlyKeyed(q, spare[0].text);
    });
  });

  it('build whole sets that share one figure, offered to the CAT DILR sets section', () => {
    const offered = questionSetsFor([TOPIC]).map((s) => s.id).sort();
    expect(offered).toEqual(['set-nf-pipes', 'set-nf-roads']);
    for (const id of offered) {
      for (const seed of [1, 2, 3, 40, 999]) {
        const set = generateSet(id, { seed });
        expect(set, `${id} ${seed}`).toBeTruthy();
        expect(set.length).toBe(4);
        expect(new Set(set.map((q) => JSON.stringify([q.context, q.figure]))).size).toBe(1);
        expect(new Set(set.map((q) => q.setId)).size).toBe(1);
      }
    }
  });
});

/* ------------------------------ simulation ------------------------------ */

describe('network-flow-lab simulation', () => {
  useFakeDom();
  const sim = getSimulation('network-flow-lab');
  const result = (values) => run(sim, { ...initialValues(sim), ...values }).result;
  const plotEdges = (plot) => plot.links.map((l) => ({ from: l.from, to: l.to, value: l.label === 'shut' ? 0 : Number(l.label.split('/')[1]) }));

  it('finds the maximum flow the test finds, for every pipe setting', () => {
    for (let ad = 0; ad <= 20; ad += 4) {
      for (let et = 0; et <= 24; et += 4) {
        for (const shut of ['none', 'A→B', 'B→D', 'C→E', 'S→B']) {
          const r = result({ mode: 'flow', ad, et, shut });
          const list = plotEdges(r.plot);
          expect(r.numbers.maxFlow, `${ad} ${et} ${shut}`).toBe(ffFlow(list, 'S', 'T'));
          // The cut it marks really is a cut of that capacity.
          const cut = r.plot.links.filter((l) => l.state === 'cut').map((l) => `${l.from}→${l.to}`);
          expect(ffFlow(list.filter((e) => !cut.includes(nameOf(e))), 'S', 'T')).toBe(0);
          expect(list.filter((e) => cut.includes(nameOf(e))).reduce((a, e) => a + e.value, 0)).toBe(r.numbers.maxFlow);
          // Every link shows flow within its capacity.
          for (const l of r.plot.links) if (l.label !== 'shut') expect(Number(l.label.split('/')[0])).toBeLessThanOrEqual(Number(l.label.split('/')[1]));
        }
      }
    }
  });

  it('finds the quickest route the test finds, with each road closed', () => {
    for (const close of ['none', 'B→C', 'C→D', 'C→Q', 'P→B']) {
      const r = result({ mode: 'route', close });
      const list = r.plot.links.filter((l) => l.state !== 'off').map((l) => ({ from: l.from, to: l.to, value: Number(l.label) }));
      expect(r.numbers.least, close).toBe(bellman(list, 'P', 'Q'));
      expect(r.numbers.routes, close).toBe(routes(list, 'P', 'Q').length);
      const path = r.plot.links.filter((l) => l.state === 'path');
      expect(path.reduce((a, l) => a + Number(l.label), 0)).toBe(r.numbers.least);
    }
  });

  it('draws clear pictures, with the legend', () => {
    for (const values of [{ mode: 'flow' }, { mode: 'flow', ad: 20, et: 24, shut: 'B→D' }, { mode: 'route', close: 'B→C' }]) {
      const r = result(values);
      expect(networkFigureProblems({ nodes: r.plot.nodes, links: r.plot.links })).toEqual([]);
      const node = drawFinalReasoningPlot(r.plot);
      expect(byTag(node, 'circle')).toHaveLength(7);
      expect(byClass(node, 'net-legend__item').length).toBeGreaterThanOrEqual(2);
    }
  });

  it('solves each task only with its own solution', () => {
    const start = initialValues(sim);
    expect(solvedTasks(sim, start, result({}).numbers)).toEqual([]);
    for (const task of sim.tasks) {
      const values = { ...start, ...task.solution };
      expect(solvedTasks(sim, values, result(values).numbers), task.id).toContain(task.id);
    }
    // Widening only one of the two pipes is not enough for 30.
    expect(result({ mode: 'flow', ad: 20, et: 13 }).numbers.maxFlow).toBeLessThan(30);
    expect(result({ mode: 'flow', ad: 8, et: 24 }).numbers.maxFlow).toBeLessThan(30);
  });
});
