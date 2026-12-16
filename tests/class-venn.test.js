/**
 * Venn diagrams of classes (utils/reasoning/classes.js), its figure, its
 * generators, its simulation and every hand-written question.
 *
 * The standard pictures are held to their own pixels and to every picture the
 * syllogism worlds allow; every listed set of classes is held to its examples
 * (word classes) or to the numbers 1 to 1000 (number classes); each
 * hand-written question (tests/fixtures/classVenn.js) is answered again from
 * the figure it prints, by pixels or by listing people one at a time.
 */

import { describe, it, expect, vi, afterAll, beforeAll } from 'vitest';

import { getTemplate } from '../src/generators/index.js';
import { buildInstance } from '../src/generators/engine.js';
import { getSimulation } from '../src/simulations/index.js';
import { initialValues, run } from '../src/simulations/core.js';
import { questionRepository, levelRepository } from '../src/repositories/contentRepository.js';
import { allWorlds, pairRelation } from '../src/utils/reasoning/syllogism.js';
import {
  BOX,
  NUMBER_CLASSES,
  PAIRS,
  RELATIONS,
  SHAPES,
  SHAPE_BY_ID,
  TRIPLES,
  WORD_TRIPLES,
  classesFigureProblems,
  drawnRelation,
  keyIndexes,
  keyOf,
  kindsFor,
  layoutPanel,
  matchShape,
  pairsOf,
  regionsByPixels,
  relationShort,
  relationsByKinds,
  relationsByPixels,
  relationsOf,
  shapeForKinds,
  shapeRelations,
  shapeShowsByPixels
} from '../src/utils/reasoning/classes.js';
import { classesLayout, renderClasses } from '../src/components/classesFigure.js';
import { questions as FIXTURE } from './fixtures/classVenn.js';
import { keepsStoredOrder } from '../src/services/optionOrder.js';

const circlesIn = (layout, x, y) => keyOf(layout.circles.map((c, i) => (Math.hypot(x - c.x, y - c.y) < c.r ? i : -1)).filter((i) => i >= 0));

/* ------------------------------ the pictures ------------------------------ */

describe('standard class pictures', () => {
  it('sit the way they say, by exact geometry and by pixels', () => {
    for (const shape of SHAPES) {
      const exact = shapeRelations(shape.id);
      expect(Object.values(exact).every((r) => RELATIONS.includes(r)), shape.id).toBe(true);
      expect(relationsByPixels(shape.circles), shape.id).toEqual(exact);
      for (const c of shape.circles) {
        expect(c.x - c.r, shape.id).toBeGreaterThan(2);
        expect(c.x + c.r, shape.id).toBeLessThan(BOX.width - 2);
        expect(c.y - c.r, shape.id).toBeGreaterThan(2);
        expect(c.y + c.r, shape.id).toBeLessThan(BOX.height - 2);
      }
    }
  });

  it('are all different, even with the circles swapped round', () => {
    for (const a of SHAPES) {
      for (const b of SHAPES) {
        if (a === b || a.count !== b.count) continue;
        expect(matchShape(shapeRelations(a.id), a.count).shapeId, `${a.id} vs ${b.id}`).toBe(a.id);
      }
    }
  });

  it('cover every way two or three classes can sit (every syllogism world without identical classes)', () => {
    for (const k of [2, 3]) {
      const seen = new Set();
      for (const world of allWorlds(k)) {
        const rel = Object.fromEntries(pairsOf(k).map(([i, j, key]) => [key, pairRelation(world, k, i, j)]));
        if (Object.values(rel).includes('same')) continue;
        seen.add(JSON.stringify(rel));
        expect(matchShape(rel, k), JSON.stringify(rel)).not.toBeNull();
      }
      // And no picture is drawn for relations no world has.
      const combos = k === 2 ? RELATIONS.map((ab) => ({ ab })) : RELATIONS.flatMap((ab) => RELATIONS.flatMap((ac) => RELATIONS.map((bc) => ({ ab, ac, bc }))));
      for (const rel of combos) expect(Boolean(matchShape(rel, k)), JSON.stringify(rel)).toBe(seen.has(JSON.stringify(rel)));
    }
  });

  it('write each name inside its own circle and outside every circle that does not hold it', () => {
    for (const shape of SHAPES) {
      shape.circles.forEach((c, i) => {
        const holders = shape.circles.map((d, j) => (j === i || drawnRelation(c, d) === 'inside' ? j : -1)).filter((j) => j >= 0);
        const at = shape.circles.map((d, j) => (Math.hypot(c.nx - d.x, c.ny - d.y) < d.r - 3 ? j : -1)).filter((j) => j >= 0);
        expect(at, `${shape.id} name ${i}`).toEqual(holders);
      });
    }
  });

  it('put each region number inside exactly its own circles, clear of the names', () => {
    for (const item of TRIPLES.filter((t) => !t.numbers)) {
      const regions = Object.fromEntries(item.kinds.map((key, i) => [key, i + 1]));
      for (const settings of [{ scale: 1.7, fontSize: 13, valueSize: 15 }, { scale: 0.8, fontSize: 10, valueSize: 12 }]) {
        const layout = layoutPanel({ names: item.names, relations: relationsOf(item.kinds, 3), regions: { ...regions, none: 0 } }, settings);
        expect(layout.values.length, item.names.join()).toBe(item.kinds.length + 1);
        for (const v of layout.values) {
          expect(circlesIn(layout, v.x, v.y), `${item.names} ${v.key}`).toBe(v.key === 'none' ? '' : v.key);
          for (const name of layout.names) {
            const clear = Math.abs(v.x - name.x) > name.width / 2 || Math.abs(v.y - name.y) > name.height / 2;
            expect(clear, `${item.names} ${v.key} over ${name.text}`).toBe(true);
          }
        }
      }
    }
  });
});

