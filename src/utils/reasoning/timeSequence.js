/**
 * Time sequence and scheduling: clock times as minutes, days of the week as
 * offsets, and the checks for the `timeline` question figure
 * (components/timelineFigure.js).
 *
 * Times are whole minutes after midnight of the first day; 1440 and later are
 * the next day. In figures they are written "HH:MM" on a 24-hour clock, and
 * "29:25" is 5:25 a.m. the next day.
 *
 * The `timeline` figure has three scales:
 *
 *   time  { scale: 'time', from: '09:40', to: '10:30', step: 10,
 *           marks: [{ at: '10:15', label: 'Next bus', ask? }],
 *           spans?: [{ from: '09:55', to: '10:15', label: '20 min' }] }
 *         a time axis with ticks every `step` minutes, events marked on it
 *         (`ask` prints "?" in place of the time) and bracketed gaps under it.
 *   day   { scale: 'day', cells: [{ caption: 'yesterday', day?: 'Thursday', ask? }] }
 *         a strip of consecutive days, each with its caption; a day left out
 *         is blank, `ask` prints "?".
 *   date  { scale: 'date', from: 10, to: 20, heading?: 'August',
 *           rows: [{ label: 'Ramesh', dates: [14, 15, 16] }] }
 *         a row of dates with one line per person, the dates each one allows shaded.
 */

export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const DAY_SHORT = DAYS.map((d) => d.slice(0, 3));

export const MINUTES_PER_DAY = 1440;

/** "HH:MM" (24-hour, hours may run past 23 into the next day) to minutes. */
export function parseClock(text) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(text));
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (m > 59 || h > 47) return null;
  return h * 60 + m;
}

/** Minutes to "HH:MM" on a 24-hour clock (the figure format). */
export function clock24(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Minutes to the printed form, "10:40 a.m." or "5:25 p.m." (the day is dropped). */
export function timeText(minutes) {
  const inDay = ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const h = Math.floor(inDay / 60);
  const m = inDay % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'a.m.' : 'p.m.'}`;
}

/** The short tick form, "10:40" (12-hour, no suffix). */
export function tickText(minutes) {
  return timeText(minutes).replace(/ [ap]\.m\.$/, '');
}

/** A length of time in words: "35 minutes", "1 hour", "6 hours 35 minutes". */
export function durationText(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const hours = h ? `${h} hour${h === 1 ? '' : 's'}` : '';
  const mins = m || !h ? `${m} minute${m === 1 ? '' : 's'}` : '';
  return [hours, mins].filter(Boolean).join(' ');
}

/** The weekday `offset` days after `day` (a name), as a name. */
export function dayAfter(day, offset) {
  const i = DAYS.indexOf(day);
  if (i < 0) throw new Error(`unknown day ${day}`);
  return DAYS[(((i + offset) % 7) + 7) % 7];
}

/** Words for a day relative to today, as exam papers word them. */
const OFFSET_WORDS = {
  '-4': 'two days before the day before yesterday',
  '-3': 'the day before the day before yesterday',
  '-2': 'the day before yesterday',
  '-1': 'yesterday',
  0: 'today',
  1: 'tomorrow',
  2: 'the day after tomorrow',
  3: 'the day after the day after tomorrow',
  4: 'three days after tomorrow'
};

export function offsetWords(offset) {
  const words = OFFSET_WORDS[offset];
  if (!words) throw new Error(`no words for offset ${offset}`);
  return words;
}

/* ------------------------------ figure checks ------------------------------ */

const isInt = (x) => Number.isInteger(x);

function timeProblems(figure) {
  const out = [];
  const from = parseClock(figure.from);
  const to = parseClock(figure.to);
  if (from === null || to === null || !(from < to)) {
    out.push('a time line needs "HH:MM" from and to, from before to');
    return out;
  }
  if (!isInt(figure.step) || figure.step <= 0) out.push('a time line needs a whole-minute step');
  else {
    if ((to - from) % figure.step) out.push('the time line step must divide the time from "from" to "to"');
    if ((to - from) / figure.step > 8) out.push('a time line has at most 8 steps; use a bigger step');
  }
  const marks = figure.marks || [];
  if (!marks.length || marks.length > 6) out.push('a time line needs one to six marks');
  for (const mark of marks) {
    const at = parseClock(mark.at);
    if (at === null) out.push(`mark "${mark.label}" needs an "HH:MM" time`);
    else if (at < from || at > to) out.push(`mark "${mark.label}" is off the time line`);
    if (typeof mark.label !== 'string' || !mark.label.trim()) out.push('every mark needs a label');
    else if (mark.label.length > 18) out.push(`mark label "${mark.label}" is longer than 18 characters`);
  }
  for (const span of figure.spans || []) {
    const a = parseClock(span.from);
    const b = parseClock(span.to);
    if (a === null || b === null || !(a < b)) out.push('a span needs "HH:MM" from before to');
    else if (a < from || b > to) out.push('a span runs off the time line');
    if (typeof span.label !== 'string' || !span.label.trim()) out.push('every span needs a label');
  }
  if ((figure.spans || []).length > 3) out.push('a time line has at most three spans');
  return out;
}

function dayProblems(figure) {
  const out = [];
  const cells = figure.cells || [];
  if (cells.length < 2 || cells.length > 7) out.push('a day strip needs two to seven cells');
  for (const cell of cells) {
    if (cell.day !== undefined && !DAYS.includes(cell.day)) out.push(`"${cell.day}" is not a day of the week`);
    if (cell.day !== undefined && cell.ask) out.push('a day cell cannot both name a day and ask for it');
    if (typeof cell.caption !== 'string' || !cell.caption.trim()) out.push('every day cell needs a caption');
    else if (cell.caption.split(' ').some((word) => word.length > 9)) out.push(`caption "${cell.caption}" has a word too long for its cell`);
  }
  // Named days must be consecutive along the strip.
  const named = cells.map((c, i) => [i, c.day]).filter(([, d]) => d);
  for (let k = 1; k < named.length; k++) {
    const [i0, d0] = named[k - 1];
    const [i1, d1] = named[k];
    if (dayAfter(d0, i1 - i0) !== d1) out.push(`the day strip's days do not run in order (${d0} … ${d1})`);
  }
  return out;
}

function dateProblems(figure) {
  const out = [];
  if (!isInt(figure.from) || !isInt(figure.to) || figure.from < 1 || figure.to > 31 || !(figure.from < figure.to)) {
    out.push('a date strip needs whole dates from < to within 1 to 31');
    return out;
  }
  if (figure.to - figure.from + 1 > 14) out.push('a date strip shows at most 14 dates');
  const rows = figure.rows || [];
  if (!rows.length || rows.length > 4) out.push('a date strip needs one to four rows');
  for (const row of rows) {
    if (typeof row.label !== 'string' || !row.label.trim() || row.label.length > 9) out.push('every date row needs a label of at most 9 characters');
    if (!Array.isArray(row.dates) || !row.dates.length) out.push(`row "${row.label}" needs the dates it allows`);
    else if (row.dates.some((d) => !isInt(d) || d < figure.from || d > figure.to)) out.push(`row "${row.label}" has a date off the strip`);
  }
  return out;
}

/** Problems with a `timeline` figure, as messages (empty when it can be drawn). */
export function timelineFigureProblems(figure) {
  if (figure.scale === 'time') return timeProblems(figure);
  if (figure.scale === 'day') return dayProblems(figure);
  if (figure.scale === 'date') return dateProblems(figure);
  return ['timeline scale must be "time", "day" or "date"'];
}
