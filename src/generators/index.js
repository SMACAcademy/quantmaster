/**
 * Question generator registry.
 *
 * Authored questions teach; generated questions give unlimited, fresh practice
 * on the same concepts so learners practise the method rather than memorising
 * a small bank of answers. Every generated instance has passed validation, and
 * its id (gen:<template>:<version>:<seed>) is enough to rebuild it exactly.
 *
 * Adding a template: write it in templates/*.js and add it to TEMPLATES below.
 * `npm run validate-data` and `npm test` exercise every template over hundreds
 * of seeds.
 */

import { createRng, randomSeed } from './core.js';
import { buildInstance, generate, parseId, GENERATED_PREFIX } from './engine.js';
import { questionKey } from './questionKey.js';
import { gmatInsightsTemplates } from './templates/gmatInsights.js';
import { GMAT_SETS, gmatSourceTemplates } from './templates/gmatSources.js';
import { percentageTemplates } from './templates/percentages.js';
import { commercialTemplates } from './templates/commercial.js';
import { rateTemplates } from './templates/rates.js';
import { numberTemplates } from './templates/numbers.js';
import { motionTemplates } from './templates/motion.js';
import { numberTheoryTemplates } from './templates/numbertheory.js';
import { wageTemplates } from './templates/wages.js';
import { averageTemplates } from './templates/averages.js';
import { proportionTemplates } from './templates/proportion.js';
import { arithmeticTemplates } from './templates/arithmetic.js';
import { measureTemplates } from './templates/measures.js';
import { algebraTemplates } from './templates/algebra.js';
import { identitiesTemplates } from './templates/identities.js';
import { sequenceTemplates } from './templates/sequences.js';
import { functionTemplates } from './templates/functions.js';
import { combinatoricsTemplates } from './templates/combinatorics.js';
import { statisticsTemplates } from './templates/statistics.js';
import { mensurationTemplates } from './templates/mensuration.js';
import { geometryTemplates } from './templates/geometry.js';
import { dataInterpretationTemplates } from './templates/dataInterpretation.js';
import { trigonometryTemplates } from './templates/trigonometry.js';
import { heightsTemplates } from './templates/heights.js';
import { quadComparisonTemplates } from './templates/quadComparison.js';
import { quantityComparisonTemplates } from './templates/quantityComparison.js';
import { diMixedTemplates } from './templates/diMixed.js';
import { moreAlgebraTemplates } from './templates/moreAlgebra.js';
import { moreArithmeticTemplates } from './templates/moreArithmetic.js';
import { moreRatesNumbersTemplates } from './templates/moreRatesNumbers.js';
import { moreGeometryDataTemplates } from './templates/moreGeometryData.js';
import { advTriangleCentresTemplates } from './templates/advTriangleCentres.js';
import { advInstalmentsTemplates } from './templates/advInstalments.js';
import { advAmGmTemplates } from './templates/advAmGm.js';
import { advNumberBasesTemplates } from './templates/advNumberBases.js';
import { advDiscountTemplates } from './templates/advDiscount.js';
import { advStocksTemplates } from './templates/advStocks.js';
import { advCircleSectorsTemplates } from './templates/advCircleSectors.js';
import { remainderTemplates } from './templates/remainders.js';
import { factorialTemplates } from './templates/factorials.js';
import { squaresRootsTemplates } from './templates/squaresRoots.js';
import { speedMathsTemplates } from './templates/speedMaths.js';
import { seatingTemplates } from './templates/reasoningSeating.js';
import { puzzleTemplates } from './templates/reasoningPuzzles.js';
import { syllogismTemplates, inequalityTemplates } from './templates/reasoningLogic.js';
import { bloodTemplates } from './templates/reasoningBlood.js';
import { advReciprocalTemplates } from './templates/advReciprocals.js';
import { advTrigTemplates } from './templates/advTrigonometry.js';
import { advPrismTemplates } from './templates/advPrismsPyramids.js';
import { advTwoCircleTemplates } from './templates/advTwoCircles.js';
import { groupedDataTemplates } from './templates/groupedData.js';
import { modulusTemplates } from './templates/modulus.js';
import { polynomialTemplates } from './templates/polynomials.js';
import { integerSolutionTemplates } from './templates/integerSolutions.js';
import { cryptarithmTemplates } from './templates/cryptarithm.js';
import { directionTemplates } from './templates/reasoningDirection.js';
import { codingTemplates } from './templates/reasoningCoding.js';
import { rankingTemplates } from './templates/reasoningRanking.js';
import { cubesTemplates } from './templates/reasoningCubes.js';
import { mirrorTemplates } from './templates/reasoningMirror.js';
import { taxTemplates } from './templates/taxes.js';
import { tournamentTemplates } from './templates/reasoningTournament.js';
import { seriesTemplates } from './templates/reasoningSeries.js';
import { operationsTemplates } from './templates/reasoningOperations.js';
import { machineTemplates } from './templates/reasoningMachine.js';
import { sufficiencyTemplates } from './templates/reasoningSufficiency.js';
import { criticalReasoningTemplates } from './templates/criticalReasoning.js';
import { statementTemplates } from './templates/statementReasoning.js';
import { SELECTION_SETS, selectionTemplates } from './templates/reasoningSelections.js';
import { classVennTemplates } from './templates/classVenn.js';
import { figureSeriesTemplates } from './templates/figureSeries.js';
import { figureMatrixTemplates } from './templates/figureMatrix.js';
import { numberFigureTemplates } from './templates/numberFigures.js';
import { ALPHA_DIGIT_SETS, alphaDigitTemplates } from './templates/alphaDigits.js';
import { figureImagesTemplates } from './templates/figureImages.js';
import { countingFiguresTemplates } from './templates/countingFigures.js';
import { truthConnectiveTemplates } from './templates/truthConnectives.js';
import { quartilesPercentilesTemplates } from './templates/quartilesPercentiles.js';
import { binomialTheoremTemplates } from './templates/binomialTheorem.js';
import { expectationBayesTemplates } from './templates/expectationBayes.js';
import { matricesTemplates } from './templates/matrices.js';
import { timeSequenceTemplates } from './templates/timeSequence.js';
import { maximaMinimaTemplates } from './templates/maximaMinima.js';
import { QUESTION_SETS as FIRST_SETS, questionSetTemplates } from './templates/questionSets.js';
import { BANK_SETS, bankTypeTemplates } from './templates/bankTypes.js';
import { catHardTemplates } from './templates/catHard.js';
import { threeStatementTemplates } from './templates/threeStatementDS.js';
import { CODING_SETS, newPatternCodingTemplates } from './templates/newPatternCoding.js';
import { NETWORK_SETS, networkFlowTemplates } from './templates/networksFlows.js';
import { distributionsDerangementsTemplates } from './templates/distributionsDerangements.js';
import { ELIGIBILITY_SETS, eligibilityTemplates } from './templates/eligibility.js';
import { sineCosineRulesTemplates } from './templates/sineCosineRules.js';
import { buildSet } from './sets.js';

