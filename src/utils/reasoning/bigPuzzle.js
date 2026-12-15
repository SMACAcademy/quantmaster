/**
 * Bank-size floor puzzles: 8 to 10 people on as many floors, each with 2 or 3
 * attributes (colour, city...). The puzzle and clue model is the one in
 * puzzles.js; trying every arrangement is out of the question at this size
 * (8!³ ≈ 6.5 × 10¹³), so the two solvers here search and prune instead.
 *
 * - `solveBig` treats every person and every attribute value as an item to put
 *   on a floor (one item of each kind per floor), turns each clue into a rule
 *   between two items' floors, and keeps every item's possible floors trimmed
 *   while it searches, trying the most constrained item first.
 * - `solveBigBySlots` fills the building floor by floor from the bottom (who
 *   lives there, then that person's values) and reads each clue through "who
 *   is on which floor, who holds which value", knowing that anyone not yet
 *   placed lives higher up.
 *
 * Both stop at `limit` solutions or after `budget` steps (then `complete` is
 * false, and a caller must not trust the count).
 */

import { puzzleClueHolds } from './puzzles.js';

/* ------------------------------ solver 1: items on floors ------------------------------ */

const bits = (mask) => {
  const out = [];
  for (let f = 0; mask; f++, mask >>= 1) if (mask & 1) out.push(f);
  return out;
};
const single = (mask) => mask && !(mask & (mask - 1));

/** The rule a clue puts on the floors of its two items (fx, fy), or on one item's floor. */
function rule(clue, n) {
  switch (clue.t) {
    case 'same':
      return (fx, fy) => fx === fy;
    case 'diff':
      return (fx, fy) => fx !== fy;
    case 'above':
      return (fx, fy) => fx > fy;
    case 'justAbove':
      return (fx, fy) => fx === fy + 1;
    case 'gap':
      return (fx, fy) => Math.abs(fx - fy) - 1 === clue.k;
    case 'adjacent':
      return (fx, fy) => Math.abs(fx - fy) === 1;
    case 'notAdjacent':
      return (fx, fy) => fx !== fy && Math.abs(fx - fy) !== 1;
    case 'at':
      return (f) => f === clue.k;
    case 'notAt':
      return (f) => f !== clue.k;
    case 'parity':
      return (f) => ((f + 1) % 2 === 0) === clue.even;
    case 'extreme':
      return (f) => f === 0 || f === n - 1;
    default:
      throw new Error(`unknown puzzle clue "${clue.t}"`);
  }
}

/** The items' starting floors and the trimming step, for a set of clues. */
function setup(puzzle, clues) {
  const n = puzzle.people.length;
  const kinds = puzzle.attrs.length + 1;
  const items = kinds * n;
  const item = (s) => (s.p !== undefined ? s.p : (s.a + 1) * n + s.v);
  const full = (1 << n) - 1;
  const start = Array(items).fill(full);
  const pairs = [];
  for (const clue of clues) {
    const ok = rule(clue, n);
    if (clue.y) pairs.push([item(clue.x), item(clue.y), ok]);
    else start[item(clue.x)] &= bits(full).filter(ok).reduce((m, f) => m | (1 << f), 0);
  }

  /** Trim the floors until nothing changes; false if some item has none left. */
  const trim = (dom) => {
    for (let changed = true; changed; ) {
      changed = false;
      for (const [x, y, ok] of pairs) {
        const fx = bits(dom[x]);
        const fy = bits(dom[y]);
        const keepX = fx.filter((a) => fy.some((b) => ok(a, b))).reduce((m, f) => m | (1 << f), 0);
        const keepY = fy.filter((b) => fx.some((a) => ok(a, b))).reduce((m, f) => m | (1 << f), 0);
        if (keepX !== dom[x] || keepY !== dom[y]) {
          dom[x] = keepX;
          dom[y] = keepY;
          changed = true;
          if (!keepX || !keepY) return false;
        }
      }
      // One item of each kind per floor.
      for (let k = 0; k < kinds; k++) {
        const base = k * n;
        for (let i = 0; i < n; i++) {
          if (!single(dom[base + i])) continue;
          for (let j = 0; j < n; j++) {
            if (j !== i && dom[base + j] & dom[base + i]) {
              dom[base + j] &= ~dom[base + i];
              if (!dom[base + j]) return false;
              changed = true;
            }
          }
        }
        for (let f = 0; f < n; f++) {
          const can = [];
          for (let i = 0; i < n; i++) if (dom[base + i] & (1 << f)) can.push(i);
          if (!can.length) return false;
          if (can.length === 1 && dom[base + can[0]] !== 1 << f) {
            dom[base + can[0]] = 1 << f;
            changed = true;
          }
        }
      }
    }
    return true;
  };
  return { n, kinds, items, start, trim };
}

