/**
 * Venn diagrams of classes (SSC, bank and railway reasoning): which picture of
 * two or three circles shows how some classes are related ("Doctors, Women,
 * Mothers"), and reading a labelled picture.
 *
 * The deciding step is the relation of each pair of classes, always one of
 *   inside   every member of the first is in the second (Mangoes, Fruits)
 *   around   the second lies inside the first (Fruits, Mangoes)
 *   overlap  some are both, and each has members outside the other (Nurses, Women)
 *   apart    nothing in common (Cats, Dogs)
 * which is the vocabulary of utils/reasoning/syllogism.js.
 *
 * Classes are described by their *kinds*: which regions have members, written
 * as the letters of the classes a member belongs to ('a', 'ab', 'abc', ...;
 * class 0 is a, class 1 is b, class 2 is c). Doctors, Women, Mothers has
 * kinds a (men doctors), b, ab, bc, abc, and no 'c' (a mother is a woman).
 *
 * The standard pictures (SHAPES) are drawn in a 200 × 160 box, circle 0 first.
 * Two routes lead from a set of classes to its picture, and every question is
 * checked by both:
 *   - logic then geometry: pair relations from the kinds (pairRelation), then
 *     the shape whose circles, measured exactly (drawnRelation), sit the same
 *     way under some matching of classes to circles (matchShape);
 *   - pixels: colour the picture point by point (regionsByPixels) and read each
 *     pair's relation off which regions appear (relationsByPixels).
 */

import { pairRelation } from './syllogism.js';

export const RELATIONS = ['inside', 'around', 'overlap', 'apart'];
export const BOX = { width: 200, height: 160 };
export const LETTERS = ['a', 'b', 'c'];
const FLIP = { inside: 'around', around: 'inside', overlap: 'overlap', apart: 'apart' };

/**
 * The standard pictures. Each circle: centre (x, y), radius r, and (nx, ny),
 * where its name is written: inside the circle and outside every circle that
 * does not contain it.
 */
export const SHAPES = [
  { id: 'pair-inside', count: 2, title: 'One circle inside the other', circles: [{ x: 100, y: 100, r: 34, nx: 100, ny: 100 }, { x: 100, y: 80, r: 70, nx: 100, ny: 34 }] },
  { id: 'pair-overlap', count: 2, title: 'Two overlapping circles', circles: [{ x: 72, y: 80, r: 52, nx: 52, ny: 80 }, { x: 128, y: 80, r: 52, nx: 148, ny: 80 }] },
  { id: 'pair-apart', count: 2, title: 'Two separate circles', circles: [{ x: 52, y: 80, r: 44, nx: 52, ny: 80 }, { x: 148, y: 80, r: 44, nx: 148, ny: 80 }] },
  {
    id: 'nested',
    count: 3,
    title: 'Three circles, each inside the next',
    circles: [{ x: 100, y: 112, r: 26, nx: 100, ny: 113 }, { x: 100, y: 96, r: 50, nx: 100, ny: 62 }, { x: 100, y: 80, r: 74, nx: 100, ny: 22 }]
  },
  {
    id: 'separate',
    count: 3,
    title: 'Three separate circles',
    circles: [{ x: 36, y: 80, r: 30, nx: 36, ny: 80 }, { x: 100, y: 80, r: 30, nx: 100, ny: 80 }, { x: 164, y: 80, r: 30, nx: 164, ny: 80 }]
  },
  {
    id: 'two-inside-apart',
    count: 3,
    title: 'Two separate circles inside a third',
    circles: [{ x: 68, y: 92, r: 29, nx: 68, ny: 92 }, { x: 132, y: 92, r: 29, nx: 132, ny: 92 }, { x: 100, y: 80, r: 76, nx: 100, ny: 24 }]
  },
  {
    id: 'two-inside-overlap',
    count: 3,
    title: 'Two overlapping circles inside a third',
    circles: [{ x: 78, y: 94, r: 34, nx: 66, ny: 94 }, { x: 122, y: 94, r: 34, nx: 134, ny: 94 }, { x: 100, y: 80, r: 76, nx: 100, ny: 24 }]
  },
  {
    id: 'inside-and-apart',
    count: 3,
    title: 'One circle inside another, the third separate',
    circles: [{ x: 66, y: 98, r: 30, nx: 66, ny: 98 }, { x: 66, y: 80, r: 60, nx: 66, ny: 38 }, { x: 166, y: 80, r: 30, nx: 166, ny: 80 }]
  },
  {
    id: 'inside-overlap-outer',
    count: 3,
    title: 'One circle inside another, the third crossing only the outer one',
    circles: [{ x: 56, y: 92, r: 28, nx: 56, ny: 92 }, { x: 72, y: 80, r: 62, nx: 60, ny: 34 }, { x: 154, y: 80, r: 42, nx: 170, ny: 80 }]
  },
  {
    id: 'inside-overlap-both',
    count: 3,
    title: 'One circle inside another, the third crossing both',
    circles: [{ x: 92, y: 86, r: 32, nx: 80, ny: 94 }, { x: 74, y: 80, r: 62, nx: 56, ny: 34 }, { x: 150, y: 80, r: 44, nx: 174, ny: 80 }]
  },
  {
    id: 'three-overlap',
    count: 3,
    title: 'Three overlapping circles with a common part',
    circles: [{ x: 76, y: 62, r: 46, nx: 58, ny: 50 }, { x: 124, y: 62, r: 46, nx: 142, ny: 50 }, { x: 100, y: 104, r: 46, nx: 100, ny: 130 }]
  },
  {
    id: 'chain-overlap',
    count: 3,
    title: 'A chain: the middle circle crosses the other two, which do not meet',
    circles: [{ x: 44, y: 80, r: 38, nx: 32, ny: 80 }, { x: 100, y: 80, r: 38, nx: 100, ny: 80 }, { x: 156, y: 80, r: 38, nx: 168, ny: 80 }]
  },
  {
    id: 'overlap-and-apart',
    count: 3,
    title: 'Two overlapping circles, the third separate',
    circles: [{ x: 44, y: 80, r: 36, nx: 32, ny: 80 }, { x: 96, y: 80, r: 36, nx: 108, ny: 80 }, { x: 168, y: 80, r: 26, nx: 168, ny: 80 }]
  },
  {
    id: 'inside-common',
    count: 3,
    title: 'One circle inside the common part of two overlapping circles',
    circles: [{ x: 100, y: 84, r: 18, nx: 100, ny: 84 }, { x: 74, y: 80, r: 58, nx: 46, ny: 80 }, { x: 126, y: 80, r: 58, nx: 154, ny: 80 }]
  }
];

