/**
 * The catalogue of interactive simulations ("Explore"), with their models.
 * Each one belongs to a topic and is shown on that topic's page, in the
 * Explore gallery, and inside lessons that include a `simulation` block.
 * See core.js for the shape.
 *
 * The app loads this file (and the drawing code) only when a simulation is
 * opened; pages that just list simulations use meta.js, which a test keeps in
 * step with this list.
 */

import { alligationSeesaw, ciVsSi, markupDiscount, successiveChange } from './money.js';
import { boatsStreams, proportionCurves, tankFilling, trainCrossing, workTogether } from './arithmetic.js';
import { clockHands, tsdMeeting } from './motion.js';
import { quadraticRoots } from './algebra.js';
import { apPairing, apVsGp, inequalityLine, logCurves, twoLines } from './graphs.js';
import { circleAngles, polygonAngles, solidVolumes, triangleAngles, trigTriangle, heightsObserver } from './shapes.js';
import { probabilityTrials } from './chance.js';
import { meanMedianMode, spreadTransform } from './statistics.js';
import { numberSims } from './numbers.js';
import { patternSims } from './patterns.js';
import { numberSenseSims } from './numberSense.js';
import { basicsSims } from './basics.js';
import { dataSims } from './dataInterpretation.js';
import { geometrySims } from './geometry.js';
import { numberMethodSims } from './numberMethods.js';
import { moreTopicSims } from './moreTopics.js';
import { quantityComparisonSims } from './quantityComparison.js';
import { reasoningSims } from './reasoning.js';
import { reciprocalSims } from './reciprocals.js';
import { trigWaveSims } from './trigWaves.js';
import { frustumSims } from './frustums.js';
import { twoCircleSims } from './twoCircles.js';
import { groupedDataSims } from './groupedData.js';
import { catTopicSims } from './catTopics.js';
import { reasoningMoreSims } from './reasoningMore.js';
import { taxSims } from './taxes.js';
import { tournamentSims } from './reasoningTournament.js';
import { classVennSims } from './classVenn.js';
import { figureSeriesSims } from './figureSeries.js';
import { figureMatrixSims } from './figureMatrix.js';
import { numberFigureSims } from './numberFigures.js';
import { alphaDigitSims } from './alphaDigits.js';
import { figureImagesSims } from './figureImages.js';
import { countingFiguresSims } from './countingFigures.js';
import { truthSims } from './truthConnectives.js';
import { quartilesPercentilesSims } from './quartilesPercentiles.js';
import { binomialTheoremSims } from './binomialTheorem.js';
import { networkFlowSims } from './networksFlows.js';
import { expectationBayesSims } from './expectationBayes.js';
import { matricesSims } from './matrices.js';
import { distributionsSims } from './distributions.js';
import { eligibilitySims } from './eligibility.js';
import { timeSequenceSims } from './timeSequence.js';
import { sineCosineRulesSims } from './sineCosineRules.js';
import { maximaMinimaSims } from './maximaMinima.js';
import { seriesSims } from './reasoningSeries.js';
import { operationsSims } from './reasoningOperations.js';
import { machineSims } from './reasoningMachine.js';
import { sufficiencySims } from './reasoningSufficiency.js';
import { argumentSims } from './reasoningArgument.js';
import { statementSims } from './statementReasoning.js';
import { selectionSims } from './reasoningSelections.js';

