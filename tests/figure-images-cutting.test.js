/**
 * Mirror, water images and paper cutting of figures: the fold-and-punch model
 * (utils/reasoning/foldPunch.js), the question builder and its independent
 * solvers (utils/reasoning/figureImages.js), the two figure types, the
 * generators, the simulation and every hand-written question.
 *
 * Each hand-written question (tests/fixtures/figureImages.js) is rebuilt from
 * its spec; its answer is found again without the rules that built it (a
 * mirror image by moving every drawn point, a punched sheet by folding every
 * point of the sheet onto the folded paper); exactly one option matches, and
 * every wrong option is the answer with its named mistake.
 */

import { describe, it, expect, vi, afterAll, beforeAll } from 'vitest';

import { getTemplate } from '../src/generators/index.js';
import { buildInstance } from '../src/generators/engine.js';
import { getSimulation } from '../src/simulations/index.js';
import { initialValues, run } from '../src/simulations/core.js';
import { questionRepository, levelRepository } from '../src/repositories/contentRepository.js';
import { keepsStoredOrder } from '../src/services/optionOrder.js';
import { MOCK_PATTERNS } from '../src/mock/patterns.js';
import { cellKey, elementPrims, norm, rotateCell } from '../src/utils/reasoning/figures.js';
import {
  buildImagesQuestion,
  describeMirrorFigure,
  describePunchFigure,
  imageOf,
  mirrorFigureProblems,
  mirrorMistake,
  pictureKey,
  pointImageKey,
  punchFigureProblems,
  solveMirrorFigure,
  solvePunchFigure
} from '../src/utils/reasoning/figureImages.js';
import {
  DIFFERENT,
  SAME,
  editPattern,
  foldStates,
  holeKey,
  openedByLayers,
  punchProblems,
  rasterDiff,
  rasterHoles,
  reflectHole,
  unfoldHoles,
  unfoldStages
} from '../src/utils/reasoning/foldPunch.js';
import { renderMirrorFig, renderPunch } from '../src/components/imagesFigure.js';
import { questions as FIXTURE } from './fixtures/figureImages.js';

const TOPIC = 'figure-images-cutting';
const c = (...parts) => ({ parts: parts.map(norm) });
const keys = (holes) => holes.map(holeKey).sort();

/* ------------------------------ folding ------------------------------ */

