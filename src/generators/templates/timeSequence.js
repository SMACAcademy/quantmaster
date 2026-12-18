/**
 * Time sequence and scheduling (utils/reasoning/timeSequence.js).
 *
 *   ts-gen-arrival  one person reached some minutes late (or early) at a given
 *                   time; another reached some minutes before or after the
 *                   start. When did the second reach?
 *   ts-gen-bus      buses every k minutes; "the last one left m minutes ago and
 *                   the next leaves at T". When was this said?
 *   ts-gen-days     "If the day before yesterday was Thursday, what day will it
 *                   be the day after tomorrow?"
 *   ts-gen-memory   two people each remember a range of dates; only one date
 *                   fits both.
 *   ts-gen-watch    a watch that is fast or slow, and an owner who believes
 *                   something else about it: how early or late does the owner arrive?
 *
 * Each question is built forward with arithmetic. `verify` re-solves it by
 * enumeration: every minute of the day, every day of the week or every date of
 * the month is tried against the statements as printed, and exactly one must fit.
 * The three wrong options are fixed in params, each a named slip, so the
 * explanation can say why each is wrong.
 */

import { dayAfter, DAYS, offsetWords, timeText } from '../../utils/reasoning/timeSequence.js';

const TOPIC = 'time-sequence';
const NAMES = ['Kavya', 'Ravi', 'Meena', 'Arjun', 'Divya', 'Farhan', 'Gauri', 'Harish', 'Ishita', 'Jeevan', 'Lakshmi', 'Manoj', 'Nandini', 'Pranav', 'Rekha', 'Suresh'];
const EVENTS = ['a meeting', 'an interview', 'a seminar', 'a class', 'a rehearsal', 'a doctor\'s appointment'];
const MONTHS = ['January', 'March', 'April', 'June', 'July', 'August', 'October', 'December'];
const DAY = 1440;

const minutes = (n) => `${n} minute${n === 1 ? '' : 's'}`;
const ordinal = (n) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const the = (event) => event.replace(/^an? /, 'the ');
/** A time such as "10:15 a.m." ending a sentence keeps one full stop. */
const tidy = (text) => text.replace(/\.\./g, '.');
function tidied(out) {
  return { ...out, question: tidy(out.question), explanation: tidy(out.explanation), solutionSteps: out.solutionSteps.map(tidy), hints: out.hints.map(tidy) };
}

/** Exactly three distinct wrong options (none equal to the answer), or null. */
function threeWrong(answer, candidates) {
  const seen = new Set([answer]);
  const out = [];
  for (const c of candidates) {
    if (c.value === null || seen.has(c.value)) continue;
    seen.add(c.value);
    out.push(c);
  }
  return out.length >= 3 ? out.slice(0, 3) : null;
}

/** All minutes of one day (06:00 to 22:00 keeps every time printed on the same day). */
const inDay = (t) => t >= 0 && t < DAY;

/* ------------------------------ arrival ------------------------------ */

function arrivalParams(rng) {
  const [a, b] = rng.shuffle(NAMES).slice(0, 2);
  const event = rng.pick(EVENTS);
  const start = rng.int(8 * 12, 18 * 12) * 5; // 8:00 a.m. to 6:00 p.m., on the 5 minutes
  const late = rng.pick([true, false]);
  const x = rng.int(1, 8) * 5;
  const before = rng.pick([true, false]);
  const y = rng.int(1, 6) * 5;
  if (x === y) return null;
  const aTime = late ? start + x : start - x;
  const bTime = before ? start - y : start + y;
  const sign = late ? 1 : -1;
  const side = before ? -1 : 1;
  const slipStart = aTime + sign * x; // lateness taken the wrong way
  const wrong = threeWrong(timeText(bTime), [
    { value: timeText(aTime + side * y), why: `measures the ${y} minutes from ${a}'s arrival instead of from the start` },
    { value: timeText(slipStart + side * y), why: `${late ? 'adds' : 'subtracts'} the ${x} minutes to ${a}'s arrival, so the start comes out as ${timeText(slipStart)} instead of ${timeText(start)}` },
    { value: timeText(start), why: `is when ${the(event)} was due to start, one step short` },
    { value: timeText(start - side * y), why: `puts ${b} ${y} minutes ${before ? 'after' : 'before'} the start instead of ${before ? 'before' : 'after'} it` }
  ]);
  if (!wrong) return null;
  return { a, b, event, start, late, x, before, y, aTime, bTime, wrong };
}

