/** What a question is about: its passage, sources, table, chart or figure. */

import { el } from '../utils/dom.js';
import { dataTable } from './ui.js';
import { sourceTabs } from './sourceTabs.js';
import { chartWidget } from './Chart.js';
import { figureWidget } from './Figure.js';

export function questionData(question) {
  return [
    question.context ? el('div.question-card__context', { text: question.context }) : null,
    question.sources ? sourceTabs(question.sources) : null,
    question.table ? dataTable(question.table) : null,
    question.chart ? chartWidget(question.chart) : null,
    question.figure ? figureWidget(question.figure) : null
  ].filter(Boolean);
}
