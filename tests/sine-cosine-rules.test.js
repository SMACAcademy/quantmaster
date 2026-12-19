/**
 * Sine and cosine rules: the utilities (utils/triangleRules.js), the labelled
 * triangle figure, the generators, the simulation and every hand-written
 * question; and the locus and area questions added to coordinate geometry.
 *
 * Each hand-written answer is found again here without the rules being taught:
 * the triangle is put on axes and its sides, angles and areas are measured
 * (distances, atan2, shoelace), unknowns are found by scanning or bisection,
 * and the number of triangles in the ambiguous case is counted by looking for
 * points on the base line at the right distance. The keyed option must be the
 * only option that matches.
 */

import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';

import { getTemplate } from '../src/generators/index.js';
import { buildInstance } from '../src/generators/engine.js';
import { getSimulation } from '../src/simulations/index.js';
import { initialValues, run } from '../src/simulations/core.js';
import { questionRepository, levelRepository } from '../src/repositories/contentRepository.js';
import { surdValue } from '../src/utils/trigExtras.js';
import {
  heron,
  isTriangle,
  labelValue,
  measure,
  placeByASA,
  placeBySAS,
  placeBySides,
  simplifyRoot,
  ssaCase,
  surdText,
  triangleFigureProblems
} from '../src/utils/triangleRules.js';
import { renderTriangle } from '../src/components/triangleFigure.js';
import { drawFinalReasoningPlot } from '../src/components/reasoningPlotsFinal.js';

const TOPIC = 'sine-cosine-rules';
const CG = 'coordinate-geometry';

/* ----------------------- the test's own geometry ----------------------- */

const RAD = Math.PI / 180;
const d2 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const area3 = (p, q, r) => Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) / 2;
const angle3 = (p, q, r) => {
  const u = [q[0] - p[0], q[1] - p[1]];
  const v = [r[0] - p[0], r[1] - p[1]];
  return Math.acos((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v))) / RAD;
};
/** A at the origin, AB along the x-axis with length c, AC at angle A with length b. */
const sas = (b, c, A) => [[0, 0], [c, 0], [b * Math.cos(A * RAD), b * Math.sin(A * RAD)]];
/** Rays from A(0, 0) at angle A and from B(c, 0) at angle B, met by stepping along the first ray. */
function asa(A, B, c) {
  const dir = [Math.cos(A * RAD), Math.sin(A * RAD)];
  // Bisection on t: the angle at B of the point t along A's ray, rising from 0 to 180 − A.
  let lo = 0;
  let hi = 1e4;
  for (let k = 0; k < 200; k++) {
    const t = (lo + hi) / 2;
    if (angle3([c, 0], [0, 0], [t * dir[0], t * dir[1]]) < B) lo = t;
    else hi = t;
  }
  const t = (lo + hi) / 2;
  return [[0, 0], [c, 0], [t * dir[0], t * dir[1]]];
}
/** Points B on the ray from A(0, 0) along +x with |CB| = a, where C = b(cos A, sin A): found by scanning, each as [x, touches]. */
function baseHits(A, b, a) {
  const C = [b * Math.cos(A * RAD), b * Math.sin(A * RAD)];
  const f = (x) => d2(C, [x, 0]) - a;
  const hits = [];
  const N = 20000;
  const top = 4 * (a + b);
  let prev = f(1e-9);
  for (let i = 1; i <= N; i++) {
    const x = (top * i) / N;
    const cur = f(x);
    if (prev === 0 || prev * cur < 0) {
      let lo = (top * (i - 1)) / N;
      let hi = x;
      for (let k = 0; k < 100; k++) {
        const m = (lo + hi) / 2;
        if (f(lo) * f(m) <= 0) hi = m;
        else lo = m;
      }
      hits.push((lo + hi) / 2);
    }
    prev = cur;
  }
  // A tangent touch: the foot of the height at exactly distance a.
  if (!hits.length && C[0] > 0 && Math.abs(C[1] - a) < 1e-9) hits.push(C[0]);
  return hits.filter((x) => x > 1e-7);
}
const countText = (A, b, a) => {
  const hits = baseHits(A, b, a);
  if (hits.length === 0) return 'No triangle';
  if (hits.length === 2) return 'Exactly two triangles';
  const C = [b * Math.cos(A * RAD), b * Math.sin(A * RAD)];
  return Math.abs(hits[0] - C[0]) < 1e-7 ? 'Exactly one, right-angled at B' : 'Exactly one triangle';
};
const value = (text) => surdValue(String(text).replace(/\s*(cm²|cm|km|m²|m|°)$/u, ''));