export const SHAPE_BY_ID = Object.fromEntries(SHAPES.map((s) => [s.id, s]));
export const THREE_SHAPES = SHAPES.filter((s) => s.count === 3).map((s) => s.id);
export const PAIR_SHAPES = SHAPES.filter((s) => s.count === 2).map((s) => s.id);

/* ------------------------------ pairs and keys ------------------------------ */

/** The pairs of classes, as [i, j, key]: 'ab', then 'ac', then 'bc'. */
export const pairsOf = (count) => {
  const out = [];
  for (let i = 0; i < count; i++) for (let j = i + 1; j < count; j++) out.push([i, j, LETTERS[i] + LETTERS[j]]);
  return out;
};

/** A region key ('ab') as the set of class indexes in it. */
export const keyIndexes = (key) => [...key].map((ch) => LETTERS.indexOf(ch));
/** Class indexes (any order) as a region key. */
export const keyOf = (indexes) => [...indexes].sort((x, y) => x - y).map((i) => LETTERS[i]).join('');

/** Kinds as a syllogism.js world: bit (r − 1) is set when region r (a bitmask of classes) has members. */
export function worldOf(kinds) {
  let world = 0;
  for (const key of kinds) {
    const r = keyIndexes(key).reduce((m, i) => m | (1 << i), 0);
    world |= 1 << (r - 1);
  }
  return world;
}

/** The relation of each pair, from the kinds: { ab, ac, bc }. */
export function relationsOf(kinds, count) {
  const world = worldOf(kinds);
  return Object.fromEntries(pairsOf(count).map(([i, j, key]) => [key, pairRelation(world, count, i, j)]));
}

/** Relation of class i to class j in a relations object (either order). */
export function relationBetween(relations, i, j) {
  if (i < j) return relations[LETTERS[i] + LETTERS[j]];
  return FLIP[relations[LETTERS[j] + LETTERS[i]]];
}

/* ------------------------------ geometry ------------------------------ */

const MARGIN = 2;

