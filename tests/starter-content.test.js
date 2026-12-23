/** Clocks, boats and streams, and the reasoning puzzles: every answer worked out again here, by simulation or by trying every case. */

import { describe, expect, it } from 'vitest';

import boats from '../src/data/content/boats-streams.json';
import clocks from '../src/data/content/clocks.json';
import puzzleFile from '../src/data/puzzles.json';

const answerOf = (file, id) => {
  const q = file.questions.find((x) => x.id === id);
  return q.answer ? q.answer.value : q.options.find((o) => o.id === q.correctAnswer[0]).text;
};
const clock = (n) => answerOf(clocks, `clocks-q-0${n}`);
const boat = (n) => answerOf(boats, `boats-streams-q-0${n}`);
const puzzle = (id) => puzzleFile.puzzles.find((p) => p.id === id).answer;

/** The angle between the hands, `minutes` after 12:00, from 0 to 180. */
const gap = (minutes) => {
  const d = Math.abs(minutes * 6 - minutes * 0.5) % 360;
  return Math.min(d, 360 - d);
};
/** Every time in a range (in minutes) when the hands make this angle, found on a grid of 1/11 minute, where they all fall. */
const timesAt = (angle, from, to) => {
  const out = [];
  for (let k = from * 11; k < to * 11; k++) if (Math.abs(gap(k / 11) - angle) < 1e-7) out.push(k);
  return out;
};
const text = (elevenths) => {
  const whole = Math.floor(elevenths / 11);
  const rest = elevenths % 11;
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}${rest ? ` ${rest}/11` : ''}`;
};

describe('clocks', () => {
  it('finds right angles, opposites and how often they happen', () => {
    expect(text(timesAt(90, 300, 360)[1])).toBe(clock(18));
    expect(timesAt(180, 420, 480).map(text)).toEqual([clock(19)]);
    expect(timesAt(90, 0, 1440)).toHaveLength(clock(21));
  });

  it('runs the faulty clocks', () => {
    expect((48 * 20) / 60).toBe(clock(17));
    let minutes = 0; // true minutes since Monday 6 a.m., until the clock shows Tuesday 6:15 p.m.
    while (minutes * (1450 / 1440) < 36 * 60 + 15 - 1e-9) minutes += 1;
    expect(`${(6 + minutes / 60) % 12}:00 p.m.`).toBe(clock(22));
  });

  it('turns the dial over in a mirror', () => {
    const mirror = (h, m) => 720 - (h * 60 + m);
    expect(text(mirror(5, 35) * 11)).toBe(clock(20));
    expect(gap(mirror(7, 10))).toBe(clock(23));
  });
});

describe('boats and streams', () => {
  /** The only pair of whole or half speeds, boat faster than stream, that fits. */
  const only = (fits) => {
    const found = [];
    for (let b = 0.5; b <= 60; b += 0.5) for (let s = 0.5; s < b; s += 0.5) if (fits(b, s)) found.push({ b, s });
    expect(found).toHaveLength(1);
    return found[0];
  };
  const same = (x, y) => Math.abs(x - y) < 1e-9;

  it('finds the speeds that fit each trip', () => {
    expect(only((b, s) => same(b + s, 20) && same(b - s, 12)).s).toBe(boat(17));
    expect(`${only((b, s) => same(36 / (b + s), 3) && same(36 / (b - s), 4.5)).s} km/hr`).toBe(boat(18));
    expect(only((b, s) => b === 14 && same(b + s, 3 * (b - s))).s).toBe(boat(19));
    expect(only((b, s) => b === 10 && same(24 / (b - s) + 24 / (b + s), 5)).s).toBe(boat(20));
    expect(`${only((b, s) => same(24 / (b - s) + 36 / (b + s), 6) && same(36 / (b - s) + 24 / (b + s), 6.5)).b} km/hr`).toBe(boat(21));
  });

  it('drifts the log and the hat, whatever the rower’s speed', () => {
    for (const distance of [24, 60, 7]) expect(distance / ((distance / 4 - distance / 6) / 2)).toBeCloseTo(parseFloat(boat(22)), 9);
    const s = boat(23);
    for (const b of [6, 9, 20]) {
      const turn = -(b - s) * 0.25; // where he turns, with the river flowing in the + direction
      const back = (0.25 * s - turn) / b; // the hat keeps drifting while he comes back
      expect(turn + (b + s) * back).toBeCloseTo(2, 9);
    }
  });
});

describe('reasoning puzzles', () => {
  it('paints and cuts the cube', () => {
    let two = 0;
    const side = [0, 1, 2, 3];
    for (const x of side) for (const y of side) for (const z of side) if ([x, y, z].filter((v) => v === 0 || v === 3).length === 2) two += 1;
    expect(two).toBe(puzzle('painted-cube-64'));
  });

  it('has one family that fits', () => {
    const totals = [];
    for (let b = 1; b < 30; b++) for (let g = 1; g < 30; g++) if (b - 1 === g && b === 2 * (g - 1)) totals.push(b + g);
    expect(totals).toEqual([puzzle('brothers-and-sisters')]);
  });

  it('walks the turns and counts the row', () => {
    expect(Math.hypot(8, 3 - 9)).toBe(puzzle('three-turns-home'));
    const rows = [];
    for (let n = 20; n < 100; n++) if (n - 15 + 1 === 20 && n >= 12) rows.push(n);
    expect(rows).toEqual([puzzle('swapped-places')]);
  });

  it('seats the six friends one way only, with every clue needed for it', () => {
    const permute = (list) => (list.length < 2 ? [list] : list.flatMap((x, i) => permute([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [x, ...rest])));
    const clues = [
      (at) => at('A') === 0,
      (at) => at('B') === at('A') + 3,
      (at) => at('C') === at('B') + 1,
      (at) => Math.abs(at('D') - at('A')) > 1 && at('D') !== 0 && at('D') !== 5,
      (at) => at('F') === 0 || at('F') === 5
    ];
    const rows = permute(['A', 'B', 'C', 'D', 'E', 'F']).filter((row) => clues.every((clue) => clue((who) => row.indexOf(who))));
    expect(rows).toEqual([['A', 'E', 'D', 'B', 'C', 'F']]);
    expect(rows[0].indexOf('F') - rows[0].indexOf('E') - 1).toBe(puzzle('six-in-a-row'));
  });
});