/** How open the puzzle still is after trimming: the sum of log2(floors left) over all items; -1 if impossible. */
function openness(puzzle, clues) {
  const { start, trim } = setup(puzzle, clues);
  const dom = start.slice();
  if (!trim(dom)) return -1;
  return dom.reduce((sum, mask) => sum + Math.log2(bits(mask).length), 0);
}

/** Every solution (up to `limit`). With an `rng`, floors are tried in random order (to sample). */
export function solveBig(puzzle, clues = puzzle.clues, { limit = 2, budget = 200000, rng = null } = {}) {
  const { n, items, start, trim } = setup(puzzle, clues);
  const solutions = [];
  let steps = 0;
  let complete = true;
  const search = (dom) => {
    if (solutions.length >= limit || !complete) return;
    if (++steps > budget) {
      complete = false;
      return;
    }
    if (!trim(dom)) return;
    let pick = -1;
    for (let i = 0; i < items; i++) {
      if (single(dom[i])) continue;
      if (pick === -1 || bits(dom[i]).length < bits(dom[pick]).length) pick = i;
    }
    if (pick === -1) {
      const floor = dom.map((m) => bits(m)[0]);
      const slot = floor.slice(0, n);
      const attr = puzzle.attrs.map((_, a) => slot.map((f) => floor.slice((a + 1) * n, (a + 2) * n).indexOf(f)));
      solutions.push({ slot, attr });
      return;
    }
    const floors = bits(dom[pick]);
    for (const f of rng ? rng.shuffle(floors) : floors) {
      const next = dom.slice();
      next[pick] = 1 << f;
      search(next);
      if (solutions.length >= limit || !complete) return;
    }
  };
  search(start);
  return { solutions, complete };
}

/* ------------------------------ solver 2: floor by floor ------------------------------ */

/** Every solution (up to `limit`), filling floors from the bottom; an independent check of solveBig. */
export function solveBigBySlots(puzzle, clues = puzzle.clues, { limit = 2, budget = 400000 } = {}) {
  const n = puzzle.people.length;
  const attrs = puzzle.attrs.length;
  const whoIn = []; // person on each filled floor
  const holders = Array.from({ length: attrs }, () => Array(n).fill(-1)); // person holding each value
  const solutions = [];
  let steps = 0;
  let complete = true;

  let pending = attrs; // the next attribute the newest floor's person still needs (attrs: none)
  // The floors a subject can still be on: its own floor once placed, else from the lowest open floor up.
  const range = (s) => {
    const top = whoIn.length;
    if (s.p !== undefined) {
      const at = whoIn.indexOf(s.p);
      return at === -1 ? [top, n - 1] : [at, at];
    }
    const holder = holders[s.a][s.v];
    if (holder !== -1) {
      const at = whoIn.indexOf(holder);
      return [at, at];
    }
    // The newest floor's person may still take this value.
    return [s.a >= pending ? top - 1 : top, n - 1];
  };
  const RELATIONS = {
    same: (x, y) => x === y,
    diff: (x, y) => x !== y,
    above: (x, y) => x > y,
    justAbove: (x, y) => x - y === 1,
    gap: (x, y, k) => x !== y && Math.abs(x - y) - 1 === k,
    adjacent: (x, y) => Math.abs(x - y) === 1,
    notAdjacent: (x, y) => x !== y && Math.abs(x - y) !== 1,
    at: (x, _, k) => x === k,
    notAt: (x, _, k) => x !== k,
    parity: (x, _, even) => (x % 2 === 1) === even,
    extreme: (x) => x === 0 || x === n - 1
  };
  /** Can the clue still come true, given where each subject can still be? */
  const possible = (clue) => {
    const [xLo, xHi] = range(clue.x);
    const [yLo, yHi] = clue.y ? range(clue.y) : [0, 0];
    const extra = clue.t === 'parity' ? clue.even : clue.k;
    const holds = RELATIONS[clue.t];
    if (!holds) throw new Error(`unknown puzzle clue "${clue.t}"`);
    for (let x = xLo; x <= xHi; x++) for (let y = yLo; y <= yHi; y++) if (holds(x, y, extra)) return true;
    return false;
  };
  const fine = () => clues.every(possible);

  const record = () => {
    const slot = Array.from({ length: n }, (_, p) => whoIn.indexOf(p));
    const attr = holders.map((h) => Array.from({ length: n }, (_, p) => h.indexOf(p)));
    solutions.push({ slot, attr });
  };
  const nextFloor = () => {
    if (solutions.length >= limit || !complete) return;
    if (whoIn.length === n) {
      record();
      return;
    }
    for (let p = 0; p < n; p++) {
      if (whoIn.includes(p)) continue;
      whoIn.push(p);
      pending = 0;
      if (fine()) values(p, 0);
      pending = attrs;
      whoIn.pop();
      if (solutions.length >= limit || !complete) return;
    }
  };
  // The person just placed takes one free value of each attribute, checking the clues after each.
  const values = (p, a) => {
    if (a === attrs) {
      nextFloor();
      return;
    }
    for (let v = 0; v < n; v++) {
      if (holders[a][v] !== -1) continue;
      if (++steps > budget) {
        complete = false;
        return;
      }
      holders[a][v] = p;
      pending = a + 1;
      if (fine()) values(p, a + 1);
      pending = a;
      holders[a][v] = -1;
      if (solutions.length >= limit || !complete) return;
    }
  };
  nextFloor();
  return { solutions, complete };
}