/* ------------------------------ buses ------------------------------ */

function busParams(rng) {
  const k = rng.pick([10, 12, 15, 20, 25, 30, 35, 40, 45]);
  const m = rng.int(2, k - 2);
  const next = rng.int(7 * 12, 20 * 12) * 5 + rng.pick([0, 0, 1, 2, 3, 4]);
  const said = next - k + m;
  const vehicle = rng.pick([
    { one: 'bus', many: 'Buses', from: 'the bus stand' },
    { one: 'train', many: 'Local trains', from: 'the station' },
    { one: 'ferry', many: 'Ferries', from: 'the jetty' }
  ]);
  const wrong = threeWrong(timeText(said), [
    { value: timeText(next - m), why: `subtracts the ${m} minutes from the next departure: they are counted from the last one` },
    { value: timeText(next - k), why: `is when the last ${vehicle.one} left, not when the announcement was made` },
    { value: timeText(next + m), why: `adds the ${m} minutes to the next departure, which is still to come` },
    { value: timeText(next - k - m), why: `counts the ${m} minutes back from the last departure instead of forward` }
  ]);
  if (!wrong) return null;
  return { k, m, next, said, vehicle, wrong };
}

/** Re-solve by trying every minute of the day as the moment of the announcement. */
function solveBus({ k, m, next }) {
  const departures = [];
  for (let t = next; t >= 0; t -= k) departures.push(t);
  for (let t = next + k; t < DAY; t += k) departures.push(t);
  const fits = [];
  for (let t = 0; t < DAY; t++) {
    const gone = departures.filter((d) => d < t);
    const coming = departures.filter((d) => d > t);
    if (!gone.length || !coming.length) continue;
    if (t - Math.max(...gone) === m && Math.min(...coming) === next) fits.push(t);
  }
  return fits;
}

/* ------------------------------ days ------------------------------ */

const verb = (offset) => (offset < 0 ? 'was' : offset === 0 ? 'is' : 'will be');
function askWords(offset) {
  if (offset === 0) return 'what day is it today';
  if (offset < 0) return `what day was it ${offsetWords(offset)}`;
  return `what day will it be ${offsetWords(offset)}`;
}

function daysParams(rng) {
  const known = rng.pick([-2, -1, 1, 2, 3, 4, -3]);
  const ask = rng.pick([-3, -2, -1, 0, 1, 2, 3]);
  if (Math.abs(ask - known) < 2 || Math.abs(ask - known) > 6) return null;
  const day = rng.pick(DAYS);
  const shift = ask - known;
  const answer = dayAfter(day, shift);
  const today = dayAfter(day, -known);
  const wrong = threeWrong(answer, [
    { value: dayAfter(day, shift + (shift > 0 ? -1 : 1)), why: 'counts one day too few between the two days' },
    { value: dayAfter(day, shift + (shift > 0 ? 1 : -1)), why: 'counts one day too many, as if both ends were steps' },
    { value: dayAfter(day, -shift), why: `counts ${Math.abs(shift)} days the wrong way from ${day}` },
    { value: today, why: 'is today, not the day asked for' }
  ]);
  if (!wrong) return null;
  return { known, ask, day, shift, answer, today, wrong };
}