/** How circle a sits relative to circle b, measured exactly (null when they only touch). */
export function drawnRelation(a, b) {
  const d = Math.hypot(a.x - b.x, a.y - b.y);
  if (d + a.r <= b.r - MARGIN) return 'inside';
  if (d + b.r <= a.r - MARGIN) return 'around';
  if (d >= a.r + b.r + MARGIN) return 'apart';
  if (d > Math.abs(a.r - b.r) + MARGIN && d < a.r + b.r - MARGIN) return 'overlap';
  return null;
}

const shapeRelationCache = new Map();
/** The relations of a shape's own circles (circle i as class i). */
export function shapeRelations(shapeId) {
  if (!shapeRelationCache.has(shapeId)) {
    const { circles, count } = SHAPE_BY_ID[shapeId];
    shapeRelationCache.set(shapeId, Object.fromEntries(pairsOf(count).map(([i, j, key]) => [key, drawnRelation(circles[i], circles[j])])));
  }
  return shapeRelationCache.get(shapeId);
}

const PERMS = { 2: [[0, 1], [1, 0]], 3: [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]] };

/**
 * The standard picture for these pair relations: { shapeId, perm } where class
 * i is drawn as circle perm[i] of the shape, or null when no picture has them
 * (A inside B, B inside C, A apart from C cannot be drawn).
 */
export function matchShape(relations, count = relations.bc ? 3 : 2) {
  for (const shape of SHAPES) {
    if (shape.count !== count) continue;
    const own = shapeRelations(shape.id);
    for (const perm of PERMS[count]) {
      if (pairsOf(count).every(([i, j, key]) => relationBetween(own, perm[i], perm[j]) === relations[key])) return { shapeId: shape.id, perm };
    }
  }
  return null;
}

/** The standard picture of a set of classes, from its kinds. */
export const shapeForKinds = (kinds, count) => matchShape(relationsOf(kinds, count), count);

/**
 * The regions of a picture found point by point (every pixel of the box, a
 * point counted only when it is clear of every circle's edge), with the number
 * of pixels in each. Keys use circle letters; '' is outside every circle.
 */
export function regionsByPixels(circles, step = 1) {
  const counts = new Map();
  for (let x = 0; x <= BOX.width; x += step) {
    for (let y = 0; y <= BOX.height; y += step) {
      const inside = [];
      let clear = true;
      circles.forEach((c, i) => {
        const d = Math.hypot(x - c.x, y - c.y);
        if (Math.abs(d - c.r) < 1) clear = false;
        if (d < c.r) inside.push(i);
      });
      if (!clear) continue;
      const key = keyOf(inside);
      counts.set(key, (counts.get(key) || 0) + 1);
    }
  }
  return counts;
}

/** Pair relations read off the pixels: which of "both", "first only", "second only" appear. */
export function relationsByPixels(circles) {
  const keys = [...regionsByPixels(circles, 2).entries()].filter(([, n]) => n >= 4).map(([k]) => k);
  const has = (test) => keys.some((key) => test(keyIndexes(key)));
  const out = {};
  for (const [i, j, key] of pairsOf(circles.length)) {
    const both = has((ks) => ks.includes(i) && ks.includes(j));
    const onlyI = has((ks) => ks.includes(i) && !ks.includes(j));
    const onlyJ = has((ks) => ks.includes(j) && !ks.includes(i));
    out[key] = !both ? 'apart' : onlyI && onlyJ ? 'overlap' : onlyI ? 'around' : onlyJ ? 'inside' : 'same';
  }
  return out;
}

/** Pair relations of the kinds, worked out directly from the region keys (no bitmasks). */
export function relationsByKinds(kinds, count) {
  const out = {};
  for (const [i, j, key] of pairsOf(count)) {
    const li = LETTERS[i];
    const lj = LETTERS[j];
    const both = kinds.some((k) => k.includes(li) && k.includes(lj));
    const onlyI = kinds.some((k) => k.includes(li) && !k.includes(lj));
    const onlyJ = kinds.some((k) => k.includes(lj) && !k.includes(li));
    out[key] = !both ? 'apart' : onlyI && onlyJ ? 'overlap' : onlyI ? 'around' : onlyJ ? 'inside' : 'same';
  }
  return out;
}

/** Does a shape show these classes (some matching of classes to circles gives the same pair relations by pixels)? */
export function shapeShowsByPixels(shapeId, kinds, count) {
  const want = relationsByKinds(kinds, count);
  const { circles } = SHAPE_BY_ID[shapeId];
  if (circles.length !== count) return false;
  return PERMS[count].some((perm) => {
    const drawn = relationsByPixels(perm.map((p) => circles[p]));
    return pairsOf(count).every(([, , key]) => drawn[key] === want[key]);
  });
}

