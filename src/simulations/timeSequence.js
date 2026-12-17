/**
 * Time sequence and scheduling: a time-line explorer.
 *
 *   bus     buses every k minutes, the next at 10:15 a.m.; slide "the last bus
 *           left m minutes ago" and watch the clerk's moment move along the line.
 *   days    "If <phrase> was <day> …": every day from the day before yesterday
 *           to the day after tomorrow, the clue's day marked.
 *   memory  Ramesh remembers "after the 10th, before the 17th"; slide his
 *           mother's two ends and see the dates both allow on a strip of dates.
 *
 * Maths in utils/reasoning/timeSequence.js. Plot kind: timeline
 * (components/reasoningPlotsTime.js, drawn with components/timelineFigure.js).
 */

import { clock24, dayAfter, DAYS, durationText, offsetWords, timeText } from '../utils/reasoning/timeSequence.js';

const NEXT = 10 * 60 + 15; // the next bus: 10:15 a.m.
const OFFSETS = [-2, -1, 0, 1, 2];
const CAPTIONS = { '-2': 'day before yesterday', '-1': 'yesterday', 0: 'today', 1: 'tomorrow', 2: 'day after tomorrow' };
const STRIP = { from: 10, to: 23 };
const RAMESH = { after: 10, before: 17 };
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const ordinal = (n) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;

/** The smallest friendly step that keeps a time line to at most 8 steps, and the ends rounded to it. */
function axisFor(lo, hi) {
  for (const step of [5, 10, 15, 20, 30]) {
    const from = Math.floor(lo / step) * step;
    const to = Math.ceil(hi / step) * step;
    if ((to - from) / step <= 8) return { from, to, step };
  }
  return { from: Math.floor(lo / 60) * 60, to: Math.ceil(hi / 60) * 60, step: 60 };
}

function busPart(values) {
  const k = values.interval;
  const m = values.ago;
  const valid = m < k;
  const last = NEXT - k;
  const said = last + m;
  const axis = axisFor(last - 5, NEXT + 5);
  const marks = [
    { at: clock24(last), label: 'Last bus' },
    { at: clock24(NEXT), label: 'Next bus' }
  ];
  if (valid) marks.push({ at: clock24(said), label: 'Clerk speaks' });
  const spans = valid
    ? [
        { from: clock24(last), to: clock24(said), label: `${m} min` },
        { from: clock24(last), to: clock24(NEXT), label: `${k} min apart` }
      ]
    : [{ from: clock24(last), to: clock24(NEXT), label: `${k} min apart` }];
  return {
    numbers: { mode: 'bus', valid, interval: k, ago: m, last, said: valid ? said : null, wait: valid ? k - m : null },
    readouts: [
      { label: 'Last bus left', value: timeText(last) },
      { label: 'Clerk speaks', value: valid ? timeText(said) : 'impossible' },
      { label: 'Wait for the next bus', value: valid ? durationText(k - m) : '—' }
    ],
    plot: {
      kind: 'timeline',
      figure: { type: 'timeline', scale: 'time', ...{ from: clock24(axis.from), to: clock24(axis.to), step: axis.step }, marks, spans },
      summary: valid
        ? `Buses every ${k} minutes. The last left at ${timeText(last)}, the clerk speaks ${m} minutes later at ${timeText(said)}, and the next leaves at ${timeText(NEXT)}.`
        : `Buses every ${k} minutes: the last left at ${timeText(last)} and the next leaves at ${timeText(NEXT)}. "${m} minutes ago" is not possible.`,
      message: valid
        ? `Last bus ${timeText(NEXT)} − ${k} min = ${timeText(last)}; clerk ${timeText(last)} + ${m} min = ${timeText(said)}`
        : `If the last bus left ${m} minutes ago, another would have left since: ${m} must be less than ${k}.`
    },
    insight: valid
      ? `The ${m} minutes are counted forward from the last bus, so the clerk speaks ${k - m} minutes before the next one. Taking ${m} minutes from ${timeText(NEXT)} instead gives ${timeText(NEXT - m)}, the classic wrong answer.`
      : 'With buses every k minutes, "the last left m minutes ago" only makes sense for m below k.'
  };
}

function daysPart(values) {
  const known = Number(values.known);
  const day = DAYS.find((d) => d.toLowerCase() === values.day);
  const today = dayAfter(day, -known);
  const cells = OFFSETS.map((o) => ({ caption: CAPTIONS[o], day: dayAfter(today, o), ...(o === known ? { hl: true } : {}) }));
  const byOffset = Object.fromEntries(OFFSETS.map((o) => [o, dayAfter(today, o)]));
  return {
    numbers: { mode: 'days', known, day, today, byOffset },
    readouts: [
      { label: 'Clue', value: `${offsetWords(known)} ${known < 0 ? 'was' : 'will be'} ${day}` },
      { label: 'So today is', value: `${day} ${known < 0 ? '+' : '−'} ${Math.abs(known)} = ${today}` },
      ...OFFSETS.filter((o) => o !== known && o !== 0).map((o) => ({ label: cap(CAPTIONS[o]), value: `${signed(o)}: ${byOffset[o]}` }))
    ],
    plot: {
      kind: 'timeline',
      figure: { type: 'timeline', scale: 'day', cells },
      summary: `${cells.map((c) => `${c.caption}: ${c.day}`).join('; ')}.`,
      message: `${cap(offsetWords(known))} is ${signed(known)}, so today is ${today}; any other day is ${day} plus (its number − ${signed(known)}).`
    },
    insight: `Call today 0 and every phrase becomes a number: the day after tomorrow is ${signed(2 - known)} day${Math.abs(2 - known) === 1 ? '' : 's'} from the clue, so it is ${byOffset[2]}. Count the steps between the boxes, not the boxes themselves.`
  };
}