describe('folding a square sheet', () => {
  it('folds only along a line of symmetry of the paper as it lies', () => {
    expect(foldStates(['left']).region).toHaveLength(4);
    expect(foldStates(['diag']).region).toHaveLength(3);
    expect(foldStates(['left', 'top', 'diag']).region).toHaveLength(3);
    expect(foldStates(['diag', 'anti', 'left']).region).toHaveLength(3);
    // A half sheet cannot be folded along a diagonal, nor a triangle down its middle.
    expect(foldStates(['left', 'diag'])).toBeNull();
    expect(foldStates(['diag', 'left'])).toBeNull();
    expect(foldStates(['twist'])).toBeNull();
  });

  it('makes 2^n holes from one punch clear of the folds, the same by both methods', () => {
    const cases = [
      [['left'], { shape: 'circle', x: 0.75, y: 0.3 }],
      [['bottom', 'right'], { shape: 'triangle', x: 0.2, y: 0.3, rot: 90, size: 's' }],
      [['left', 'top', 'diag'], { shape: 'circle', x: 0.58, y: 0.8, size: 's' }],
      [['anti', 'diag', 'right'], { shape: 'triangle', x: 0.35, y: 0.88, rot: 180, size: 's' }]
    ];
    for (const [folds, punch] of cases) {
      expect(punchProblems(folds, [punch]), folds.join()).toEqual([]);
      const holes = unfoldHoles(folds, [punch]);
      expect(holes, folds.join()).toHaveLength(2 ** folds.length);
      expect(rasterDiff(rasterHoles(holes), openedByLayers(folds, [punch])), folds.join()).toBeLessThanOrEqual(SAME);
    }
  });

  it('opens a cut on a fold into one shape, and a cut at the folds’ corner into one shape in the middle', () => {
    const edge = unfoldHoles(['left'], [{ shape: 'square', x: 0.5, y: 0.3, rot: 45, size: 'l' }]);
    expect(edge).toHaveLength(1);
    const corner = unfoldHoles(['left', 'top'], [{ shape: 'circle', x: 0.5, y: 0.5 }]);
    expect(corner).toHaveLength(1);
    expect(rasterDiff(rasterHoles(corner), openedByLayers(['left', 'top'], [{ shape: 'circle', x: 0.5, y: 0.5 }]))).toBeLessThanOrEqual(SAME);
    // A cut across a fold must be symmetric about it, or it would not open into one shape.
    expect(punchProblems(['left'], [{ shape: 'triangle', x: 0.5, y: 0.3, rot: 90 }]).join()).toMatch(/not symmetric/);
    expect(punchProblems(['left'], [{ shape: 'circle', x: 0.97, y: 0.3 }]).join()).toMatch(/edge of the sheet/);
    expect(punchProblems(['left'], [{ shape: 'circle', x: 0.2, y: 0.3 }]).join()).toMatch(/misses/);
  });

  it('flips each copy: a triangle pointing away from a fold has a twin pointing away from it', () => {
    const [a, b] = unfoldHoles(['top'], [{ shape: 'triangle', x: 0.3, y: 0.75, rot: 180 }]);
    expect([a.rot, b.rot].sort()).toEqual([0, 180]);
    // A mirror twice is no change; the four mirror lines of the square.
    const h = { shape: 'triangle', x: 0.2, y: 0.3, rot: 90 };
    for (const kind of ['v', 'h', 'd', 'a']) expect(holeKey(reflectHole(reflectHole(h, { kind, c: kind === 'a' ? 1 : kind === 'd' ? 0 : 0.5 }), { kind, c: kind === 'a' ? 1 : kind === 'd' ? 0 : 0.5 }))).toBe(holeKey(h));
  });

  it('opens one fold at a time, each opening adding the twins', () => {
    const stages = unfoldStages(['left', 'top'], [{ shape: 'circle', x: 0.8, y: 0.7, size: 's' }]);
    expect(stages.map((s) => s.holes.length)).toEqual([1, 2, 4]);
    expect(stages.map((s) => s.added.length)).toEqual([0, 1, 2]);
    expect(stages[1].opened).toBe('top');
  });

  it('builds each named mistake as a different picture', () => {
    const folds = ['left', 'top'];
    const punch = [{ shape: 'triangle', x: 0.8, y: 0.7, rot: 90, size: 's' }];
    const right = rasterHoles(unfoldHoles(folds, punch));
    // (Sliding a right-pointing triangle up or down looks the same as flipping it, so only the left-right slide is a mistake here.)
    for (const m of [{ skip: [0] }, { skip: [1] }, { cross: [0] }, { slide: [0] }]) {
      expect(rasterDiff(rasterHoles(unfoldHoles(folds, punch, m)), right), JSON.stringify(m)).toBeGreaterThanOrEqual(DIFFERENT);
    }
    expect(rasterDiff(rasterHoles(editPattern(unfoldHoles(folds, punch), { turn: 2 })), right)).toBeGreaterThanOrEqual(DIFFERENT);
  });
});

/* ------------------------------ mirror and water ------------------------------ */

describe('mirror and water images of figures', () => {
  const fig = c({ shape: 'flag', rot: 45 }, { shape: 'dot', pos: 'ne', size: 's' }, { shape: 'triangle', pos: 'w', size: 's', fill: 'full' });

  it('agrees with moving every drawn point, for every view', () => {
    for (const view of ['mirror-right', 'mirror-left', 'water', 'mirror-water']) expect(pictureKey(imageOf(fig, view)), view).toBe(pointImageKey(fig, view));
  });

  it('gives the same image for a mirror on either side, and a half turn for mirror then water', () => {
    expect(cellKey(imageOf(fig, 'mirror-left'))).toBe(cellKey(imageOf(fig, 'mirror-right')));
    expect(cellKey(imageOf(fig, 'mirror-water'))).toBe(cellKey(rotateCell(fig, 4)));
    expect(cellKey(imageOf(imageOf(fig, 'water'), 'water'))).toBe(cellKey(fig));
  });

  it('makes the slips different pictures from the image', () => {
    const answer = cellKey(imageOf(fig, 'mirror-right'));
    for (const o of [{ as: 'water' }, { turn: 4 }, { keep: true }, { moveOnly: [] }, { flipOnly: [] }, { moveOnly: [0] }]) {
      expect(cellKey(mirrorMistake(fig, 'mirror-right', o)), JSON.stringify(o)).not.toBe(answer);
    }
    // Moved but not flipped: the dot moves to the top-left, the flag keeps facing the same way.
    const slip = mirrorMistake(fig, 'mirror-right', { moveOnly: [] });
    expect(slip.parts[1].pos).toBe('nw');
    expect(slip.parts[0].rot).toBe(45);
  });
});