const TEMPLATES = [
  ...percentageTemplates,
  ...commercialTemplates,
  ...rateTemplates,
  ...numberTemplates,
  ...motionTemplates,
  ...numberTheoryTemplates,
  ...wageTemplates,
  ...averageTemplates,
  ...proportionTemplates,
  ...arithmeticTemplates,
  ...measureTemplates,
  ...algebraTemplates,
  ...identitiesTemplates,
  ...sequenceTemplates,
  ...functionTemplates,
  ...combinatoricsTemplates,
  ...statisticsTemplates,
  ...mensurationTemplates,
  ...geometryTemplates,
  ...dataInterpretationTemplates,
  ...trigonometryTemplates,
  ...heightsTemplates,
  ...quadComparisonTemplates,
  // Quantity I vs Quantity II word problems (quantity-comparison).
  ...quantityComparisonTemplates,
  ...diMixedTemplates,
  ...moreAlgebraTemplates,
  ...moreArithmeticTemplates,
  ...moreRatesNumbersTemplates,
  ...moreGeometryDataTemplates,
  ...advTriangleCentresTemplates,
  ...advInstalmentsTemplates,
  ...advAmGmTemplates,
  ...advNumberBasesTemplates,
  ...advDiscountTemplates,
  ...advStocksTemplates,
  ...advCircleSectorsTemplates,
  ...remainderTemplates,
  ...factorialTemplates,
  ...squaresRootsTemplates,
  ...speedMathsTemplates,
  // Logical reasoning: every answer is checked by brute force over all arrangements.
  ...seatingTemplates,
  ...puzzleTemplates,
  ...syllogismTemplates,
  ...inequalityTemplates,
  ...bloodTemplates,
  ...advReciprocalTemplates,
  ...advTrigTemplates,
  ...advPrismTemplates,
  ...advTwoCircleTemplates,
  ...groupedDataTemplates,
  // CAT and placement topics: modulus, polynomials, integer solutions, cryptarithms.
  ...modulusTemplates,
  ...polynomialTemplates,
  ...integerSolutionTemplates,
  ...cryptarithmTemplates,
  // Logical reasoning, second batch.
  ...directionTemplates,
  ...codingTemplates,
  ...rankingTemplates,
  ...cubesTemplates,
  ...mirrorTemplates,
  // Taxes, GST and commission.
  ...taxTemplates,
  ...tournamentTemplates,
  ...seriesTemplates,
  ...operationsTemplates,
  ...machineTemplates,
  ...sufficiencyTemplates,
  // Critical reasoning: a curated bank of arguments whose statements have fixed roles.
  ...criticalReasoningTemplates,
  ...statementTemplates,
  // Selections and groupings (a committee set included).
  ...selectionTemplates,
  // Venn diagrams of classes.
  ...classVennTemplates,
  // Figure series, analogy and odd one out.
  ...figureSeriesTemplates,
  ...figureMatrixTemplates,
  // Number matrices and missing numbers in figures.
  ...numberFigureTemplates,
  // Word formation, alphabet test and digit arrangement (a five-number set included).
  ...alphaDigitTemplates,
  // Mirror and water images of figures, paper cutting and punching.
  ...figureImagesTemplates,
  // Counting figures and embedded figures.
  ...countingFiguresTemplates,
  // Truth-tellers, liars and logical connectives.
  ...truthConnectiveTemplates,
  // Quartiles, percentiles, box plots, the normal curve and scatter plots.
  ...quartilesPercentilesTemplates,
  // The binomial theorem: terms, coefficients, sums, counts and remainders.
  ...binomialTheoremTemplates,
  // Time sequence and scheduling: late arrivals, buses every k minutes, day offsets, memories, watches.
  ...timeSequenceTemplates,
  // Maxima, minima and linear programming.
  ...maximaMinimaTemplates,
  // Question sets: one chart, caselet or puzzle feeding five questions (sets.js).
  ...questionSetTemplates,
  // Bank question types: quantity comparison, "? ≈", bank series, a DI table and an eight-floor puzzle.
  ...bankTypeTemplates,
  // The CAT tier: two or more concepts, 2 to 3 minutes each.
  ...catHardTemplates,
  // Bank mains: three-statement data sufficiency (reasoning and quant).
  ...threeStatementTemplates,
  // New-pattern coding: sentence codes and conditional letter tables (a set included).
  ...newPatternCodingTemplates,
  // Networks and flow puzzles (a road set and a pipeline set included).
  ...networkFlowTemplates,
  // Conditional probability, Bayes and expected value.
  ...expectationBayesTemplates,
  // Matrices and determinants: products, determinants, inverses, Cramer's rule and powers.
  ...matricesTemplates,
  // Objects into boxes, derangements, rectangles on a grid and shortest routes.
  ...distributionsDerangementsTemplates,
  // Eligibility tests (decision making): one candidate, or five on one block (a set).
  ...eligibilityTemplates,
  // Sine and cosine rules, the ambiguous case, and coordinate-geometry loci and collinearity.
  ...sineCosineRulesTemplates,
  // GMAT Data Insights: two-part analysis, table analysis, graphs to read, multi-source sets.
  ...gmatInsightsTemplates,
  ...gmatSourceTemplates
];