export const SIMULATIONS = [
  // Arithmetic
  successiveChange,
  markupDiscount,
  ciVsSi,
  alligationSeesaw,
  proportionCurves,
  workTogether,
  tankFilling,
  tsdMeeting,
  trainCrossing,
  boatsStreams,
  clockHands,
  // Algebra
  quadraticRoots,
  twoLines,
  inequalityLine,
  apPairing,
  apVsGp,
  logCurves,
  // Geometry and mensuration
  triangleAngles,
  circleAngles,
  polygonAngles,
  solidVolumes,
  trigTriangle,
  heightsObserver,
  // Counting and probability
  probabilityTrials,
  // Data and statistics
  meanMedianMode,
  spreadTransform,
  // Phase F: numbers (numbers.js), then patterns (patterns.js). Their meta.js entries keep this order.
  ...numberSims,
  ...patternSims,
  // Phase G: numberSense.js, then basics.js. Their meta.js entries keep this order.
  ...numberSenseSims,
  ...basicsSims,
  // Data interpretation and data sufficiency (dataInterpretation.js). Their meta.js entries keep this order.
  ...dataSims,
  // Lines and angles, quadrilaterals, perimeter and area, 2D mensuration, recasting (geometry.js). Their meta.js entries keep this order.
  ...geometrySims,
  // Remainders, factorials, roots and speed maths (numberMethods.js). Their meta.js entries keep this order.
  ...numberMethodSims,
  // Simplification, approximation, counting, sets, caselets, radar charts, races, wages and quadratic comparison (moreTopics.js). Their meta.js entries keep this order.
  ...moreTopicSims,
  // Quantity I vs Quantity II (quantityComparison.js). Its meta.js entry follows compare-roots.
  ...quantityComparisonSims,
  // Logical reasoning (reasoning.js). Their meta.js entries keep this order.
  ...reasoningSims,
  // Batch 4: x + 1/x, a sin θ + b cos θ, frustums, two circles, grouped data (one file each). Their meta.js entries keep this order.
  ...reciprocalSims,
  ...trigWaveSims,
  ...frustumSims,
  ...twoCircleSims,
  ...groupedDataSims,
  // Modulus, polynomials, integer solutions and cryptarithms (catTopics.js). Their meta.js entries keep this order.
  ...catTopicSims,
  // More logical reasoning (reasoningMore.js). Their meta.js entries keep this order.
  ...reasoningMoreSims,
  // Taxes, GST and commission (taxes.js). Their meta.js entries keep this order.
  ...taxSims,
  // The last reasoning topics, one file each (reasoningTournament.js, reasoningSeries.js, reasoningOperations.js,
  // reasoningMachine.js, reasoningSufficiency.js). Their meta.js entries keep this order.
  ...tournamentSims,
  ...seriesSims,
  ...operationsSims,
  ...machineSims,
  ...sufficiencySims,
  // Critical reasoning (reasoningArgument.js).
  ...argumentSims,
  // Statement reasoning (statementReasoning.js).
  ...statementSims,
  // Selections and groupings (reasoningSelections.js). Its meta.js entry keeps this order.
  ...selectionSims,
  // Venn diagrams of classes (classVenn.js).
  ...classVennSims,
  // Figure series, analogy and odd one out (figureSeries.js).
  ...figureSeriesSims,
  // Figure matrices and pattern completion (figureMatrix.js).
  ...figureMatrixSims,
  // Number matrices and missing numbers in figures (numberFigures.js).
  ...numberFigureSims,
  // Word formation, alphabet test and digit arrangement (alphaDigits.js).
  ...alphaDigitSims,
  // Mirror and water images of figures, paper cutting and punching (figureImages.js).
  ...figureImagesSims,
  // Counting figures and embedded figures (countingFigures.js).
  ...countingFiguresSims,
  // Truth-tellers, liars and logical connectives (truthConnectives.js).
  ...truthSims,
  // Quartiles, percentiles, box plots and the normal curve (quartilesPercentiles.js).
  ...quartilesPercentilesSims,
  // The binomial theorem on Pascal's triangle (binomialTheorem.js).
  ...binomialTheoremSims,
  // Networks and flow puzzles (networksFlows.js).
  ...networkFlowSims,
  // A probability tree grown stage by stage, then reversed by Bayes (expectationBayes.js).
  ...expectationBayesSims,
  // What a 2 × 2 matrix does to the unit square (matrices.js).
  ...matricesSims,
  // Distributions, derangements and grid counting (distributions.js).
  ...distributionsSims,
  // Eligibility tests: conditions, exceptions and the course of action (eligibility.js).
  ...eligibilitySims,
  // Time sequence and scheduling (timeSequence.js).
  ...timeSequenceSims,
  // The sine and cosine rules, and the ambiguous case (sineCosineRules.js).
  ...sineCosineRulesSims,
  // Maxima, minima and linear programming: the objective line (maximaMinima.js).
  ...maximaMinimaSims
];

const byId = new Map(SIMULATIONS.map((simulation) => [simulation.id, simulation]));

export const getSimulation = (id) => byId.get(id) || null;
export const simulationsForTopic = (topicId) => SIMULATIONS.filter((simulation) => simulation.topicId === topicId);