/** The answer to a hand-written question: a number, or the exact option text. */
const SOLVE = {
  1: () => {
    const P = asa(30, 45, 1);
    return (d2(P[2], P[0]) * 8) / d2(P[1], P[2]);
  },
  2: () => {
    const P = sas(5, 8, 60);
    return d2(P[1], P[2]);
  },
  3: () => {
    // The circumradius does not depend on the other angles: try two shapes.
    const radius = (B) => {
      const P = asa(30, B, 1);
      const s = 10 / d2(P[1], P[2]);
      return measure(P.map(([x, y]) => [x * s, y * s])).R;
    };
    expect(radius(45)).toBeCloseTo(radius(100), 9);
    return radius(45);
  },
  4: () => area3(...sas(8, 10, 150)),
  5: () => {
    const P = placeBySides(7, 3, 5);
    return Math.max(angle3(P[0], P[1], P[2]), angle3(P[1], P[2], P[0]), angle3(P[2], P[0], P[1]));
  },
  6: () => countText(30, 10, 6),
  7: () => 21 * (3 / 7),
  8: () => {
    const P = sas(5, 16, 120);
    return d2(P[1], P[2]);
  },
  9: () => {
    const fits = [];
    for (let B = 1; B < 150; B++) {
      const P = asa(30, B, 1);
      const ratio = d2(P[2], P[0]) / d2(P[1], P[2]);
      if (Math.abs(ratio - Math.SQRT2) < 1e-7) fits.push(B);
    }
    return fits.length === 0 ? 'No such triangle' : fits.length === 2 ? `${fits[0]}° or ${fits[1]}°` : `${fits[0]}° only`;
  },
  10: () => {
    const P = placeBySides(13, 7, 8);
    expect(area3(...P)).toBeCloseTo(Math.sqrt(14 * 7 * 6 * 1), 9);
    return area3(...P);
  },
  11: () => measure(placeBySides(7, 5, 8)).R,
  12: () => {
    // B at the origin, BA = 5 along x, BC along the ray with cos B = 3/4; C is 4 from A and must give cos C = 9/16.
    const dir = [3 / 4, Math.sqrt(1 - 9 / 16)];
    const A = [5, 0];
    const found = [];
    for (let t = 0.01; t < 20; t += 0.01) {
      const C = [t * dir[0], t * dir[1]];
      const next = [(t + 0.01) * dir[0], (t + 0.01) * dir[1]];
      if ((d2(C, A) - 4) * (d2(next, A) - 4) <= 0) {
        let lo = t;
        let hi = t + 0.01;
        for (let k = 0; k < 80; k++) {
          const m = (lo + hi) / 2;
          const M = [m * dir[0], m * dir[1]];
          if ((d2([lo * dir[0], lo * dir[1]], A) - 4) * (d2(M, A) - 4) <= 0) hi = m;
          else lo = m;
        }
        const len = (lo + hi) / 2;
        const Cpt = [len * dir[0], len * dir[1]];
        if (Math.abs(Math.cos(angle3(Cpt, [0, 0], A) * RAD) - 9 / 16) < 1e-6) found.push(len);
      }
    }
    expect(found).toHaveLength(1);
    return found[0];
  },
  13: () => {
    // a² = b² + c² + bc with b = 3, c = 5 gives a = 7; with b = 7, c = 8 gives 13. Measure the angle opposite a.
    const one = placeBySides(7, 3, 5);
    const two = placeBySides(13, 7, 8);
    const A1 = angle3(one[0], one[1], one[2]);
    expect(angle3(two[0], two[1], two[2])).toBeCloseTo(A1, 9);
    return A1;
  },
  14: () => {
    const P = asa(45, 105, 20);
    return d2(P[1], P[2]);
  },
  15: () => {
    let n = 0;
    for (let a = 1; a <= 40; a++) if (countText(30, 12, a) === 'Exactly two triangles') n += 1;
    return n;
  },
  16: () => {
    const [A, B, C] = sas(8, 5, 60);
    return (2 * area3(A, B, C)) / d2(B, C);
  },
  17: () => measure(placeBySides(14, 6, 10)).R,
  18: () => {
    const [, , C0] = sas(5, 3, 120);
    const AC = d2([3, 0], C0);
    // D at the origin, DC = 3 along x, DA at 60° with length x: scan for |AC|.
    const roots = [];
    const f = (x) => d2([3, 0], [x * Math.cos(60 * RAD), x * Math.sin(60 * RAD)]) - AC;
    for (let x = 0.001; x < 50; x += 0.001) if (f(x) * f(x + 0.001) <= 0) roots.push(x);
    expect(roots).toHaveLength(1);
    return Math.round(roots[0] * 100) / 100;
  },
  19: () => {
    const fits = [];
    for (let t = 91; t < 180; t++) if (Math.abs(area3(...sas(6, 10, t)) - 15 * Math.sqrt(3)) < 1e-9) fits.push(t);
    expect(fits).toEqual([120]);
    const P = sas(6, 10, fits[0]);
    return d2(P[1], P[2]);
  },
  20: () => {
    const hits = baseHits(30, 8, 5);
    expect(hits).toHaveLength(2);
    return Math.abs(hits[1] - hits[0]);
  },
  21: () => {
    const [p, q, r] = [5, 7, 8].map((x) => (x * 40) / 20);
    const P = placeBySides(q, p, r);
    expect(area3(...P)).toBeCloseTo(Math.sqrt(20 * 10 * 6 * 4), 9);
    return area3(...P);
  }
};

