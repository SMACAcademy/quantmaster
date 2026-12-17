/**
 * The truth-explorer picture (simulations/truthConnectives.js), plot kind `truth`:
 *
 *   liars / culprit   a row of person chips with each one's type (or the
 *                     culprit tried); the statements as an HTML list, each
 *                     marked true or false and green when it fits, red when its
 *                     speaker could not have said it (amber for the one lie of
 *                     an "exactly one is lying" puzzle); and, when shown, every
 *                     world with the reason it is ruled out.
 *   ifthen            the four-row truth table of "if P, Q" and its converse,
 *                     inverse and contrapositive, the chosen row outlined and
 *                     every false cell in red.
 *
 * Colours come from theme tokens (components.css, .truth-*).
 */

import { el } from '../utils/dom.js';

const T = (v) => (v ? 'T' : 'F');

function people(plot) {
  return el(
    'ul.truth-people',
    {},
    plot.people.map((p) => el('li', { class: `truth-person${p.mark ? ` is-${p.mark}` : ''}` }, [el('span.truth-person__name', { text: p.name }), p.tag ? el('span.truth-person__tag', { text: p.tag }) : null]))
  );
}

function statements(plot) {
  return el(
    'ol.truth-statements',
    {},
    plot.statements.map((s) =>
      el('li', { class: `truth-statement is-${s.state}` }, [
        el('span.truth-statement__text', { text: `${s.speaker}: ${s.text}` }),
        s.note ? el('span.truth-statement__note', { text: s.note }) : null,
        el('span.truth-statement__state', { text: s.badge })
      ])
    )
  );
}

function worlds(plot) {
  if (!plot.worlds) return null;
  return el('div.rp-list', {}, [
    el('div.rp-list__title', { text: plot.mode === 'culprit' ? 'Every culprit' : 'Every world (T truth-teller, L liar)' }),
    el(
      'ul.truth-worlds',
      {},
      plot.worlds.map((w) =>
        el('li', { class: `truth-world${w.ok ? ' is-ok' : ' is-out'}${w.current ? ' is-current' : ''}` }, [
          el('span.truth-world__label', { text: w.label }),
          el('span.truth-world__why', { text: w.ok ? (plot.mode === 'culprit' ? `${w.why}: fits` : 'fits') : w.why })
        ])
      )
    )
  ]);
}

function table(plot) {
  return el('div.truth-table-wrap', {}, [
    el('table.truth-table', {}, [
      el('thead', {}, [el('tr', {}, plot.headers.map((h) => el('th', { attrs: { scope: 'col' }, text: h })))]),
      el(
        'tbody',
        {},
        plot.rows.map((r) =>
          el('tr', { class: r.current ? 'is-current' : '' }, [
            el('td', { text: T(r.p) }),
            el('td', { text: T(r.q) }),
            ...r.values.map((v) => el('td', { class: v ? 'is-true' : 'is-false', text: T(v) }))
          ])
        )
      )
    ]),
    el(
      'ul.truth-sentences',
      {},
      plot.sentences.map((s) => el('li', { text: s }))
    )
  ]);
}

function truthPlot(plot) {
  const body = plot.mode === 'ifthen' ? [table(plot)] : [people(plot), statements(plot), worlds(plot)];
  return el('div.sim-figure.rp-figure.truth-fig', { attrs: { role: 'group', 'aria-label': plot.summary } }, [...body, el('p.truth-message', { text: plot.message })]);
}

export const truthPlots = { truth: truthPlot };