/* ------------------------------ a panel, laid out ------------------------------ */

/**
 * Where everything in one panel goes. `panel` is { shape } (circles only, in
 * the shape's own order) or { names, relations } (classes placed by matchShape);
 * `regions` (optional) maps region keys of the classes to a number or label.
 * Coordinates are scaled by `scale`; a name is `fontSize` pixels tall.
 * Returns null if the relations cannot be drawn.
 */
export function layoutPanel(panel, { scale = 1, fontSize = 12, valueSize = 14 } = {}) {
  let shapeId = panel.shape;
  let perm = null;
  if (!shapeId) {
    const found = matchShape(panel.relations, panel.names?.length || (panel.relations.bc ? 3 : 2));
    if (!found) return null;
    shapeId = found.shapeId;
    perm = found.perm;
  }
  const shape = SHAPE_BY_ID[shapeId];
  if (!shape) return null;
  perm = perm || shape.circles.map((_, i) => i);
  const S = (v) => v * scale;
  // Circles in class order.
  const circles = perm.map((p) => {
    const c = shape.circles[p];
    return { x: S(c.x), y: S(c.y), r: S(c.r), nx: S(c.nx), ny: S(c.ny) };
  });
  const names = (panel.names || []).map((text, i) => ({
    text,
    x: circles[i].nx,
    y: circles[i].ny,
    width: text.length * fontSize * 0.56,
    height: fontSize
  }));
  const values = [];
  const regions = panel.regions || {};
  const wanted = Object.keys(regions).filter((key) => regions[key] !== null && regions[key] !== undefined);
  if (wanted.length) {
    const spots = regionSpots(circles, names, { width: S(BOX.width), height: S(BOX.height), valueSize });
    for (const key of wanted) {
      const spot = spots.get(key === 'none' ? '' : key);
      if (spot) values.push({ key, text: String(regions[key]), x: spot.x, y: spot.y });
    }
  }
  return { shapeId, perm, circles, names, values, width: S(BOX.width), height: S(BOX.height), box: wanted.includes('none') };
}

/** Distance from a point to a name's box (0 inside it). */
function distanceToName(x, y, name) {
  const dx = Math.max(Math.abs(x - name.x) - name.width / 2, 0);
  const dy = Math.max(Math.abs(y - name.y) - name.height / 2, 0);
  return Math.hypot(dx, dy);
}

/**
 * For each region, the point deepest inside it: farthest from every circle's
 * edge and every name, so a number written there is clearly in that region.
 * The outside region ('') uses the box's edge too.
 */
export function regionSpots(circles, names, { width, height, valueSize = 14 }) {
  const best = new Map();
  const step = Math.max(1, Math.round(width / 170));
  for (let x = valueSize; x <= width - valueSize; x += step) {
    for (let y = valueSize; y <= height - valueSize; y += step) {
      const inside = [];
      let room = Infinity;
      circles.forEach((c, i) => {
        const d = Math.hypot(x - c.x, y - c.y);
        room = Math.min(room, Math.abs(d - c.r));
        if (d < c.r) inside.push(i);
      });
      for (const name of names) room = Math.min(room, distanceToName(x, y, name) + valueSize * 0.2);
      const key = keyOf(inside);
      if (key === '') room = Math.min(room, x, y, width - x, height - y);
      const prev = best.get(key);
      if (!prev || room > prev.room) best.set(key, { x, y, room });
    }
  }
  return best;
}

/* ------------------------------ words ------------------------------ */

const lower = (name) => name.charAt(0).toLowerCase() + name.slice(1);

/** One pair's relation as a sentence: "All mangoes are fruits", "Nurses and women overlap". */
export function relationSentence(x, y, relation) {
  switch (relation) {
    case 'inside':
      return `Every one of the ${lower(x)} is one of the ${lower(y)}: ${x} lie inside ${y}`;
    case 'around':
      return `Every one of the ${lower(y)} is one of the ${lower(x)}: ${y} lie inside ${x}`;
    case 'overlap':
      return `Some ${lower(x)} are ${lower(y)}, and each has members outside the other: ${x} and ${y} overlap`;
    case 'apart':
      return `No ${lower(x)} are ${lower(y)}: ${x} and ${y} are separate`;
    default:
      return `${x} and ${y} are the same class`;
  }
}