/** Every true clue of the kinds bank puzzles use, about people and attribute holders. */
function trueClues(puzzle, truth) {
  const n = puzzle.people.length;
  const subjects = [...puzzle.people.map((_, p) => ({ p })), ...puzzle.attrs.flatMap((_, a) => Array.from({ length: n }, (_, v) => ({ a, v })))];
  const out = [];
  const add = (clue) => {
    if (puzzleClueHolds(truth, clue)) out.push(clue);
  };
  for (const x of subjects) {
    for (let k = 0; k < n; k++) add({ t: 'at', x, k });
    add({ t: 'extreme', x });
    for (const even of [true, false]) add({ t: 'parity', x, even });
    for (const y of subjects) {
      if (x === y) continue;
      // "Ravi likes red", "the person who likes red is from Pune": y is always a value.
      if (y.a !== undefined && (x.p !== undefined || x.a < y.a)) {
        add({ t: 'same', x, y });
        add({ t: 'diff', x, y });
      }
      add({ t: 'above', x, y });
      add({ t: 'justAbove', x, y });
      for (let k = 1; k <= 3; k++) add({ t: 'gap', x, y, k });
      add({ t: 'notAdjacent', x, y });
    }
  }
  // A clue linking one subject to itself ("Ravi is not adjacent to Ravi") says nothing.
  return out.filter((clue) => !clue.y || clue.t === 'same' || clue.t === 'diff' || puzzleClueHolds(truth, { t: 'diff', x: clue.x, y: clue.y }));
}

/** How many clues of each kind a bank puzzle may use, so it reads like one. */
const CAPS = { same: 6, diff: 3, at: 2, notAt: 2, parity: 2, extreme: 1, justAbove: 4, gap: 4, above: 3, notAdjacent: 2 };

/**
 * A puzzle whose printed clues have exactly one solution, or null for this seed.
 * `attrSpecs` already holds n values each. Clues are added one at a time, each
 * the one (of a few candidates) that rules out the most arrangements still
 * possible; then any clue the others imply is dropped.
 */
export function makeBigPuzzle(rng, { people, attrSpecs, maxClues = 18 }) {
  const n = people.length;
  const puzzle = { kind: 'floors', people, slots: true, attrs: attrSpecs.map((a) => a.name), attrSpecs };
  const perm = () => rng.shuffle(Array.from({ length: n }, (_, i) => i));
  const truth = { slot: perm(), attr: attrSpecs.map(() => perm()) };
  let pool = rng.shuffle(trueClues(puzzle, truth));
  const clues = [];
  const used = {};
  const unique = (list) => {
    const { solutions, complete } = solveBig(puzzle, list, { limit: 2, budget: 400000 });
    return complete && solutions.length === 1;
  };
  for (let round = 0; round < 40; round++) {
    // A spread of arrangements the clues so far still allow, from randomised searches.
    const seen = new Map();
    for (let tries = 0; tries < 30; tries++) {
      const found = solveBig(puzzle, clues, { limit: 1, budget: 20000, rng }).solutions[0];
      if (found) seen.set(JSON.stringify(found), found);
    }
    const solutions = [...seen.values()];
    if (solutions.length <= 1 && unique(clues)) break;
    const allowed = pool.filter((clue) => (used[clue.t] || 0) < (CAPS[clue.t] ?? 2));
    const options = allowed.slice(0, 40);
    if (!options.length) return null;
    // The clue ruling out most of the sampled arrangements; among equals, the one leaving the floors least open.
    let best = null;
    let bestScore = null;
    for (const clue of options) {
      const score = [solutions.filter((s) => !puzzleClueHolds(s, clue)).length, -openness(puzzle, [...clues, clue])];
      if (!best || score[0] > bestScore[0] || (score[0] === bestScore[0] && score[1] > bestScore[1])) {
        best = clue;
        bestScore = score;
      }
    }
    clues.push(best);
    used[best.t] = (used[best.t] || 0) + 1;
    pool = pool.filter((clue) => clue !== best);
  }
  if (!unique(clues)) return null;
  for (let i = clues.length - 1; i >= 0; i--) {
    const without = clues.filter((_, j) => j !== i);
    if (unique(without)) clues.splice(i, 1);
  }
  if (clues.length > maxClues) return null;
  // Order clues as printed puzzles do: relations first, the definite ones mixed in.
  return { ...puzzle, clues: rng.shuffle(clues), truth };
}
