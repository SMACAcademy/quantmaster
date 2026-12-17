/**
 * Networks and flow puzzles (CAT DILR style): nodes joined by one-way links
 * that carry a capacity, a cost or an amount.
 *
 * Two halves:
 *
 *   the solvers   on links `{ from, to, value }`:
 *                   maxFlow          Edmonds–Karp (shortest augmenting paths)
 *                   minCutByEnumeration  every split of the nodes into a source
 *                                    side and a sink side, the cheapest cut;
 *                                    equal to the maximum flow, found another way
 *                   cheapestRoute    Dijkstra's labels
 *                   allRoutes        every route (no node twice), by search
 *                   countRoutes      routes counted by adding the counts of the
 *                                    nodes a link comes from (a DAG only)
 *                   imbalance        inflow minus outflow at each node
 *   the figure    `{ type: 'network', nodes, links }` (components/networkFigure.js):
 *                   nodes  [{ id, x, y, label?, ext?: { dir: 'in' | 'out', label, side } }]
 *                          on a grid, x from 0 to 4 and y from 0 to 3 (halves allowed);
 *                          `ext` draws an arrow from outside the network into the
 *                          node (or out of it) on one side, labelled at its far end
 *                   links  [{ from, to, label?, state?: 'path' | 'cut' | 'off' | 'full' }]
 *                 networkLayout() places everything in pixels; networkFigureProblems()
 *                 refuses figures that would be ambiguous: crossing links, a link
 *                 passing through a node, labels on top of each other, two links
 *                 between one pair of nodes.
 */

/* ================================ solvers ================================ */

const nodesOf = (links, extra = []) => [...new Set([...extra, ...links.flatMap((l) => [l.from, l.to])])];

/**
 * Maximum flow from s to t by Edmonds–Karp. Returns { value, flows } where
 * flows[i] is the flow on links[i]. Links are one-way; their value is the capacity.
 */
export function maxFlow(links, s, t) {
  const flows = links.map(() => 0);
  let value = 0;
  for (;;) {
    // Breadth-first search in the residual network: forward with spare
    // capacity, or backward along a link that already carries flow.
    const prev = new Map([[s, null]]);
    const queue = [s];
    while (queue.length && !prev.has(t)) {
      const u = queue.shift();
      links.forEach((l, i) => {
        if (l.from === u && !prev.has(l.to) && flows[i] < l.value) {
          prev.set(l.to, { i, dir: 1, from: u });
          queue.push(l.to);
        } else if (l.to === u && !prev.has(l.from) && flows[i] > 0) {
          prev.set(l.from, { i, dir: -1, from: u });
          queue.push(l.from);
        }
      });
    }
    if (!prev.has(t)) break;
    let push = Infinity;
    for (let v = t; v !== s; v = prev.get(v).from) {
      const step = prev.get(v);
      push = Math.min(push, step.dir === 1 ? links[step.i].value - flows[step.i] : flows[step.i]);
    }
    for (let v = t; v !== s; v = prev.get(v).from) {
      const step = prev.get(v);
      flows[step.i] += step.dir * push;
    }
    value += push;
  }
  return { value, flows };
}

/**
 * The minimum cut, by trying every set of nodes that holds s and not t: the
 * capacity of a cut is the total of the links leaving that set. Returns
 * { capacity, cuts }, cuts listing every cheapest cut as the indices of its links.
 */
export function minCutByEnumeration(links, s, t) {
  const middle = nodesOf(links, [s, t]).filter((n) => n !== s && n !== t);
  let capacity = Infinity;
  let cuts = [];
  for (let mask = 0; mask < 1 << middle.length; mask++) {
    const side = new Set([s, ...middle.filter((_, k) => mask & (1 << k))]);
    const crossing = links.map((l, i) => (side.has(l.from) && !side.has(l.to) ? i : -1)).filter((i) => i >= 0);
    const total = crossing.reduce((acc, i) => acc + links[i].value, 0);
    if (total < capacity) {
      capacity = total;
      cuts = [crossing];
    } else if (total === capacity && !cuts.some((c) => c.join() === crossing.join())) {
      cuts.push(crossing);
    }
  }
  return { capacity, cuts };
}

