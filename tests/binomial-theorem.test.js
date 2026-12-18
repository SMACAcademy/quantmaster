/**
 * Binomial theorem: the utilities (utils/binomial.js), the Pascal figure, the
 * generators, the simulation and every hand-written question.
 *
 * Each hand-written question is answered again here by multiplying the
 * expression out with the test's own BigInt polynomial code (no general-term
 * formula, nothing from utils/binomial.js), and the keyed option must be the
 * only option with that answer. The explanation must name every wrong option.
 */

import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';

import { getTemplate, getTemplates } from '../src/generators/index.js';
import { buildInstance } from '../src/generators/engine.js';
import { getSimulation } from '../src/simulations/index.js';
import { initialValues, run, solvedTasks } from '../src/simulations/core.js';
import { questionRepository, levelRepository, formulaRepository } from '../src/repositories/contentRepository.js';
import { MOCK_PATTERNS } from '../src/mock/patterns.js';
import {
  binom,
  coefficientOf,
  expandPower,
  asPolynomial,
  generalTerm,
  groupDigits,
  middleTerms,
  monomial,
  pascalFigureProblems,
  pascalRows,
  powMod,
  termCount
} from '../src/utils/binomial.js';
import { renderPascal } from '../src/components/pascalFigure.js';
import { drawFinalReasoningPlot } from '../src/components/reasoningPlotsFinal.js';

const TOPIC = 'binomial-theorem';

/* ----------------------- the test's own arithmetic ----------------------- */

/**
 * Polynomials in one or more letters: a Map from the exponents (joined with
 * commas) to a BigInt coefficient. `power` multiplies out one factor at a time.
 */
function times(left, right) {
  const out = new Map();
  for (const [ka, ca] of left) {
    for (const [kb, cb] of right) {
      const ea = ka.split(',').map(Number);
      const eb = kb.split(',').map(Number);
      const key = ea.map((e, i) => e + eb[i]).join();
      out.set(key, (out.get(key) || 0n) + ca * cb);
    }
  }
  for (const [k, c] of out) if (c === 0n) out.delete(k);
  return out;
}
function power(poly, n) {
  const width = [...poly.keys()][0].split(',').length;
  let acc = new Map([[Array(width).fill(0).join(), 1n]]);
  for (let i = 0; i < n; i++) acc = times(acc, poly);
  return acc;
}
/** A one-letter polynomial from [coefficient, power of x] pairs. */
const px = (...terms) => new Map(terms.map(([c, e]) => [String(e), BigInt(c)]));
/** Terms of a one-letter polynomial, highest power first: [[power, coef]]. */
const descending = (poly) => [...poly].map(([k, c]) => [Number(k), c]).sort((a, b) => b[0] - a[0]);
const coef = (poly, k) => poly.get(String(k)) || 0n;
const sumOf = (poly, keep = () => true) => [...poly].filter(([k]) => keep(Number(k))).reduce((s, [, c]) => s + c, 0n);

/** Indian grouping with a true minus sign, written independently of the app. */
function grouped(v) {
  const neg = v < 0n;
  let s = (neg ? -v : v).toString();
  if (s.length > 3) {
    let head = s.slice(0, -3);
    const tail = s.slice(-3);
    const parts = [];
    while (head.length > 2) {
      parts.unshift(head.slice(-2));
      head = head.slice(0, -2);
    }
    if (head) parts.unshift(head);
    s = `${parts.join(',')},${tail}`;
  }
  return `${neg ? '−' : ''}${s}`;
}
const SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const supText = (k) => String(k).split('').map((d) => SUPS[d]).join('');
function term(c, k) {
  if (k === 0) return grouped(c);
  const x = k === 1 ? 'x' : k > 0 ? `x${supText(k)}` : `x${supText(-k)}`;
  if (k < 0) return `${grouped(c)}/${x}`;
  if (c === 1n) return x;
  if (c === -1n) return `−${x}`;
  return `${grouped(c)}${x}`;
}
const ordinal = (k) => `${k}${k % 100 >= 11 && k % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] || 'th'}`;
const factorial = (n) => (n <= 1 ? 1n : BigInt(n) * factorial(n - 1));