/** Every question set (one stimulus, several questions). */
export const QUESTION_SETS = [...FIRST_SETS, ...BANK_SETS, ...SELECTION_SETS, ...ALPHA_DIGIT_SETS, ...CODING_SETS, ...NETWORK_SETS, ...ELIGIBILITY_SETS, ...GMAT_SETS];

const byId = new Map(TEMPLATES.map((template) => [template.id, template]));
const DIFFICULTY_RANK = { easy: 0, medium: 1, complex: 2, hard: 3 };

export function getTemplates() {
  return TEMPLATES.slice();
}

export function getTemplate(templateId) {
  return byId.get(templateId) || null;
}

export { questionKey } from './questionKey.js';

export function isGeneratedId(id) {
  return typeof id === 'string' && id.startsWith(`${GENERATED_PREFIX}:`);
}

/** Rebuild a previously generated question from its id. Null if the template changed. */
export function questionFromId(id) {
  const parsed = parseId(id);
  if (!parsed) return null;
  const template = byId.get(parsed.templateId);
  if (!template || template.version !== parsed.version) return null;
  return buildInstance(template, parsed.seed, { asChoice: parsed.choice || null }).question || null;
}

export function templatesForConcept(conceptId) {
  return TEMPLATES.filter((template) => template.conceptId === conceptId);
}