/** Short form for options and readouts. */
export function relationShort(x, y, relation) {
  return {
    inside: `${x} lie entirely inside ${y}`,
    around: `${y} lie entirely inside ${x}`,
    overlap: `${x} and ${y} overlap`,
    apart: `${x} and ${y} have nothing in common`
  }[relation];
}

/** A screen-reader description of a panel: the shape and where each class is. */
export function describePanel(panel) {
  const layout = layoutPanel(panel);
  if (!layout) return '';
  const shape = SHAPE_BY_ID[layout.shapeId];
  const parts = [`${panel.label ? `${panel.label}: ` : ''}${shape.title}.`];
  if (panel.names) {
    const rel = panel.relations || shapeRelations(layout.shapeId);
    for (const [i, j, key] of pairsOf(panel.names.length)) parts.push(`${relationShort(panel.names[i], panel.names[j], rel[key])}.`);
  }
  const regions = panel.regions || {};
  const keys = Object.keys(regions);
  if (keys.length && panel.names) {
    for (const key of keys) {
      const label = key === 'none' ? 'outside every circle' : regionWords(panel.names, key);
      parts.push(`${regions[key]} is in the region ${label}.`);
    }
  }
  return parts.join(' ');
}

/** "in Women and Doctors only" style words for a region key. */
export function regionWords(names, key) {
  const ins = keyIndexes(key).map((i) => names[i]);
  const outs = names.filter((_, i) => !key.includes(LETTERS[i]));
  const inText = ins.length === 1 ? ins[0] : `${ins.slice(0, -1).join(', ')} and ${ins[ins.length - 1]}`;
  return outs.length ? `inside ${inText} but not ${outs.join(' or ')}` : `inside ${inText}`;
}

/* ------------------------------ the classes themselves ------------------------------ */

/**
 * Number classes are decided by testing every whole number from 1 to 1000;
 * kinds of word classes are written out with an example member of each.
 */
export const NUMBER_CLASSES = {
  'Even numbers': (n) => n % 2 === 0,
  'Odd numbers': (n) => n % 2 === 1,
  'Prime numbers': (n) => {
    if (n < 2) return false;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
    return true;
  },
  'Multiples of 3': (n) => n % 3 === 0,
  'Multiples of 4': (n) => n % 4 === 0,
  'Multiples of 5': (n) => n % 5 === 0,
  'Multiples of 6': (n) => n % 6 === 0,
  'Multiples of 8': (n) => n % 8 === 0,
  'Multiples of 9': (n) => n % 9 === 0
};

/** Kinds of a set of number classes, by testing 1 to 1000. */
export function numberKinds(names) {
  const kinds = new Set();
  for (let n = 1; n <= 1000; n++) {
    const key = keyOf(names.map((name, i) => (NUMBER_CLASSES[name](n) ? i : -1)).filter((i) => i >= 0));
    if (key) kinds.add(key);
  }
  return [...kinds].sort();
}

/**
 * Word classes with uncontroversial relations. `kinds` lists every region with
 * members; `examples` names one member of each (a test checks they agree).
 */