/* ------------------------------ figures ------------------------------ */

class FakeNode {
  constructor(tag) {
    this.tagName = tag;
    this.attrs = {};
    this.children = [];
    this.textContent = '';
  }
  setAttribute(k, v) {
    this.attrs[k] = v;
  }
  appendChild(child) {
    this.children.push(child);
    return child;
  }
}
const all = (node, tag) => [...(node.tagName === tag ? [node] : []), ...node.children.flatMap((ch) => (ch instanceof FakeNode ? all(ch, tag) : []))];

describe('mirrorfig and punch figures', () => {
  beforeAll(() => {
    vi.stubGlobal('Node', FakeNode);
    vi.stubGlobal('document', { createElementNS: (ns, tag) => new FakeNode(tag), createElement: (tag) => new FakeNode(tag), createTextNode: (text) => ({ text }) });
  });
  afterAll(() => vi.unstubAllGlobals());

  it('draws every question figure with its labelled answer figures, inside the picture', () => {
    for (const spec of FIXTURE) {
      const q = questionRepository.getById(spec.id);
      const svg = q.figure.type === 'mirrorfig' ? renderMirrorFig(q.figure) : renderPunch(q.figure);
      expect(svg, spec.id).not.toBeNull();
      const texts = all(svg, 'text').map((t) => t.textContent);
      for (const choice of q.figure.choices) expect(texts, spec.id).toContain(choice.label);
      const [, , w, h] = svg.attrs.viewBox.split(' ').map(Number);
      for (const poly of all(svg, 'polygon')) {
        for (const pair of poly.attrs.points.split(' ')) {
          const [x, y] = pair.split(',').map(Number);
          expect(x, spec.id).toBeGreaterThanOrEqual(0);
          expect(x, spec.id).toBeLessThanOrEqual(w);
          expect(y, spec.id).toBeGreaterThanOrEqual(0);
          expect(y, spec.id).toBeLessThanOrEqual(h);
        }
      }
      if (q.figure.type === 'punch') {
        // One fold line per fold, and the punched or opened holes drawn.
        expect(all(svg, 'line').filter((l) => l.attrs.class === 'paper-fold-line'), spec.id).toHaveLength(q.figure.folds.length);
        expect(all(svg, 'polygon').some((p) => p.attrs.class === 'punch-hole'), spec.id).toBe(true);
      }
    }
  });

  it('refuses figures with problems', () => {
    expect(renderPunch({ type: 'punch', layout: 'unfold', folds: ['left', 'diag'], punches: [], choices: [] })).toBeNull();
    expect(renderMirrorFig({ type: 'mirrorfig', view: 'sideways', cell: { parts: [] }, choices: [] })).toBeNull();
    // A figure whose image is itself asks nothing.
    const sym = { type: 'mirrorfig', view: 'mirror-right', cell: { parts: [{ shape: 'circle' }] }, choices: ['(a)', '(b)', '(c)', '(d)'].map((label, i) => ({ label, parts: [{ shape: 'circle', size: ['s', 'm', 'l', 'xl'][i] }] })) };
    expect(mirrorFigureProblems(sym).join()).toMatch(/nothing to ask/);
  });
});

/* ------------------------------ hand-written questions ------------------------------ */

function inOrder(text, phrases) {
  let at = 0;
  for (const phrase of phrases) {
    const i = text.toLowerCase().indexOf(phrase.toLowerCase(), at);
    if (i === -1) return phrase;
    at = i + phrase.length;
  }
  return null;
}
const keyed = (q) => q.options.find((o) => o.id === q.correctAnswer[0]).text;
const strip = ({ caption, ariaSummary, ...rest }) => rest;

