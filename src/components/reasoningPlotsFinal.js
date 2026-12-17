/**
 * Pictures for the last five reasoning simulations, one file per topic,
 * dispatched from reasoningPlots.js:
 *
 *   points        a round-robin crosstable: results entered, points and places update
 *                 (reasoningPlotsTournament.js)
 *   strip         letters as numbers on an alphabet strip, with the gaps between terms
 *                 (reasoningPlotsSeries.js)
 *   tiles         symbol tiles swapped into an expression (reasoningPlotsOperations.js),
 *                 stacked above the existing `steps` plot
 *   conveyor      words and numbers rearranged by a machine, step by step
 *                 (reasoningPlotsMachine.js)
 *   arrangements  every possible arrangement, struck out statement by statement
 *                 (reasoningPlotsSufficiency.js)
 *   argument      premises, the gap and the conclusion, with a statement's effect
 *                 on a meter (reasoningPlotsArgument.js, critical reasoning)
 *   verdicts      items put through their family's tests, ticked or crossed
 *                 (reasoningPlotsStatements.js)
 *   committee     people chosen and left out, with each condition kept or broken
 *                 (reasoningPlotsSelections.js)
 *   classes       three labelled circles placed by the chosen pair relations, each pair
 *                 marked against the real classes (reasoningPlotsClasses.js)
 *   figurerow     a figure series stepped through, the next figure marked
 *   figuregrid    a figure matrix with a hidden cell and its candidates, each marked
 *                 right or wrong (both reasoningPlotsFigures.js)
 *   numberfig     a number matrix or triangles filled row by row, each row's working
 *                 marked fits or fails (reasoningPlotsNumberFigures.js)
 *   digitrows     five numbers, old → new with ranks, highest and lowest marked
 *   alpharuler    a word's letters on an A–Z ruler, letter pairs drawn as arcs
 *                 (both reasoningPlotsAlphaDigits.js)
 *   punchsteps    a sheet folded, punched and opened one fold at a time, new holes marked
 *   mirrorview    a figure beside its mirror or water and the image seen
 *                 (both reasoningPlotsImages.js)
 *   linecount     a line figure with the triangle, square or rectangle being counted
 *                 filled in (reasoningPlotsLineFigures.js)
 *   truth         speakers' statements marked fitting or contradictory in a chosen world,
 *                 or the truth table of if-then and its relatives (reasoningPlotsTruth.js)
 *   boxdots       a dot plot with its box plot, quartiles, fences and outliers
 *                 (statsPlots.js, for the quartiles-percentiles topic)
 *   pascalrows    Pascal's triangle to row n, one entry highlighted and the two above it
 *                 ringed (binomialPlots.js, for the binomial-theorem topic)
 *   network       a pipeline or road map, each link "flow/capacity" or its time, with the
 *                 bottleneck cut, full pipes and quickest route marked (reasoningPlotsNetworks.js)
 *   probtree      a probability tree growing stage by stage, and its Bayes reversal
 *                 (probTreeFigure.js, for the expectation-bayes topic)
 *   matrixmap     the unit square and its image under a 2 × 2 matrix, with the matrix
 *                 and its determinant (matrixPlots.js, for matrices-determinants)
 *   ballboxes     objects in boxes, or letters in envelopes marked right or wrong
 *   gridwalk      a street grid with a closed or required crossing and one shortest route
 *                 (both reasoningPlotsDistributions.js, for distributions-derangements)
 *   eligibility   a candidate's conditions ticked met, not met or not given, the
 *                 exceptions, and the course of action that follows
 *                 (reasoningPlotsEligibility.js)
 *   timeline      a time line of departures, a strip of days or a strip of dates
 *                 (reasoningPlotsTime.js, for the time-sequence topic)
 *   trirules      a triangle with its sides, angles and circumcircle, or the ambiguous
 *                 SSA case (trianglePlots.js, for the sine-cosine-rules topic)
 *   feasible      a feasible region with its corners and a sliding objective line
 *                 (optimisationPlots.js, for the maxima-minima topic)
 *
 * Every picture has a text summary for screen readers; colours come from theme tokens.
 */

import { tournamentPlots } from './reasoningPlotsTournament.js';
import { seriesPlots } from './reasoningPlotsSeries.js';
import { operationsPlots } from './reasoningPlotsOperations.js';
import { machinePlots } from './reasoningPlotsMachine.js';
import { sufficiencyPlots } from './reasoningPlotsSufficiency.js';
import { argumentPlots } from './reasoningPlotsArgument.js';
import { statementPlots } from './reasoningPlotsStatements.js';
import { selectionPlots } from './reasoningPlotsSelections.js';
import { classesPlots } from './reasoningPlotsClasses.js';
import { figurePlots } from './reasoningPlotsFigures.js';
import { numberFigurePlots } from './reasoningPlotsNumberFigures.js';
import { alphaDigitPlots } from './reasoningPlotsAlphaDigits.js';
import { imagePlots } from './reasoningPlotsImages.js';
import { lineFigurePlots } from './reasoningPlotsLineFigures.js';
import { truthPlots } from './reasoningPlotsTruth.js';
import { statsPlots } from './statsPlots.js';
import { binomialPlots } from './binomialPlots.js';
import { networkPlots } from './reasoningPlotsNetworks.js';
import { probTreePlots } from './probTreeFigure.js';
import { matrixPlots } from './matrixPlots.js';
import { distributionPlots } from './reasoningPlotsDistributions.js';
import { eligibilityPlots } from './reasoningPlotsEligibility.js';
import { timePlots } from './reasoningPlotsTime.js';
import { trianglePlots } from './trianglePlots.js';
import { optimisationPlots } from './optimisationPlots.js';

const DRAWERS = { ...tournamentPlots, ...seriesPlots, ...operationsPlots, ...machinePlots, ...sufficiencyPlots, ...argumentPlots, ...statementPlots, ...selectionPlots, ...classesPlots, ...figurePlots, ...numberFigurePlots, ...alphaDigitPlots, ...imagePlots, ...lineFigurePlots, ...truthPlots, ...statsPlots, ...binomialPlots, ...networkPlots, ...probTreePlots, ...matrixPlots, ...distributionPlots, ...eligibilityPlots, ...timePlots, ...trianglePlots, ...optimisationPlots };

export const FINAL_REASONING_PLOT_KINDS = ['points', 'strip', 'tiles', 'conveyor', 'arrangements', 'argument', 'verdicts', 'committee', 'classes', 'figurerow', 'figuregrid', 'numberfig', 'digitrows', 'alpharuler', 'punchsteps', 'mirrorview', 'linecount', 'truth', 'boxdots', 'pascalrows', 'network', 'probtree', 'matrixmap', 'ballboxes', 'gridwalk', 'eligibility', 'timeline', 'trirules', 'feasible'];

export function drawFinalReasoningPlot(plot) {
  const draw = DRAWERS[plot.kind];
  return draw ? draw(plot) : null;
}
