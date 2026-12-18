/**
 * The eligibility-checker picture (simulations/eligibility.js), plot kind `eligibility`:
 * the conditions as a checklist marked ✓ met, ✗ not met or ? not given; the
 * exceptions below, each marked "in use" when its condition is the single
 * failure; the five courses of action in their printed order with the decision
 * highlighted; and the reason in one sentence.
 *
 * Colours come from theme tokens (components.css, .elig-*); every mark also has
 * a symbol and a word, so nothing depends on colour alone.
 */

import { el } from '../utils/dom.js';

const MARK = { met: '✓', not: '✗', unknown: '?' };
const WORD = { met: 'met', not: 'not met', unknown: 'not given' };

function row(item, extra = []) {
  return el('li', { class: `elig-row is-${item.state}` }, [
    el('span.elig-row__mark', { attrs: { 'aria-hidden': 'true' }, text: MARK[item.state] }),
    el('span.elig-row__label', { text: item.label }),
    el('span.elig-row__text', { text: item.text }),
    el('span.elig-row__state', { text: WORD[item.state] }),
    ...extra
  ]);
}

function eligibilityPlot(plot) {
  return el('div.sim-figure.rp-figure.elig-fig', { attrs: { role: 'group', 'aria-label': plot.summary } }, [
    el('div.elig-block', {}, [el('div.elig-block__title', { text: 'Conditions' }), el('ul.elig-list', {}, plot.conditions.map((c) => row(c)))]),
    el('div.elig-block', {}, [
      el('div.elig-block__title', { text: 'Exceptions (only for a single failed condition)' }),
      el(
        'ul.elig-list',
        {},
        plot.exceptions.map((e) =>
          el('li', { class: `elig-exception${e.used ? ' is-used' : ''}` }, [
            el('ul.elig-list', {}, [row(e)]),
            el('span.elig-exception__note', { text: e.used ? `In use: refers the case to the ${e.refer}` : `Would refer the case to the ${e.refer}` })
          ])
        )
      )
    ]),
    el(
      'ol.elig-outcomes',
      { attrs: { 'aria-label': 'Courses of action' } },
      plot.outcomes.map((o) => el('li', { class: `elig-outcome${o.chosen ? ' is-chosen' : ''}`, attrs: o.chosen ? { 'aria-current': 'true' } : {} }, [el('span', { text: o.text })]))
    ),
    el('p.elig-message', { text: plot.message })
  ]);
}

export const eligibilityPlots = { eligibility: eligibilityPlot };
