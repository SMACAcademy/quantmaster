/**
 * Time sequence and scheduling: its hand-written questions, its generators,
 * its simulation and the `timeline` figure checks.
 *
 *   - Every hand-written question is re-solved from its structured form
 *     (tests/fixtures/timeSequence.js) by enumeration: every minute of the
 *     day, every day of the week or every date of the month is tried against
 *     the facts, exactly one must fit, the printed text must state those facts,
 *     and the keyed option must be the one that matches.
 *   - Generated questions are re-solved the same way from their parameters.
 *   - The simulation's tasks and readings agree with the same arithmetic.
 *
 * Times are formatted here by a separate little formatter, so a slip in the
 * app's own formatter would show up as a mismatch.
 */

import { describe, it, expect } from 'vitest';

import { getTemplate, templatesForTopic } from '../src/generators/index.js';
import { buildInstance } from '../src/generators/engine.js';
import { getSimulation } from '../src/simulations/index.js';
import { initialValues, run } from '../src/simulations/core.js';
import { questionRepository, levelRepository } from '../src/repositories/contentRepository.js';
import { timelineFigureProblems } from '../src/utils/reasoning/timeSequence.js';
import { TIME_SEQUENCE_QUESTIONS } from './fixtures/timeSequence.js';

const TOPIC = 'time-sequence';
const WEEK_SUN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEK_MON = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/* ------------------------------ independent helpers ------------------------------ */