function solveDays({ known, ask, day }) {
  const todays = DAYS.filter((_, i) => DAYS[(i + known + 70) % 7] === day);
  return todays.map((t) => DAYS[(DAYS.indexOf(t) + ask + 70) % 7]);
}

/* ------------------------------ memory ------------------------------ */

/** A lower bound "after the X" (exclusive) or "not before the X" (inclusive), as words and as the first allowed date. */
function lowerBound(rng, first) {
  return rng.pick([true, false]) ? { words: `after the ${ordinal(first - 1)}`, kind: 'after', n: first - 1 } : { words: `not before the ${ordinal(first)}`, kind: 'notBefore', n: first };
}
function upperBound(rng, last) {
  return rng.pick([true, false]) ? { words: `before the ${ordinal(last + 1)}`, kind: 'before', n: last + 1 } : { words: `not after the ${ordinal(last)}`, kind: 'notAfter', n: last };
}
const holds = (bound, d) => (bound.kind === 'after' ? d > bound.n : bound.kind === 'notBefore' ? d >= bound.n : bound.kind === 'before' ? d < bound.n : d <= bound.n);

function memoryParams(rng) {
  const [p, q, whose] = rng.shuffle(NAMES).slice(0, 3);
  const d = rng.int(6, 25);
  // P's range ends on d, Q's starts on d, so exactly d is in both.
  const pFirst = d - rng.int(2, 4);
  const qLast = d + rng.int(2, 4);
  const pLow = lowerBound(rng, pFirst);
  const pHigh = upperBound(rng, d);
  const qLow = lowerBound(rng, d);
  const qHigh = upperBound(rng, qLast);
  const people = rng.pick([true, false])
    ? [{ name: p, low: pLow, high: pHigh }, { name: q, low: qLow, high: qHigh }]
    : [{ name: q, low: qLow, high: qHigh }, { name: p, low: pLow, high: pHigh }];
  const wrong = threeWrong(ordinal(d), [
    { value: ordinal(d + 1), why: `is past the end of ${p}'s range: ${p} remembers "${pHigh.words}"` },
    { value: ordinal(d - 1), why: `is before the start of ${q}'s range: ${q} remembers "${qLow.words}"` },
    { value: ordinal(pFirst), why: `fits ${p} but not ${q}` },
    { value: ordinal(qLast), why: `fits ${q} but not ${p}` }
  ]);
  if (!wrong) return null;
  return { whose, month: rng.pick(MONTHS), occasion: rng.pick(['birthday', 'wedding anniversary', 'house-warming', 'school reunion']), d, people, wrong };
}

function solveMemory({ people }) {
  const fits = [];
  for (let d = 1; d <= 31; d++) if (people.every(({ low, high }) => holds(low, d) && holds(high, d))) fits.push(d);
  return fits;
}

/* ------------------------------ watches ------------------------------ */

const errWords = (e) => (e > 0 ? `${minutes(e)} fast` : e < 0 ? `${minutes(-e)} slow` : 'correct');
const arrivalWords = (off) => (off > 0 ? `${minutes(off)} late` : off < 0 ? `${minutes(-off)} early` : 'exactly on time');

function watchParams(rng) {
  const name = rng.pick(NAMES);
  const actual = rng.pick([-1, 1]) * rng.int(2, 12);
  let belief = rng.pick([-1, 1, 0]) * rng.int(2, 12);
  if (belief === actual) return null;
  if (rng.chance(0.25)) belief = 0;
  const target = rng.int(8 * 12, 19 * 12) * 5;
  // He goes by his watch: he arrives when (watch − belief) = target, so the watch shows target + belief,
  // and the true time is that minus the watch's actual error.
  const off = belief - actual;
  if (off === 0) return null;
  const wrong = threeWrong(arrivalWords(off), [
    { value: arrivalWords(-off), why: 'turns both errors round: a fast watch shows a time ahead of the true time' },
    { value: arrivalWords(-actual), why: `uses only the watch's real error and forgets what ${name} believes about it` },
    { value: arrivalWords(belief), why: `uses only what ${name} believes and forgets the watch's real error` },
    { value: arrivalWords(belief + actual), why: 'adds the two errors where one should be taken from the other' }
  ]);
  if (!wrong) return null;
  return { name, actual, belief, target, off, event: rng.pick(EVENTS), wrong };
}

