/**
 * Teacher mode: one paper for a whole batch.
 *
 * The teacher makes a paper and shares its link. Each student takes it under
 * the paper's own clock and marking and sends back a score code. The teacher
 * pastes the codes in and gets the batch ranked, with the questions that went
 * worst. Everything is worked out on the devices: papers and results are kept
 * in this browser only.
 */

import { readJSON, writeJSON } from '../utils/storage.js';
import { applyFreeWrongShare, marksFor } from '../mock/mockEngine.js';
import { maxScore } from '../mock/patterns.js';
import { questionRepository } from '../repositories/contentRepository.js';
import { isGeneratedId, questionFromId } from '../generators/gate.js';
import { decodePaper, paperFingerprint, paperId } from './codes.js';

const PAPERS_KEY = 'quantmaster:v1:teach-papers';
const TAKEN_KEY = 'quantmaster:v1:batch-taken';
const KEEP_PAPERS = 40;

const round2 = (value) => Math.round(value * 100) / 100;

/* ------------------------------ papers ------------------------------ */

/** A paper made from a mock pattern and the questions drawn for it. */
export function paperFromItems(pattern, items, title = '') {
  const sections = [];
  for (const { question, section } of items) {
    const last = sections[sections.length - 1];
    if (last && last.label === section) last.ids.push(question.id);
    else {
      const spec = pattern.blueprint.find((s) => s.label === section);
      sections.push({ label: section, minutes: pattern.lockedSections ? spec?.minutes ?? null : null, marks: spec?.marks || null, ids: [question.id] });
    }
  }
  return {
    title: title.trim(),
    name: pattern.name,
    minutes: pattern.minutes,
    marks: pattern.marks,
    lockedSections: Boolean(pattern.lockedSections),
    optionCount: pattern.optionCount || null,
    sections
  };
}

/**
 * The mock pattern a paper runs under: its clock, marking and sections, so the
 * mock engine and its analysis work as for any exam paper.
 */
export function patternFromPaper(paper) {
  const fingerprint = paperFingerprint(paper);
  return {
    id: `batch-${paperId(fingerprint)}`,
    batch: { fingerprint, title: paper.title },
    subject: 'batch',
    name: paper.title || paper.name,
    exam: paper.name,
    description: '',
    minutes: paper.minutes,
    marks: paper.marks,
    lockedSections: paper.lockedSections,
    optionCount: paper.optionCount || undefined,
    blueprint: paper.sections.map((s) => ({
      label: s.label,
      topics: [],
      difficulties: [],
      count: s.ids.length,
      ...(s.minutes ? { minutes: s.minutes } : {}),
      ...(s.marks ? { marks: s.marks } : {})
    }))
  };
}

/** The questions of a paper, rebuilt from their ids. Needs all content and the generators loaded. */
export function paperItems(paper) {
  const items = [];
  const missing = [];
  for (const section of paper.sections) {
    for (const id of section.ids) {
      const question = isGeneratedId(id) ? questionFromId(id) : questionRepository.getById(id);
      if (question) items.push({ question, section: section.label });
      else missing.push(id);
    }
  }
  return { items, missing };
}

/** Everything about a paper code: the paper, its pattern and questions; null if the code is not a paper. */
export async function openPaper(code) {
  const paper = await decodePaper(code);
  if (!paper) return null;
  const pattern = patternFromPaper(paper);
  pattern.batch.code = code;
  return { code, paper, pattern, fingerprint: pattern.batch.fingerprint, ...paperItems(paper) };
}

/* ------------------------------ the teacher's papers ------------------------------ */

export const teacherPapers = () => readJSON(PAPERS_KEY, []) || [];

export const teacherPaper = (fingerprint) => teacherPapers().find((p) => p.fingerprint === fingerprint) || null;

const savePapers = (papers) => writeJSON(PAPERS_KEY, papers.slice(0, KEEP_PAPERS));

/** Keep a paper the teacher made (or opened), newest first. */
export function keepTeacherPaper({ code, fingerprint, title, name, count, minutes }) {
  const old = teacherPaper(fingerprint);
  const entry = { code, fingerprint, title, name, count, minutes, createdAt: old?.createdAt || new Date().toISOString(), results: old?.results || [] };
  savePapers([entry, ...teacherPapers().filter((p) => p.fingerprint !== fingerprint)]);
  return entry;
}

export function forgetTeacherPaper(fingerprint) {
  savePapers(teacherPapers().filter((p) => p.fingerprint !== fingerprint));
}

/**
 * Add decoded score codes to a paper's results. Returns what happened to them:
 * added, already there, for another paper, or not matching the paper's length.
 */
export function addResults(fingerprint, decoded) {
  const papers = teacherPapers();
  const paper = papers.find((p) => p.fingerprint === fingerprint);
  const outcome = { added: [], repeated: [], otherPaper: [], wrongLength: [] };
  if (!paper) return outcome;
  for (const result of decoded) {
    if (result.fingerprint !== fingerprint) outcome.otherPaper.push(result);
    else if (result.statuses.length !== paper.count) outcome.wrongLength.push(result);
    else if (paper.results.some((r) => r.code === result.code)) outcome.repeated.push(result);
    else {
      paper.results.push({ code: result.code, name: result.name, usedSeconds: result.usedSeconds, statuses: packStatuses(result.statuses), addedAt: new Date().toISOString() });
      outcome.added.push(result);
    }
  }
  savePapers(papers);
  return outcome;
}