/** The answer to each hand-written question, as the exact option text. */
const SOLVE = {
  'q-001': () => String(power(new Map([['1,0', 2n], ['0,1', -3n]]), 12).size),
  'q-002': () => String(power(new Map([['1,0', 1n], ['0,1', 1n]]), 7).get('4,3')),
  'q-003': () => {
    const [k, c] = descending(power(px([1, 1], [2, 0]), 6))[3];
    return term(c, k);
  },
  'q-004': () => grouped(coef(power(px([1, 0], [-2, 1]), 8), 2)),
  'q-005': () => grouped(sumOf(power(px([3, 1], [-1, 0]), 5))),
  'q-006': () => {
    const count = power(px([2, 1], [3, 0]), 9).size;
    expect(count % 2).toBe(0);
    return `The ${ordinal(count / 2)} and ${ordinal(count / 2 + 1)} terms`;
  },
  'q-007': () => String(7n ** 101n % 8n),
  'q-008': () => grouped(coef(power(px([2, 2], [-1, -1]), 8), 4)),
  'q-009': () => grouped(coef(power(px([1, 2], [2, -1]), 6), 0)),
  'q-010': () => {
    const terms = descending(power(px([2, 1], [-3, 0]), 6));
    const [k, c] = terms[(terms.length - 1) / 2];
    return term(c, k);
  },
  'q-011': () => grouped([...power(px([1, 0], [1, 1]), 11).values()].reduce((m, c) => (c > m ? c : m), 0n)),
  'q-012': () => {
    const hits = [];
    for (let n = 1; n <= 20; n++) if (sumOf(power(px([1, 0], [1, 1]), n)) === 4096n) hits.push(n);
    expect(hits).toHaveLength(1);
    const terms = descending(power(px([1, 0], [1, 1]), hits[0]));
    return grouped(terms[(terms.length - 1) / 2][1]);
  },
  'q-013': () => String(power(new Map([['1,0,0', 1n], ['0,1,0', 1n], ['0,0,1', 1n]]), 10).size),
  'q-014': () => String(5n ** 99n % 13n),
  'q-015': () => grouped(coef(times(px([1, 0], [2, 1]), power(px([1, 0], [-1, 1]), 8)), 4)),
  'q-016': () => {
    const terms = descending(power(px([1, 3], [-2, -2]), 10));
    const at = terms.findIndex(([k]) => k === 0);
    return `The ${ordinal(at + 1)} term, ${grouped(terms[at][1])}`;
  },
  'q-017': () => grouped(sumOf(power(px([2, 1], [-1, 0]), 7), (k) => k % 2 === 0)),
  'q-018': () => {
    const hits = [];
    for (let n = 5; n <= 60; n++) {
      const terms = descending(power(px([1, 0], [1, 1]), n)).reverse(); // ascending powers: T1, T2, …
      if (terms[5][1] === 2n * terms[4][1]) hits.push(n);
    }
    expect(hits).toHaveLength(1);
    return String(hits[0]);
  },
  'q-019': () => String(power(px([1, 2], [1, 0], [1, -2]), 5).size),
  'q-020': () => String(11n ** 56n % 100n).padStart(2, '0'),
  'q-021': () => {
    let total = 0n;
    for (const [k, c] of power(px([1, 0], [1, 1]), 10)) total += c * 2n ** BigInt(k);
    return grouped(total);
  }
};