const toMin = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
function clockOf(min) {
  const t = ((min % 1440) + 1440) % 1440;
  const h = Math.floor(t / 60);
  const m = t % 60;
  const suffix = h >= 12 ? 'p.m.' : 'a.m.';
  const hh = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${hh}:${m < 10 ? `0${m}` : m} ${suffix}`;
}
const hm = (min) => (min >= 60 ? `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}` : `${min} min`);
const mins = (n) => `${n} minute${n === 1 ? '' : 's'}`;
const ord = (n) => (n % 10 === 1 && n !== 11 ? `${n}st` : n % 10 === 2 && n !== 12 ? `${n}nd` : n % 10 === 3 && n !== 13 ? `${n}rd` : `${n}th`);
const shiftDay = (day, k) => WEEK_SUN[(WEEK_SUN.indexOf(day) + k + 700) % 7];

/** Solve a chain of "a is d minutes after b" by trying every minute for each unknown in turn. */
function solveChain({ known, rels, window }) {
  const t = Object.fromEntries(Object.entries(known).map(([k, v]) => [k, toMin(v)]));
  let progress = true;
  while (progress) {
    progress = false;
    for (const [a, b, d] of rels) {
      const ka = a in t;
      const kb = b in t;
      if (ka === kb) continue;
      const fits = [];
      for (let x = 0; x < 2880; x++) if ((ka ? t[a] - x : x - t[b]) === d) fits.push(x);
      expect(fits).toHaveLength(1);
      t[ka ? b : a] = fits[0];
      progress = true;
    }
  }
  for (const [a, b, d] of rels) expect(t[a] - t[b]).toBe(d);
  if (window) for (const v of Object.values(t)) expect(v >= toMin(window[0]) && v <= toMin(window[1])).toBe(true);
  return t;
}

function chainAnswer(spec) {
  const t = solveChain(spec);
  const { ask } = spec;
  if (ask.time) return clockOf(t[ask.time]);
  if (ask.gap) return hm(t[ask.gap[0]] - t[ask.gap[1]]);
  const names = ask.first || ask.last;
  const values = names.map((n) => t[n]);
  const target = ask.first ? Math.min(...values) : Math.max(...values);
  const who = names.filter((n) => t[n] === target);
  expect(who).toHaveLength(1);
  return ask.withTime ? `${who[0]}, at ${clockOf(target)}` : who[0];
}

/** Every minute of the day as the moment of speaking: the last departure was `ago` minutes before it, the next is `next`. */
function busSaid({ interval, ago, next }) {
  const n = toMin(next);
  const deps = [];
  for (let d = n % interval; d < 1440; d += interval) deps.push(d);
  const fits = [];
  for (let t = 0; t < 1440; t++) {
    const before = deps.filter((d) => d < t);
    const after = deps.filter((d) => d > t);
    if (before.length && after.length && t - before[before.length - 1] === ago && after[0] === n) fits.push(t);
  }
  expect(fits).toHaveLength(1);
  return fits[0];
}

function busAnswer(spec) {
  if (spec.ask === 'said') return clockOf(busSaid(spec));
  if (spec.ask === 'wait') return mins(toMin(spec.next) + spec.delay - busSaid(spec));
  const deps = [];
  for (let d = toMin(spec.first); d < 1440; d += spec.interval) deps.push(d);
  const a = toMin(spec.arrive);
  return mins(deps.find((d) => d > a) - a);
}

function daysAnswer({ known, ask }) {
  const fits = [];
  for (let today = 0; today < 7; today++) {
    const there = WEEK_SUN[(today + known.offset + 70) % 7];
    const wanted = known.shift ? shiftDay(known.day, known.shift) : known.day;
    if (there === wanted) fits.push(today);
  }
  expect(fits).toHaveLength(1);
  return WEEK_SUN[(fits[0] + ask + 70) % 7];
}

function memoryAnswer({ domain, people, firstDay }) {
  const items = domain === 'week' ? WEEK_MON : Array.from({ length: 31 }, (_, i) => i + 1);
  const pos = (x) => (domain === 'week' ? WEEK_MON.indexOf(x) : x);
  const test = ([op, v], x) => {
    if (op === 'after') return pos(x) > pos(v);
    if (op === 'before') return pos(x) < pos(v);
    if (op === 'notBefore') return pos(x) >= pos(v);
    if (op === 'notAfter') return pos(x) <= pos(v);
    if (op === 'not') return x !== v;
    if (op === 'odd') return x % 2 === 1;
    if (op === 'weekday') return shiftDay(firstDay, x - 1) === v;
    throw new Error(op);
  };
  const fits = items.filter((x) => people.every((conds) => conds.every((c) => test(c, x))));
  expect(fits).toHaveLength(1);
  return domain === 'week' ? fits[0] : ord(fits[0]);
}

function monthAnswer({ date, day, length, ask }) {
  const dates = [];
  for (let d = 1; d <= length; d++) if (shiftDay(day, d - date) === ask.last) dates.push(d);
  return ord(dates[dates.length - 1]);
}

/** The true minute at which someone who goes by their watch arrives for `target`. */
function trueArrival({ actual, belief }, target) {
  const readings = [];
  for (let w = 0; w < 2880; w++) if (w - belief === target) readings.push(w);
  expect(readings).toHaveLength(1);
  const truths = [];
  for (let t = 0; t < 2880; t++) if (t + actual === readings[0]) truths.push(t);
  expect(truths).toHaveLength(1);
  return truths[0];
}

function watchAnswer(spec) {
  if (spec.mode === 'walk') {
    const truths = [];
    for (let t = 0; t < 1440; t++) if (t + spec.fast === toMin(spec.shows)) truths.push(t);
    expect(truths).toHaveLength(1);
    const diff = truths[0] + spec.walk - toMin(spec.bus);
    return diff > 0 ? `${mins(diff)} after the bus has left` : `${mins(-diff)} before the bus leaves`;
  }
  if (spec.mode === 'gain') {
    const set = toMin(spec.set);
    const truths = [];
    for (let t = set; t < set + 1440; t++) if ((t - set) * (60 + spec.gain) === (toMin(spec.shows) - set) * 60) truths.push(t);
    expect(truths).toHaveLength(1);
    const d = truths[0] - toMin(spec.due);
    return d < 0 ? `${mins(-d)} early` : `${mins(d)} late`;
  }
  const target = toMin(spec.target);
  const arrivals = spec.people.map((p) => trueArrival(p, target));
  if (spec.ask === 'time') return clockOf(arrivals[0]);
  const first = arrivals[0] < arrivals[1] ? 0 : 1;
  return `${spec.people[first].name} arrives first and waits ${mins(Math.abs(arrivals[0] - arrivals[1]))}`;
}

const SOLVERS = { chain: chainAnswer, bus: busAnswer, days: daysAnswer, memory: memoryAnswer, month: monthAnswer, watch: watchAnswer };
const keyedText = (q) => q.options.find((o) => o.id === q.correctAnswer[0]).text;
const fullText = (q) => `${q.context || ''} ${q.question}`;

/* ------------------------------ hand-written ------------------------------ */

describe('hand-written time-sequence questions', () => {
  for (const spec of TIME_SEQUENCE_QUESTIONS) {
    it(`${spec.id}: states its facts, and only the keyed option is the enumerated answer`, () => {
      const q = questionRepository.getById(`${TOPIC}-${spec.id}`);
      expect(q).toBeTruthy();
      for (const m of spec.mentions) expect(fullText(q)).toContain(m);
      const answer = SOLVERS[spec.kind](spec);
      expect(q.options.filter((o) => o.text === answer).map((o) => o.id)).toEqual(q.correctAnswer);
      // The explanation names every option, so it says why each wrong one is wrong.
      for (const o of q.options) {
        const token = o.text.split(' ').length > 4 ? o.text.split(' ').find((w) => /\d/.test(w)) : o.text;
        expect(q.explanation, o.text).toContain(token);
      }
    });
  }

  it('checks every hand-written question: 21, seven per difficulty, each answer letter keyed at least three times', () => {
    const qs = questionRepository.getAll().filter((q) => q.topicId === TOPIC);
    expect(qs).toHaveLength(21);
    expect(TIME_SEQUENCE_QUESTIONS.map((s) => `${TOPIC}-${s.id}`).sort()).toEqual(qs.map((q) => q.id).sort());
    for (const d of ['easy', 'medium', 'complex']) expect(qs.filter((q) => q.difficulty === d)).toHaveLength(7);
    for (const letter of ['a', 'b', 'c', 'd']) expect(qs.filter((q) => q.correctAnswer[0] === letter).length).toBeGreaterThanOrEqual(3);
    for (const q of qs) expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
  });

  it('embeds the simulation first in the lesson and names the calendar and clock topics', () => {
    const level = levelRepository.getById(`${TOPIC}-level-0`);
    expect(level.lesson.blocks[0]).toEqual({ type: 'simulation', simulationId: 'time-sequence-explorer' });
    const words = level.lesson.blocks.map((b) => b.body || '').join(' ');
    expect(words).toContain('Calendars topic');
    expect(words).toContain('Clocks topic');
  });

  it('draws only valid timeline figures', () => {
    const level = levelRepository.getById(`${TOPIC}-level-0`);
    const figures = [
      ...questionRepository.getAll().filter((q) => q.topicId === TOPIC && q.figure).map((q) => q.figure),
      ...level.lesson.blocks.filter((b) => b.figure).map((b) => b.figure)
    ];
    expect(new Set(figures.map((f) => f.scale))).toEqual(new Set(['time', 'day', 'date']));
    for (const f of figures) expect(timelineFigureProblems(f)).toEqual([]);
  });
});

describe('timeline figure checks', () => {
  it('rejects figures that cannot be drawn or would mislead', () => {
    expect(timelineFigureProblems({ scale: 'time', from: '10:00', to: '09:00', step: 10, marks: [] })[0]).toMatch(/from before to/);
    expect(timelineFigureProblems({ scale: 'time', from: '09:00', to: '11:00', step: 5, marks: [{ at: '09:30', label: 'x' }] })[0]).toMatch(/at most 8 steps/);
    expect(timelineFigureProblems({ scale: 'time', from: '09:00', to: '10:00', step: 10, marks: [{ at: '10:30', label: 'Late' }] })[0]).toMatch(/off the time line/);
    expect(timelineFigureProblems({ scale: 'day', cells: [{ caption: 'today', day: 'Monday' }, { caption: 'tomorrow', day: 'Wednesday' }] })[0]).toMatch(/do not run in order/);
    expect(timelineFigureProblems({ scale: 'date', from: 1, to: 9, rows: [{ label: 'Asha', dates: [12] }] })[0]).toMatch(/off the strip/);
    expect(timelineFigureProblems({ scale: 'week' })[0]).toMatch(/scale must be/);
  });
});

/* ------------------------------ generated ------------------------------ */

describe('generated time-sequence questions', () => {
  function each(id, seeds, fn) {
    const template = getTemplate(id);
    let built = 0;
    for (let seed = 1; seed <= seeds; seed++) {
      const { question } = buildInstance(template, seed);
      if (!question) continue;
      built += 1;
      expect(question.options).toHaveLength(4);
      expect(new Set(question.options.map((o) => o.text)).size).toBe(4);
      fn(question, question.parameters);
    }
    expect(built).toBeGreaterThan(seeds / 3);
  }
  const keyedOnly = (q, answer) => expect(q.options.filter((o) => o.text === answer).map((o) => o.id)).toEqual(q.correctAnswer);

  it('registers the five templates', () => {
    expect(templatesForTopic(TOPIC).map((t) => t.id)).toEqual(['ts-gen-arrival', 'ts-gen-bus', 'ts-gen-days', 'ts-gen-memory', 'ts-gen-watch']);
  });

  it('arrival: the second person is found from the start the first person fixes', () => {
    each('ts-gen-arrival', 80, (q, p) => {
      const rels = [p.late ? ['A', 'start', p.x] : ['start', 'A', p.x], p.before ? ['start', 'B', p.y] : ['B', 'start', p.y]];
      const answer = chainAnswer({ known: { A: `${Math.floor(p.aTime / 60)}:${String(p.aTime % 60).padStart(2, '0')}` }, rels, ask: { time: 'B' } });
      expect(q.question).toContain(clockOf(p.aTime));
      expect(q.question).toContain(`${mins(p.x)} ${p.late ? 'late' : 'early'}`);
      keyedOnly(q, answer);
    });
  });

  it('bus: exactly one minute of the day fits the clerk\'s words', () => {
    each('ts-gen-bus', 80, (q, p) => {
      const next = `${Math.floor(p.next / 60)}:${String(p.next % 60).padStart(2, '0')}`;
      expect(q.question).toContain(`every ${p.k} minutes`);
      expect(q.question).toContain(clockOf(p.next));
      keyedOnly(q, busAnswer({ interval: p.k, ago: p.m, next, ask: 'said' }));
    });
  });

  it('days: exactly one today fits the clue', () => {
    each('ts-gen-days', 80, (q, p) => {
      expect(q.question).toContain(p.day);
      keyedOnly(q, daysAnswer({ known: { offset: p.known, day: p.day }, ask: p.ask }));
    });
  });

  it('memory: exactly one date fits both people, ends read as the words say', () => {
    each('ts-gen-memory', 80, (q, p) => {
      for (const person of p.people) expect(q.question).toContain(`${person.low.words} but ${person.high.words}`);
      const people = p.people.map(({ low, high }) => [[low.kind, low.n], [high.kind, high.n]]);
      keyedOnly(q, memoryAnswer({ domain: 'date', people }));
    });
  });

  it('watch: the true arrival is found by trying every reading and every true minute', () => {
    each('ts-gen-watch', 80, (q, p) => {
      const off = trueArrival(p, p.target) - p.target;
      expect(q.question).toContain(clockOf(p.target));
      keyedOnly(q, off > 0 ? `${mins(off)} late` : `${mins(-off)} early`);
    });
  });
});

/* ------------------------------ simulation ------------------------------ */

describe('time-sequence-explorer simulation', () => {
  const sim = getSimulation('time-sequence-explorer');
  const at = (values) => run(sim, { ...initialValues(sim), ...values }).result;

  it('solves each task with its own solution', () => {
    for (const task of sim.tasks) {
      const { values, result } = run(sim, { ...initialValues(sim), ...task.solution });
      expect(task.check(values, result.numbers), task.id).toBe(true);
    }
  });

  it('bus: the clerk speaks m minutes after the last bus, and only while m is under the interval', () => {
    for (const interval of [10, 20, 35]) {
      for (const ago of [1, 9, 19, 34]) {
        const n = at({ mode: 'bus', interval, ago }).numbers;
        if (ago < interval) {
          expect(busSaid({ interval, ago, next: '10:15' })).toBe(n.said);
          expect(n.wait).toBe(interval - ago);
        } else expect(n.valid).toBe(false);
      }
    }
  });

  it('days: every box of the strip agrees with counting from today', () => {
    for (const known of ['-2', '-1', '1', '2']) {
      const n = at({ mode: 'days', known, day: 'wednesday' }).numbers;
      for (const ask of [-2, -1, 0, 1, 2]) expect(n.byOffset[ask]).toBe(daysAnswer({ known: { offset: Number(known), day: 'Wednesday' }, ask }));
    }
  });

  it('memory: the "Both" row is the dates strictly inside both ranges', () => {
    const n = at({ mode: 'memory', bAfter: 13, bBefore: 19 }).numbers;
    expect(n.a).toEqual([11, 12, 13, 14, 15, 16]);
    expect(n.b).toEqual([14, 15, 16, 17, 18]);
    expect(n.both).toEqual([14, 15, 16]);
  });
});