describe('hand-written figure-images-cutting questions', () => {
  for (const spec of FIXTURE) {
    it(`${spec.id}: the stored figure is the spec's, one option is right by an independent method, and it is the keyed one`, () => {
      const q = questionRepository.getById(spec.id);
      expect(q, spec.id).toBeTruthy();
      expect(inOrder(q.question, spec.texts), spec.id).toBeNull();
      const { figure, answer, answerLabel } = buildImagesQuestion(spec);
      expect(strip(q.figure)).toEqual(figure);
      const mirror = q.figure.type === 'mirrorfig';
      expect(q.figure.ariaSummary).toBe(mirror ? describeMirrorFigure(q.figure) : describePunchFigure(q.figure));
      expect(mirror ? mirrorFigureProblems(q.figure) : punchFigureProblems(q.figure)).toEqual([]);
      expect(q.options.map((o) => o.text)).toEqual(q.figure.choices.map((ch) => ch.label));
      expect(keepsStoredOrder(q)).toBe(true);
      expect(keyed(q)).toBe(answerLabel);
      expect(q.explanation).toContain(`option ${answerLabel}`);
      // Found again without the rules that built it, and unique.
      expect(mirror ? solveMirrorFigure(q.figure) : solvePunchFigure(q.figure), spec.id).toEqual([answerLabel]);
      // Every wrong option is its named mistake, visibly different from the answer, and named in the last step.
      spec.options.forEach((o, i) => {
        const shown = q.figure.choices[i];
        if (o.answer) return;
        expect(o.why, `${spec.id} ${shown.label}`).toBeTruthy();
        expect(q.solutionSteps.at(-1), `${spec.id} names ${shown.label}`).toContain(`${shown.label} ${o.why}`);
        if (mirror) {
          expect(cellKey(shown)).toBe(cellKey(mirrorMistake(c(...spec.cell), spec.view, o)));
          expect(cellKey(shown)).not.toBe(cellKey(answer));
        } else if (spec.kind === 'unfold') {
          const expected = o.holes || (o.punchesAs ? unfoldHoles(spec.folds, o.punchesAs) : editPattern(unfoldHoles(spec.folds, spec.punches, o), o));
          expect(keys(shown.holes)).toEqual(keys(expected));
          expect(rasterDiff(rasterHoles(shown.holes), openedByLayers(spec.folds, spec.punches))).toBeGreaterThanOrEqual(DIFFERENT);
        } else {
          expect(keys(shown.punches)).toEqual(keys(o.punches));
          expect(rasterDiff(openedByLayers(spec.folds, shown.punches), rasterHoles(q.figure.holes))).toBeGreaterThanOrEqual(DIFFERENT);
        }
      });
      // The punch questions' answers by both methods: reflecting holes and folding points agree.
      if (spec.kind === 'unfold') expect(rasterDiff(rasterHoles(answer), openedByLayers(spec.folds, spec.punches))).toBeLessThanOrEqual(SAME);
      if (spec.kind === 'refold') expect(rasterDiff(rasterHoles(q.figure.holes), openedByLayers(spec.folds, spec.punches))).toBeLessThanOrEqual(SAME);
    });
  }

  it('checks every hand-written question of the topic, 7 of each difficulty, answers spread over (a) to (d)', () => {
    const qs = questionRepository.getByTopic(TOPIC);
    expect(qs.map((q) => q.id).filter((id) => !FIXTURE.some((s) => s.id === id))).toEqual([]);
    for (const d of ['easy', 'medium', 'complex']) expect(qs.filter((q) => q.difficulty === d).length, d).toBeGreaterThanOrEqual(7);
    const counts = {};
    for (const q of qs) counts[keyed(q)] = (counts[keyed(q)] || 0) + 1;
    for (const label of ['(a)', '(b)', '(c)', '(d)']) expect(counts[label], label).toBeGreaterThanOrEqual(3);
    // Both halves of the topic: images of figures, and paper.
    expect(qs.filter((q) => q.figure.type === 'mirrorfig').length).toBeGreaterThanOrEqual(7);
    expect(qs.filter((q) => q.figure.type === 'punch').length).toBeGreaterThanOrEqual(7);
    expect(qs.some((q) => q.figure.layout === 'refold')).toBe(true);
    const lesson = levelRepository.getById(`${TOPIC}-level-0`).lesson.blocks;
    expect(lesson.filter((b) => b.type === 'check').length).toBeGreaterThanOrEqual(1);
    expect(lesson.some((b) => b.type === 'simulation' && b.simulationId === 'punch-unfold')).toBe(true);
  });
});

/* ------------------------------ generators ------------------------------ */

