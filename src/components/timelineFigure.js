/**
 * The `timeline` question figure (shapes and checks in
 * utils/reasoning/timeSequence.js), also drawn by the time-sequence simulation
 * (components/reasoningPlotsTime.js):
 *
 *   time  a time axis with events marked above it (labels stacked so they never
 *         touch) and bracketed gaps below it
 *   day   a strip of consecutive days with a caption under each
 *   date  a row of dates with one line per person, the dates each allows shaded
 *
 * Black on white so it prints; the accent marks what is asked for.
 */

import { svgEl } from '../utils/dom.js';
import { DAY_SHORT, DAYS, parseClock, tickText, timeText } from '../utils/reasoning/timeSequence.js';

export const W = 360;
const CHAR = 6.9; // average width of a 12px character, a little generous
const textWidth = (text, size = 12) => String(text).length * CHAR * (size / 12);

/** Put each item on the lowest level where it does not touch the one before it. */
function stack(items) {
  const ends = [];
  for (const item of [...items].sort((a, b) => a.x - b.x)) {
    let level = ends.findIndex((end) => item.x - item.half > end + 6);
    if (level < 0) level = ends.length;
    ends[level] = item.x + item.half;
    item.level = level;
  }
  return Math.max(ends.length, 1);
}

const clampX = (x, half) => Math.min(Math.max(x, half + 2), W - half - 2);

function timeNodes(figure) {
  const from = parseClock(figure.from);
  const to = parseClock(figure.to);
  const left = 24;
  const right = W - 28;
  const sx = (t) => left + ((t - from) / (to - from)) * (right - left);
  const marks = (figure.marks || []).map((mark) => {
    const at = parseClock(mark.at);
    const time = mark.ask ? '?' : timeText(at);
    const half = Math.max(textWidth(mark.label, 13), textWidth(time, 14)) / 2 + 2;
    return { ...mark, at, time, x: sx(at), half };
  });
  const levels = stack(marks);
  const LEVEL = 38;
  const top = 8;
  const axisY = top + levels * LEVEL + 14;
  const children = [];
  // Ticks and their times.
  for (let t = from; t <= to; t += figure.step) {
    children.push(svgEl('line', { x1: sx(t), x2: sx(t), y1: axisY - 5, y2: axisY + 5, class: 'tl-tick' }));
    children.push(svgEl('text', { x: sx(t), y: axisY + 20, 'text-anchor': 'middle', class: 'tl-tick-label', text: tickText(t) }));
  }
  children.push(svgEl('line', { x1: left - 12, x2: right + 12, y1: axisY, y2: axisY, class: 'tl-axis' }));
  children.push(svgEl('path', { d: `M ${right + 12} ${axisY - 5} L ${right + 20} ${axisY} L ${right + 12} ${axisY + 5} Z`, class: 'tl-arrow' }));
  // Marks: a stem from the axis up to the label, the event's name over its time.
  for (const mark of marks) {
    const labelBase = axisY - 12 - mark.level * LEVEL;
    const x = clampX(mark.x, mark.half);
    children.push(svgEl('line', { x1: mark.x, x2: mark.x, y1: axisY, y2: labelBase + 3, class: 'tl-stem' }));
    children.push(svgEl('circle', { cx: mark.x, cy: axisY, r: 5, class: mark.ask ? 'tl-dot tl-dot--ask' : 'tl-dot' }));
    children.push(svgEl('text', { x, y: labelBase - 15, 'text-anchor': 'middle', class: 'tl-mark-label', text: mark.label }));
    children.push(svgEl('text', { x, y: labelBase, 'text-anchor': 'middle', class: mark.ask ? 'tl-mark-time tl-mark-time--ask' : 'tl-mark-time', text: mark.time }));
  }
  // Spans: brackets under the tick labels, stacked when they overlap.
  const spans = (figure.spans || []).map((span) => {
    const a = sx(parseClock(span.from));
    const b = sx(parseClock(span.to));
    return { ...span, a, b, x: (a + b) / 2, half: Math.max((b - a) / 2, textWidth(span.label, 13) / 2 + 2) };
  });
  const spanRows = spans.length ? stack(spans) : 0;
  for (const span of spans) {
    const y = axisY + 34 + span.level * 32;
    children.push(svgEl('path', { d: `M ${span.a} ${y - 5} L ${span.a} ${y} L ${span.b} ${y} L ${span.b} ${y - 5}`, class: 'tl-span' }));
    children.push(svgEl('text', { x: clampX(span.x, textWidth(span.label, 13) / 2 + 2), y: y + 16, 'text-anchor': 'middle', class: 'tl-span-label', text: span.label }));
  }
  const height = axisY + 30 + spanRows * 32 + 4;
  return { height, children };
}

