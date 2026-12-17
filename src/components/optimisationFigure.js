/**
 * Maxima and minima figures (maxima-minima topic; shapes and checks in
 * utils/optimisation/optimisationFigures.js):
 *
 *   feasible  the feasible region of a two-variable linear programme in the
 *             first quadrant, shaded and hatched, its boundary lines tagged
 *             ①, ②, … with the inequalities listed underneath, and every
 *             corner point dotted and labelled with its coordinates. An
 *             objective line Z = p·x + q·y = value can be drawn dashed, one
 *             corner ringed, and whole-number points dotted.
 *   parabola  y = a·x² + b·x + c on a grid, with an allowed range of x drawn
 *             bold between its two end points and the vertex marked.
 *
 * `feasibleNodes` is shared with the simulation picture (optimisationPlots.js).
 * Black on white so they print; the region is a light tint with a hatch over it.
 */

import { svgEl } from '../utils/dom.js';
import { cornerPoints, constraintText, intersect, pointText, quad, satisfies } from '../utils/optimisation/lp.js';

let counter = 0;
const tidy = (x) => Number(x.toFixed(10));
const TAGS = ['①', '②', '③', '④', '⑤'];

function stepsOf(min, max, step) {
  const out = [];
  for (let k = 0; min + k * step <= max + 1e-9; k++) out.push(tidy(min + k * step));
  return out;
}

const minus = (v) => (v < 0 ? `−${Math.abs(v)}` : `${v}`);