function each(templateId, seeds, check) {
  const template = getTemplate(templateId);
  let built = 0;
  for (let seed = 1; built < seeds && seed < seeds * 4; seed++) {
    const { question } = buildInstance(template, seed);
    if (!question) continue;
    built += 1;
    check(question);
  }
  expect(built, templateId).toBe(seeds);
}

describe('figure-images-cutting generators', () => {
  for (const id of ['fic-gen-mirror', 'fic-gen-water']) {
    it(`${id}: four answer figures, exactly one the image found by moving every point`, () => {
      each(id, 30, (q) => {
        expect(q.options.map((o) => o.text)).toEqual(['(a)', '(b)', '(c)', '(d)']);
        expect(mirrorFigureProblems(q.figure)).toEqual([]);
        expect(q.figure.ariaSummary).toBe(describeMirrorFigure(q.figure));
        expect(solveMirrorFigure(q.figure)).toEqual([keyed(q)]);
        expect(q.explanation).toContain(`option ${keyed(q)}`);
      });
    });
  }
  for (const id of ['fic-gen-punch', 'fic-gen-refold']) {
    it(`${id}: four answer figures, exactly one right when every point is folded`, () => {
      const folds = new Set();
      each(id, 30, (q) => {
        expect(q.options.map((o) => o.text)).toEqual(['(a)', '(b)', '(c)', '(d)']);
        expect(punchFigureProblems(q.figure)).toEqual([]);
        expect(q.figure.ariaSummary).toBe(describePunchFigure(q.figure));
        expect(solvePunchFigure(q.figure)).toEqual([keyed(q)]);
        expect(q.explanation).toContain(`option ${keyed(q)}`);
        folds.add(q.figure.folds.length);
      });
      if (id === 'fic-gen-punch') expect([...folds].sort()).toEqual([1, 2, 3]);
    });
  }
});

/* ------------------------------ simulation ------------------------------ */

describe('punch-unfold simulation', () => {
  const sim = getSimulation('punch-unfold');
  const result = (values) => run(sim, { ...initialValues(sim), ...values }).result;

  it('punches cleanly at every place it offers', () => {
    for (const folds of sim.controls.find((x) => x.id === 'folds').options.map((o) => o.id)) {
      for (const spot of ['open', 'fold', 'cut']) {
        for (const shape of ['triangle', 'circle']) {
          const r = result({ folds, spot, shape, unfold: 3 });
          expect(punchProblems(r.plot.folds, r.plot.punches), `${folds} ${spot} ${shape}`).toEqual([]);
          // Fully open, the holes are the same by both methods.
          const holes = unfoldHoles(r.plot.folds, r.plot.punches);
          expect(rasterDiff(rasterHoles(holes), openedByLayers(r.plot.folds, r.plot.punches))).toBeLessThanOrEqual(SAME);
          expect(r.numbers.holesNow).toBe(holes.length);
          if (spot !== 'cut') expect(r.numbers.holesFinal).toBe(r.numbers.layers);
        }
      }
    }
  });

  it('adds the twins one fold at a time', () => {
    const counts = [0, 1, 2, 3].map((unfold) => result({ folds: 'ltd', spot: 'open', unfold }).numbers.holesNow);
    expect(counts).toEqual([1, 2, 4, 8]);
    expect(result({ folds: 'ltd', unfold: 2 }).numbers.added).toBe(2);
    // The slider stops at the number of folds.
    expect(result({ folds: 'l', unfold: 3 }).numbers.opened).toBe(1);
  });

  it('shows the mirror, the water image and both together', () => {
    const r = result({ mode: 'mirror', figure: 'arrow', view: 'both' });
    expect(r.plot.kind).toBe('mirrorview');
    expect(r.numbers.halfTurn).toBe(true);
    for (const view of ['mirror', 'water']) expect(result({ mode: 'mirror', figure: 'arrow', view }).numbers.halfTurn).toBe(false);
  });
});

/* ------------------------------ mock tests ------------------------------ */

describe('mock tests', () => {
  it('joins the reasoning sections of SSC CGL, SSC CHSL, RRB NTPC and AFCAT', () => {
    const joined = MOCK_PATTERNS.filter((p) => p.blueprint.some((s) => s.topics.includes(TOPIC))).map((p) => p.id).sort();
    expect(joined).toEqual(['afcat', 'rrb-ntpc-reasoning', 'ssc-cgl-reasoning', 'ssc-chsl-reasoning']);
  });
});