export function templatesForTopic(topicId) {
  return TEMPLATES.filter((template) => template.topicId === topicId);
}

/** Whether a topic has CAT-level ('hard') generators. */
export function topicHasHardTemplates(topicId) {
  return TEMPLATES.some((template) => template.topicId === topicId && template.difficulty === 'hard');
}

export function topicHasTemplates(topicId) {
  return TEMPLATES.some((template) => template.topicId === topicId);
}

export function conceptHasTemplates(conceptId) {
  return TEMPLATES.some((template) => template.conceptId === conceptId);
}

/** The question sets (one stimulus, several questions) for a topic, or for every topic. */
export function questionSetsFor(topicIds = null) {
  return QUESTION_SETS.filter((set) => !topicIds || topicIds.includes(set.topicId)).map(({ id, topicId, difficulty, name, tags = [], parts }) => ({
    id,
    topicId,
    difficulty,
    name,
    tags,
    size: parts.length,
    types: parts.map((p) => p.type)
  }));
}

/**
 * Every question of one generated set, sharing one chart, caselet or puzzle.
 * `asChoice` (4 or 5) shows typed-answer parts as choice questions.
 */
export function generateSet(setId, { seed = randomSeed(), asChoice = null } = {}) {
  const set = QUESTION_SETS.find((s) => s.id === setId);
  return set ? buildSet(set, seed, { asChoice }) : null;
}

export function generateFromTemplate(templateId, seed = randomSeed()) {
  const template = byId.get(templateId);
  return template ? generate(template, seed) : null;
}