/* ------------------------------ utilities ------------------------------ */

describe('triangle utilities', () => {
  it('place triangles three ways that agree with the test’s own constructions', () => {
    for (const [A, B, c] of [[30, 45, 8], [120, 30, 5], [90, 30, 7], [45, 105, 20], [60, 90, 3]]) {
      const mine = placeByASA(A, B, c);
      const theirs = asa(A, B, c);
      for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) expect(mine[i][k]).toBeCloseTo(theirs[i][k], 6);
    }
    const m = measure(placeBySides(7, 5, 8));
    expect(m.sides.map((s) => Number(s.toFixed(9)))).toEqual([7, 5, 8]);
    expect(m.angles[0]).toBeCloseTo(60, 9);
    expect(m.area).toBeCloseTo(heron(7, 5, 8), 9);
    expect(m.R).toBeCloseTo(7 / Math.sqrt(3), 9);
    const s = measure(placeBySAS(5, 8, 60));
    expect(s.sides[0]).toBeCloseTo(7, 9);
    expect(isTriangle(1, 2, 3)).toBe(false);
    expect(isTriangle(3, 4, 5)).toBe(true);
  });

  it('write exact surds in lowest terms and read them back', () => {
    expect(surdText(8, 1, 2)).toBe('8√2');
    expect(surdText(7, 3, 3)).toBe('7√3/3');
    expect(surdText(1, 1, 76)).toBe('2√19');
    expect(surdText(30, 4, 3)).toBe('15√3/2');
    expect(surdText(14, 4, 4)).toBe('7');
    expect(simplifyRoot(48)).toEqual([4, 3]);
    for (const [p, q, r] of [[8, 1, 2], [7, 3, 3], [20, 7, 3], [5, 2, 6]]) expect(surdValue(surdText(p, q, r))).toBeCloseTo((p / q) * Math.sqrt(r), 12);
    expect(labelValue('8√2 cm')).toBeCloseTo(8 * Math.SQRT2, 12);
    expect(labelValue('60°')).toBe(60);
    expect(labelValue('?')).toBeNull();
    expect(labelValue('a = 7')).toBeNull();
  });

  it('count the ambiguous case as the base-line scan does', () => {
    for (const A of [30, 45, 60, 90, 120, 150]) {
      for (let b = 2; b <= 12; b += 2) {
        for (let a = 0.5; a <= 16; a += 0.5) {
          const { count, right } = ssaCase(A, b, a);
          const text = countText(A, b, a);
          const mine = count === 0 ? 'No triangle' : count === 2 ? 'Exactly two triangles' : right ? 'Exactly one, right-angled at B' : 'Exactly one triangle';
          expect(mine, `${A} ${b} ${a}`).toBe(text);
        }
      }
    }
  });
});

/* ------------------------------ the figure ------------------------------ */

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
  removeAttribute(k) {
    delete this.attrs[k];
  }
  appendChild(child) {
    this.children.push(child);
    return child;
  }
}
const all = (node, tag) => [...(node.tagName === tag ? [node] : []), ...node.children.flatMap((ch) => (ch instanceof FakeNode ? all(ch, tag) : []))];

function allFigures() {
  const out = questionRepository.getByTopic(TOPIC).filter((q) => q.figure).map((q) => [q.id, q.figure]);
  for (const block of levelRepository.getById(`${TOPIC}-level-0`).lesson.blocks) if (block.type === 'figure') out.push([block.title, block.figure]);
  return out;
}

