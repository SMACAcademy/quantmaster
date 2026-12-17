/**
 * Conditional probability, Bayes and expected value: the fraction and tree
 * utilities, the probability-tree figure, every hand-written question, the
 * generators and the Bayes tree simulation.
 *
 * Each hand-written question is answered again here from its own sample
 * space, with the test's own exact rationals: cards, students, dice and balls
 * are listed one by one with their weights, liars get a list of equally
 * likely "moods", and the waiting-time questions are summed as series (or as
 * a step-by-step chain) in floating point. The keyed option must be the only
 * option with that answer.
 */

import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';

import { getTemplate, getTemplates } from '../src/generators/index.js';
import { buildInstance } from '../src/generators/engine.js';
import { getSimulation } from '../src/simulations/index.js';
import { initialValues, run, solvedTasks } from '../src/simulations/core.js';
import { questionRepository, levelRepository, topicRepository } from '../src/repositories/contentRepository.js';
import { frac as F, fracText, parseFrac } from '../src/utils/probability/fractions.js';
import { leafPaths, markedTotal, probTreeProblems } from '../src/utils/probability/probTree.js';
import { renderProbTree } from '../src/components/probTreeFigure.js';
import { drawFinalReasoningPlot } from '../src/components/reasoningPlotsFinal.js';
import { MOCK_PATTERNS } from '../src/mock/patterns.js';

const TOPIC = 'expectation-bayes';

/* ---------------------- the test's own exact rationals ---------------------- */