function memoryPart(values) {
  const range = (after, before) => {
    const out = [];
    for (let d = STRIP.from; d <= STRIP.to; d++) if (d > after && d < before) out.push(d);
    return out;
  };
  const a = range(RAMESH.after, RAMESH.before);
  const b = range(values.bAfter, values.bBefore);
  const both = a.filter((d) => b.includes(d));
  const list = (ds) => (ds.length ? ds.map(ordinal).join(', ') : 'none');
  const rows = [
    { label: 'Ramesh', dates: a },
    { label: 'Mother', dates: b },
    { label: 'Both', dates: both }
  ].filter((r) => r.dates.length);
  return {
    numbers: { mode: 'memory', a, b, both },
    readouts: [
      { label: 'Ramesh (fixed)', value: `after the ${ordinal(RAMESH.after)}, before the ${ordinal(RAMESH.before)}: ${list(a)}` },
      { label: 'Mother', value: `after the ${ordinal(values.bAfter)}, before the ${ordinal(values.bBefore)}: ${list(b)}` },
      { label: 'Dates both allow', value: list(both) }
    ],
    plot: {
      kind: 'timeline',
      figure: { type: 'timeline', scale: 'date', from: STRIP.from, to: STRIP.to, heading: 'August', rows: rows.length ? rows : [{ label: 'Both', dates: [] }] },
      summary: `Ramesh allows ${list(a)}; his mother allows ${list(b)}; both allow ${list(both)}.`,
      message: both.length === 1 ? `Exactly one date fits both: the ${ordinal(both[0])}.` : both.length ? `${both.length} dates fit both: the memories do not settle it.` : 'No date fits both: someone remembers wrongly.'
    },
    insight: `"After the ${ordinal(values.bAfter)}" leaves out the ${ordinal(values.bAfter)} itself, and "before the ${ordinal(values.bBefore)}" leaves out the ${ordinal(values.bBefore)}. A well-set question has exactly one date in the "Both" row.`
  };
}

export const timeSequenceExplorer = {
  id: 'time-sequence-explorer',
  topicId: 'time-sequence',
  title: 'Time line explorer',
  summary: 'Put the clues on a line. Slide how long ago the last bus left and watch the enquiry clerk move between departures; turn "the day before yesterday was …" into a strip of days; and narrow two people\'s memories to the one date both allow.',
  controls: [
    {
      id: 'mode',
      label: 'Puzzle',
      type: 'choice',
      options: [
        { id: 'bus', label: 'Buses every k minutes' },
        { id: 'days', label: 'Which day?' },
        { id: 'memory', label: 'Two memories' }
      ],
      default: 'bus'
    },
    { id: 'interval', label: 'Buses every', type: 'range', min: 10, max: 40, step: 5, default: 30, unit: 'min', showWhen: { mode: 'bus' } },
    { id: 'ago', label: 'Last bus left … ago', type: 'range', min: 1, max: 39, step: 1, default: 10, unit: 'min', showWhen: { mode: 'bus' } },
    {
      id: 'known',
      label: 'Clue: on',
      type: 'choice',
      options: [-2, -1, 1, 2].map((o) => ({ id: String(o), label: cap(CAPTIONS[o]) })),
      default: '-1',
      showWhen: { mode: 'days' }
    },
    { id: 'day', label: 'it was (or will be)', type: 'choice', options: DAYS.map((d) => ({ id: d.toLowerCase(), label: d })), default: 'tuesday', showWhen: { mode: 'days' } },
    { id: 'bAfter', label: 'Mother: after the', type: 'range', min: 9, max: 21, step: 1, default: 13, plain: true, showWhen: { mode: 'memory' } },
    { id: 'bBefore', label: 'Mother: before the', type: 'range', min: 12, max: 24, step: 1, default: 20, plain: true, showWhen: { mode: 'memory' } }
  ],
  compute(values) {
    if (values.mode === 'days') return daysPart(values);
    if (values.mode === 'memory') return memoryPart(values);
    return busPart(values);
  },
  tasks: [
    {
      id: 'clerk-1006',
      prompt: 'Buses every 15 minutes, the next at 10:15 a.m.: set how long ago the last bus left so that the clerk speaks at 10:06 a.m.',
      check: (values, n) => n.mode === 'bus' && n.interval === 15 && n.said === 10 * 60 + 6,
      solution: { mode: 'bus', interval: 15, ago: 6 }
    },
    {
      id: 'tomorrow-sunday',
      prompt: 'Which day: choose "the day before yesterday was …" so that tomorrow is a Sunday.',
      check: (values, n) => n.mode === 'days' && n.known === -2 && n.byOffset[1] === 'Sunday',
      solution: { mode: 'days', known: '-2', day: 'thursday' }
    },
    {
      id: 'only-16th',
      prompt: 'Two memories: Ramesh remembers "after the 10th, before the 17th". Move the mother\'s ends so that the 16th is the only date both allow.',
      check: (values, n) => n.mode === 'memory' && n.both.length === 1 && n.both[0] === 16,
      solution: { mode: 'memory', bAfter: 15, bBefore: 20 }
    }
  ]
};

export const timeSequenceSims = [timeSequenceExplorer];