describe('the labelled triangle figure', () => {
  beforeAll(() => {
    vi.stubGlobal('Node', FakeNode);
    vi.stubGlobal('document', { createElementNS: (ns, tag) => new FakeNode(tag), createElement: (tag) => new FakeNode(tag), createTextNode: (text) => ({ text }) });
  });
  afterAll(() => vi.unstubAllGlobals());

  it('is valid, labels every side and angle it is given, and stays inside its frame', () => {
    const figures = allFigures();
    expect(figures.length).toBeGreaterThanOrEqual(9);
    for (const [where, figure] of figures) {
      expect(triangleFigureProblems(figure), where).toEqual([]);
      const svg = renderTriangle(figure);
      const [, , w, h] = svg.attrs.viewBox.split(' ').map(Number);
      expect(w).toBe(340);
      for (const node of all(svg, 'text')) {
        expect(Number(node.attrs.x), `${where} ${node.textContent}`).toBeGreaterThanOrEqual(4);
        expect(Number(node.attrs.x), `${where} ${node.textContent}`).toBeLessThanOrEqual(w - 4);
        expect(Number(node.attrs.y), `${where} ${node.textContent}`).toBeGreaterThanOrEqual(4);
        expect(Number(node.attrs.y), `${where} ${node.textContent}`).toBeLessThanOrEqual(h - 4);
      }
      const texts = all(svg, 'text').map((t) => t.textContent);
      for (const label of [...(figure.sideLabels || []), ...(figure.angleLabels || [])].filter(Boolean)) expect(texts, where).toContain(label);
      if (figure.circumcircle) expect(all(svg, 'circle').some((c) => c.attrs.class === 'tri-circum'), where).toBe(true);
    }
  });

  it('keeps labels apart: no two labels of one figure overlap', () => {
    for (const [where, figure] of allFigures()) {
      const boxes = all(renderTriangle(figure), 'text').map((t) => {
        const width = t.textContent.length * 7.4;
        const x = Number(t.attrs.x);
        const left = t.attrs['text-anchor'] === 'start' ? x : t.attrs['text-anchor'] === 'end' ? x - width : x - width / 2;
        return { text: t.textContent, left, right: left + width, top: Number(t.attrs.y) - 7, bottom: Number(t.attrs.y) + 7 };
      });
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const [p, q] = [boxes[i], boxes[j]];
          const overlap = p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom;
          expect(overlap, `${where}: "${p.text}" and "${q.text}"`).toBe(false);
        }
      }
    }
  });

  it('flags labels that do not match the drawing, and impossible sides', () => {
    expect(triangleFigureProblems({ type: 'triangle', sides: [1, 2, 3] })[0]).toMatch(/do not make a triangle/);
    expect(triangleFigureProblems({ type: 'triangle', sides: [7, 5, 8], angleLabels: ['45°', '', ''] })[0]).toMatch(/does not match/);
    expect(triangleFigureProblems({ type: 'triangle', sides: [7, 5, 8], sideLabels: ['7', '6', '?'] })[0]).toMatch(/sideLabels\[1\]/);
    expect(triangleFigureProblems({ type: 'triangle', sides: [7, 5, 8], sideLabels: ['7 cm', '5 cm', '8 cm'], angleLabels: ['60°', '', ''] })).toEqual([]);
    expect(triangleFigureProblems({ type: 'triangle', ssa: { angle: 200, adjacent: 3, opposite: 2 } })[0]).toMatch(/between 0° and 180°/);
  });

  it('draws the ambiguous case with as many meeting points as there are triangles', () => {
    for (const [a, n] of [[4, 0], [5, 1], [6, 2], [12, 1]]) {
      const svg = renderTriangle({ type: 'triangle', ssa: { angle: 30, adjacent: 10, opposite: a } });
      expect(all(svg, 'circle').filter((c) => c.attrs.class === 'tri-dot'), `a = ${a}`).toHaveLength(2 + n);
    }
  });

  it('draws the simulation picture in both modes', () => {
    const sim = getSimulation('sine-cosine-explorer');
    for (const values of [initialValues(sim), { ...initialValues(sim), mode: 'ssa', sideA: 6 }]) {
      const { plot } = run(sim, values).result;
      const fig = drawFinalReasoningPlot(plot);
      const svg = all(fig, 'svg')[0];
      expect(svg.attrs['aria-label']).toBe(plot.summary);
      expect(all(svg, 'text').length).toBeGreaterThanOrEqual(5);
    }
  });
});

/* ------------------------------ the simulation ------------------------------ */

