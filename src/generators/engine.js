/**
 * Turns a template + seed into a standard question object, and refuses to emit
 * anything that fails validation.
 *
 * Template contract:
 * {
 *   id, version, topicId, conceptId, difficulty, type ('single_choice' | 'numerical_input'),
 *   formulaIds?, tags?, estimatedSeconds?,
 *   answerDecimals?  max decimal places the correct answer may have (default 0)
 *   tolerance?       numeric-entry tolerance (default 0)
 *   unit?            numeric-entry unit ('₹', '%', …)
 *   formatValue?     (value, params) => string, used for options
 *   optionOrder?     string[] — show options in this fixed order instead of shuffling
 *   optionCount?     4 (default) or 5 — how many options to show (bank papers use 5)
 *   lastOptions?     string[] — option texts printed last when present ("Cannot be determined")
 *   params(rng)      => params object, or null to reject this seed
 *   answer(p)        => the correct value (number, or string for text answers)
 *   distractors(p)   => [{ value, why }]  — wrong answers modelled on real errors
 *   verify(p, value) => boolean — an INDEPENDENT check of the answer
 *   render(p, ctx)   => { question, context?, table?, chart?, figure?, explanation,
 *                         solutionSteps, hints, method, commonMistakes }
 *                       ctx.fmt(value) formats like the options
 * }
 */

import { isPartType, partsProblems } from '../utils/questionParts.js';
import { createRng, fmt, hasAtMostDecimals, nearlyEqual } from './core.js';

export const GENERATED_PREFIX = 'gen';
export const MAX_ATTEMPTS = 40;
export const SCATTERED_ATTEMPTS = 60;

/**
 * `gen:<template>:<version>:<seed>`, plus `:mc4` or `:mc5` when a typed-answer
 * template was shown as a choice question (see `asChoice` in buildInstance).
 */
export function buildId(template, seed, choice = null) {
  const base = `${GENERATED_PREFIX}:${template.id}:${template.version}:${seed}`;
  return choice ? `${base}:mc${choice}` : base;
}

export function parseId(id) {
  if (typeof id !== 'string' || !id.startsWith(`${GENERATED_PREFIX}:`)) return null;
  const [, templateId, version, seed, mode] = id.split(':');
  const parsedSeed = Number(seed);
  const parsedVersion = Number(version);
  if (!templateId || !Number.isInteger(parsedSeed) || !Number.isInteger(parsedVersion)) {
    return null;
  }
  const choice = /^mc[45]$/.test(mode || '') ? Number(mode.slice(2)) : null;
  return { templateId, version: parsedVersion, seed: parsedSeed, ...(choice ? { choice } : {}) };
}