/** Expressions each question must print, in order. */
const TEXTS = {
  'q-001': ['(2x − 3y)¹²'],
  'q-002': ['row 0 to row 7', 'a⁴b³', '(a + b)⁷'],
  'q-003': ['4th term', '(x + 2)⁶'],
  'q-004': ['x²', '(1 − 2x)⁸'],
  'q-005': ['(3x − 1)⁵'],
  'q-006': ['(2x + 3)⁹'],
  'q-007': ['7¹⁰¹', 'divided by 8'],
  'q-008': ['x⁴', '(2x² − 1/x)⁸'],
  'q-009': ['independent of x', '(x² + 2/x)⁶'],
  'q-010': ['middle term', '(2x − 3)⁶'],
  'q-011': ['greatest binomial coefficient', '(1 + x)¹¹'],
  'q-012': ['(1 + x)ⁿ', '4,096', 'middle term'],
  'q-013': ['(a + b + c)¹⁰'],
  'q-014': ['5⁹⁹', 'divided by 13'],
  'q-015': ['x⁴', '(1 + 2x)(1 − x)⁸'],
  'q-016': ['(x³ − 2/x²)¹⁰', 'independent of x'],
  'q-017': ['(2x − 1)⁷', 'even powers'],
  'q-018': ['(1 + x)ⁿ', '6th term is twice', '5th term'],
  'q-019': ['(x² + 1 + 1/x²)⁵'],
  'q-020': ['last two digits', '11⁵⁶'],
  'q-021': ['¹⁰C₀ + 2 × ¹⁰C₁ + 2² × ¹⁰C₂', '2¹⁰ × ¹⁰C₁₀']
};

function inOrder(text, parts) {
  let from = 0;
  for (const part of parts) {
    const at = text.indexOf(part, from);
    if (at < 0) return part;
    from = at + part.length;
  }
  return null;
}

/* ------------------------------ utilities ------------------------------ */