describe('the sine and cosine rules explorer', () => {
  it('keeps the three ratios equal to 2R, the cosine rule exact and the three areas equal, wherever C goes', () => {
    const sim = getSimulation('sine-cosine-explorer');
    for (let cx = -3; cx <= 11; cx += 0.5) {
      for (let cy = 1; cy <= 9; cy += 1.5) {
        const n = run(sim, { ...initialValues(sim), cx, cy }).result.numbers;
        for (const r of n.ratios) expect(r).toBeCloseTo(n.twoR, 6);
        expect(n.cosineC).toBeCloseTo(n.cSquared, 6);
        expect(n.halfAbSinC).toBeCloseTo(n.area, 6);
        expect(n.heron).toBeCloseTo(n.area, 6);
        expect(n.A + n.B + n.C).toBeCloseTo(180, 9);
        expect(n.c).toBeCloseTo(8, 12);
      }
    }
  });

  it('counts the ambiguous case as the base-line scan does', () => {
    const sim = getSimulation('sine-cosine-explorer');
    for (const angleA of [30, 45, 60, 90, 120]) {
      for (const sideB of [4, 8, 12]) {
        for (const sideA of [1, 2, 4, 6, 8, 12, 14]) {
          const n = run(sim, { mode: 'ssa', angleA, sideB, sideA }).result.numbers;
          const text = countText(angleA, sideB, sideA);
          expect(n.count, `${angleA} ${sideB} ${sideA}`).toBe(text === 'No triangle' ? 0 : text === 'Exactly two triangles' ? 2 : 1);
        }
      }
    }
  });
});

/* ------------------------- hand-written questions ------------------------- */

describe('hand-written sine-cosine-rules questions', () => {
  const qs = questionRepository.getByTopic(TOPIC);

  for (let k = 1; k <= 21; k++) {
    const id = `${TOPIC}-q-${String(k).padStart(3, '0')}`;
    it(`${id}: the keyed answer is the only option that matches the measured answer`, () => {
      const q = questionRepository.getById(id);
      expect(q, id).toBeTruthy();
      const answer = SOLVE[k]();
      const matching =
        typeof answer === 'number'
          ? q.options.filter((o) => Math.abs(value(o.text) - answer) < 1e-6 * Math.max(1, answer))
          : q.options.filter((o) => o.text === answer || (answer === 'Exactly one, right-angled at B' && o.text === 'Exactly one, right-angled'));
      expect(matching.map((o) => o.text), id).toHaveLength(1);
      expect(q.correctAnswer, id).toEqual([matching[0].id]);
      expect(new Set(q.options.map((o) => o.text)).size).toBe(q.options.length);
      expect(q.commonMistakes.length, id).toBe(2);
      expect(q.explanation.length, id).toBeGreaterThan(150);
      // Every option's text appears in the explanation, so each wrong one is explained.
      for (const o of q.options) if (o.id !== q.correctAnswer[0]) expect(q.explanation, `${id}: ${o.text}`).toContain(o.text.replace(/ (cm|km|m)$/, ''));
    });
  }

  it('cover the topic: 7 of each difficulty, every answer letter at least 3 times, and a lesson with checks and the simulation', () => {
    expect(qs).toHaveLength(21);
    for (const d of ['easy', 'medium', 'complex']) expect(qs.filter((q) => q.difficulty === d).length, d).toBe(7);
    for (const letter of ['a', 'b', 'c', 'd']) expect(qs.filter((q) => q.correctAnswer[0] === letter).length, letter).toBeGreaterThanOrEqual(3);
    for (const q of qs) expect(q.fixedOptionOrder, q.id).toBeUndefined();
    const lesson = levelRepository.getById(`${TOPIC}-level-0`).lesson.blocks;
    expect(lesson.filter((b) => b.type === 'check').length).toBeGreaterThanOrEqual(3);
    expect(lesson.some((b) => b.type === 'simulation' && b.simulationId === 'sine-cosine-explorer')).toBe(true);
  });
});

/* ------------------------- coordinate geometry: loci and area ------------------------- */