export const WORD_TRIPLES = [
  { names: ['Doctors', 'Women', 'Mothers'], kinds: ['a', 'ab', 'abc', 'b', 'bc'], examples: { a: 'a man who is a doctor', ab: 'a woman doctor with no children', abc: 'a doctor who is a mother', b: 'a woman who is not a doctor or a mother', bc: 'a mother who is not a doctor' } },
  { names: ['Fathers', 'Men', 'Doctors'], kinds: ['ab', 'abc', 'b', 'bc', 'c'], examples: { ab: 'a father who is not a doctor', abc: 'a doctor who is a father', b: 'a man who is neither', bc: 'a man doctor with no children', c: 'a woman doctor' } },
  { names: ['Mothers', 'Women', 'Parents'], kinds: ['abc', 'b', 'c'], examples: { abc: 'every mother', b: 'a woman with no children', c: 'a father' } },
  { names: ['Men', 'Doctors', 'Women'], kinds: ['a', 'ab', 'bc', 'c'], examples: { a: 'a man who is not a doctor', ab: 'a man doctor', bc: 'a woman doctor', c: 'a woman who is not a doctor' } },
  { names: ['Doctors', 'Women', 'Human beings'], kinds: ['ac', 'abc', 'bc', 'c'], examples: { ac: 'a man doctor', abc: 'a woman doctor', bc: 'a woman who is not a doctor', c: 'a man who is not a doctor' } },
  { names: ['Tea', 'Coffee', 'Beverages'], kinds: ['ac', 'bc', 'c'], examples: { ac: 'tea', bc: 'coffee', c: 'milk' } },
  { names: ['Pens', 'Pencils', 'Stationery'], kinds: ['ac', 'bc', 'c'], examples: { ac: 'a pen', bc: 'a pencil', c: 'an eraser' } },
  { names: ['Dogs', 'Mammals', 'Animals'], kinds: ['abc', 'bc', 'c'], examples: { abc: 'a dog', bc: 'a cow', c: 'a sparrow' } },
  { names: ['Cobras', 'Snakes', 'Reptiles'], kinds: ['abc', 'bc', 'c'], examples: { abc: 'a cobra', bc: 'a python', c: 'a crocodile' } },
  { names: ['Squares', 'Circles', 'Triangles'], kinds: ['a', 'b', 'c'], examples: { a: 'a square', b: 'a circle', c: 'a triangle' } },
  { names: ['Lions', 'Tigers', 'Elephants'], kinds: ['a', 'b', 'c'], examples: { a: 'a lion', b: 'a tiger', c: 'an elephant' } },
  { names: ['Sparrows', 'Birds', 'Snakes'], kinds: ['ab', 'b', 'c'], examples: { ab: 'a sparrow', b: 'a crow', c: 'a cobra' } },
  { names: ['Singers', 'Dancers', 'Rivers'], kinds: ['a', 'ab', 'b', 'c'], examples: { a: 'a singer who does not dance', ab: 'a singer who also dances', b: 'a dancer who does not sing', c: 'the Kaveri' } },
  { names: ['Singers', 'Dancers', 'Actors'], kinds: ['a', 'ab', 'abc', 'ac', 'b', 'bc', 'c'], examples: { a: 'a singer only', ab: 'a singer who dances but does not act', abc: 'someone who sings, dances and acts', ac: 'a singer who acts but does not dance', b: 'a dancer only', bc: 'a dancer who acts but does not sing', c: 'an actor only' } },
  { names: ['Women', 'Doctors', 'Singers'], kinds: ['a', 'ab', 'abc', 'ac', 'b', 'bc', 'c'], examples: { a: 'a woman who is neither', ab: 'a woman doctor who does not sing', abc: 'a woman doctor who sings', ac: 'a woman singer who is not a doctor', b: 'a man doctor who does not sing', bc: 'a man doctor who sings', c: 'a man singer who is not a doctor' } },
  { names: ['Boys', 'Girls', 'Students'], kinds: ['a', 'ac', 'b', 'bc', 'c'], examples: { a: 'a boy not at school', ac: 'a schoolboy', b: 'a girl not at school', bc: 'a schoolgirl', c: 'a grown-up student' } },
  { names: ['Cats', 'Dogs', 'Pets'], kinds: ['a', 'ac', 'b', 'bc', 'c'], examples: { a: 'a stray cat', ac: 'a pet cat', b: 'a stray dog', bc: 'a pet dog', c: 'a pet parrot' } },
  { names: ['Nurses', 'Women', 'Men'], kinds: ['ab', 'ac', 'b', 'c'], examples: { ab: 'a woman nurse', ac: 'a man nurse', b: 'a woman who is not a nurse', c: 'a man who is not a nurse' } },
  { names: ['Squares', 'Rectangles', 'Rhombuses'], kinds: ['abc', 'b', 'c'], examples: { abc: 'a square (it is both)', b: 'a rectangle that is not a square', c: 'a rhombus that is not a square' } }
];

export const NUMBER_TRIPLES = [
  ['Even numbers', 'Prime numbers', 'Odd numbers'],
  ['Multiples of 4', 'Even numbers', 'Prime numbers'],
  ['Multiples of 9', 'Multiples of 3', 'Prime numbers'],
  ['Multiples of 4', 'Even numbers', 'Multiples of 3'],
  ['Even numbers', 'Multiples of 3', 'Multiples of 5'],
  ['Multiples of 8', 'Multiples of 4', 'Even numbers'],
  ['Multiples of 4', 'Multiples of 6', 'Odd numbers'],
  ['Multiples of 4', 'Odd numbers', 'Even numbers'],
  ['Multiples of 4', 'Multiples of 6', 'Even numbers'],
  ['Multiples of 6', 'Even numbers', 'Multiples of 3']
].map((names) => ({ names, kinds: numberKinds(names), numbers: true }));