describe('binomial utilities', () => {
  it('give ⁿCᵣ exactly, beyond the safe range of Number', () => {
    for (let n = 0; n <= 70; n += 7) for (let r = 0; r <= n; r += 3) expect(binom(n, r), `${n} ${r}`).toBe(factorial(n) / (factorial(r) * factorial(n - r)));
    expect(binom(100, 50)).toBe(100891344545564193334812497256n);
    expect(binom(5, 7)).toBe(0n);
    expect(pascalRows(6)[6]).toEqual([1, 6, 15, 20, 15, 6, 1]);
  });

  it('agree with multiplying out: general term, coefficient and expansion', () => {
    for (const [a, p, b, q] of [[2, 2, -1, -1], [1, 3, -2, -2], [3, 1, 2, 0], [1, 1, 1, -1]]) {
      for (const n of [1, 4, 7, 10]) {
        const mine = power(px([a, p], [b, q]), n);
        const theirs = expandPower(asPolynomial({ a, p, b, q }), n);
        expect(theirs.size, `${a} ${p} ${b} ${q} ${n}`).toBe(mine.size);
        for (const [k, c] of mine) {
          expect(theirs.get(Number(k))).toBe(c);
          expect(coefficientOf({ a, p, b, q }, n, Number(k))).toBe(c);
        }
        for (let r = 0; r <= n; r++) {
          const t = generalTerm({ a, p, b, q }, n, r);
          expect(coef(mine, t.power)).toBe(t.coef);
        }
      }
    }
  });

  it('find remainders, middle terms and term counts', () => {
    for (const [b, e, m] of [[7, 101, 8], [5, 99, 13], [11, 56, 100], [2, 1000, 17], [123, 4567, 89]]) expect(powMod(b, e, m)).toBe(Number(BigInt(b) ** BigInt(e) % BigInt(m)));
    expect(middleTerms(10)).toEqual([6]);
    expect(middleTerms(9)).toEqual([5, 6]);
    expect(termCount(10, 3)).toBe(66);
    expect(termCount(6, 4)).toBe(84);
    expect(groupDigits(-1234567n)).toBe(grouped(-1234567n));
    expect(monomial(-56n, -2)).toBe('−56/x²');
    expect(monomial(-1n, 3)).toBe('−x³');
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
const textOf = (node) => node.attrs.text ?? node.textContent ?? node.children.map((c) => c.text || '').join('');

function allFigures() {
  const out = questionRepository.getByTopic(TOPIC).filter((q) => q.figure).map((q) => [q.id, q.figure]);
  for (const block of levelRepository.getById(`${TOPIC}-level-0`).lesson.blocks) if (block.type === 'figure') out.push([block.title, block.figure]);
  return out;
}

describe('Pascal figures', () => {
  beforeAll(() => {
    vi.stubGlobal('Node', FakeNode);
    vi.stubGlobal('document', { createElementNS: (ns, tag) => new FakeNode(tag), createElement: (tag) => new FakeNode(tag), createTextNode: (text) => ({ text }) });
  });
  afterAll(() => vi.unstubAllGlobals());

  it('are valid, draw every entry inside their frame, and hide only what they say', () => {
    const figures = allFigures();
    expect(figures.length).toBeGreaterThanOrEqual(2);
    for (const [where, figure] of figures) {
      expect(pascalFigureProblems(figure), where).toEqual([]);
      const svg = renderPascal(figure);
      const [, , w, h] = svg.attrs.viewBox.split(' ').map(Number);
      for (const node of [...all(svg, 'circle'), ...all(svg, 'text')]) {
        const x = Number(node.attrs.x ?? node.attrs.cx);
        const y = Number(node.attrs.y ?? node.attrs.cy);
        const r = Number(node.attrs.r || 0);
        expect(x - r, where).toBeGreaterThanOrEqual(0);
        expect(x + r, where).toBeLessThanOrEqual(w);
        expect(y - r, where).toBeGreaterThanOrEqual(0);
        expect(y + r, where).toBeLessThanOrEqual(h);
      }
      const numbers = all(svg, 'text').filter((t) => String(t.attrs.class).startsWith('pascal-num'));
      expect(numbers, where).toHaveLength(((figure.rows + 1) * (figure.rows + 2)) / 2);
      expect(numbers.filter((t) => textOf(t) === '?'), where).toHaveLength((figure.hidden || []).length);
      // Every number shown is the right entry: the k-th shown number of row n is ⁿCₖ.
      const shown = numbers.map(textOf);
      let i = 0;
      for (let n = 0; n <= figure.rows; n++) {
        for (let r = 0; r <= n; r++, i++) {
          const hidden = (figure.hidden || []).some(([hn, hr]) => hn === n && hr === r);
          expect(shown[i], `${where} row ${n} entry ${r}`).toBe(hidden ? '?' : String(factorial(n) / (factorial(r) * factorial(n - r))));
        }
      }
    }
  });

  it('flag broken figures', () => {
    expect(pascalFigureProblems({ type: 'pascal', rows: 15 })[0]).toMatch(/2 to 12/);
    expect(pascalFigureProblems({ type: 'pascal', rows: 5, hidden: [[5, 6]] })[0]).toMatch(/not in rows/);
    expect(pascalFigureProblems({ type: 'pascal', rows: 5, highlight: [[6, 1]] })[0]).toMatch(/not in rows/);
  });

  it('draw the simulation’s triangle with one entry highlighted and its two parents ringed', () => {
    const sim = getSimulation('binomial-builder');
    const { plot } = run(sim, { ...initialValues(sim), n: 7, r: 3 }).result;
    const svg = all(drawFinalReasoningPlot(plot), 'svg')[0];
    expect(all(svg, 'circle').filter((c) => c.attrs.class === 'pascal-hi')).toHaveLength(1);
    expect(all(svg, 'circle').filter((c) => c.attrs.class === 'pascal-ring')).toHaveLength(2);
    expect(all(svg, 'text').filter((t) => String(t.attrs.class).startsWith('pascal-num'))).toHaveLength(36);
  });
});

/* ------------------------- hand-written questions ------------------------- */

describe('hand-written binomial-theorem questions', () => {
  for (const [suffix, solve] of Object.entries(SOLVE)) {
    const id = `${TOPIC}-${suffix}`;
    it(`${id}: the printed question is the one solved, and the keyed answer is the only one`, () => {
      const q = questionRepository.getById(id);
      expect(q, id).toBeTruthy();
      expect(inOrder(q.question, TEXTS[suffix]), id).toBeNull();
      const answer = solve();
      const matching = q.options.filter((o) => o.text === answer);
      expect(matching.map((o) => o.text), `${id} expects ${answer}`).toHaveLength(1);
      expect(q.correctAnswer, id).toEqual([matching[0].id]);
      expect(new Set(q.options.map((o) => o.text)).size).toBe(q.options.length);
      expect(q.options).toHaveLength(4);
      // Every wrong option is named in the explanation.
      const explanation = q.explanation.toLowerCase();
      for (const option of q.options.filter((o) => o.id !== matching[0].id)) {
        const text = option.text.toLowerCase();
        const tail = text.split(', ').pop();
        expect(explanation.includes(text) || explanation.includes(tail), `${id}: ${option.text}`).toBe(true);
      }
      expect(q.commonMistakes.length, id).toBe(2);
      expect(q.explanation.length, id).toBeGreaterThan(150);
      for (const formulaId of q.formulaIds) expect(formulaRepository.getById(formulaId), formulaId).toBeTruthy();
    });
  }

  it('show the hidden entry of the Pascal question as a sum of the two above it', () => {
    const q = questionRepository.getById(`${TOPIC}-q-002`);
    expect(q.figure.hidden).toEqual([[7, 3], [7, 4]]);
    const row6 = pascalRows(6)[6];
    expect(String(row6[2] + row6[3])).toBe(SOLVE['q-002']());
  });

  it('cover the topic: 7 of each difficulty, every answer letter at least 3 times, and a lesson with checks and the simulation', () => {
    const qs = questionRepository.getByTopic(TOPIC);
    expect(qs).toHaveLength(21);
    expect(qs.map((q) => q.id.slice(TOPIC.length + 1)).sort()).toEqual(Object.keys(SOLVE).sort());
    for (const d of ['easy', 'medium', 'complex']) expect(qs.filter((q) => q.difficulty === d).length, d).toBe(7);
    for (const letter of ['a', 'b', 'c', 'd']) expect(qs.filter((q) => q.correctAnswer[0] === letter).length, letter).toBeGreaterThanOrEqual(3);
    const lesson = levelRepository.getById(`${TOPIC}-level-0`).lesson.blocks;
    expect(lesson.filter((b) => b.type === 'check').length).toBeGreaterThanOrEqual(3);
    expect(lesson.some((b) => b.type === 'simulation' && b.simulationId === 'binomial-builder')).toBe(true);
    expect(lesson.some((b) => /Remainders and Cyclicity/.test(b.body || ''))).toBe(true);
  });
});

/* ------------------------------ generators ------------------------------ */

function each(templateId, seeds, check) {
  const template = getTemplate(templateId);
  let built = 0;
  for (let seed = 1; built < seeds && seed < seeds * 8; seed++) {
    const { question } = buildInstance(template, seed);
    if (!question) continue;
    built += 1;
    check(question, question.parameters);
  }
  expect(built, templateId).toBe(seeds);
}
const keyedText = (q) => q.options.find((o) => o.id === q.correctAnswer[0]).text;
function onlyKeyed(q, answer) {
  expect(q.options.filter((o) => o.text === answer).map((o) => o.id)).toEqual(q.correctAnswer);
}

describe('binomial-theorem generators', () => {
  it('are registered for the topic', () => {
    expect(getTemplates().filter((t) => t.topicId === TOPIC).map((t) => t.id)).toEqual([
      'bt-gen-general-term',
      'bt-gen-coefficient',
      'bt-gen-independent',
      'bt-gen-parity-sum',
      'bt-gen-middle',
      'bt-gen-term-count',
      'bt-gen-remainder'
    ]);
  });

  it('bt-gen-general-term: the named term, counted in descending powers', () => {
    each('bt-gen-general-term', 80, (q, { a, b, n, r }) => {
      const [k, c] = descending(power(px([a, 1], [b, 0]), n))[r];
      onlyKeyed(q, term(c, k));
      expect(q.question).toContain(`${ordinal(r + 1)} term`);
    });
  });

  it('bt-gen-coefficient: the coefficient of x^k, positive and found by multiplying out', () => {
    each('bt-gen-coefficient', 80, (q, { a, p, b, q: qq, n, k }) => {
      const c = coef(power(px([a, p], [b, qq]), n), k);
      expect(c > 0n).toBe(true);
      expect(BigInt(q.answer.value)).toBe(c);
    });
  });

  it('bt-gen-independent: the constant term', () => {
    each('bt-gen-independent', 60, (q, { a, p, b, q: qq, n }) => {
      const c = coef(power(px([a, p], [b, qq]), n), 0);
      expect(c !== 0n).toBe(true);
      onlyKeyed(q, grouped(c));
    });
  });

  it('bt-gen-parity-sum: the even- or odd-power coefficients added one by one', () => {
    each('bt-gen-parity-sum', 80, (q, { a, b, n, even }) => {
      onlyKeyed(q, grouped(sumOf(power(px([a, 1], [b, 0]), n), (k) => (k % 2 === 0) === even)));
    });
  });

  it('bt-gen-middle: the middle term of an even power', () => {
    each('bt-gen-middle', 80, (q, { a, b, q: qq, n }) => {
      const terms = descending(power(px([a, 1], [b, qq]), n));
      expect(terms).toHaveLength(n + 1);
      const [k, c] = terms[n / 2];
      onlyKeyed(q, term(c, k));
    });
  });

  it('bt-gen-term-count: every term of the multinomial, counted', () => {
    each('bt-gen-term-count', 60, (q, { k, n }) => {
      const letters = new Map(Array.from({ length: k }, (_, i) => [Array.from({ length: k }, (_, j) => (i === j ? 1 : 0)).join(), 1n]));
      expect(q.answer.value).toBe(power(letters, n).size);
    });
  });

  it('bt-gen-remainder: the remainder of the power itself', () => {
    each('bt-gen-remainder', 100, (q, { base, E, m }) => {
      expect(BigInt(q.answer.value)).toBe(BigInt(base) ** BigInt(E) % BigInt(m));
      expect(q.question).toContain(`divided by ${m}`);
    });
  });
});

/* ------------------------------ simulation ------------------------------ */

describe('binomial-builder simulation', () => {
  const sim = getSimulation('binomial-builder');
  const result = (values) => run(sim, { ...initialValues(sim), ...values }).result;

  it('matches the multiplied-out expansion for every setting', () => {
    for (let a = 1; a <= 3; a++) {
      for (let b = -3; b <= 3; b++) {
        for (let n = 1; n <= 10; n++) {
          const poly = power(px([a, 1], [b, 0]), n);
          for (const r of [0, Math.floor(n / 2), n, 10]) {
            const out = result({ a, b, n, r });
            const rr = Math.min(r, n);
            expect(out.numbers.power).toBe(n - rr);
            expect(BigInt(out.numbers.coef), `${a} ${b} ${n} ${r}`).toBe(coef(poly, n - rr));
            expect(BigInt(out.numbers.sum)).toBe(sumOf(poly));
            expect(out.plot.highlight).toEqual([[n, rr]]);
          }
        }
      }
    }
  });

  it('names the middle term(s) and the greatest binomial coefficient', () => {
    const eight = result({ n: 8, r: 4 }).numbers;
    expect(eight.isMiddle).toBe(true);
    expect(eight.greatest).toBe(70);
    expect(result({ n: 9, r: 5 }).numbers.middle).toEqual([5, 6]);
    expect(result({ n: 9, r: 5 }).numbers.greatest).toBe(126);
  });

  it('solves each task only with its own solution', () => {
    const start = initialValues(sim);
    expect(solvedTasks(sim, start, result({}).numbers)).toEqual([]);
    for (const task of sim.tasks) {
      const values = { ...start, ...task.solution };
      expect(solvedTasks(sim, values, result(values).numbers), task.id).toContain(task.id);
    }
    expect(result({ a: 2, b: -1, n: 6, r: 4 }).numbers.coef).toBe(60);
  });
});

/* --------------------------------- mocks --------------------------------- */

describe('binomial-theorem in mock papers', () => {
  it('is set in CAT QA algebra and both IPMAT QA sections', () => {
    const sections = MOCK_PATTERNS.flatMap((p) => p.blueprint.map((s) => [`${p.id}: ${s.label}`, s.topics])).filter(([, topics]) => topics.includes(TOPIC)).map(([where]) => where);
    expect(sections).toEqual(['cat-qa: Algebra', 'ipmat-indore: QA multiple choice', 'ipmat-indore: QA short answer']);
  });
});