/** Cheapest route from s to t by Dijkstra (non-negative costs). { cost, path } or null. */
export function cheapestRoute(links, s, t) {
  const nodes = nodesOf(links, [s, t]);
  const dist = new Map(nodes.map((n) => [n, Infinity]));
  const prev = new Map();
  const done = new Set();
  dist.set(s, 0);
  while (done.size < nodes.length) {
    let u = null;
    for (const n of nodes) if (!done.has(n) && (u === null || dist.get(n) < dist.get(u))) u = n;
    if (u === null || dist.get(u) === Infinity) break;
    done.add(u);
    for (const l of links) {
      if (l.from !== u) continue;
      const d = dist.get(u) + l.value;
      if (d < dist.get(l.to)) {
        dist.set(l.to, d);
        prev.set(l.to, u);
      }
    }
  }
  if (dist.get(t) === Infinity) return null;
  const path = [t];
  while (path[0] !== s) path.unshift(prev.get(path[0]));
  return { cost: dist.get(t), path };
}

/** Every route from s to t that visits no node twice, as lists of nodes, in search order. */
export function allRoutes(links, s, t) {
  const out = [];
  const walk = (path) => {
    const u = path[path.length - 1];
    if (u === t) {
      out.push(path);
      return;
    }
    for (const l of links) if (l.from === u && !path.includes(l.to)) walk([...path, l.to]);
  };
  walk([s]);
  return out;
}

/** Cost of a route (a list of nodes) along `links`. */
export function routeCost(links, path) {
  let total = 0;
  for (let k = 1; k < path.length; k++) total += links.find((l) => l.from === path[k - 1] && l.to === path[k]).value;
  return total;
}

/** Is the network free of directed cycles? */
export function isAcyclic(links) {
  const nodes = nodesOf(links);
  const state = new Map();
  const visit = (u) => {
    if (state.get(u) === 1) return false;
    if (state.get(u) === 2) return true;
    state.set(u, 1);
    for (const l of links) if (l.from === u && !visit(l.to)) return false;
    state.set(u, 2);
    return true;
  };
  return nodes.every(visit);
}

/**
 * Number of routes from s to t in an acyclic network: the routes into a node
 * are the sum of the routes into each node a link comes from. Null if cyclic.
 */
export function countRoutes(links, s, t) {
  if (!isAcyclic(links)) return null;
  const memo = new Map();
  const into = (v) => {
    if (v === s) return 1;
    if (memo.has(v)) return memo.get(v);
    const n = links.filter((l) => l.to === v).reduce((acc, l) => acc + into(l.from), 0);
    memo.set(v, n);
    return n;
  };
  return into(t);
}

/**
 * Inflow minus outflow at every node, counting `external` amounts
 * ({ node: +in or -out }). Zero everywhere means every junction balances.
 */
export function imbalance(links, external = {}) {
  const out = new Map(nodesOf(links, Object.keys(external)).map((n) => [n, external[n] || 0]));
  for (const l of links) {
    out.set(l.to, out.get(l.to) + l.value);
    out.set(l.from, out.get(l.from) - l.value);
  }
  return Object.fromEntries(out);
}

/** Links in a figure as `{ from, to, value }`, the value read from the label (NaN when not a number). */
export function linksFromFigure(figure) {
  return figure.links.map((l) => ({ from: l.from, to: l.to, value: Number(String(l.label ?? '').replace(/[^\d.-]/g, '') || NaN) }));
}

/** "A→C" style name of a link. */
export const linkName = (l) => `${l.from}→${l.to}`;

/* ================================ figure ================================ */

export const NET = { cellX: 84, cellY: 72, r: 16, stub: 40, font: 13, pillH: 20, pad: 8 };
const STATES = ['path', 'cut', 'off', 'full'];
const SIDES = { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] };

const pillWidth = (text) => Math.max(26, String(text).length * 8 + 12);
const segDist = (p, a, b) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const k = len2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2)) : 0;
  return Math.hypot(p.x - (a.x + k * dx), p.y - (a.y + k * dy));
};
const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
/** Do segments ab and cd cross at a point inside both? */
function segmentsCross(a, b, c, d) {
  const d1 = cross(c, d, a);
  const d2 = cross(c, d, b);
  const d3 = cross(a, b, c);
  const d4 = cross(a, b, d);
  return ((d1 > 1e-9 && d2 < -1e-9) || (d1 < -1e-9 && d2 > 1e-9)) && ((d3 > 1e-9 && d4 < -1e-9) || (d3 < -1e-9 && d4 > 1e-9));
}
/** Does a segment pass through a box (with a 2px margin)? Checked at 60 points along it. */
function segmentHitsBox(s, box) {
  for (let k = 0; k <= 60; k++) {
    const x = s.a.x + ((s.b.x - s.a.x) * k) / 60;
    const y = s.a.y + ((s.b.y - s.a.y) * k) / 60;
    if (Math.abs(x - box.x) * 2 < box.w + 4 && Math.abs(y - box.y) * 2 < box.h + 4) return true;
  }
  return false;
}
const boxesOverlap =(p, q, gap = 2) => Math.abs(p.x - q.x) * 2 < p.w + q.w + gap && Math.abs(p.y - q.y) * 2 < p.h + q.h + gap;

