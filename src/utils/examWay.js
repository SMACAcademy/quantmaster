/**
 * The optional `examWay` of a question: the fastest safe route to its answer, shown
 * above the full steps. It must reach the keyed answer, so a later change to a
 * question's numbers cannot leave a stale shortcut behind.
 */

/** The longest exam way that still reads at a glance. */
export const MAX_EXAM_WAY = 260;

const plain = (text) =>
  String(text)
    .toLowerCase()
    .replace(/(\d),(?=\d)/g, '$1')
    .replace(/−/g, '-')
    .replace(/\s+/g, ' ')
    .trim();

/** Whether `answer` stands in `text` as a whole value: 5 is not found in 25 or 5.4. */
function states(text, answer) {
  const escaped = plain(answer).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![\\w.])${escaped}(?!\\w|\\.\\d)`, 'u').test(plain(text));
}

/** What is wrong with a question's exam way: an empty list when it has none or it is fine. */
export function examWayProblems(question) {
  const { examWay } = question;
  if (examWay === undefined) return [];
  if (typeof examWay !== 'string' || !examWay.trim()) return ['"examWay" must be text'];
  const problems = [];
  if (examWay.length > MAX_EXAM_WAY) problems.push(`"examWay" is longer than ${MAX_EXAM_WAY} characters`);
  const answers = question.answer
    ? [question.answer.value]
    : (question.options || []).filter((o) => (question.correctAnswer || []).includes(o.id)).map((o) => o.text);
  if (answers.length && !answers.every((answer) => states(examWay, answer))) problems.push('"examWay" does not state the correct answer');
  return problems;
}