/** Try every watch reading, then every true time, against the statements as printed. */
function solveWatch({ actual, belief, target }) {
  const readings = [];
  for (let w = 0; w < 2 * DAY; w++) if (w - belief === target) readings.push(w);
  const arrivals = [];
  for (const w of readings) for (let t = 0; t < 2 * DAY; t++) if (t + actual === w) arrivals.push(t);
  return arrivals.map((t) => t - target);
}

/* ------------------------------ templates ------------------------------ */

const listWrong = (wrong) => wrong.map((w) => `"${w.value}" ${w.why}.`).join(' ');

export const timeSequenceTemplates = [
  {
    id: 'ts-gen-arrival',
    version: 1,
    topicId: TOPIC,
    conceptId: 'ts-late-early',
    difficulty: 'easy',
    type: 'single_choice',
    formulaIds: ['ts-late-f', 'ts-sc-line'],
    formatValue: (v) => v,
    estimatedSeconds: 45,
    params: arrivalParams,
    answer: ({ bTime }) => timeText(bTime),
    distractors: ({ wrong }) => wrong,
    verify: ({ late, x, aTime, before, y }, value) => {
      // Every minute of the day as the start: the one that makes the first arrival x minutes late (or early).
      const starts = [];
      for (let s = 0; s < DAY; s++) if ((late ? aTime - s : s - aTime) === x) starts.push(s);
      if (starts.length !== 1) return false;
      const arrivals = [];
      for (let t = 0; t < DAY; t++) if ((before ? starts[0] - t : t - starts[0]) === y) arrivals.push(t);
      return arrivals.length === 1 && inDay(arrivals[0]) && timeText(arrivals[0]) === value;
    },
    render({ a, b, event, start, late, x, before, y, aTime, bTime, wrong }) {
      return tidied({
        question: `${a} reached ${event} at ${timeText(aTime)}, ${minutes(x)} ${late ? 'late' : 'early'}. ${b} reached ${minutes(y)} ${before ? 'before' : 'after'} it was due to start. At what time did ${b} reach?`,
        explanation: `${a} was ${minutes(x)} ${late ? 'late' : 'early'}, so ${the(event)} was due at ${timeText(aTime)} ${late ? '−' : '+'} ${x} minutes = ${timeText(start)}. ${b} reached ${minutes(y)} ${before ? 'before' : 'after'} that: ${timeText(bTime)}. ${listWrong(wrong)}`,
        solutionSteps: [`Start time = ${a}'s arrival ${late ? '−' : '+'} ${x} min = ${timeText(start)}.`, `${b}: ${timeText(start)} ${before ? '−' : '+'} ${y} min = ${timeText(bTime)}.`],
        method: 'Fix the scheduled time first; measure everyone else from it.',
        hints: [`${a} was ${late ? 'late' : 'early'}: was the start before or after ${timeText(aTime)}?`, `${b} is measured from the start, not from ${a}.`],
        commonMistakes: ['Measuring the second person from the first person\'s arrival.', 'Adding the minutes late instead of taking them away.']
      });
    }
  },
  {
    id: 'ts-gen-bus',
    version: 1,
    topicId: TOPIC,
    conceptId: 'ts-intervals',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['ts-bus-f', 'ts-sc-line'],
    formatValue: (v) => v,
    estimatedSeconds: 60,
    params: busParams,
    answer: ({ said }) => timeText(said),
    distractors: ({ wrong }) => wrong,
    verify: (p, value) => {
      const fits = solveBus(p);
      return fits.length === 1 && timeText(fits[0]) === value;
    },
    render({ k, m, next, said, vehicle, wrong }) {
      return tidied({
        question: `${vehicle.many} leave ${vehicle.from} every ${k} minutes. An enquiry clerk told a passenger, "The last ${vehicle.one} left ${minutes(m)} ago, and the next one leaves at ${timeText(next)}." At what time did the clerk say this?`,
        explanation: `The next ${vehicle.one} leaves at ${timeText(next)}, so the last one left ${k} minutes earlier, at ${timeText(next - k)}. The clerk spoke ${minutes(m)} after that: ${timeText(said)}. ${listWrong(wrong)}`,
        solutionSteps: [`Last departure = ${timeText(next)} − ${k} min = ${timeText(next - k)}.`, `Announcement = ${timeText(next - k)} + ${m} min = ${timeText(said)}.`],
        method: 'Step back one interval from the next departure to the last one, then forward by the minutes since it left.',
        hints: [`When did the last ${vehicle.one} leave, if the next leaves at ${timeText(next)}?`, `The ${m} minutes are counted from the last departure.`],
        commonMistakes: [`Taking the ${m} minutes from the next departure.`, `Answering with the time the last ${vehicle.one} left.`]
      });
    }
  },
  {
    id: 'ts-gen-days',
    version: 1,
    topicId: TOPIC,
    conceptId: 'ts-days',
    difficulty: 'easy',
    type: 'single_choice',
    formulaIds: ['ts-offset-f'],
    formatValue: (v) => v,
    estimatedSeconds: 40,
    params: daysParams,
    answer: ({ answer }) => answer,
    distractors: ({ wrong }) => wrong,
    verify: (p, value) => {
      const fits = solveDays(p);
      return fits.length === 1 && fits[0] === value;
    },
    render({ known, ask, day, shift, answer, today, wrong }) {
      return tidied({
        question: `If ${offsetWords(known)} ${verb(known)} ${day}, ${askWords(ask)}?`,
        explanation: `Number the days from today: ${offsetWords(known)} is ${signed(known)} and ${ask === 0 ? 'today' : offsetWords(ask)} is ${signed(ask)}. Today is ${known > 0 ? `${known} days before` : `${-known} days after`} ${day}, so today is ${today}, and the day asked for is ${ask === 0 ? 'today' : `${Math.abs(ask)} day${Math.abs(ask) === 1 ? '' : 's'} ${ask > 0 ? 'after' : 'before'} that`}: ${answer}. In one step: ${shift > 0 ? `${shift} days after` : `${-shift} days before`} ${day}. ${listWrong(wrong)}`,
        solutionSteps: [`${cap(offsetWords(known))} = ${signed(known)}; asked day = ${signed(ask)}.`, `Shift = ${signed(ask)} − (${signed(known)}) = ${signed(shift)}.`, `${day} ${shift > 0 ? '+' : '−'} ${Math.abs(shift)} = ${answer}.`],
        method: 'Turn each phrase into a number of days from today (yesterday −1, tomorrow +1), subtract, and count that many days from the known one.',
        hints: [`Which number is "${offsetWords(known)}", counting today as 0?`, 'Find today first, then move to the day asked for.'],
        commonMistakes: ['Counting both end days as steps, one day too many.', 'Answering with today instead of the day asked for.']
      });
    }
  },
  {
    id: 'ts-gen-memory',
    version: 1,
    topicId: TOPIC,
    conceptId: 'ts-memory',
    difficulty: 'medium',
    type: 'single_choice',
    formulaIds: ['ts-memory-f'],
    formatValue: (v) => v,
    estimatedSeconds: 50,
    params: memoryParams,
    answer: ({ d }) => ordinal(d),
    distractors: ({ wrong }) => wrong,
    verify: (p, value) => {
      const fits = solveMemory(p);
      return fits.length === 1 && ordinal(fits[0]) === value;
    },
    render({ whose, month, occasion, d, people, wrong }) {
      const range = ({ low, high }) => {
        const first = low.kind === 'after' ? low.n + 1 : low.n;
        const last = high.kind === 'before' ? high.n - 1 : high.n;
        return { first, last };
      };
      const lines = people.map((pp) => {
        const { first, last } = range(pp);
        return `${pp.name}: ${pp.low.words} but ${pp.high.words}, so the ${ordinal(first)} to the ${ordinal(last)}.`;
      });
      return tidied({
        question: `${people[0].name} remembers that ${whose}'s ${occasion} is ${people[0].low.words} but ${people[0].high.words} of ${month}. ${people[1].name} remembers that it is ${people[1].low.words} but ${people[1].high.words} of ${month}. If both are right, on which date of ${month} is it?`,
        explanation: `"After" and "before" leave out the date they name; "not before" and "not after" keep it. ${lines.join(' ')} The only date in both ranges is the ${ordinal(d)}. ${listWrong(wrong)}`,
        solutionSteps: [...lines, `Overlap: the ${ordinal(d)} only.`],
        method: 'Write each memory as a list of allowed dates, ends included or not as the words say, and take what is common.',
        hints: ['Does "after the 13th" include the 13th? Does "not before the 13th"?', 'List each person\'s dates and look for the one in both lists.'],
        commonMistakes: ['Counting "after the 13th" or "before the 17th" as including that date.', 'Taking a date that fits only one person.']
      });
    }
  },
  {
    id: 'ts-gen-watch',
    version: 1,
    topicId: TOPIC,
    conceptId: 'ts-watches',
    difficulty: 'complex',
    type: 'single_choice',
    formulaIds: ['ts-watch-f', 'ts-late-f'],
    formatValue: (v) => v,
    estimatedSeconds: 75,
    params: watchParams,
    answer: ({ off }) => arrivalWords(off),
    distractors: ({ wrong }) => wrong,
    verify: (p, value) => {
      const offs = solveWatch(p);
      return offs.length === 1 && arrivalWords(offs[0]) === value;
    },
    render({ name, actual, belief, target, off, event, wrong }) {
      const shows = target + belief;
      const truth = shows - actual;
      const believes = belief === 0 ? 'believes it is correct' : `believes it is ${errWords(belief)}`;
      return tidied({
        question: `${name}'s watch is ${errWords(actual)}, but ${name} ${believes}. Going by the watch, ${name} sets out to reach ${event} at ${timeText(target)} exactly on time, by what ${name} takes to be the correct time. How early or late does ${name} actually arrive?`,
        explanation: `${name} reads the watch and ${belief === 0 ? 'takes it as the true time' : belief > 0 ? `takes ${belief} minutes off` : `adds ${-belief} minutes`}, so ${name} arrives when the watch shows ${timeText(shows)}. The watch is really ${errWords(actual)}, so the true time then is ${timeText(shows)} ${actual > 0 ? '−' : '+'} ${Math.abs(actual)} min = ${timeText(truth)}: ${arrivalWords(off)}. ${listWrong(wrong)}`,
        solutionSteps: [`${name} arrives when the watch shows ${timeText(target)} ${belief >= 0 ? '+' : '−'} ${Math.abs(belief)} min = ${timeText(shows)}.`, `True time = watch reading ${actual > 0 ? '−' : '+'} ${Math.abs(actual)} min = ${timeText(truth)}.`, `${timeText(truth)} against ${timeText(target)}: ${arrivalWords(off)}.`],
        method: 'First find what the watch shows when the person thinks it is time; then turn that reading into the true time with the watch\'s real error.',
        hints: [`What will ${name}'s watch show when ${name} thinks it is ${timeText(target)}?`, 'A fast watch shows a time ahead of the true time, so the true time is the reading minus the gain.'],
        commonMistakes: ['Using only one of the two errors.', 'Adding the minutes for a fast watch instead of taking them away.']
      });
    }
  }
];