/**
 * Pixel layout of a network figure: nodes (centres), links (trimmed to the
 * circles, with the arrowhead and the label pill at the middle), external
 * arrows, and the frame { minX, minY, width, height } that holds them all.
 */
export function networkLayout(figure) {
  const { cellX, cellY, r, stub, pillH, pad } = NET;
  const at = new Map(figure.nodes.map((n) => [n.id, { x: n.x * cellX, y: n.y * cellY }]));
  const nodes = figure.nodes.map((n) => ({ id: n.id, label: n.label ?? n.id, ...at.get(n.id), mark: n.mark || null }));
  const links = figure.links.map((l) => {
    const a = at.get(l.from);
    const b = at.get(l.to);
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const ux = (b.x - a.x) / len;
    const uy = (b.y - a.y) / len;
    const label = l.label === undefined || l.label === null ? '' : String(l.label);
    return {
      from: l.from,
      to: l.to,
      x1: a.x + ux * r,
      y1: a.y + uy * r,
      x2: b.x - ux * (r + 1),
      y2: b.y - uy * (r + 1),
      ux,
      uy,
      label,
      state: l.state || null,
      pill: label ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, w: pillWidth(label), h: pillH } : null
    };
  });
  const exts = figure.nodes
    .filter((n) => n.ext)
    .map((n) => {
      const c = at.get(n.id);
      const [sx, sy] = SIDES[n.ext.side] || SIDES.left;
      const near = { x: c.x + sx * (r + 1), y: c.y + sy * (r + 1) };
      const far = { x: c.x + sx * (r + stub), y: c.y + sy * (r + stub) };
      const label = String(n.ext.label ?? '');
      const w = pillWidth(label);
      // The label sits beyond the far end of the arrow.
      const pill = { x: far.x + sx * (w / 2 + 3), y: far.y + sy * (pillH / 2 + 3), w, h: pillH };
      const [x1, y1, x2, y2] = n.ext.dir === 'out' ? [near.x, near.y, far.x, far.y] : [far.x, far.y, near.x, near.y];
      return { node: n.id, dir: n.ext.dir, side: n.ext.side, x1, y1, x2, y2, ux: Math.sign(x2 - x1), uy: Math.sign(y2 - y1), label, pill };
    });
  const xs = [];
  const ys = [];
  for (const n of nodes) {
    xs.push(n.x - r, n.x + r);
    ys.push(n.y - r, n.y + r);
  }
  for (const e of exts) {
    xs.push(e.pill.x - e.pill.w / 2, e.pill.x + e.pill.w / 2);
    ys.push(e.pill.y - e.pill.h / 2, e.pill.y + e.pill.h / 2);
  }
  const minX = Math.min(...xs) - pad;
  const minY = Math.min(...ys) - pad;
  return { nodes, links, exts, frame: { minX, minY, width: Math.max(...xs) + pad - minX, height: Math.max(...ys) + pad - minY } };
}