/** Curves as { pts: t → point, on: point → residual (0 on the curve) }. */
const line = (p, q, r) => ({ pts: (t) => (q !== 0 ? [t, (r - p * t) / q] : [r / p, t]), on: ([x, y]) => (p * x + q * y - r) / Math.hypot(p, q) });
const circle = (h, k, r) => ({ pts: (t) => [h + r * Math.cos(t), k + r * Math.sin(t)], on: (P) => d2(P, [h, k]) - r });
const parabolaY = (h, k, c) => ({ pts: (t) => [h + t, k + (t * t) / c], on: ([x, y]) => (x - h) ** 2 - c * (y - k) });
const parabolaX = (h, k, c) => ({ pts: (t) => [h + (t * t) / c, k + t], on: ([x, y]) => (y - k) ** 2 - c * (x - h) });
const both = (f, g) => ({ pts: (t, i) => (i % 2 ? f.pts(t) : g.pts(t)), on: (P) => Math.min(Math.abs(f.on(P)), Math.abs(g.on(P))) });
const eq = (x, y) => Math.abs(x - y) < 1e-9;
/** Points of the locus { residual = 0 }, found by scanning rows and columns for sign changes. */
function locusPoints(residual) {
  const out = [];
  const root = (f, lo, hi) => {
    for (let k = 0; k < 80; k++) {
      const m = (lo + hi) / 2;
      if (f(lo) * f(m) <= 0) hi = m;
      else lo = m;
    }
    return (lo + hi) / 2;
  };
  for (let fixed = -8; fixed <= 8; fixed += 1.25) {
    for (const [f, mk] of [[(y) => residual([fixed, y]), (y) => [fixed, y]], [(x) => residual([x, fixed]), (x) => [x, fixed]]]) {
      for (let t = -30; t < 30; t += 0.05) if (f(t) * f(t + 0.05) < 0) out.push(mk(root(f, t, t + 0.05)));
    }
  }
  return out;
}
/** An option is the locus when its curve obeys the rule everywhere and every point of the locus is on it. */
function isLocus(curve, residual) {
  const sound = Array.from({ length: 24 }, (_, i) => curve.pts(-3 + i * 0.37, i)).every((P) => Math.abs(residual(P)) < 1e-9);
  const pts = locusPoints(residual);
  expect(pts.length).toBeGreaterThan(10);
  return sound && pts.every((P) => Math.abs(curve.on(P)) < 1e-6);
}

const LOCI = {
  14: {
    rule: (P) => d2(P, [1, 2]) - d2(P, [5, 2]),
    shapes: { 'The line x = 3': line(1, 0, 3), 'The line y = 2': line(0, 1, 2), 'The circle with diameter AB': circle(3, 2, 2), 'The line x = 6': line(1, 0, 6) }
  },
  17: {
    rule: (P) => d2(P, [2, -1]) - 5,
    shapes: { '(x + 2)² + (y − 1)² = 25': circle(-2, 1, 5), '(x − 2)² + (y + 1)² = 5': circle(2, -1, Math.sqrt(5)), '(x − 2)² + (y + 1)² = 25': circle(2, -1, 5), 'x² + y² = 25': circle(0, 0, 5) }
  },
  18: {
    rule: (P) => d2(P, [-1, 3]) - d2(P, [5, -1]),
    shapes: { '2x + 3y = 7': line(2, 3, 7), '3x − 2y = 4': line(3, -2, 4), '3x − 2y = −4': line(3, -2, -4), '3x + 2y = 8': line(3, 2, 8) }
  },
  19: {
    rule: (P) => d2(P, [0, 0]) - 2 * d2(P, [3, 0]),
    shapes: { 'The perpendicular bisector of AB': line(1, 0, 1.5), 'The line x = 2': line(1, 0, 2), 'A circle with centre (4, 0) and radius 4': circle(4, 0, 4), 'A circle with centre (4, 0) and radius 2': circle(4, 0, 2) }
  },
  21: {
    rule: (P) => d2(P, [0, 2]) ** 2 + d2(P, [4, 0]) ** 2 - 30,
    shapes: { 'A circle with centre (4, 2) and radius √30': circle(4, 2, Math.sqrt(30)), 'A circle with centre (2, 1) and radius √30': circle(2, 1, Math.sqrt(30)), 'The perpendicular bisector of AB': line(4, -2, 6), 'A circle with centre (2, 1) and radius √10': circle(2, 1, Math.sqrt(10)) }
  },
  22: {
    rule: (P) => d2(P, [1, 3]) - Math.abs(P[1] + 1),
    shapes: { '(x − 1)² = 8(y − 3)': parabolaY(1, 3, 8), '(x − 1)² = 8(y − 1)': parabolaY(1, 1, 8), '(x − 1)² = 4(y − 1)': parabolaY(1, 1, 4), '(y − 3)² = 8(x − 1)': parabolaX(1, 3, 8) }
  },
  23: {
    rule: (P) => area3(P, [1, 2], [4, 6]) - 10,
    shapes: { 'The two lines 4x − 3y = 18 and 4x − 3y = −22': both(line(4, -3, 18), line(4, -3, -22)), 'The single line 4x − 3y = 18': line(4, -3, 18), 'The two lines 4x − 3y = 8 and 4x − 3y = −12': both(line(4, -3, 8), line(4, -3, -12)), 'A circle centred at the midpoint of AB': circle(2.5, 4, 4) }
  }
};