/** Words of a caption in lines that fit `width`. */
function wrap(text, width, size) {
  const lines = [];
  for (const word of text.split(' ')) {
    const last = lines[lines.length - 1];
    if (last && textWidth(`${last} ${word}`, size) <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

function dayNodes(figure) {
  const cells = figure.cells;
  const cellW = Math.min(70, (W - 8) / cells.length);
  const captionSize = cellW >= 64 ? 12 : 10.5;
  const x0 = (W - cellW * cells.length) / 2;
  const top = 6;
  const boxH = 40;
  const children = [];
  let lines = 1;
  cells.forEach((cell, i) => {
    const x = x0 + i * cellW;
    const cls = cell.ask ? 'tl-day tl-day--ask' : cell.hl ? 'tl-day tl-day--hl' : cell.day ? 'tl-day tl-day--known' : 'tl-day';
    children.push(svgEl('rect', { x: x + 2, y: top, width: cellW - 4, height: boxH, rx: 6, class: cls }));
    const text = cell.ask ? '?' : cell.day ? DAY_SHORT[DAYS.indexOf(cell.day)] : '';
    if (text) children.push(svgEl('text', { x: x + cellW / 2, y: top + boxH / 2 + 5, 'text-anchor': 'middle', class: cell.ask || cell.hl ? 'tl-day-name tl-day-name--ask' : 'tl-day-name', text }));
    const caption = wrap(cell.caption, cellW - 2, captionSize);
    lines = Math.max(lines, caption.length);
    caption.forEach((line, k) => {
      children.push(svgEl('text', { x: x + cellW / 2, y: top + boxH + 16 + k * (captionSize + 2), 'text-anchor': 'middle', class: 'tl-caption', 'font-size': captionSize, text: line }));
    });
  });
  // Arrows between cells: one day each.
  for (let i = 1; i < cells.length; i++) {
    const x = x0 + i * cellW;
    children.push(svgEl('path', { d: `M ${x - 3} ${top + boxH / 2 - 4} L ${x + 1} ${top + boxH / 2} L ${x - 3} ${top + boxH / 2 + 4}`, class: 'tl-day-arrow' }));
  }
  return { height: top + boxH + 8 + lines * (captionSize + 2) + 6, children };
}

function dateNodes(figure) {
  const dates = [];
  for (let d = figure.from; d <= figure.to; d++) dates.push(d);
  const labelW = 66;
  const cellW = Math.min(34, (W - labelW - 4) / dates.length);
  const x0 = labelW;
  const children = [];
  let y = 6;
  if (figure.heading) {
    children.push(svgEl('text', { x: x0 + (cellW * dates.length) / 2, y: y + 12, 'text-anchor': 'middle', class: 'tl-heading', text: figure.heading }));
    y += 20;
  }
  dates.forEach((d, i) => {
    children.push(svgEl('text', { x: x0 + i * cellW + cellW / 2, y: y + 13, 'text-anchor': 'middle', class: 'tl-date-num', text: String(d) }));
  });
  y += 20;
  const rowH = 30;
  for (const row of figure.rows) {
    const allowed = new Set(row.dates);
    children.push(svgEl('text', { x: labelW - 8, y: y + rowH / 2 + 4, 'text-anchor': 'end', class: 'tl-row-label', text: row.label }));
    dates.forEach((d, i) => {
      children.push(svgEl('rect', { x: x0 + i * cellW + 1.5, y: y + 2, width: cellW - 3, height: rowH - 4, rx: 4, class: allowed.has(d) ? 'tl-date tl-date--on' : 'tl-date' }));
      if (allowed.has(d)) children.push(svgEl('text', { x: x0 + i * cellW + cellW / 2, y: y + rowH / 2 + 4, 'text-anchor': 'middle', class: 'tl-date-tick', text: '✓' }));
    });
    y += rowH;
  }
  return { height: y + 6, children };
}

/** The figure's pieces and height, for the question figure and the simulation. */
export function timelineNodes(figure) {
  if (figure.scale === 'day') return dayNodes(figure);
  if (figure.scale === 'date') return dateNodes(figure);
  return timeNodes(figure);
}

export function renderTimeline(figure) {
  const { height, children } = timelineNodes(figure);
  return svgEl('svg', { viewBox: `0 0 ${W} ${height}`, class: `chart-svg tl-svg tl-svg--${figure.scale}`, 'aria-hidden': 'true' }, children);
}