export const TRIPLES = [...WORD_TRIPLES, ...NUMBER_TRIPLES];

export const WORD_PAIRS = [
  { names: ['Mangoes', 'Fruits'], kinds: ['ab', 'b'] },
  { names: ['Fruits', 'Mangoes'], kinds: ['a', 'ab'] },
  { names: ['Nurses', 'Women'], kinds: ['a', 'ab', 'b'] },
  { names: ['Teachers', 'Women'], kinds: ['a', 'ab', 'b'] },
  { names: ['Cats', 'Dogs'], kinds: ['a', 'b'] },
  { names: ['Women', 'Mothers'], kinds: ['a', 'ab'] },
  { names: ['Squares', 'Rectangles'], kinds: ['ab', 'b'] },
  { names: ['Triangles', 'Circles'], kinds: ['a', 'b'] },
  { names: ['Cobras', 'Snakes'], kinds: ['ab', 'b'] },
  { names: ['Singers', 'Dancers'], kinds: ['a', 'ab', 'b'] },
  { names: ['Birds', 'Sparrows'], kinds: ['a', 'ab'] }
];

export const NUMBER_PAIRS = [
  ['Even numbers', 'Prime numbers'],
  ['Multiples of 6', 'Multiples of 3'],
  ['Odd numbers', 'Even numbers'],
  ['Even numbers', 'Multiples of 4'],
  ['Multiples of 4', 'Multiples of 6'],
  ['Multiples of 9', 'Prime numbers'],
  ['Odd numbers', 'Prime numbers']
].map((names) => ({ names, kinds: numberKinds(names), numbers: true }));

export const PAIRS = [...WORD_PAIRS, ...NUMBER_PAIRS];

/** Kinds re-lettered for the classes in another order: order[i] is the old index of new class i. */
export function reorderKinds(kinds, order) {
  return kinds.map((key) => keyOf(keyIndexes(key).map((old) => order.indexOf(old)))).sort();
}

/** The kinds of these classes, in this order, from TRIPLES or PAIRS (or null if they are not listed). */
export function kindsFor(names) {
  for (const item of [...TRIPLES, ...PAIRS]) {
    if (item.names.length !== names.length || !names.every((name) => item.names.includes(name))) continue;
    return reorderKinds(item.kinds, names.map((name) => item.names.indexOf(name)));
  }
  return null;
}

/** What is wrong with a `classes` figure (empty when it can be drawn as written). */
export function classesFigureProblems(figure) {
  const problems = [];
  const panels = figure.panels;
  if (!Array.isArray(panels) || !panels.length) return ['classes figure needs at least one panel'];
  if (panels.length > 6) problems.push('classes figure has more than 6 panels');
  const labels = panels.map((p) => p.label).filter(Boolean);
  if (new Set(labels).size !== labels.length) problems.push('classes panels need different labels');
  panels.forEach((panel, k) => {
    const at = `panel ${k + 1}`;
    if (panel.shape) {
      if (!SHAPE_BY_ID[panel.shape]) problems.push(`${at}: unknown shape "${panel.shape}"`);
      if (panel.names && panel.names.length !== SHAPE_BY_ID[panel.shape]?.count) problems.push(`${at}: names do not match the shape`);
    } else {
      const names = panel.names || [];
      if (names.length < 2 || names.length > 3) {
        problems.push(`${at}: give a shape, or 2 or 3 names with their relations`);
        return;
      }
      for (const [, , key] of pairsOf(names.length)) {
        if (!RELATIONS.includes(panel.relations?.[key])) problems.push(`${at}: relation "${key}" must be one of ${RELATIONS.join(', ')}`);
      }
      if (!problems.length && !matchShape(panel.relations, names.length)) problems.push(`${at}: no diagram has these relations`);
    }
    const count = panel.names?.length || SHAPE_BY_ID[panel.shape]?.count || 3;
    for (const key of Object.keys(panel.regions || {})) {
      const ok = key === 'none' || (/^[abc]+$/.test(key) && keyIndexes(key).every((i) => i < count) && keyOf(keyIndexes(key)) === key);
      if (!ok) problems.push(`${at}: unknown region "${key}"`);
    }
    if (panel.regions && !panel.names) problems.push(`${at}: regions need named classes`);
  });
  return problems;
}
