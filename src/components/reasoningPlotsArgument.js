/**
 * The argument map (simulations/reasoningArgument.js), plot kind `argument`:
 *
 *   the premises, a dashed bridge holding the gap, and the conclusion, as real
 *   HTML; the chosen statement as a card beside the bridge; and a five-step
 *   meter from "Breaks the argument" to "Strengthens it" with the statement's
 *   effect marked, then the verdict.
 *
 * Colours come from theme tokens (components.css, .arg-*).
 */

import { el } from '../utils/dom.js';

const STEPS = [-2, -1, 0, 1, 2];
const STEP_WORDS = { '-2': 'Breaks it', '-1': 'Weakens', 0: 'No effect', 1: 'Helps a little', 2: 'Strengthens' };

function meter(effect) {
  return el('div.arg-meter', { attrs: { role: 'img', 'aria-label': `Effect on the argument: ${STEP_WORDS[effect]}` } }, [
    ...STEPS.map((step) =>
      el('span', { class: `arg-meter__step is-${step < 0 ? 'down' : step > 0 ? 'up' : 'level'}${step === effect ? ' is-on' : ''}`, attrs: { 'aria-hidden': 'true' } }, [STEP_WORDS[step]])
    )
  ]);
}

function argumentPlot(plot) {
  const tone = plot.effect > 0 ? 'up' : plot.effect < 0 ? 'down' : 'level';
  return el('div.sim-figure.rp-figure.arg-fig', {}, [
    el('p.arg-title', { text: plot.title }),
    el('div.arg-map', {}, [
      el('div.arg-box.arg-box--premise', {}, [
        el('span.arg-box__label', { text: 'Premises' }),
        el('ul.arg-box__list', {}, plot.premises.map((p) => el('li', { text: p })))
      ]),
      el('div.arg-bridge', {}, [
        el('span.arg-box__label', { text: 'The gap' }),
        el('p.arg-bridge__text', { text: plot.gap })
      ]),
      el('div.arg-box.arg-box--conclusion', {}, [el('span.arg-box__label', { text: 'Conclusion' }), el('p.arg-box__text', { text: plot.conclusion })])
    ]),
    el('div', { class: `arg-card is-${tone}${plot.statement.negated ? ' is-negated' : ''}` }, [
      el('span.arg-box__label', { text: `Statement ${plot.statement.letter}${plot.statement.negated ? ', negated' : ''}` }),
      el('p.arg-box__text', { text: plot.statement.text })
    ]),
    meter(plot.effect),
    el('p', { class: `arg-verdict is-${plot.verdict}`, text: plot.verdictText })
  ]);
}

export const argumentPlots = { argument: argumentPlot };
