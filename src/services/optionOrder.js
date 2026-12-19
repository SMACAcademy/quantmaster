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
 *   x > y comparisons, Quantity A/B and Quantity I/II, the three-statement sets of bank
 *   mains, "Only I and II together are sufficient", "Any two of the three ...", and the
 *   five courses of action of decision making, "The case is to be referred to ..."), and
 *   any question whose solution names an option by its letter or its place in the list.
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
  /\bstatements?\b.*\b(sufficient|alone|together)\b|\bconclusions?\b|\bfollows?\b|^\s*x\s*[<>=≤≥]\s*y\b|relationship cannot|^\s*quantity (?:[ab]|i{1,2})\b|^\s*the two quantities|^\s*the case is to be referred to\b/i;

/**
 * Three-statement data sufficiency (bank mains): options name statements by Roman
 * numeral ("Only I and II together are sufficient", "Either I alone or II and III
 * together are sufficient") or say "any two of the three". Case-sensitive, so the
 * numerals are capitals and never the word "i".
 */
const THREE_STATEMENT_FORMAT = /\b(?:I|II|III)\b.*\b(?:sufficient|needed)\b|\b[Aa]ny (?:one|two) of the three\b|^Even all three\b/;

/** Options that belong at the end of the list. */
const ANCHOR =
  /^\s*(none of (these|the above|them)|all of (these|the above|them)|cannot be determined|can(not| ?not) be (determined|found)|data (is )?(in)?(adequate|sufficient)|not possible|no solution|insufficient data)\b/i;

/** The solution refers to an option by its letter ("Answer C", "option (b)"). */
const LETTER_REFERENCE = /\b(answer|option|choice)\s*\(?[a-e]\)?(?=[\s,.;:)]|$)/i;

/** The solution refers to an option by its place ("the last option restates the premise"). */
const PLACE_REFERENCE = /\bthe (first|second|third|fourth|fifth|last)( two)? options?\b/i;

export { FIXED_FORMAT, THREE_STATEMENT_FORMAT };

export function keepsStoredOrder(question) {
  if (!question?.options?.length || question.generated) return true;
  if (!SHUFFLED_TYPES.has(question.type) || question.fixedOptionOrder) return true;
  if (question.options.some((o) => FIXED_FORMAT.test(o.text || '') || THREE_STATEMENT_FORMAT.test(o.text || ''))) return true;
  const solution = [question.explanation, question.method, ...(question.solutionSteps || []), ...(question.hints || []).map((h) => h.text)];
  return solution.some((text) => typeof text === 'string' && (LETTER_REFERENCE.test(text) || PLACE_REFERENCE.test(text)));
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