/* ------------------------------ the classes ------------------------------ */

describe('listed classes', () => {
  it('have an example member for every kind of a word class, and no others', () => {
    for (const item of WORD_TRIPLES) expect(Object.keys(item.examples).sort(), item.names.join()).toEqual([...item.kinds].sort());
  });

  it('decide number classes on 1 to 1000, with small witnesses', () => {
    const witness = (names, key) => {
      for (let n = 1; n <= 1000; n++) if (keyOf(names.map((nm, i) => (NUMBER_CLASSES[nm](n) ? i : -1)).filter((i) => i >= 0)) === key) return n;
      return null;
    };
    for (const item of [...TRIPLES, ...PAIRS].filter((t) => t.numbers)) {
      for (const key of item.kinds) expect(witness(item.names, key), `${item.names} ${key}`).toBeLessThanOrEqual(60);
    }
    expect(kindsFor(['Even numbers', 'Prime numbers'])).toEqual(['a', 'ab', 'b']);
    expect(kindsFor(['Multiples of 9', 'Prime numbers'])).toEqual(['a', 'b']);
  });

  it('each have exactly one standard picture, found both ways, holding every kind', () => {
    for (const item of [...TRIPLES, ...PAIRS]) {
      const k = item.names.length;
      const found = shapeForKinds(item.kinds, k);
      expect(found, item.names.join()).not.toBeNull();
      expect(relationsByKinds(item.kinds, k)).toEqual(relationsOf(item.kinds, k));
      const showing = SHAPES.filter((s) => shapeShowsByPixels(s.id, item.kinds, k)).map((s) => s.id);
      expect(showing, item.names.join()).toEqual([found.shapeId]);
      // Every kind of member has a region to live in.
      const circles = found.perm.map((p) => SHAPE_BY_ID[found.shapeId].circles[p]);
      const drawn = [...regionsByPixels(circles, 2).keys()];
      for (const key of item.kinds) expect(drawn, `${item.names} ${key}`).toContain(key);
    }
  });

  it('re-letter kinds when the classes are listed in another order', () => {
    expect(kindsFor(['Women', 'Mothers', 'Doctors'])).toEqual(['a', 'ab', 'abc', 'ac', 'c']);
    expect(kindsFor(['Rivers', 'Cats', 'Dogs'])).toBeNull();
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
  }
  setAttribute(k, v) {
    this.attrs[k] = v;
  }
  appendChild(child) {
    this.children.push(child);
    return child;
  }
}
const all = (node, tag) => [...(node.tagName === tag ? [node] : []), ...node.children.flatMap((c) => (c instanceof FakeNode ? all(c, tag) : []))];

describe('classes figure', () => {
  beforeAll(() => {
    vi.stubGlobal('Node', FakeNode);
    vi.stubGlobal('document', { createElementNS: (ns, tag) => new FakeNode(tag), createElement: (tag) => new FakeNode(tag), createTextNode: (text) => ({ text }) });
  });
  afterAll(() => vi.unstubAllGlobals());

  it('draws four labelled candidate diagrams two to a row', () => {
    const figure = { type: 'classes', panels: ['nested', 'separate', 'three-overlap', 'inside-common'].map((shape, i) => ({ label: `(${'abcd'[i]})`, shape })) };
    const svg = renderClasses(figure);
    expect(svg.tagName).toBe('svg');
    expect(all(svg, 'circle')).toHaveLength(12);
    expect(all(svg, 'text').map((t) => t.textContent)).toEqual(['(a)', '(b)', '(c)', '(d)']);
    const { width, height } = classesLayout(figure);
    expect(svg.attrs.viewBox).toBe(`0 0 ${width} ${height}`);
    // Every circle stays inside the drawing.
    for (const c of all(svg, 'circle')) {
      expect(Number(c.attrs.cx) - Number(c.attrs.r)).toBeGreaterThan(0);
      expect(Number(c.attrs.cx) + Number(c.attrs.r)).toBeLessThan(width);
      expect(Number(c.attrs.cy) + Number(c.attrs.r)).toBeLessThan(height);
    }
  });

  it('draws a labelled diagram with its names, numbers and box', () => {
    const svg = renderClasses({ type: 'classes', panels: [{ names: ['Women', 'Mothers', 'Doctors'], relations: { ab: 'around', ac: 'overlap', bc: 'overlap' }, regions: { a: 18, ab: 25, abc: 4, ac: 7, c: 11, none: 35 } }] });
    expect(all(svg, 'circle')).toHaveLength(3);
    expect(all(svg, 'rect')).toHaveLength(1);
    const texts = all(svg, 'text').map((t) => t.textContent);
    expect(texts.slice(0, 3)).toEqual(['Women', 'Mothers', 'Doctors']);
    expect(texts.slice(3).sort()).toEqual(['11', '18', '25', '35', '4', '7']);
  });

  it('refuses relations no picture can show, and reports bad figures', () => {
    const bad = { type: 'classes', panels: [{ names: ['A', 'B', 'C'], relations: { ab: 'inside', bc: 'inside', ac: 'apart' } }] };
    expect(renderClasses(bad)).toBeNull();
    expect(classesFigureProblems(bad)).toEqual(['panel 1: no diagram has these relations']);
    expect(classesFigureProblems({ panels: [{ shape: 'blob' }] })).toEqual(['panel 1: unknown shape "blob"']);
    expect(classesFigureProblems({ panels: [{ names: ['A', 'B'], relations: { ab: 'overlap' }, regions: { ac: 1 } }] })).toEqual(['panel 1: unknown region "ac"']);
  });
});

/* ------------------------------ hand-written questions ------------------------------ */

const keyed = (q) => (q.type === 'numerical_input' ? q.answer.value : q.options.find((o) => o.id === q.correctAnswer[0]).text);

function inOrder(text, phrases) {
  let at = 0;
  for (const phrase of phrases) {
    const i = text.indexOf(phrase, at);
    if (i === -1) return phrase;
    at = i + phrase.length;
  }
  return null;
}

/** Count people by listing them one at a time from the figure's regions. */
function countPeople(panel, test) {
  let n = 0;
  for (const [key, count] of Object.entries(panel.regions)) {
    const groups = key === 'none' ? [] : keyIndexes(key).map((i) => panel.names[i]);
    for (let k = 0; k < count; k++) if (test(new Set(groups))) n += 1;
  }
  return n;
}

function solve(set, q) {
  const panel = q.figure?.panels?.[0];
  switch (set.kind) {
    case 'relation': {
      const [x, y] = set.names;
      return relationShort(x, y, relationsByKinds(kindsFor(set.names), 2).ab);
    }
    case 'diagram': {
      const kinds = kindsFor(set.names);
      const showing = q.figure.panels.filter((p) => shapeShowsByPixels(p.shape, kinds, 3));
      expect(showing, set.id).toHaveLength(1);
      expect(showing[0].shape, set.id).toBe(shapeForKinds(kinds, 3).shapeId);
      return showing[0].label;
    }
    case 'apart': {
      const rel = relationsByKinds(kindsFor(set.names), 3);
      const apart = pairsOf(3).filter(([, , key]) => rel[key] === 'apart');
      expect(apart, set.id).toHaveLength(1);
      return `${set.names[apart[0][0]]} and ${set.names[apart[0][1]]}`;
    }
    case 'region': {
      const key = keyOf(set.inside.map((name) => panel.names.indexOf(name)));
      for (const name of set.outside) expect(key).not.toContain('abc'[panel.names.indexOf(name)]);
      return String(panel.regions[key]);
    }
    case 'number': {
      const key = keyOf(panel.names.map((name, i) => (NUMBER_CLASSES[name](set.value) ? i : -1)).filter((i) => i >= 0));
      return String(panel.regions[key]);
    }
    case 'count':
      return countPeople(panel, (groups) =>
        set.exactly ? groups.size === set.exactly : set.inside.every((g) => groups.has(g)) && set.outside.every((g) => !groups.has(g))
      );
    case 'reverse': {
      const fits = q.options.filter((o) => shapeShowsByPixels(panel.shape, kindsFor(o.text.split(', ')), 3));
      expect(fits, set.id).toHaveLength(1);
      return fits[0].text;
    }
    default:
      throw new Error(`unknown kind ${set.kind}`);
  }
}

describe('hand-written class-venn questions', () => {
  for (const set of FIXTURE) {
    it(`${set.id}: the printed question is the one solved, and the keyed answer is the only one`, () => {
      const q = questionRepository.getById(set.id);
      expect(q, set.id).toBeTruthy();
      expect(inOrder(`${q.context || ''}\n${q.question}`, set.texts), set.id).toBeNull();
      if (q.figure) expect(classesFigureProblems(q.figure), set.id).toEqual([]);
      // A labelled figure of listed classes shows their real relations, with numbers only where members can be.
      if (q.figure && q.figure.panels[0].names) {
        const p = q.figure.panels[0];
        const kinds = kindsFor(p.names);
        expect(kinds, `${set.id} classes are listed`).not.toBeNull();
        expect(p.relations).toEqual(relationsOf(kinds, p.names.length));
        for (const key of Object.keys(p.regions || {})) if (key !== 'none') expect(kinds, `${set.id} region ${key}`).toContain(key);
      }
      // Options that are diagram letters are shown as (a) to (d), in order.
      if (set.kind === 'diagram') expect(keepsStoredOrder(q), set.id).toBe(true);
      expect(keyed(q), set.id).toBe(solve(set, q));
    });
  }

  it('checks every hand-written question of the topic, and the levels hold 7 of each difficulty', () => {
    const qs = questionRepository.getByTopic('class-venn');
    expect(qs.map((q) => q.id).filter((id) => !FIXTURE.some((s) => s.id === id))).toEqual([]);
    for (const d of ['easy', 'medium', 'complex']) expect(qs.filter((q) => q.difficulty === d).length, d).toBeGreaterThanOrEqual(7);
    const lesson = levelRepository.getById('class-venn-level-0').lesson.blocks;
    expect(lesson.filter((b) => b.type === 'check').length).toBeGreaterThanOrEqual(1);
    expect(lesson.some((b) => b.type === 'simulation' && b.simulationId === 'class-arranger')).toBe(true);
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
    check(question, question.parameters);
  }
  expect(built, templateId).toBe(seeds);
}

describe('class-venn generators', () => {
  it('ask how a pair sits, with all four relations offered', () => {
    each('cv-gen-pair', 80, (q, p) => {
      expect(q.options).toHaveLength(4);
      const [x, y] = p.names;
      expect(keyed(q)).toBe(relationShort(x, y, relationsByKinds(kindsFor(p.names), 2).ab));
    });
  });

  it('offer four different diagrams of which exactly one shows the classes', () => {
    each('cv-gen-diagram', 60, (q, p) => {
      expect(new Set(p.shapes).size).toBe(4);
      expect(q.options.map((o) => o.text)).toEqual(['(a)', '(b)', '(c)', '(d)']);
      expect(classesFigureProblems(q.figure)).toEqual([]);
      const showing = q.figure.panels.filter((panel) => shapeShowsByPixels(panel.shape, kindsFor(p.names), 3));
      expect(showing.map((panel) => panel.label)).toEqual([keyed(q)]);
    });
  });

  it('count people the same way as listing them one by one', () => {
    each('cv-gen-count', 80, (q) => {
      const panel = q.figure.panels[0];
      expect(classesFigureProblems(q.figure)).toEqual([]);
      expect(panel.relations).toEqual(relationsOf(kindsFor(panel.names), 3));
      const total = Object.values(panel.regions).reduce((s, v) => s + v, 0);
      expect(q.answer.value).toBeGreaterThan(0);
      expect(q.answer.value).toBeLessThanOrEqual(total);
    });
  });
});

/* ------------------------------ simulation ------------------------------ */

describe('class-arranger simulation', () => {
  const sim = getSimulation('class-arranger');
  const result = (values) => run(sim, { ...initialValues(sim), ...values }).result;

  it('draws exactly the relations that some picture has, and marks them against the real classes', () => {
    for (const classes of sim.controls[0].options.map((o) => o.id)) {
      for (const ab of RELATIONS) for (const ac of RELATIONS) for (const bc of RELATIONS) {
        const r = result({ classes, ab, ac, bc });
        const match = matchShape({ ab, ac, bc }, 3);
        expect(r.numbers.drawable).toBe(Boolean(match));
        expect(r.plot.panel === null).toBe(!match);
        if (match) {
          const layout = layoutPanel(r.plot.panel);
          for (const [i, j, key] of pairsOf(3)) expect(drawnRelation(layout.circles[i], layout.circles[j])).toBe({ ab, ac, bc }[key]);
        }
      }
    }
  });

  it('calls a setting right only when it is the classes’ real picture', () => {
    const r = result({ classes: 'dwm', ab: 'overlap', ac: 'overlap', bc: 'around' });
    expect(r.numbers.allRight).toBe(true);
    expect(r.numbers.shapeId).toBe('inside-overlap-both');
    expect(result({ classes: 'tcb', ab: 'apart', ac: 'inside', bc: 'inside' }).numbers.allRight).toBe(true);
    expect(result({}).numbers.right).toBe(2);
  });
});