/**
 * Generate `count` distinct questions, spread across the matching templates.
 * @param {object} options
 * @param {string[]} [options.conceptIds]
 * @param {string} [options.topicId]
 * @param {string[]} [options.topicIds]
 * @param {string} [options.maxDifficulty] - 'easy' | 'medium' | 'complex' | 'hard'
 *   (without it or `difficulties`, the CAT-level 'hard' templates are left out)
 * @param {string[]} [options.difficulties] - only these difficulties (a mock section's range)
 * @param {string[]} [options.types] - question types the caller accepts; without
 *   'numerical_input', typed-answer templates are shown as choice questions
 * @param {number} [options.optionCount] - 4 or 5 options for those converted questions
 * @param {Set<string>} [options.avoidText] - questionKey()s already in the session
 * @param {string} [options.onlyTag] - only templates with this tag
 * @param {string} [options.skipTag] - no templates with this tag
 * @param {Set<string>} [options.usedTemplates] - template ids to turn to last, for variety within a paper
 */
export function generateQuestions({
  conceptIds = null,
  topicId = null,
  topicIds = null,
  maxDifficulty = null,
  difficulties = null,
  types = null,
  optionCount = 4,
  count = 5,
  avoidText = new Set(),
  onlyTag = null,
  skipTag = null,
  usedTemplates = new Set()
} = {}) {
  let pool = TEMPLATES;
  if (onlyTag) pool = pool.filter((t) => t.tags?.includes(onlyTag));
  if (skipTag) pool = pool.filter((t) => !t.tags?.includes(skipTag));
  const asChoice = types && !types.includes('numerical_input') && types.includes('single_choice') ? optionCount : null;
  if (types) pool = pool.filter((t) => types.includes(t.type) || (asChoice && t.type === 'numerical_input'));
  if (difficulties?.length) pool = pool.filter((t) => difficulties.includes(t.difficulty));
  if (conceptIds?.length) pool = pool.filter((t) => conceptIds.includes(t.conceptId));
  if (topicId) pool = pool.filter((t) => t.topicId === topicId);
  if (topicIds?.length) pool = pool.filter((t) => topicIds.includes(t.topicId));
  if (maxDifficulty) {
    pool = pool.filter((t) => DIFFICULTY_RANK[t.difficulty] <= DIFFICULTY_RANK[maxDifficulty]);
  } else if (!difficulties?.length) {
    // Everyday practice stops at 'complex'; the CAT tier is asked for by name.
    pool = pool.filter((t) => t.difficulty !== 'hard');
  }
  if (!pool.length || count <= 0) return [];

  const shuffled = createRng(randomSeed()).shuffle(pool);
  const order = [...shuffled.filter((t) => !usedTemplates.has(t.id)), ...shuffled.filter((t) => usedTemplates.has(t.id))];
  const seenText = new Set(avoidText);
  const out = [];
  let attempts = 0;
  while (out.length < count && attempts < count * 12) {
    const template = order[attempts % order.length];
    attempts += 1;
    const question = generate(template, randomSeed(), { asChoice: template.type === 'numerical_input' ? asChoice : null });
    if (!question || seenText.has(questionKey(question))) continue;
    seenText.add(questionKey(question));
    out.push(question);
  }
  return out;
}

/**
 * A fresh question on the same idea as `question` — used after a wrong answer
 * so the learner can immediately apply the explanation to new numbers.
 */
export function generateSimilar(question) {
  if (!question) return null;
  let candidates = question.templateId
    ? [byId.get(question.templateId)].filter(Boolean)
    : templatesForConcept(question.conceptId);
  if (!candidates.length) candidates = templatesForConcept(question.conceptId);
  if (!candidates.length) return null;

  const sameDifficulty = candidates.filter((t) => t.difficulty === question.difficulty);
  const pool = sameDifficulty.length ? sameDifficulty : candidates;

  for (let attempt = 0; attempt < 6; attempt++) {
    const template = pool[Math.floor(Math.random() * pool.length)];
    const fresh = generate(template, randomSeed());
    if (fresh && questionKey(fresh) !== questionKey(question)) return fresh;
  }
  return null;
}

export function templateSummary() {
  const topics = new Set(TEMPLATES.map((t) => t.topicId));
  const concepts = new Set(TEMPLATES.map((t) => t.conceptId));
  return { templates: TEMPLATES.length, topics: topics.size, concepts: concepts.size };
}
