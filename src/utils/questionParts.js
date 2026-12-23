/**
 * Questions made of several parts, each with its own choices, as in GMAT Data
 * Insights. All parts must be right for the question to be right.
 *
 *   two_part         one list of choices, two columns: pick one choice for each
 *   statement_table  statements, each judged Yes or No (True/False, …)
 *   fill_blanks      sentences with a blank (____) to fill from a drop-down
 *
 * They share one shape: `parts: [{ text, options: [text], answer }]`, where
 * `answer` is one of the options. A response is `{ [part index]: option text }`.
 */

export const PART_TYPES = ['two_part', 'statement_table', 'fill_blanks'];
export const BLANK = '____';

export const isPartType = (type) => PART_TYPES.includes(type);

/** What is wrong with a parts question, as a list of sentences (empty when it is sound). */
export function partsProblems(question) {
  const out = [];
  const parts = question.parts;
  if (!Array.isArray(parts) || !parts.length) return [`${question.type} needs a list of parts`];
  if (question.type === 'two_part' && parts.length !== 2) out.push('two_part needs exactly two parts');
  if (question.type === 'statement_table' && parts.length < 2) out.push('statement_table needs at least two statements');
  parts.forEach((part, i) => {
    const where = `part ${i + 1}`;
    if (typeof part.text !== 'string' || !part.text.trim()) out.push(`${where} has no text`);
    const options = part.options || [];
    if (options.length < 2 || options.some((o) => typeof o !== 'string' || !o.trim())) out.push(`${where} needs at least two text options`);
    if (new Set(options.map((o) => String(o).trim().toLowerCase())).size !== options.length) out.push(`${where} has two identical options`);
    if (!options.includes(part.answer)) out.push(`${where} has an answer that is not one of its options`);
    if (question.type === 'fill_blanks' && String(part.text).split(BLANK).length !== 2) out.push(`${where} needs exactly one blank (${BLANK})`);
  });
  if (question.type !== 'fill_blanks' && new Set(parts.map((p) => JSON.stringify(p.options))).size > 1) {
    out.push(`every part of a ${question.type} question has the same options`);
  }
  if (new Set(parts.map((p) => p.text)).size !== parts.length) out.push('two parts have the same text');
  return out;
}

/** What is wrong with a question's sources (the tabs of multi-source reasoning). */
export function sourcesProblems(sources) {
  if (!Array.isArray(sources) || sources.length < 2 || sources.length > 3) return ['sources must be a list of two or three'];
  const out = [];
  if (new Set(sources.map((s) => s.title)).size !== sources.length) out.push('two sources have the same title');
  sources.forEach((source, i) => {
    if (typeof source.title !== 'string' || !source.title.trim()) out.push(`source ${i + 1} needs a title`);
    if (!source.text && !source.table) out.push(`source ${i + 1} needs text or a table`);
  });
  return out;
}

/** Table rows in ascending order of one column: by number where every cell is one, else by text. */
export function sortedRows(rows, column) {
  const number = (cell) => Number(String(cell).replace(/[,\s₹$%]/g, ''));
  const numeric = rows.every((row) => String(row[column]).trim() !== '' && Number.isFinite(number(row[column])));
  return [...rows].sort((a, b) => (numeric ? number(a[column]) - number(b[column]) : String(a[column]).localeCompare(String(b[column]))));
}