describe('coordinate geometry: the locus and area questions', () => {
  const added = questionRepository.getByTopic(CG).filter((q) => Number(q.id.slice(-3)) >= 14 && Number(q.id.slice(-3)) <= 24);

  it('adds 11 questions after q-013 without touching the old ids or levels', () => {
    expect(added.map((q) => q.id)).toEqual(Array.from({ length: 11 }, (_, i) => `${CG}-q-${String(14 + i).padStart(3, '0')}`));
    expect(added.filter((q) => q.difficulty === 'easy')).toHaveLength(4);
    expect(added.filter((q) => q.difficulty === 'medium')).toHaveLength(4);
    expect(added.filter((q) => q.difficulty === 'complex')).toHaveLength(3);
    for (let k = 1; k <= 13; k++) expect(questionRepository.getById(`${CG}-q-${String(k).padStart(3, '0')}`)).toBeTruthy();
    const level = (k) => levelRepository.getById(`${CG}-level-${k}`).questionIds;
    expect(level(2).slice(0, 5)).toEqual(['001', '002', '003', '010', '011'].map((n) => `${CG}-q-${n}`));
    for (const q of added) expect(level(Number(q.levelId.slice(-1))), q.id).toContain(q.id);
  });

  for (const [k, spec] of Object.entries(LOCI)) {
    it(`q-0${k}: only the keyed curve is the locus`, () => {
      const q = questionRepository.getById(`${CG}-q-0${k}`);
      expect(q.options.map((o) => o.text).sort()).toEqual(Object.keys(spec.shapes).sort());
      const right = q.options.filter((o) => isLocus(spec.shapes[o.text], spec.rule));
      expect(right.map((o) => o.text)).toHaveLength(1);
      expect(q.correctAnswer).toEqual([right[0].id]);
    });
  }

  it('q-015: k puts the third point on the line through the first two', () => {
    const q = questionRepository.getById(`${CG}-q-015`);
    let k = null;
    for (let t = -50; t <= 50; t++) if (area3([1, 3], [3, 7], [5, t]) === 0) k = t;
    expect(q.answer.value).toBe(k);
  });

  it('q-016: the shoelace area, and only one option has it', () => {
    const q = questionRepository.getById(`${CG}-q-016`);
    const area = area3([1, 2], [4, 6], [7, 1]);
    const right = q.options.filter((o) => Number(o.text.replace('−', '-')) === area);
    expect(right).toHaveLength(1);
    expect(q.correctAnswer).toEqual([right[0].id]);
  });

  it('q-020: both values of k, found by trying every whole number', () => {
    const q = questionRepository.getById(`${CG}-q-020`);
    const ks = [];
    for (let k = -100; k <= 100; k++) if (area3([2, 1], [6, 3], [k, 5]) === 6) ks.push(k);
    expect(q.options.find((o) => o.id === q.correctAnswer[0]).text).toBe(ks.join(' or '));
  });

  it('q-024: the point on AB equidistant from O and C', () => {
    const q = questionRepository.getById(`${CG}-q-024`);
    const pt = (text) => text.replace(/[()]/g, '').split(', ').map((s) => surdValue(s));
    const fits = q.options.filter((o) => {
      const P = pt(o.text);
      return eq(area3(P, [2, 3], [6, -1]), 0) && eq(d2(P, [0, 0]), d2(P, [6, 2]));
    });
    expect(fits).toHaveLength(1);
    expect(q.correctAnswer).toEqual([fits[0].id]);
  });

  it('lesson checks q-025 to q-028: slope, perpendicular, y-intercept and the triangle with the axes', () => {
    const get = (k) => questionRepository.getById(`${CG}-q-0${k}`);
    const checks = questionRepository.getByTopic(CG).filter((q) => Number(q.id.slice(-3)) > 24);
    expect(checks.map((q) => q.id)).toEqual([25, 26, 27, 28].map((k) => `${CG}-q-0${k}`));
    for (const q of checks) expect(levelRepository.getById(q.levelId).type, q.id).toBe('concept');
    const num = (text) => {
      const [top, bottom = '1'] = text.replace('−', '-').replace(/[()]/g, '').split('/');
      return Number(top) / Number(bottom);
    };
    /** The only option that passes is the keyed one. */
    const only = (q, passes) => expect(q.options.filter((o) => passes(o.text)).map((o) => o.id), q.id).toEqual(q.correctAnswer);

    // Walking the slope from (−3, 4) as far as x = 5 must arrive at (5, −2).
    only(get(25), (text) => eq(4 + num(text) * 8, -2));
    // A step (5, 2) along the given line and a step (1, m) along the other are at 90°.
    only(get(26), (text) => eq(5 + 2 * num(text.match(/^y = (.*)x/)[1]), 0));
    // The line from the crossing point to (2, 5) must have slope −3.
    only(get(27), (text) => eq((5 - num(text.match(/, (.*)\)/)[1])) / 2, -3));
    // Corners found by stepping along each axis until 2x + 5y = 30.
    const along = (f) => Array.from({ length: 100 }, (_, t) => t).find((t) => f(t) === 30);
    expect(get(28).answer.value).toBe(area3([0, 0], [along((x) => 2 * x), 0], [0, along((y) => 5 * y)]));
  });

  it('explain every wrong option, with two named mistakes', () => {
    for (const q of added) {
      expect(q.commonMistakes.length, q.id).toBe(2);
      expect(q.explanation.length, q.id).toBeGreaterThan(120);
    }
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
    if (question.figure) expect(triangleFigureProblems(question.figure), `${templateId} ${seed}`).toEqual([]);
    if (question.options) expect(new Set(question.options.map((o) => o.text)).size).toBe(question.options.length);
    check(question, question.parameters);
  }
  expect(built, templateId).toBe(seeds);
}
const keyed = (q) => q.options.find((o) => o.id === q.correctAnswer[0]).text;
const onlyMatch = (q, want) => {
  const hits = q.options.filter((o) => Math.abs(value(o.text) - want) < 1e-9 * Math.max(1, want));
  expect(hits.map((o) => o.text), q.id).toHaveLength(1);
  expect(hits[0].id).toBe(q.correctAnswer[0]);
};

describe('sine and cosine rules generators', () => {
  it('scr-gen-cosine-side: the third side by coordinates', () => {
    each('scr-gen-cosine-side', 120, (q, { p, q: qq, angle }) => {
      const P = sas(qq, p, angle);
      expect(q.answer.value).toBeCloseTo(d2(P[1], P[2]), 9);
    });
  });
  it('scr-gen-angle: the angle measured on the placed triangle', () => {
    each('scr-gen-angle', 120, (q, { sides, r }) => {
      const rest = [...sides];
      rest.splice(rest.indexOf(r), 1);
      const P = placeBySides(r, rest[0], rest[1]);
      onlyMatch(q, angle3(P[0], P[1], P[2]));
    });
  });
  it('scr-gen-sine-side: CA from two angles and BC', () => {
    each('scr-gen-sine-side', 150, (q, { A, B, a }) => {
      const P = asa(A, B, 1);
      onlyMatch(q, (d2(P[2], P[0]) * a) / d2(P[1], P[2]));
    });
  });
  it('scr-gen-area: the shoelace area of the placed sides', () => {
    each('scr-gen-area', 150, (q, { p, q: qq, angle }) => onlyMatch(q, area3(...sas(p, qq, angle))));
  });
  it('scr-gen-ssa: the count from the base-line scan, options in their printed order', () => {
    const seen = new Set();
    each('scr-gen-ssa', 150, (q, { A, b, a }) => {
      const text = countText(A, b, a).replace('right-angled at B', 'right-angled');
      expect(keyed(q), `${A} ${b} ${a}`).toBe(text);
      expect(q.options.map((o) => o.text)).toEqual(['No triangle', 'Exactly one triangle', 'Exactly two triangles', 'Exactly one, right-angled']);
      seen.add(text);
    });
    expect(seen.size).toBe(4);
  });
  it('cg-gen-collinear-k: the third point on the line', () => {
    each('cg-gen-collinear-k', 120, (q, { x1, y1, x2, y2, x3 }) => expect(area3([x1, y1], [x2, y2], [x3, q.answer.value])).toBeCloseTo(0, 9));
  });
  it('cg-gen-perp-bisector: only the keyed line is equidistant from A and B', () => {
    each('cg-gen-perp-bisector', 120, (q, { x1, y1, x2, y2 }) => {
      const parse = (text) => {
        const m = /^(−?\d*)x(?: ([+−]) (\d*)y)? = (−?\d+)$/.exec(text);
        const num = (s) => Number(String(s).replace('−', '-'));
        const p = m[1] === '' ? 1 : m[1] === '−' ? -1 : num(m[1]);
        const qq = m[2] === undefined ? 0 : (m[2] === '−' ? -1 : 1) * (m[3] === '' ? 1 : Number(m[3]));
        return [p, qq, num(m[4])];
      };
      const right = q.options.filter((o) => {
        const [p, qq, r] = parse(o.text);
        return isLocus(line(p, qq, r), (P) => d2(P, [x1, y1]) - d2(P, [x2, y2]));
      });
      expect(right).toHaveLength(1);
      expect(right[0].id).toBe(q.correctAnswer[0]);
    });
  });
});