function hatchDefs(id) {
  return svgEl('defs', {}, [
    svgEl('pattern', { id, width: 7, height: 7, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, [
      svgEl('line', { x1: 0, y1: 0, x2: 0, y2: 7, class: 'lp-hatch-line' })
    ])
  ]);
}

/** The part of the line a·x + b·y = c inside [x0, x1] × [y0, y1], as two points, or null. */
export function clipToBox({ a, b, c }, [x0, x1], [y0, y1]) {
  const pts = [];
  const add = (x, y) => {
    if (x < x0 - 1e-9 || x > x1 + 1e-9 || y < y0 - 1e-9 || y > y1 + 1e-9) return;
    if (!pts.some((p) => Math.abs(p[0] - x) < 1e-9 && Math.abs(p[1] - y) < 1e-9)) pts.push([x, y]);
  };
  if (b !== 0) {
    add(x0, (c - a * x0) / b);
    add(x1, (c - a * x1) / b);
  }
  if (a !== 0) {
    add((c - b * y0) / a, y0);
    add((c - b * y1) / a, y1);
  }
  if (pts.length < 2) return null;
  // The two points farthest apart (a line through a box corner can give three).
  let best = [pts[0], pts[1]];
  let far = -1;
  for (const p of pts) for (const q of pts) {
    const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
    if (d > far) [far, best] = [d, [p, q]];
  }
  return far > 1e-12 ? best : null;
}

/**
 * Everything drawn inside the plot of a feasible-region picture, in a frame
 * whose plot area is [left, right] × [top, bottom]. Returns the nodes and the
 * screen positions used, so a caller can add more.
 */
export function feasibleNodes(spec, { left, right, top, bottom }) {
  const { x, y, constraints } = spec;
  const sx = (v) => left + (v / x.max) * (right - left);
  const sy = (v) => bottom - (v / y.max) * (bottom - top);
  const nodes = [];
  // Grid and axes.
  for (const v of stepsOf(0, x.max, x.step)) {
    nodes.push(svgEl('line', { x1: sx(v), x2: sx(v), y1: top, y2: bottom, class: 'lp-grid' }));
    nodes.push(svgEl('text', { x: sx(v), y: bottom + 16, 'text-anchor': 'middle', class: 'lp-tick', text: String(v) }));
  }
  for (const v of stepsOf(0, y.max, y.step)) {
    nodes.push(svgEl('line', { x1: left, x2: right, y1: sy(v), y2: sy(v), class: 'lp-grid' }));
    if (v !== 0) nodes.push(svgEl('text', { x: left - 6, y: sy(v), 'text-anchor': 'end', 'dominant-baseline': 'middle', class: 'lp-tick', text: String(v) }));
  }
  // The region, cut to the picture's frame when it runs off to infinity.
  const box = [
    { a: 1, b: 0, op: '<=', c: x.max },
    { a: 0, b: 1, op: '<=', c: y.max }
  ];
  const region = cornerPoints([...constraints, ...box]);
  const id = `lp-hatch-${(counter += 1)}`;
  nodes.unshift(hatchDefs(id));
  if (region.length >= 3) {
    const d = `M ${region.map(([px, py]) => `${sx(px).toFixed(1)} ${sy(py).toFixed(1)}`).join(' L ')} Z`;
    nodes.push(svgEl('path', { d, class: 'lp-region' }), svgEl('path', { d, class: 'lp-region-hatch', fill: `url(#${id})` }));
  }
  nodes.push(svgEl('path', { d: `M ${left} ${top} V ${bottom} H ${right}`, class: 'lp-axis' }));
  // Whole-number points, if asked for.
  for (const [px, py] of spec.points || []) nodes.push(svgEl('circle', { cx: sx(px), cy: sy(py), r: 2.4, class: 'lp-lattice' }));
  // Boundary lines, each tagged with its number beside the part of the line
  // that is not an edge of the region, on the side away from the region.
  const corners = cornerPoints(constraints);
  const gx = region.reduce((s, p) => s + p[0], 0) / Math.max(region.length, 1);
  const gy = region.reduce((s, p) => s + p[1], 0) / Math.max(region.length, 1);
  const tagPts = [];
  const dotPts = corners.map(([px, py]) => [sx(px), sy(py)]);
  // Where any two boundary lines cross inside the frame: a tag there would sit on another line.
  const crossPts = [];
  for (let i = 0; i < constraints.length; i++) {
    for (let j = i + 1; j < constraints.length; j++) {
      const pt = intersect(constraints[i], constraints[j]);
      if (pt && pt[0] >= 0 && pt[0] <= x.max && pt[1] >= 0 && pt[1] <= y.max) crossPts.push([sx(pt[0]), sy(pt[1])]);
    }
  }
  constraints.forEach((con, i) => {
    const seg = clipToBox(con, [0, x.max], [0, y.max]);
    if (!seg) return;
    const [p, q] = seg.map(([px, py]) => [sx(px), sy(py)]);
    nodes.push(svgEl('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], class: 'lp-line' }));
    const others = constraints.filter((_, j) => j !== i);
    const at = (t) => [seg[0][0] + (seg[1][0] - seg[0][0]) * t, seg[0][1] + (seg[1][1] - seg[0][1]) * t];
    const outside = (t) => !others.every((o) => satisfies(o, at(t)));
    // The longest run of the segment outside the region (or the whole segment if there is none).
    let best = [0.15, 0.85];
    let run = null;
    let longest = 0;
    for (let k = 0; k <= 40; k++) {
      const t = k / 40;
      if (outside(t)) {
        run = run ? [run[0], t] : [t, t];
        if (run[1] - run[0] > longest) [longest, best] = [run[1] - run[0], run];
      } else run = null;
    }
    const spots = [0.5, 0.3, 0.7, 0.15, 0.85].map((f) => {
      const [mx, my] = at(best[0] + (best[1] - best[0]) * f);
      let [nx, ny] = [-(q[1] - p[1]), q[0] - p[0]];
      const len = Math.hypot(nx, ny) || 1;
      [nx, ny] = [nx / len, ny / len];
      // Away from the region's centre.
      if (nx * (sx(mx) - sx(gx)) + ny * (sy(my) - sy(gy)) < 0) [nx, ny] = [-nx, -ny];
      return [Math.min(Math.max(sx(mx) + nx * 12, left + 10), right - 10), Math.min(Math.max(sy(my) + ny * 12, top + 10), bottom - 10)];
    });
    const clear = (pt) => [...tagPts, ...dotPts, ...crossPts].every((o) => Math.hypot(o[0] - pt[0], o[1] - pt[1]) > 20);
    const [tx, ty] = spots.find(clear) || spots[0];
    tagPts.push([tx, ty]);
    nodes.push(
      svgEl('circle', { cx: tx.toFixed(1), cy: ty.toFixed(1), r: 8.5, class: 'lp-tag' }),
      svgEl('text', { x: tx.toFixed(1), y: ty.toFixed(1), 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'lp-tag-text', text: String(i + 1) })
    );
  });
  // The objective line, dashed.
  if (spec.objective) {
    const { p, q, value, label } = spec.objective;
    const seg = clipToBox({ a: p, b: q, c: value }, [0, x.max], [0, y.max]);
    if (seg) {
      const [s, e] = seg.map(([px, py]) => [sx(px), sy(py)]);
      nodes.push(svgEl('line', { x1: s[0], y1: s[1], x2: e[0], y2: e[1], class: 'lp-objective' }));
      // The label goes in the top corner away from where the line leaves the frame, with a dash to match.
      const hi = s[1] < e[1] ? s : e;
      const text = label || `${p}x + ${q}y = ${value}`;
      const w = 6.8 * text.length;
      const onLeft = hi[0] > (left + right) / 2;
      const x0 = onLeft ? left + 8 : right - 6 - w - 26;
      nodes.push(
        svgEl('line', { x1: x0, y1: top + 10, x2: x0 + 20, y2: top + 10, class: 'lp-objective-key' }),
        svgEl('text', { x: x0 + 26, y: top + 14, 'text-anchor': 'start', class: 'lp-objective-label', text })
      );
    }
  }
  // Corner points with their coordinates, pushed away from the middle of the
  // region, or to the first nearby spot that overlaps no other label, dot or tag.
  const shown = corners.filter(([px, py]) => px <= x.max + 1e-9 && py <= y.max + 1e-9);
  const cx = region.reduce((s, p) => s + sx(p[0]), 0) / Math.max(region.length, 1);
  const cy = region.reduce((s, p) => s + sy(p[1]), 0) / Math.max(region.length, 1);
  const OFFSETS = { ur: [7, -8, 'start'], ul: [-7, -8, 'end'], dr: [7, 16, 'start'], dl: [-7, 16, 'end'], r: [9, 4, 'start'], l: [-9, 4, 'end'], u: [0, -10, 'middle'], d: [0, 18, 'middle'] };
  const boxes = [];
  const boxOf = (lx, ly, anchor, text) => {
    const w = 6.6 * text.length;
    const x0 = anchor === 'start' ? lx : anchor === 'end' ? lx - w : lx - w / 2;
    return [x0, ly - 11, x0 + w, ly + 2];
  };
  const hits = (b, [ox, oy], r) => ox + r > b[0] && ox - r < b[2] && oy + r > b[1] && oy - r < b[3];
  for (const pt of shown) {
    const [px, py] = [sx(pt[0]), sy(pt[1])];
    nodes.push(svgEl('circle', { cx: px, cy: py, r: 4.2, class: 'lp-corner' }));
    if (spec.highlight && Math.abs(spec.highlight[0] - pt[0]) < 1e-9 && Math.abs(spec.highlight[1] - pt[1]) < 1e-9) {
      nodes.push(svgEl('circle', { cx: px, cy: py, r: 9, class: 'lp-best' }));
    }
    if (pt[0] === 0 && pt[1] === 0) continue;
    const text = pointText(pt);
    const onRight = px >= cx;
    const up = py <= cy;
    const first = pt[1] === 0 ? (onRight ? 'ur' : 'ul') : pt[0] === 0 ? (up ? 'ur' : 'dr') : `${up ? 'u' : 'd'}${onRight ? 'r' : 'l'}`;
    const order = [first, ...Object.keys(OFFSETS).filter((k) => k !== first)];
    const fits = (b) =>
      b[0] >= (pt[0] === 0 ? left + 2 : 2) &&
      b[2] <= right + 14 &&
      b[1] >= 0 &&
      b[3] <= (pt[1] === 0 ? bottom - 2 : bottom + 4) &&
      boxes.every((o) => b[2] < o[0] || b[0] > o[2] || b[3] < o[1] || b[1] > o[3]) &&
      dotPts.every((d) => (d[0] === px && d[1] === py) || !hits(b, d, 5)) &&
      tagPts.every((t) => !hits(b, t, 9));
    let chosen = null;
    for (const k of order) {
      const [dx, dy, anchor] = OFFSETS[k];
      const b = boxOf(px + dx, py + dy, anchor, text);
      if (fits(b)) {
        chosen = [px + dx, py + dy, anchor, b];
        break;
      }
    }
    if (!chosen) {
      const [dx, dy, anchor] = OFFSETS[first];
      chosen = [px + dx, py + dy, anchor, boxOf(px + dx, py + dy, anchor, text)];
    }
    boxes.push(chosen[3]);
    nodes.push(svgEl('text', { x: chosen[0].toFixed(1), y: chosen[1].toFixed(1), 'text-anchor': chosen[2], class: 'lp-corner-label', text }));
  }
  return { nodes, sx, sy };
}

/** The list of inequalities under the picture, two to a row. */
function legendNodes(constraints, top, width) {
  const col = (width - 20) / 2;
  return constraints.flatMap((con, i) => {
    const lx = 14 + (i % 2) * col;
    const ly = top + Math.floor(i / 2) * 22;
    return [
      svgEl('circle', { cx: lx + 8, cy: ly, r: 8.5, class: 'lp-tag' }),
      svgEl('text', { x: lx + 8, y: ly, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'lp-tag-text', text: String(i + 1) }),
      svgEl('text', { x: lx + 22, y: ly, 'dominant-baseline': 'central', class: 'lp-legend', text: con.label || constraintText(con) })
    ];
  });
}

export function feasibleLayout(spec, W = 340) {
  const left = 38;
  const right = W - 16;
  // A y-axis title sits above the plot, clear of the region and the objective line.
  const top = spec.y.label ? 30 : 12;
  const bottom = top + 262;
  const legendTop = bottom + (spec.x.label ? 50 : 34);
  const H = legendTop + Math.ceil(spec.constraints.length / 2) * 22 - 4;
  return { W, H, left, right, top, bottom, legendTop };
}

export function renderFeasible(figure) {
  const L = feasibleLayout(figure);
  const { nodes } = feasibleNodes(figure, L);
  if (figure.x.label) nodes.push(svgEl('text', { x: L.right, y: L.bottom + 34, 'text-anchor': 'end', class: 'lp-title', text: `${figure.x.label} →` }));
  if (figure.y.label) nodes.push(svgEl('text', { x: 6, y: 14, 'text-anchor': 'start', class: 'lp-title', text: `↑ ${figure.y.label}` }));
  nodes.push(...legendNodes(figure.constraints, L.legendTop, L.W));
  return svgEl('svg', { viewBox: `0 0 ${L.W} ${L.H}`, class: 'chart-svg lp-svg', 'aria-hidden': 'true' }, nodes);
}

/* --------------------------------- parabola --------------------------------- */

export function renderParabola(figure) {
  const W = 340;
  const left = 36;
  const right = W - 14;
  const top = 12;
  const bottom = 262;
  const { x, y } = figure;
  const sx = (v) => left + ((v - x.min) / (x.max - x.min)) * (right - left);
  const sy = (v) => bottom - ((v - y.min) / (y.max - y.min)) * (bottom - top);
  const f = (v) => quad(figure, v);
  const nodes = [];
  for (const v of stepsOf(x.min, x.max, x.step)) {
    nodes.push(svgEl('line', { x1: sx(v), x2: sx(v), y1: top, y2: bottom, class: 'lp-grid' }));
    nodes.push(svgEl('text', { x: sx(v), y: bottom + 16, 'text-anchor': 'middle', class: 'lp-tick', text: minus(v) }));
  }
  for (const v of stepsOf(y.min, y.max, y.step)) {
    nodes.push(svgEl('line', { x1: left, x2: right, y1: sy(v), y2: sy(v), class: 'lp-grid' }));
    nodes.push(svgEl('text', { x: left - 6, y: sy(v), 'text-anchor': 'end', 'dominant-baseline': 'middle', class: 'lp-tick', text: minus(v) }));
  }
  const ax = Math.min(Math.max(0, x.min), x.max);
  const ay = Math.min(Math.max(0, y.min), y.max);
  nodes.push(
    svgEl('line', { x1: left, x2: right, y1: sy(ay), y2: sy(ay), class: 'lp-axis' }),
    svgEl('line', { x1: sx(ax), x2: sx(ax), y1: top, y2: bottom, class: 'lp-axis' })
  );
  // The curve, broken where it leaves the frame.
  const path = (from, to, cls) => {
    const parts = [];
    let run = [];
    const n = Math.max(24, Math.ceil((to - from) * 30));
    for (let i = 0; i <= n; i++) {
      const v = from + ((to - from) * i) / n;
      const w = f(v);
      if (w < y.min - 1e-9 || w > y.max + 1e-9) {
        if (run.length > 1) parts.push(run);
        run = [];
      } else run.push(`${sx(v).toFixed(1)} ${sy(w).toFixed(1)}`);
    }
    if (run.length > 1) parts.push(run);
    return parts.map((r) => svgEl('path', { d: `M ${r.join(' L ')}`, class: cls }));
  };
  nodes.push(...path(x.min, x.max, figure.range ? 'lp-curve lp-curve--faint' : 'lp-curve'));
  if (figure.range) {
    const [lo, hi] = figure.range;
    nodes.push(...path(lo, hi, 'lp-curve'));
    for (const v of [lo, hi]) {
      nodes.push(svgEl('line', { x1: sx(v), x2: sx(v), y1: top, y2: bottom, class: 'lp-range-edge' }));
      nodes.push(svgEl('circle', { cx: sx(v), cy: sy(f(v)), r: 4.2, class: 'lp-corner' }));
    }
  }
  if (figure.vertex !== false) {
    const vx = -figure.b / (2 * figure.a);
    const vy = f(vx);
    if (vx >= x.min && vx <= x.max && vy >= y.min && vy <= y.max) {
      const up = figure.a < 0;
      nodes.push(
        svgEl('circle', { cx: sx(vx), cy: sy(vy), r: 4.6, class: 'lp-vertex' }),
        svgEl('text', { x: sx(vx), y: sy(vy) + (up ? -12 : 20), 'text-anchor': 'middle', class: 'lp-corner-label', text: `vertex ${pointText([vx, vy])}` })
      );
    }
  }
  for (const m of figure.marks || []) {
    const my = f(m.x);
    nodes.push(
      svgEl('circle', { cx: sx(m.x), cy: sy(my), r: 4.2, class: 'lp-corner' }),
      svgEl('text', { x: sx(m.x) + (m.side === 'left' ? -8 : 8), y: sy(my) - 8, 'text-anchor': m.side === 'left' ? 'end' : 'start', class: 'lp-corner-label', text: m.label })
    );
  }
  // The equation where the curve leaves room: top middle for a cup, bottom middle for a cap.
  if (figure.label) nodes.push(svgEl('text', { x: (left + right) / 2, y: figure.a > 0 ? top + 14 : bottom - 8, 'text-anchor': 'middle', class: 'lp-objective-label', text: figure.label }));
  return svgEl('svg', { viewBox: `0 0 ${W} ${bottom + 26}`, class: 'chart-svg lp-svg', 'aria-hidden': 'true' }, nodes);
}

