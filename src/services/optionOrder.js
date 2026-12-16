/**
 * The order in which a question's options are shown.
 *
 * Hand-written questions are usually typed with the right answer first, so
 * showing options in stored order lets "always pick A" beat chance. Options are
 * therefore shown in a shuffled order that is fixed per question (seeded by its
 * id and version), so a question looks the same in practice, review, mistakes
 * and mocks, and a stored answer (an option id) always points at the same text.
 *
 * Left in stored order:
 * - generated questions (the generator already shuffles them, or keeps a fixed
 *   answer format on purpose);
 * - types whose options have a natural order (true/false, assertion-reason,
 *   error spotting, estimates);
 * - standard answer formats (data sufficiency, "Only conclusion I follows",
 *   x > y comparisons, Quantity A/B and Quantity I/II), and any question whose solution names an
 *   option by its letter.
 * "None of these" style options stay at the end.
 */

import { hashString, shuffle } from '../utils/format.js';

const SHUFFLED_TYPES = new Set([
  'single_choice',
  'multiple_choice',
  'formula_recognition',
  'formula_selection',
  'method_recognition',
  'next_step'
]);

/** Options from a standard exam format, whose order is part of the format. */
const FIXED_FORMAT =
  /\bstatements?\b.*\b(sufficient|alone|together)\b|\bconclusions?\b|\bfollows?\b|^\s*x\s*[<>=≤≥]\s*y\b|relationship cannot|^\s*quantity (?:[ab]|i{1,2})\b|^\s*the two quantities/i;

/** Options that belong at the end of the list. */
const ANCHOR =
  /^\s*(none of (these|the above|them)|all of (these|the above|them)|cannot be determined|can(not| ?not) be (determined|found)|data (is )?(in)?(adequate|sufficient)|not possible|no solution|insufficient data)\b/i;

/** The solution refers to an option by its letter ("Answer C", "option (b)"). */
const LETTER_REFERENCE = /\b(answer|option|choice)\s*\(?[a-e]\)?(?=[\s,.;:)]|$)/i;

export function keepsStoredOrder(question) {
  if (!question?.options?.length || question.generated) return true;
  if (!SHUFFLED_TYPES.has(question.type) || question.fixedOptionOrder) return true;
  if (question.options.some((o) => FIXED_FORMAT.test(o.text || ''))) return true;
  const solution = [question.explanation, question.method, ...(question.solutionSteps || []), ...(question.hints || []).map((h) => h.text)];
  return solution.some((text) => typeof text === 'string' && LETTER_REFERENCE.test(text));
}

const cache = new WeakMap();

/** The question's options in the order they are shown. */
export function displayOptions(question) {
  const options = question?.options || [];
  if (keepsStoredOrder(question)) return options;
  const cached = cache.get(question);
  if (cached) return cached;
  const anchors = options.filter((o) => ANCHOR.test(o.text || ''));
  const rest = options.filter((o) => !anchors.includes(o));
  const seed = hashString(`${question.id}:${question.version ?? 1}`) || 1;
  const ordered = [...shuffle(rest, seed), ...anchors];
  cache.set(question, ordered);
  return ordered;
}