/** Everything wrong with a network figure, as sentences (empty when it can be drawn clearly). */
export function networkFigureProblems(figure) {
  const problems = [];
  const nodes = Array.isArray(figure.nodes) ? figure.nodes : [];
  const links = Array.isArray(figure.links) ? figure.links : [];
  if (nodes.length < 2 || nodes.length > 12) problems.push('a network figure needs 2 to 12 nodes');
  if (!links.length || links.length > 18) problems.push('a network figure needs 1 to 18 links');
  const ids = new Set();
  for (const n of nodes) {
    if (typeof n.id !== 'string' || !n.id) problems.push('every node needs an id');
    if (ids.has(n.id)) problems.push(`node ${n.id} appears twice`);
    ids.add(n.id);
    const label = String(n.label ?? n.id);
    if (label.length > 2) problems.push(`node ${n.id}: a label fits only 2 characters`);
    for (const k of ['x', 'y']) {
      const v = n[k];
      const max = k === 'x' ? 4 : 3;
      if (typeof v !== 'number' || v < 0 || v > max || Math.round(v * 2) !== v * 2) problems.push(`node ${n.id}: ${k} must be 0 to ${max} in steps of 0.5`);
    }
    if (n.ext) {
      if (!['in', 'out'].includes(n.ext.dir)) problems.push(`node ${n.id}: ext.dir must be in or out`);
      if (!SIDES[n.ext.side]) problems.push(`node ${n.id}: ext.side must be left, right, top or bottom`);
      if (!n.ext.label || String(n.ext.label).length > 7) problems.push(`node ${n.id}: ext.label needs 1 to 7 characters`);
    }
  }
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      if (Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y) < 1) problems.push(`nodes ${nodes[i].id} and ${nodes[j].id} are closer than one grid step`);
    }
  }
  const pairs = new Set();
  for (const l of links) {
    if (!ids.has(l.from) || !ids.has(l.to)) problems.push(`link ${l.from}→${l.to} joins a node that does not exist`);
    if (l.from === l.to) problems.push(`link ${l.from}→${l.to} goes nowhere`);
    const key = [l.from, l.to].sort().join('|');
    if (pairs.has(key)) problems.push(`two links join ${l.from} and ${l.to}`);
    pairs.add(key);
    if (l.label !== undefined && String(l.label).length > 7) problems.push(`link ${l.from}→${l.to}: a label fits only 7 characters`);
    if (l.state && !STATES.includes(l.state)) problems.push(`link ${l.from}→${l.to}: state must be one of ${STATES.join(', ')}`);
  }
  if (problems.length) return problems;

  const lay = networkLayout(figure);
  const clear = NET.r + 5;
  const segs = [...lay.links.map((l) => ({ name: `${l.from}→${l.to}`, a: { x: l.x1, y: l.y1 }, b: { x: l.x2, y: l.y2 }, ends: [l.from, l.to] })), ...lay.exts.map((e) => ({ name: `the arrow at ${e.node}`, a: { x: e.x1, y: e.y1 }, b: { x: e.x2, y: e.y2 }, ends: [e.node] }))];
  for (const s of segs) {
    for (const n of lay.nodes) {
      if (!s.ends.includes(n.id) && segDist(n, s.a, s.b) < clear) problems.push(`${s.name} passes too close to node ${n.id}`);
    }
  }
  for (let i = 0; i < segs.length; i++) {
    for (let j = i + 1; j < segs.length; j++) {
      if (segmentsCross(segs[i].a, segs[i].b, segs[j].a, segs[j].b)) problems.push(`${segs[i].name} crosses ${segs[j].name}`);
    }
  }
  const pills = [...lay.links.filter((l) => l.pill).map((l) => ({ name: `the label of ${l.from}→${l.to}`, ...l.pill, own: [l.from, l.to] })), ...lay.exts.map((e) => ({ name: `the label at ${e.node}`, ...e.pill, own: [] }))];
  for (let i = 0; i < pills.length; i++) {
    for (let j = i + 1; j < pills.length; j++) if (boxesOverlap(pills[i], pills[j], 4)) problems.push(`${pills[i].name} overlaps ${pills[j].name}`);
    for (const n of lay.nodes) {
      if (boxesOverlap(pills[i], { x: n.x, y: n.y, w: NET.r * 2, h: NET.r * 2 }, 2)) problems.push(`${pills[i].name} covers node ${n.id}`);
    }
  }
  // A link's label must leave some of the line showing on both sides, so the arrow is seen.
  for (const l of lay.links) {
    if (!l.pill) continue;
    const visible = Math.hypot(l.x2 - l.x1, l.y2 - l.y1);
    const covered = Math.abs(l.ux) * l.pill.w + Math.abs(l.uy) * l.pill.h;
    if (visible - covered < 24) problems.push(`link ${l.from}→${l.to} is too short for its label`);
  }
  // No label may sit on another line.
  for (const p of pills) {
    for (const s of segs) {
      if (p.name === `the label of ${s.name}` || p.name === `the label at ${s.ends[0]}` && s.ends.length === 1) continue;
      if (segmentHitsBox(s, p)) problems.push(`${p.name} sits on ${s.name}`);
    }
  }
  return [...new Set(problems)];
}