const BAD_TEXT = /\b(NaN|undefined|Infinity|null)\b|\[object/;

function textIsClean(value) {
  if (value === null || value === undefined) return true;
  if (Array.isArray(value)) return value.every(textIsClean);
  if (typeof value === 'object') return Object.values(value).every(textIsClean);
  return !BAD_TEXT.test(String(value));
}

/** A round step near `x`: 1, 2 or 5 times a power of ten. */
function niceStep(x) {
  const power = 10 ** Math.floor(Math.log10(x));
  const m = x / power;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * power;
}

/**
 * Wrong options for a typed-answer template shown as a choice question: values
 * evenly spaced about 5% apart, like the close options of bank and SSC papers.
 * The answer is equally likely to be the smallest, the largest or in between,
 * so the options give nothing away.
 */
export function closeOptions(answer, { decimals = 0, count = 4, rng }) {
  const unit = 10 ** -decimals;
  let step = niceStep(Math.max(Math.abs(answer) * 0.05, unit));
  if (Number.isInteger(answer)) step = Math.max(1, Math.round(step));
  const round = (v) => Number(v.toFixed(decimals));
  let rank = rng.int(0, count - 1);
  // Keep the options on the answer's side of zero.
  if (answer >= 0) rank = Math.min(rank, Math.floor(answer / step + 1e-9));
  const values = [];
  for (let k = -rank; k < count - rank; k++) if (k !== 0) values.push(round(answer + k * step));
  return values;
}

/** An option's text for a typed answer: digits grouped as in the question (₹1,20,000), units placed as the solution panel shows them. */
function withUnit(number, unit) {
  const value = fmt(number, 4);
  if (!unit) return value;
  if (unit === '%' || unit === '°') return `${value}${unit}`;
  if (unit.startsWith('₹') || unit.startsWith('$')) return `${unit[0]}${value}${unit.slice(1)}`;
  return `${value} ${unit}`;
}

/**
 * Build exactly one instance for `seed`. Returns `{ question }` or `{ error }`
 * so callers (and the validator) can see why a seed was rejected.
 * `asChoice: 4 | 5` shows a typed-answer template as a choice question with that
 * many close options, for papers that have no typed answers (bank, SSC).
 */
export function buildInstance(template, seed, { asChoice = null } = {}) {
  const rng = createRng(seed);
  const params = template.params(rng, { seed });
  if (!params) return { error: 'params rejected' };

  const answer = template.answer(params);
  // A parts question's answer is a list: the right option of each part.
  const inParts = isPartType(template.type);
  if (inParts && !Array.isArray(answer)) return { error: 'a parts template must answer with a list' };
  const isText = inParts || typeof answer === 'string';
  const formatValue = (value) =>
    template.formatValue ? template.formatValue(value, params) : String(value);

  if (!isText) {
    if (!Number.isFinite(answer)) return { error: 'answer is not a finite number' };
    if (!hasAtMostDecimals(answer, template.answerDecimals ?? 0)) {
      return { error: `answer ${answer} is not clean` };
    }
  }
  if (!template.verify(params, answer)) return { error: 'independent verification failed' };

  const rendered = template.render(params, { fmt: formatValue });
  if (!rendered?.question || !rendered.explanation) return { error: 'missing question text' };
  if (!rendered.hints?.length) return { error: 'no hints' };

  const question = {
    id: buildId(template, seed, asChoice && template.type === 'numerical_input' ? asChoice : null),
    topicId: template.topicId,
    conceptId: template.conceptId,
    levelId: null,
    difficulty: template.difficulty,
    learningStage: template.learningStage || 'independent',
    type: template.type,
    question: rendered.question,
    context: rendered.context || null,
    explanation: rendered.explanation,
    solutionSteps: rendered.solutionSteps || [],
    formulaIds: template.formulaIds || [],
    method: rendered.method || '',
    hints: rendered.hints.map((text, index) => ({ level: index + 1, text })),
    commonMistakes: rendered.commonMistakes || [],
    tags: ['generated', ...(template.tags || [])],
    estimatedSeconds: template.estimatedSeconds || 60,
    source: 'generated',
    generated: true,
    templateId: template.id,
    templateVersion: template.version,
    parameters: params,
    version: 1,
    active: true
  };
  for (const key of ['table', 'chart', 'figure', 'sources']) {
    if (rendered[key]) question[key] = rendered[key];
  }
  // A part of a question set: every part built from the same seed shares the set's data.
  if (template.setOf) {
    question.setId = setIdFor(template.setOf, template.version, seed);
    question.setPart = template.setPart;
  }

  if (inParts) {
    question.parts = (rendered.parts || []).map((part, index) => ({ text: part.text, options: part.options, answer: answer[index] }));
    if (question.parts.length !== answer.length) return { error: 'parts and answers differ in number' };
    const [problem] = partsProblems(question);
    if (problem) return { error: problem };
  } else if (template.type === 'numerical_input' && asChoice) {
    if (isText) return { error: 'numeric template returned text' };
    const choiceRng = createRng((seed ^ 0x5bd1e995) >>> 0);
    const decimals = template.answerDecimals ?? 0;
    const texts = [answer, ...closeOptions(answer, { decimals, count: asChoice, rng: choiceRng })].map((v) => withUnit(v, template.unit));
    if (new Set(texts).size !== asChoice) return { error: 'close options collide' };
    // Ascending, as numeric options are printed in exam papers; the answer's rank is random.
    const optionTexts = [...texts].sort((x, y) => parseFloat(x.replace(/[^\d.-]/g, '')) - parseFloat(y.replace(/[^\d.-]/g, '')));
    const ids = ['a', 'b', 'c', 'd', 'e'];
    question.type = 'single_choice';
    question.options = optionTexts.map((text, index) => ({ id: ids[index], text }));
    question.correctAnswer = [ids[optionTexts.indexOf(texts[0])]];
  } else if (template.type === 'numerical_input') {
    if (isText) return { error: 'numeric template returned text' };
    question.answer = {
      value: answer,
      tolerance: template.tolerance ?? 0,
      ...(template.unit ? { unit: template.unit } : {})
    };
  } else {
    const answerText = formatValue(answer);
    const seen = new Set([answerText]);
    const wrong = [];
    for (const candidate of template.distractors(params)) {
      const { value } = candidate;
      if (value === null || value === undefined) continue;
      if (!isText) {
        if (!Number.isFinite(value) || value < 0) continue;
        if (nearlyEqual(value, answer)) continue;
      } else if (value === answer) {
        continue;
      }
      const text = formatValue(value);
      if (seen.has(text)) continue;
      seen.add(text);
      wrong.push(text);
    }
    const optionCount = template.optionCount === 5 ? 5 : 4;
    if (wrong.length < optionCount - 1) {
      return { error: `only ${wrong.length} distinct distractors` };
    }
    const chosen = [answerText, ...wrong.slice(0, optionCount - 1)];
    // A fixed answer format (e.g. the four quantitative-comparison choices) keeps its order;
    // `optionsAscending` lists numbers from smallest to largest, as bank papers print them.
    let optionTexts = template.optionOrder
      ? chosen.sort((x, y) => template.optionOrder.indexOf(x) - template.optionOrder.indexOf(y))
      : template.optionsAscending
        ? chosen.sort((x, y) => parseFloat(x.replace(/[^\d.-]/g, '')) - parseFloat(y.replace(/[^\d.-]/g, '')))
        : rng.shuffle(chosen);
    // `lastOptions` ("Cannot be determined", "None of these") are printed last, as in exam papers.
    if (template.lastOptions) optionTexts = [...optionTexts.filter((t) => !template.lastOptions.includes(t)), ...optionTexts.filter((t) => template.lastOptions.includes(t))];
    const ids = ['a', 'b', 'c', 'd', 'e'];
    question.options = optionTexts.map((text, index) => ({ id: ids[index], text }));
    question.correctAnswer = [ids[optionTexts.indexOf(answerText)]];
  }

  if (!textIsClean([question.question, question.context, question.explanation, question.solutionSteps, question.hints, question.options, question.parts, question.table, question.chart, question.figure, question.sources])) {
    return { error: 'rendered text contains NaN/undefined' };
  }

  return { question };
}

/** The id shared by the questions of one generated set. */
export const setIdFor = (setTemplateId, version, seed) => `${GENERATED_PREFIX}-set:${setTemplateId}:${version}:${seed}`;

/** A seed far from `seed`, different for each attempt (a 32-bit integer hash). */
export function scatter(seed, attempt) {
  let h = Math.imul((seed ^ 0x9e3779b9) >>> 0, 0x85ebca6b) ^ Math.imul(attempt + 1, 0xc2b2ae35);
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  return h >>> 0;
}

/**
 * Find a valid instance starting at `seed`, stepping forward on rejection.
 * Neighbouring seeds can be rejected in long runs (a template that is valid
 * for a fifth of seeds has seen runs of 45), so after the forward steps it
 * tries seeds scattered far apart. The returned question's id records the
 * seed that actually worked, so a question always rebuilds exactly.
 */
export function generate(template, seed, options = {}) {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const { question } = buildInstance(template, (seed + attempt) >>> 0, options);
    if (question) return question;
  }
  for (let attempt = 0; attempt < SCATTERED_ATTEMPTS; attempt++) {
    const { question } = buildInstance(template, scatter(seed, attempt), options);
    if (question) return question;
  }
  return null;
}
