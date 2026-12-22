/**
 * The attempt in progress, full analyses of recent attempts, and a short
 * history of finished mock tests. Everything stays on this device; each answer
 * still counts towards mastery and mistakes through the learning engine.
 *
 * The attempt in progress is saved after every change, so a reload, a crash or
 * a phone closing the tab in the background does not lose it: opening the app
 * again offers to resume, with the exam clock still counting from the start.
 * The newest few analyses are kept whole (questions, answers and times), so a
 * result can be reopened later; older attempts keep only their summary line.
 */

import { readJSON, removeKey, writeJSON } from '../utils/storage.js';
import { getPattern } from './patterns.js';

const HISTORY_KEY = 'quantmaster:v1:mock-history';
const ACTIVE_KEY = 'quantmaster:v1:mock-active';
const RESULTS_KEY = 'quantmaster:v1:mock-results';
const KEEP = 30;
const KEEP_RESULTS = 5;

let active = null;
let lastResult = null;

/**
 * A batch paper (teacher mode) is not one of the app's patterns, so its pattern
 * is kept with the attempt and the result; the others are found by id.
 */
const storedPattern = (pattern) => (pattern.batch ? { pattern } : {});
const patternOf = (stored) => stored?.pattern || getPattern(stored?.patternId);

/** The attempt as plain JSON: Sets become arrays. */
function toStored({ pattern, attempt }) {
  return {
    patternId: pattern.id,
    ...storedPattern(pattern),
    attempt: { ...attempt, marked: [...attempt.marked], visited: [...attempt.visited] }
  };
}

function fromStored(stored) {
  const pattern = patternOf(stored);
  const attempt = stored?.attempt;
  if (!pattern || !attempt?.items?.length) return null;
  return {
    pattern,
    attempt: { ...attempt, marked: new Set(attempt.marked || []), visited: new Set(attempt.visited || []) },
    resumed: true
  };
}

export function setActiveMock(value) {
  active = value;
  if (value) writeJSON(ACTIVE_KEY, toStored(value));
  else removeKey(ACTIVE_KEY);
}

/** Save the attempt in progress after a change (an answer, a mark, a move). */
export function saveActiveMock() {
  if (active) writeJSON(ACTIVE_KEY, toStored(active));
}

/** The attempt in progress: the one in memory, or one saved before a reload. */
export function getActiveMock() {
  if (!active) {
    active = fromStored(readJSON(ACTIVE_KEY, null));
    // Time spent away from the page is not charged to the question that was showing.
    if (active) active.attempt.shownAt = Date.now();
  }
  return active;
}

/** A saved attempt that was never submitted, without loading it into memory. */
export function unfinishedMock() {
  if (active) return active;
  return fromStored(readJSON(ACTIVE_KEY, null));
}

export function mockHistory(patternId = null) {
  const all = readJSON(HISTORY_KEY, []) || [];
  return patternId ? all.filter((entry) => entry.patternId === patternId) : all;
}

export function recordMock(entry) {
  const all = [entry, ...mockHistory()].slice(0, KEEP);
  writeJSON(HISTORY_KEY, all);
  return all;
}

// These lists repeat rows (and their questions); store them as row numbers.
const ROW_LISTS = ['timeSinks', 'skipNextTime', 'missedEasy'];
const packAnalysis = (a) => ({ ...a, ...Object.fromEntries(ROW_LISTS.map((k) => [k, (a[k] || []).map((r) => r.index)])) });
const unpackAnalysis = (a) => ({ ...a, ...Object.fromEntries(ROW_LISTS.map((k) => [k, (a[k] || []).map((i) => a.rows[i]).filter(Boolean)])) });

/** Keep a finished attempt's full analysis so it can be reopened. */
export function saveMockResult({ id, pattern, analysis, timedOut, scoreCode = null }) {
  lastResult = { id, pattern, analysis, timedOut, scoreCode };
  const saved = (readJSON(RESULTS_KEY, []) || []).filter((r) => r.id !== id);
  const entry = { id, patternId: pattern.id, ...storedPattern(pattern), analysis: packAnalysis(analysis), timedOut, ...(scoreCode ? { scoreCode } : {}) };
  writeJSON(RESULTS_KEY, [entry, ...saved].slice(0, KEEP_RESULTS));
}

/** A saved analysis by attempt id, or the newest one. */
export function getMockResult(id = null) {
  if (lastResult && (!id || lastResult.id === id)) return lastResult;
  const saved = readJSON(RESULTS_KEY, []) || [];
  const entry = id ? saved.find((r) => r.id === id) : saved[0];
  const pattern = patternOf(entry);
  return entry && pattern ? { id: entry.id, pattern, analysis: unpackAnalysis(entry.analysis), timedOut: entry.timedOut, scoreCode: entry.scoreCode || null } : null;
}

/** Ids of attempts whose full analysis is still kept. */
export function savedResultIds() {
  return new Set((readJSON(RESULTS_KEY, []) || []).map((r) => r.id));
}

/** Best score so far for a pattern, or null. */
export function bestMock(patternId) {
  const entries = mockHistory(patternId);
  return entries.length ? entries.reduce((best, e) => (e.score > best.score ? e : best)) : null;
}

/** Forget what is held in memory, as a page reload does; what was saved stays. */
export function resetMockMemory() {
  active = null;
  lastResult = null;
}