const g = (a, b) => (b ? g(b, a % b) : Math.abs(a));
function R(n, d = 1) {
  const k = g(n, d) * (d < 0 ? -1 : 1);
  return [n / k, d / k];
}
const plus = (a, b) => R(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
const times = (a, b) => R(a[0] * b[0], a[1] * b[1]);
const over = (a, b) => R(a[0] * b[1], a[1] * b[0]);
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const ZERO = R(0);
/** A sample space is a list of { w, ...outcome }; P adds the weights where `pred` holds. */
const P = (space, pred) => space.filter(pred).reduce((s, o) => plus(s, o.w), ZERO);
const given = (space, a, b) => over(P(space, (o) => a(o) && b(o)), P(space, b));
const E = (space, x) => space.reduce((s, o) => plus(s, times(o.w, R(x(o)))), ZERO);
/** Every combination of the listed choices, each equally likely within its own list. */
function product(...lists) {
  let out = [{ w: R(1), v: [] }];
  for (const list of lists) out = out.flatMap((o) => list.map((item) => ({ w: times(o.w, R(1, list.length)), v: [...o.v, item] })));
  return out;
}
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const DIE = range(1, 6);
/** n·P(T = n) added up for a waiting time T given by `pFirst(n)`. */
const seriesMean = (pFirst, terms = 4000) => {
  let s = 0;
  for (let n = 1; n <= terms; n++) s += n * pFirst(n);
  return s;
};

/** An option's value: "3/8", "₹5", "₹10/3 gain", "₹5 loss". */
function optionValue(text) {
  const m = /^₹?([\d/]+)(?:\s+(gain|loss))?$/.exec(text.trim());
  if (!m) return null;
  const [n, d = '1'] = m[1].split('/');
  return R((m[2] === 'loss' ? -1 : 1) * Number(n), Number(d));
}

/* ------------------------- hand-written questions ------------------------- */

const SPECS = [
  {
    id: 'q-001',
    texts: ['pack of 52', 'face card', 'king'],
    solve: () => {
      const cards = product(range(1, 13), [0, 1, 2, 3]);
      return given(cards, (o) => o.v[0] === 13, (o) => o.v[0] >= 11);
    }
  },
  {
    id: 'q-002',
    texts: ['40 students', '24 are girls', '15 of the girls and 6 of the boys', 'girl'],
    solve: () => {
      const students = product([
        ...range(1, 15).map(() => ['girl', true]),
        ...range(1, 9).map(() => ['girl', false]),
        ...range(1, 6).map(() => ['boy', true]),
        ...range(1, 10).map(() => ['boy', false])
      ]);
      expect(students).toHaveLength(40);
      return given(students, (o) => o.v[0][0] === 'girl', (o) => o.v[0][1]);
    }
  },
  {
    id: 'q-003',
    texts: ['independent', 'P(A) = 1/3', 'P(B) = 1/4', 'P(A or B)'],
    solve: () => {
      const space = product([0, 1, 2], [0, 1, 2, 3]);
      const A = (o) => o.v[0] === 0;
      const B = (o) => o.v[1] === 0;
      expect(same(P(space, (o) => A(o) && B(o)), times(P(space, A), P(space, B)))).toBe(true);
      return P(space, (o) => A(o) || B(o));
    }
  },
  {
    id: 'q-004',
    texts: ['P(A) = 2/5', 'P(B) = 1/2', 'P(A and B) = 1/5'],
    solve: () => {
      const independent = same(R(1, 5), times(R(2, 5), R(1, 2)));
      const exclusive = same(R(1, 5), ZERO);
      return `A and B are ${independent && exclusive ? 'both independent and mutually exclusive' : independent ? 'independent but not mutually exclusive' : exclusive ? 'mutually exclusive but not independent' : 'neither independent nor mutually exclusive'}`;
    }
  },
  {
    id: 'q-005',
    texts: ['fair die', '₹18 if it shows 6', '₹6 if it shows 4 or 5', 'expected winnings'],
    solve: () => E(product(DIE), (o) => (o.v[0] === 6 ? 18 : o.v[0] >= 4 ? 6 : 0))
  },
  {
    id: 'q-006',
    texts: ['probability 2/5', 'until she scores', 'expected number of throws'],
    float: true,
    solve: () => seriesMean((n) => (2 / 5) * (3 / 5) ** (n - 1))
  },
  {
    id: 'q-007',
    texts: ['rolled 12 times', '5 or a 6'],
    solve: () => {
      // The whole binomial distribution, term by term.
      let s = ZERO;
      let c = 1;
      for (let k = 0; k <= 12; k++) {
        s = plus(s, times(R(k * c * 2 ** (12 - k)), R(1, 3 ** 12)));
        c = (c * (12 - k)) / (k + 1);
      }
      return s;
    }
  },
  {
    id: 'q-008',
    texts: ['3 white and 2 black', '2 white and 6 black', 'chosen at random', 'white'],
    solve: () => {
      const balls = [
        ...['w', 'w', 'w', 'b', 'b'].map((c) => ({ w: R(1, 10), c })),
        ...['w', 'w', 'b', 'b', 'b', 'b', 'b', 'b'].map((c) => ({ w: R(1, 16), c }))
      ];
      return P(balls, (o) => o.c === 'w');
    },
    figureTotal: true
  },
  {
    id: 'q-009',
    texts: ['1 person in 50', '9 out of 10 carriers', '1 in 10 people who do not', 'tests positive'],
    solve: () => {
      const people = [];
      for (let i = 0; i < 500; i++) {
        const carrier = i < 10;
        const positive = carrier ? i < 9 : i < 10 + 49;
        people.push({ w: R(1, 500), carrier, positive });
      }
      return given(people, (o) => o.carrier, (o) => o.positive);
    }
  },
  {
    id: 'q-010',
    texts: ['4 times out of 5', 'fair die', 'only whether it shows a six', 'says it is a six'],
    solve: () => {
      const space = product(DIE, range(1, 5));
      const six = (o) => o.v[0] === 6;
      const says = (o) => (o.v[1] <= 4 ? six(o) : !six(o));
      return given(space, six, says);
    }
  },
  {
    id: 'q-011',
    texts: ['two fair coins', 'Two heads win ₹48', 'exactly one head wins ₹12', 'fair'],
    solve: () => E(product(['H', 'T'], ['H', 'T']), (o) => [48, 12, 0][o.v.filter((x) => x === 'T').length])
  },
  {
    id: 'q-012',
    texts: ['Two fair dice', 'first die shows 6', 'total is 7', 'total is 12'],
    solve: (q) => {
      const space = product(DIE, DIE);
      const ev = { A: (o) => o.v[0] === 6, B: (o) => o.v[0] + o.v[1] === 7, C: (o) => o.v[0] + o.v[1] === 12 };
      const indep = (x, y) => same(P(space, (o) => ev[x](o) && ev[y](o)), times(P(space, ev[x]), P(space, ev[y])));
      const excl = (x, y) => same(P(space, (o) => ev[x](o) && ev[y](o)), ZERO);
      const truth = q.options.filter((o) => {
        const m = /^([ABC]) and ([ABC]) are (independent|mutually exclusive)$/.exec(o.text);
        return m[3] === 'independent' ? indep(m[1], m[2]) : excl(m[1], m[2]);
      });
      expect(truth).toHaveLength(1);
      return truth[0].text;
    }
  },
  {
    id: 'q-013',
    texts: ['Five letters', 'five addressed envelopes', 'expected number'],
    solve: () => {
      const perms = (list) => (list.length ? list.flatMap((x, i) => perms([...list.slice(0, i), ...list.slice(i + 1)]).map((p) => [x, ...p])) : [[]]);
      const all = perms([0, 1, 2, 3, 4]);
      expect(all).toHaveLength(120);
      return R(all.reduce((s, p) => s + p.filter((x, i) => x === i).length, 0), 120);
    }
  },
  {
    id: 'q-014',
    texts: ['Two fair dice', '9 or more', 'expected number of throws'],
    float: true,
    solve: () => {
      const p = product(DIE, DIE).filter((o) => o.v[0] + o.v[1] >= 9).length / 36;
      return seriesMean((n) => p * (1 - p) ** (n - 1));
    }
  },
  {
    id: 'q-015',
    texts: ['2 red and 3 blue', '4 red and 1 blue', '3 red and 3 blue', '1 means X, 2 or 3 means Y', 'urn Y'],
    solve: () => {
      const urns = { X: 'rrbbb', Y: 'rrrrb', Z: 'rrrbbb' };
      const space = DIE.flatMap((face) => {
        const urn = face === 1 ? 'X' : face <= 3 ? 'Y' : 'Z';
        return [...urns[urn]].map((c) => ({ w: R(1, 6 * urns[urn].length), urn, c }));
      });
      return given(space, (o) => o.urn === 'Y', (o) => o.c === 'r');
    },
    figureTotal: true
  },
  {
    id: 'q-016',
    texts: ['1 person in 10', '4 out of 5', '1 in 10 people who do not', 'twice', 'both results are positive'],
    solve: () => {
      // Person (10 equally likely, 1 ill) × two independent test "moods" out of 10.
      const space = product(range(1, 10), range(1, 10), range(1, 10));
      const ill = (o) => o.v[0] === 1;
      const positive = (o, mood) => (ill(o) ? mood <= 8 : mood <= 1);
      return given(space, ill, (o) => positive(o, o.v[1]) && positive(o, o.v[2]));
    }
  },
  {
    id: 'q-017',
    texts: ['pay ₹10', 'two fair dice', '₹60 for a doublet', '₹20 for a total of 7', 'expected gain'],
    solve: () => E(product(DIE, DIE), (o) => (o.v[0] === o.v[1] ? 60 : o.v[0] + o.v[1] === 7 ? 20 : 0) - 10)
  },
  {
    id: 'q-018',
    texts: ['rolled three times', 'different faces'],
    solve: () => E(product(DIE, DIE, DIE), (o) => new Set(o.v).size)
  },
  {
    id: 'q-019',
    texts: ['one of 3 different stickers', 'all 3 stickers'],
    float: true,
    solve: () => {
      // Step the chain packet by packet: dist[k] = chance of holding k stickers.
      let dist = [1, 0, 0, 0];
      let mean = 0;
      for (let t = 1; t <= 3000; t++) {
        const next = [0, 0, 0, 0];
        for (let k = 0; k < 3; k++) {
          next[k] += dist[k] * (k / 3);
          next[k + 1] += dist[k] * ((3 - k) / 3);
        }
        mean += t * next[3];
        next[3] = 0;
        dist = next;
      }
      return mean;
    }
  },
  {
    id: 'q-020',
    texts: ['fair coin', '3 times in 4', '4 times in 5', 'Both say', 'heads'],
    solve: () => {
      const space = product(['H', 'T'], range(1, 4), range(1, 5));
      const sayA = (o) => (o.v[1] <= 3 ? o.v[0] : o.v[0] === 'H' ? 'T' : 'H');
      const sayB = (o) => (o.v[2] <= 4 ? o.v[0] : o.v[0] === 'H' ? 'T' : 'H');
      return given(space, (o) => o.v[0] === 'H', (o) => sayA(o) === 'H' && sayB(o) === 'H');
    }
  },
  {
    id: 'q-021',
    texts: ['two heads come up one after the other', 'expected number of tosses'],
    float: true,
    solve: () => {
      // run[k] = chance of a current run of k heads (k = 0, 1) with no HH yet.
      let run = [1, 0];
      let mean = 0;
      for (let n = 1; n <= 3000; n++) {
        const done = run[1] / 2;
        run = [(run[0] + run[1]) / 2, run[0] / 2];
        mean += n * done;
      }
      return mean;
    }
  }
].map((spec) => ({ ...spec, id: `${TOPIC}-${spec.id}` }));

const keyedText = (q) => q.options.find((o) => o.id === q.correctAnswer[0]).text;

function inOrder(text, parts) {
  let from = 0;
  for (const part of parts) {
    const at = text.indexOf(part, from);
    if (at < 0) return part;
    from = at + part.length;
  }
  return null;
}

/** The options equal to `answer` (an exact rational, a float, or option text). */
function matching(q, answer, float) {
  if (typeof answer === 'string') return q.options.filter((o) => o.text === answer);
  if (float) return q.options.filter((o) => optionValue(o.text) && Math.abs(optionValue(o.text)[0] / optionValue(o.text)[1] - answer) < 1e-9);
  return q.options.filter((o) => optionValue(o.text) && same(optionValue(o.text), answer));
}

describe('hand-written expectation-bayes questions', () => {
  for (const spec of SPECS) {
    it(`${spec.id}: the printed question is the one solved, and the keyed answer is the only one`, () => {
      const q = questionRepository.getById(spec.id);
      expect(q, spec.id).toBeTruthy();
      expect(inOrder(q.question, spec.texts), spec.id).toBeNull();
      const answer = spec.solve(q);
      const hits = matching(q, answer, spec.float);
      expect(hits.map((o) => o.text), spec.id).toHaveLength(1);
      expect(q.correctAnswer, spec.id).toEqual([hits[0].id]);
      expect(new Set(q.options.map((o) => o.text)).size).toBe(q.options.length);
      // The explanation names the right answer and goes through every wrong option.
      for (const option of q.options) {
        if (/^[ABC] and [ABC] are /.test(option.text)) continue;
        expect(q.explanation, `${spec.id}: ${option.text}`).toContain(option.text.replace(/^₹|\s+(gain|loss)$/g, ''));
      }
      expect(q.commonMistakes, spec.id).toHaveLength(2);
      if (spec.figureTotal) {
        expect(probTreeProblems(q.figure), spec.id).toEqual([]);
        // The tree drawn is the question's: its marked paths add up to the evidence's chance.
        const evidence = { [`${TOPIC}-q-008`]: answer, [`${TOPIC}-q-015`]: R(7, 12) }[spec.id];
        const total = markedTotal(q.figure);
        expect(same([total.n, total.d], evidence), spec.id).toBe(true);
      }
    });
  }

  it('cover the topic: 7 of each difficulty, every answer letter at least 3 times, and a lesson with checks, a tree, the simulation and a link to Probability', () => {
    const qs = questionRepository.getByTopic(TOPIC);
    expect(qs.map((q) => q.id).sort()).toEqual(SPECS.map((s) => s.id).sort());
    for (const d of ['easy', 'medium', 'complex']) expect(qs.filter((q) => q.difficulty === d).length, d).toBe(7);
    for (const letter of ['a', 'b', 'c', 'd']) expect(qs.filter((q) => q.correctAnswer[0] === letter).length, letter).toBeGreaterThanOrEqual(3);
    const lesson = levelRepository.getById(`${TOPIC}-level-0`).lesson.blocks;
    expect(lesson.filter((b) => b.type === 'check').length).toBeGreaterThanOrEqual(3);
    expect(lesson.some((b) => b.type === 'simulation' && b.simulationId === 'bayes-tree')).toBe(true);
    expect(lesson.some((b) => b.type === 'figure' && b.figure.type === 'probtree')).toBe(true);
    expect(lesson.filter((b) => b.topicLink).map((b) => b.topicLink)).toEqual(['probability']);
    expect(topicRepository.getById(TOPIC).sortOrder).toBe(67.5);
  });

  it('keeps every answer an exact fraction or a whole number of rupees', () => {
    for (const q of questionRepository.getByTopic(TOPIC)) {
      for (const o of q.options) {
        if (/^A and B|^B and C|^A and C/.test(o.text)) continue;
        expect(optionValue(o.text), `${q.id}: ${o.text}`).not.toBeNull();
      }
    }
  });
});

/* ------------------------- fractions and trees ------------------------- */

describe('fractions and probability trees', () => {
  it('reduce, print and read fractions', () => {
    expect(F(6, 8)).toEqual({ n: 3, d: 4 });
    expect(F(3, -6)).toEqual({ n: -1, d: 2 });
    expect(fracText(F(-1, 6))).toBe('−1/6');
    expect(fracText(F(12, 4))).toBe('3');
    expect(parseFrac('9/58')).toEqual({ n: 9, d: 58 });
    expect(parseFrac('−1/6')).toEqual({ n: -1, d: 6 });
    expect(parseFrac('two')).toBeNull();
  });

  it('multiply along the paths and add the marked ones', () => {
    const tree = questionRepository.getById(`${TOPIC}-q-015`).figure;
    const paths = leafPaths(tree.branches);
    expect(paths).toHaveLength(6);
    expect(paths.map((p) => fracText(p.product))).toEqual(['1/15', '1/10', '4/15', '1/15', '1/4', '1/4']);
    expect(fracText(markedTotal(tree))).toBe('7/12');
  });

  it('flag trees that cannot be drawn or do not add up', () => {
    const leaf = (label, p, extra = {}) => ({ label, p, ...extra });
    expect(probTreeProblems({ branches: [leaf('A', '1/2'), leaf('B', '1/3')] })[0]).toMatch(/add up to 5\/6/);
    expect(probTreeProblems({ branches: [leaf('A', '1/2'), leaf('B', '?'), leaf('C', '?')] })[0]).toMatch(/at most one/);
    expect(probTreeProblems({ branches: [leaf('A', '1'), leaf('B', '?')] })[0]).toMatch(/already add up/);
    expect(probTreeProblems({ branches: [leaf('A very long label', '1/2'), leaf('B', '1/2')] })[0]).toMatch(/at most 14/);
    expect(probTreeProblems({ branches: [leaf('A', '1/2'), leaf('B', '1/2')], products: true })).toEqual([]);
    expect(probTreeProblems({ branches: [leaf('A', '1/2'), leaf('B', '?')], products: true })[0]).toMatch(/path products/);
    const kids = [leaf('x', '1/3'), leaf('y', '1/3'), leaf('z', '1/3')];
    expect(probTreeProblems({ branches: [1, 2, 3, 4].map((i) => leaf(`S${i}`, '1/4', { children: kids })) })[0]).toMatch(/at most 9 leaves/);
    expect(probTreeProblems({ branches: [leaf('A', '1/2', { children: kids, mark: true }), leaf('B', '1/2', { children: kids })] })[0]).toMatch(/only leaves/);
    expect(probTreeProblems({ branches: [leaf('A', '1/2', { children: kids }), leaf('B', '1/2')] })[0]).toMatch(/same number of levels/);
    expect(probTreeProblems({ stages: ['One'], branches: [leaf('A', '1/2', { children: kids }), leaf('B', '1/2', { children: kids })] })[0]).toMatch(/stages/);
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
  appendChild(child) {
    this.children.push(child);
    return child;
  }
}
const all = (node, tag) => [...(node.tagName === tag ? [node] : []), ...node.children.flatMap((ch) => (ch instanceof FakeNode ? all(ch, tag) : []))];

function allFigures() {
  const out = questionRepository.getByTopic(TOPIC).filter((q) => q.figure).map((q) => [q.id, q.figure]);
  for (const block of levelRepository.getById(`${TOPIC}-level-0`).lesson.blocks) if (block.type === 'figure') out.push([block.title, block.figure]);
  for (let seed = 1; seed <= 5; seed++) out.push([`generated ${seed}`, buildInstance(getTemplate('eb-gen-test-bayes'), seed).question.figure]);
  return out;
}

/** Every drawn text's box (estimated at the figure's character width) stays inside the picture. */
function checkInside(svg, where) {
  const [, , w, h] = svg.attrs.viewBox.split(' ').map(Number);
  for (const node of [...all(svg, 'line'), ...all(svg, 'circle'), ...all(svg, 'rect')]) {
    for (const key of ['x1', 'x2', 'cx', 'x']) if (key in node.attrs) expect(Number(node.attrs[key]), `${where} ${node.tagName}.${key}`).toBeGreaterThanOrEqual(0);
    for (const key of ['x1', 'x2', 'cx', 'x']) if (key in node.attrs) expect(Number(node.attrs[key]), `${where} ${node.tagName}.${key}`).toBeLessThanOrEqual(w);
    for (const key of ['y1', 'y2', 'cy', 'y']) if (key in node.attrs) expect(Number(node.attrs[key]), `${where} ${node.tagName}.${key}`).toBeGreaterThanOrEqual(0);
    for (const key of ['y1', 'y2', 'cy', 'y']) if (key in node.attrs) expect(Number(node.attrs[key]), `${where} ${node.tagName}.${key}`).toBeLessThanOrEqual(h);
  }
  for (const t of all(svg, 'text')) {
    const x = Number(t.attrs.x);
    const half = (t.textContent.length * 7.6) / 2;
    const [from, to] = t.attrs['text-anchor'] === 'middle' ? [x - half, x + half] : [x, x + 2 * half];
    expect(from, `${where} "${t.textContent}"`).toBeGreaterThanOrEqual(0);
    expect(to, `${where} "${t.textContent}"`).toBeLessThanOrEqual(w + 1);
    expect(Number(t.attrs.y), `${where} "${t.textContent}"`).toBeLessThanOrEqual(h);
  }
}

describe('probability tree figures', () => {
  beforeAll(() => {
    vi.stubGlobal('Node', FakeNode);
    vi.stubGlobal('document', { createElementNS: (ns, tag) => new FakeNode(tag), createElement: (tag) => new FakeNode(tag), createTextNode: (text) => ({ text }) });
  });
  afterAll(() => vi.unstubAllGlobals());

  it('are valid and draw every branch, probability and marked leaf inside the frame', () => {
    const figures = allFigures();
    expect(figures.length).toBeGreaterThanOrEqual(8);
    for (const [where, figure] of figures) {
      expect(probTreeProblems(figure), where).toEqual([]);
      const svg = renderProbTree(figure);
      checkInside(svg, where);
      const paths = leafPaths(figure.branches);
      const nodes = paths.length + figure.branches.filter((b) => b.children).length;
      expect(all(svg, 'line'), where).toHaveLength(nodes);
      expect(all(svg, 'text').filter((t) => String(t.attrs.class).startsWith('pt-prob')), where).toHaveLength(nodes);
      expect(all(svg, 'rect').filter((r) => r.attrs.class === 'pt-mark'), where).toHaveLength(paths.filter((p) => p.mark).length);
      if (figure.products) expect(all(svg, 'text').filter((t) => String(t.attrs.class).startsWith('pt-product')).map((t) => t.textContent), where).toEqual(paths.map((p) => `= ${fracText(p.product)}`));
    }
  });

  it('draws the simulation\'s forward and reversed trees', () => {
    const sim = getSimulation('bayes-tree');
    const { plot } = run(sim, { ...initialValues(sim), grow: 'reverse' }).result;
    const fig = drawFinalReasoningPlot(plot);
    const svgs = all(fig, 'svg');
    expect(svgs).toHaveLength(2);
    for (const svg of svgs) checkInside(svg, 'simulation');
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
    check(question, question.parameters);
  }
  expect(built, templateId).toBe(seeds);
}
/** The keyed option is the only option equal to the rational `answer`. */
function onlyKeyed(q, answer) {
  expect(q.options.filter((o) => same(optionValue(o.text), answer)).map((o) => o.id), q.question).toEqual(q.correctAnswer);
}
const bayes = (prior, hit, falseHit) => over(times(prior, hit), plus(times(prior, hit), times(plus(R(1), times(R(-1), prior)), falseHit)));

describe('expectation-bayes generators', () => {
  it('registers seven templates, none of them a copy of the hard-tier bags template', () => {
    const ids = getTemplates().filter((t) => t.topicId === TOPIC).map((t) => t.id);
    expect(ids).toEqual(['eb-gen-test-bayes', 'eb-gen-liar', 'eb-gen-fair-price', 'eb-gen-distinct-faces', 'eb-gen-waiting', 'eb-gen-witnesses', 'eb-gen-total']);
  });

  it('eb-gen-test-bayes: Bayes, with a tree that matches the numbers', () => {
    each('eb-gen-test-bayes', 60, (q, { n, s, sd, f, fd }) => {
      onlyKeyed(q, bayes(R(1, n), R(s, sd), R(f, fd)));
      expect(probTreeProblems(q.figure)).toEqual([]);
      const t = markedTotal(q.figure);
      expect(same([t.n, t.d], plus(times(R(1, n), R(s, sd)), times(R(n - 1, n), R(f, fd))))).toBe(true);
      expect(q.question).toContain(`1 `);
      expect(q.question).toContain(`${s} in ${sd}`);
    });
  });

  it('eb-gen-liar: the true report\'s share', () => {
    const events = { 'whether it shows a six': R(1, 6), 'whether it shows a number above 4': R(1, 3), 'whether it is a spade': R(1, 4), 'whether it is an ace': R(1, 13), 'whether it shows a 1 or a 2': R(1, 3) };
    each('eb-gen-liar', 60, (q, { t, td }) => {
      const key = Object.keys(events).find((k) => q.question.includes(k));
      expect(key, q.question).toBeTruthy();
      onlyKeyed(q, bayes(events[key], R(t, td), R(td - t, td)));
    });
  });

  it('eb-gen-fair-price: a whole-rupee fee equal to the expected prize', () => {
    each('eb-gen-fair-price', 60, (q, { X, Y }) => {
      const m = /pays ₹(\d+) for (.+?), ₹(\d+) for (.+?), and nothing/.exec(q.question);
      expect([Number(m[1]), Number(m[3])]).toEqual([X, Y]);
      const faces = (words) => DIE.filter((f) => new RegExp(`\\b${f}\\b`).test(words.replace(/\(.*\)/, '').replace('a prime number', '2 3 5')));
      const fee = R(X * faces(m[2]).length + Y * faces(m[4]).length, 6);
      expect(fee[1]).toBe(1);
      onlyKeyed(q, fee);
    });
  });

  it('eb-gen-distinct-faces: n times the chance of one face, against a count of every sequence', () => {
    each('eb-gen-distinct-faces', 40, (q, { k, missing }) => {
      const n = /four-sided/.test(q.question) ? 4 : /eight-sided/.test(q.question) ? 8 : 6;
      expect(q.question).toContain(`rolled ${k} times`);
      const never = R((n - 1) ** k, n ** k);
      onlyKeyed(q, times(R(n), missing ? never : plus(R(1), times(R(-1), never))));
    });
  });

  it('eb-gen-waiting: 36 over the favourable count', () => {
    // The event's words, read back into a test of the pair (longest wording first, so "7 or more" is not read as "7").
    const tests = [
      [/the total is (\d+) or more/, (m) => ([a, b]) => a + b >= Number(m[1])],
      [/the total is (\d+)\./, (m) => ([a, b]) => a + b === Number(m[1])],
      [/a doublet/, () => ([a, b]) => a === b],
      [/at least one of them shows a six/, () => ([a, b]) => a === 6 || b === 6],
      [/both show odd numbers/, () => ([a, b]) => a % 2 && b % 2],
      [/a prime number/, () => ([a, b]) => [2, 3, 5, 7, 11].includes(a + b)],
      [/product of the two numbers is even/, () => ([a, b]) => (a * b) % 2 === 0],
      [/differ by exactly (\d)/, (m) => ([a, b]) => Math.abs(a - b) === Number(m[1])]
    ];
    each('eb-gen-waiting', 80, (q) => {
      const found = tests.map(([re, make]) => [re.exec(q.question), make]).filter(([m]) => m);
      expect(found, q.question).toHaveLength(1);
      const test = found[0][1](found[0][0]);
      const c = product(DIE, DIE).filter((o) => test(o.v)).length;
      onlyKeyed(q, R(36, c));
    });
  });

  it('eb-gen-witnesses: both truthful over both truthful or both lying', () => {
    each('eb-gen-witnesses', 40, (q, { a, b }) => {
      const both = times(R(...a), R(...b));
      const lies = times(R(a[1] - a[0], a[1]), R(b[1] - b[0], b[1]));
      onlyKeyed(q, over(both, plus(both, lies)));
    });
  });

  it('eb-gen-total: the two paths added, never the pooled balls', () => {
    each('eb-gen-total', 40, (q, { r1, b1, r2, b2 }) => {
      const answer = plus(times(R(1, 2), R(r1, r1 + b1)), times(R(1, 2), R(r2, r2 + b2)));
      onlyKeyed(q, answer);
      expect(same(answer, R(r1 + r2, r1 + b1 + r2 + b2))).toBe(false);
      for (const o of q.options) expect(optionValue(o.text)[0] <= optionValue(o.text)[1], o.text).toBe(true);
    });
  });
});

/* ------------------------------ the simulation ------------------------------ */

describe('bayes-tree simulation', () => {
  const sim = getSimulation('bayes-tree');
  const result = (values) => run(sim, { ...initialValues(sim), ...values }).result;

  it('gives Bayes\' answer for every story and many settings, with valid trees', () => {
    for (const scenario of ['test', 'factory', 'witness']) {
      for (const prior of [1, 7, 30, 50, 99]) {
        for (const hit of [1, 45, 90, 99]) {
          for (const falseRate of [1, 10, 60]) {
            for (const grow of ['one', 'two', 'paths', 'reverse']) {
              const r = result({ scenario, prior, hit, false: falseRate, grow });
              const other = scenario === 'witness' ? 100 - hit : falseRate;
              const want = bayes(R(prior, 100), R(hit, 100), R(other, 100));
              expect(r.numbers.posteriorText).toBe(want[1] === 1 ? `${want[0]}` : `${want[0]}/${want[1]}`);
              for (const { tree } of r.plot.trees) expect(probTreeProblems(tree), `${scenario} ${prior} ${hit} ${falseRate} ${grow}`).toEqual([]);
              expect(r.plot.trees).toHaveLength(grow === 'reverse' ? 2 : 1);
            }
          }
        }
      }
    }
  });

  it('reverses the tree: the posterior branch times P(evidence) is the forward path', () => {
    const r = result({ scenario: 'test', prior: 2, hit: 90, false: 10, grow: 'reverse' });
    const [forward, reversed] = r.plot.trees.map((t) => t.tree);
    expect(reversed.branches[0].p).toBe('29/250');
    expect(reversed.branches[0].children[0].p).toBe('9/58');
    expect(fracText(markedTotal(forward))).toBe('29/250');
    expect(r.numbers.posteriorText).toBe('9/58');
  });

  it('solves each task only with its own solution', () => {
    const start = initialValues(sim);
    expect(solvedTasks(sim, start, result({}).numbers)).toEqual([]);
    for (const task of sim.tasks) {
      const values = { ...start, ...task.solution };
      expect(solvedTasks(sim, values, result(values).numbers), task.id).toEqual([task.id]);
    }
    // Switching the story alone solves nothing.
    for (const scenario of ['factory', 'witness']) expect(solvedTasks(sim, { ...start, scenario }, result({ scenario }).numbers)).toEqual([]);
  });
});

/* ------------------------------ mock papers ------------------------------ */

describe('expectation-bayes in mock papers', () => {
  it('joins the sections of the exams that set it, without renaming any', () => {
    const sections = MOCK_PATTERNS.flatMap((p) => p.blueprint.filter((s) => s.topics.includes(TOPIC)).map((s) => `${p.id}: ${s.label}`));
    expect(sections.sort()).toEqual(['campus: Counting and probability', 'cat-qa: Modern maths', 'elitmus: Quantitative Ability', 'gate-ga: Two-mark questions', 'gre-quant: Section 1', 'gre-quant: Section 2', 'ipmat-indore: QA multiple choice'].sort());
  });
});