export function removeResult(fingerprint, code) {
  const papers = teacherPapers();
  const paper = papers.find((p) => p.fingerprint === fingerprint);
  if (paper) paper.results = paper.results.filter((r) => r.code !== code);
  savePapers(papers);
}

/** Statuses are stored as one letter each: c(orrect), w(rong), u(nanswered). */
export const packStatuses = (statuses) => statuses.map((s) => s[0]).join('');
const unpack = (text) => Array.from(text, (c) => (c === 'c' ? 'correct' : c === 'w' ? 'wrong' : 'unanswered'));

/* ------------------------------ the student's side ------------------------------ */

/** The score code a student got the first time they took a batch paper, or null. */
export const takenPaper = (fingerprint) => (readJSON(TAKEN_KEY, {}) || {})[fingerprint] || null;

export function markTaken(fingerprint, entry) {
  const all = readJSON(TAKEN_KEY, {}) || {};
  if (!all[fingerprint]) all[fingerprint] = { ...entry, at: new Date().toISOString() };
  writeJSON(TAKEN_KEY, all);
  return all[fingerprint];
}

/* ------------------------------ marking and ranking ------------------------------ */

/** Marks for a list of statuses, exactly as the mock engine marks the paper. */
export function scoreStatuses(pattern, items, statuses) {
  const rows = items.map(({ question, section }, index) => {
    const status = statuses[index] || 'unanswered';
    return { index, section, status, marks: marksFor(pattern, question, status, section) };
  });
  applyFreeWrongShare(pattern, rows);
  const bySection = new Map(pattern.blueprint.map((s) => [s.label, 0]));
  for (const row of rows) bySection.set(row.section, round2((bySection.get(row.section) || 0) + row.marks));
  const count = (status) => rows.filter((r) => r.status === status).length;
  return {
    score: round2(rows.reduce((sum, r) => sum + r.marks, 0)),
    correct: count('correct'),
    wrong: count('wrong'),
    unanswered: count('unanswered'),
    sections: [...bySection].map(([label, score]) => ({ label, score })),
    rows
  };
}

/**
 * The batch, best first: by score, then by time taken, then by name. Equal
 * scores and times share a rank (1, 2, 2, 4). Also how each question went.
 */
export function rankBatch(pattern, items, results) {
  const students = results.map((result) => {
    const scored = scoreStatuses(pattern, items, unpack(result.statuses));
    const attempted = scored.correct + scored.wrong;
    return { ...result, ...scored, attempted, accuracy: attempted ? Math.round((scored.correct / attempted) * 100) : 0 };
  });
  students.sort((a, b) => b.score - a.score || a.usedSeconds - b.usedSeconds || a.name.localeCompare(b.name));
  students.forEach((s, i) => {
    const prev = students[i - 1];
    s.rank = prev && prev.score === s.score && prev.usedSeconds === s.usedSeconds ? prev.rank : i + 1;
  });
  // The same name twice is worth a look: two students, or one who sent two codes.
  const names = new Map();
  for (const s of students) names.set(s.name.toLowerCase(), (names.get(s.name.toLowerCase()) || 0) + 1);
  for (const s of students) s.sameName = names.get(s.name.toLowerCase()) > 1;

  const questions = items.map(({ question, section }, index) => {
    const tally = { correct: 0, wrong: 0, unanswered: 0 };
    for (const s of students) tally[s.rows[index].status] += 1;
    return { index, question, section, ...tally, rightShare: students.length ? tally.correct / students.length : 0 };
  });
  const scores = students.map((s) => s.score);
  const average = scores.length ? round2(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  const sorted = scores.slice().sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  const median = !sorted.length ? 0 : sorted.length % 2 ? sorted[mid] : round2((sorted[mid - 1] + sorted[mid]) / 2);
  return { students, questions, average, median, maxScore: maxScore(pattern) };
}

/** The ranked batch as CSV, for a spreadsheet. */
export function batchCsv(pattern, ranked) {
  const cell = (value) => {
    const text = String(value ?? '');
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const time = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const sectionLabels = pattern.blueprint.map((s) => s.label);
  const head = ['Rank', 'Name', 'Score', `Out of ${ranked.maxScore}`, 'Right', 'Wrong', 'Not answered', 'Accuracy %', 'Time', ...(sectionLabels.length > 1 ? sectionLabels : [])];
  const lines = ranked.students.map((s) => [
    s.rank,
    s.name,
    s.score,
    ranked.maxScore,
    s.correct,
    s.wrong,
    s.unanswered,
    s.accuracy,
    time(s.usedSeconds),
    ...(sectionLabels.length > 1 ? s.sections.map((x) => x.score) : [])
  ]);
  return [head, ...lines].map((line) => line.map(cell).join(',')).join('\n') + '\n';
}
