/**
 * The picture for the statement-reasoning simulation (simulations/statementReasoning.js):
 *
 *   verdicts  the statement, then one card per item (I and II) with the family's
 *             tests ticked or crossed and the reason for each cross, and the answer
 *             built from the two verdicts. For cause and effect the two events are
 *             cards and the three deciding questions, with their answers, sit below
 *             them (`neutral` checks: a question answered, not a test passed or failed).
 *
 * Everything is real HTML (lists and paragraphs), so screen readers read it as
 * text. Colours come from theme tokens (components.css, .verdicts).
 */

import { el } from '../utils/dom.js';

function checkList(checks) {
  return el(
    'ul.verdicts__checks',
    {},
    checks.map((check) =>
      el('li', { class: `verdicts__check ${check.neutral ? 'is-neutral' : check.pass ? 'is-pass' : 'is-fail'}` }, [
        el('span.verdicts__mark', { text: check.neutral ? '?' : check.pass ? '✓' : '✗', attrs: { 'aria-hidden': 'true' } }),
        check.neutral ? null : el('span.sr-only', { text: check.pass ? 'Passes: ' : 'Fails: ' }),
        el('span.verdicts__test', { text: check.name }),
        check.note ? el('span.verdicts__note', { text: ` — ${check.note}` }) : null
      ])
    )
  );
}

function verdictsPlot(plot) {
  return el('div.sim-figure.rp-figure.verdicts', { attrs: { role: 'group', 'aria-label': plot.summary } }, [
    el('p.verdicts__rule', {}, [el('strong', { text: `${plot.heading}: ` }), plot.rule]),
    plot.statement ? el('p.verdicts__statement', {}, [el('span.verdicts__head', { text: `${plot.statementHead}: ` }), plot.statement]) : null,
    el(
      'div.verdicts__cards',
      {},
      plot.cards.map((card) =>
        el('div', { class: `verdicts__card ${card.ok ? 'is-ok' : 'is-not'}` }, [
          el('p.verdicts__item', {}, [el('span.verdicts__label', { text: card.label }), ` ${card.text}`]),
          card.checks.length ? checkList(card.checks) : null,
          el('p.verdicts__verdict', { text: card.verdict.charAt(0).toUpperCase() + card.verdict.slice(1) })
        ])
      )
    ),
    plot.checks.length ? checkList(plot.checks) : null,
    el('p.verdicts__answer', { text: plot.answer })
  ]);
}

export const statementPlots = { verdicts: verdictsPlot };
