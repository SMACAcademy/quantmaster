/**
 * The committee picture (simulations/reasoningSelections.js), plot kind `committee`:
 *
 *   two rows of person chips, "Chosen" and "Left out", each chip with the
 *   person's job and a mark when the person is in every valid committee or in
 *   none; then the conditions as a real HTML list, each with its arrows and
 *   contrapositives, marked kept or broken; then the counts.
 *
 * Colours come from theme tokens (components.css, .sel-*).
 */

import { el } from '../utils/dom.js';

const MARKS = { always: 'in every valid committee', never: 'in no valid committee' };

function chip(person) {
  return el('li', { class: `sel-chip${person.chosen ? ' is-chosen' : ''}${person.mark ? ` is-${person.mark}` : ''}` }, [
    el('span.sel-chip__name', { text: person.name }),
    el('span.sel-chip__tag', { text: person.tag }),
    person.mark ? el('span.sel-chip__mark', { attrs: { title: MARKS[person.mark] }, text: person.mark === 'always' ? '★' : '✕' }) : null,
    person.mark ? el('span.sr-only', { text: ` (${MARKS[person.mark]})` }) : null
  ]);
}

function row(title, people, extra) {
  return el('div.sel-row', {}, [
    el('div.sel-row__title', { text: `${title}${extra}` }),
    people.length ? el('ul.sel-chips', {}, people.map(chip)) : el('p.sel-row__empty', { text: 'Nobody' })
  ]);
}

function committeePlot(plot) {
  const chosen = plot.people.filter((p) => p.chosen);
  const out = plot.people.filter((p) => !p.chosen);
  return el('div.sim-figure.rp-figure.sel-fig', { attrs: { role: 'group', 'aria-label': plot.summary } }, [
    row('Chosen', chosen, ` (${chosen.length} of ${plot.need})`),
    row('Left out', out, ''),
    el('div.rp-list', {}, [
      el('div.rp-list__title', { text: 'Conditions' }),
      el(
        'ol.sel-conditions',
        {},
        plot.conditions.map((c) =>
          el('li', { class: `sel-condition ${c.ok ? 'is-ok' : 'is-broken'}` }, [
            el('span.sel-condition__text', { text: c.text }),
            el('span.sel-condition__arrows', { text: c.arrows }),
            el('span.sel-condition__state', { text: c.ok ? 'kept' : 'broken' })
          ])
        )
      )
    ]),
    el('p.sel-counts', {
      text: `${plot.total} valid committee${plot.total === 1 ? '' : 's'} in all; ${plot.containing} contain${plot.containing === 1 ? 's' : ''} everyone chosen. ★ in every valid committee, ✕ in none.`
    })
  ]);
}

export const selectionPlots = { committee: committeePlot };
