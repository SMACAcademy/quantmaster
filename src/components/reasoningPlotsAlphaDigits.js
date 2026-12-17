/**
 * Pictures for simulations/alphaDigits.js:
 *
 *   digitrows   { kind, op, rows: [{ old, next, rank, mark: 'high' | 'low' | null, moved }], summary }
 *               each given number, an arrow, the new number and its rank; the highest
 *               and lowest new numbers marked, and ranks that moved flagged.
 *   alpharuler  { kind, word, direction, pairs: [{ i, j, pair, between, dir, counted }], summary }
 *               the alphabet A–Z with positions, the word's letters marked on it; the
 *               word below with its positions, and an arc over every pair with as
 *               many letters between them in the word as in the alphabet (forward
 *               above, backward below; faded when the chosen direction leaves it out).
 *
 * Text summaries for screen readers; colours from theme tokens (components.css, .ad-*).
 */

import { el, svgEl } from '../utils/dom.js';
import { ALPHABET, pos } from '../utils/reasoning/alphaDigits.js';

const MARK_WORDS = { high: 'highest', low: 'lowest' };

function digits(text, cls) {
  return el(`span.ad-num.${cls}`, {}, [...text].map((d) => el('span.ad-digit', { text: d })));
}

function digitRowsPlot(plot) {
  const rows = plot.rows.map((r) =>
    el('li', { class: `ad-row${r.mark ? ` is-${r.mark}` : ''}` }, [
      digits(r.old, 'is-old'),
      el('span.ad-arrow', { 'aria-hidden': 'true', text: '→' }),
      digits(r.next, 'is-new'),
      el('span.ad-rank', { text: `#${r.rank}` }),
      el('span.ad-tag', { text: r.mark ? MARK_WORDS[r.mark] : r.moved ? 'rank changed' : '' }),
      el('span.sr-only', { text: ` ${r.old} becomes ${r.next}, rank ${r.rank}${r.mark ? `, ${MARK_WORDS[r.mark]}` : ''}.` })
    ])
  );
  return el('div.sim-figure.rp-figure.ad-fig', { attrs: { role: 'group', 'aria-label': plot.summary } }, [
    el('p.ad-op', { text: plot.op }),
    el('div.ad-head', { 'aria-hidden': 'true' }, [el('span', { text: 'Given' }), el('span', {}), el('span', { text: 'New' }), el('span', { text: 'Rank' }), el('span', {})]),
    el('ol.ad-rows', {}, rows)
  ]);
}

const W = 560;
const LEFT = 10;
const CELL = (W - 2 * LEFT) / 26;
const RULER_Y = 30;

function alphaRulerPlot(plot) {
  const word = plot.word;
  const used = new Set(word);
  const n = word.length;
  const step = Math.min(56, (W - 2 * LEFT) / n);
  const wordLeft = (W - step * n) / 2;
  const wx = (i) => wordLeft + (i + 0.5) * step;
  const fwd = plot.pairs.filter((p) => p.dir === 'forward');
  const bwd = plot.pairs.filter((p) => p.dir === 'backward');
  // The control point sits `rise` from the end points; the curve peaks at half of that.
  const riseOf = (p) => Math.min(84, 12 + (p.j - p.i) * 16);
  const peak = (list) => Math.max(0, ...list.map(riseOf)) / 2;
  const WORD_Y = RULER_Y + 50 + 18 + peak(fwd) + 16;
  const height = WORD_Y + 40 + peak(bwd) + 22;
  const children = [];

  children.push(svgEl('text', { x: LEFT, y: 14, class: 'ad-caption', text: 'Alphabet: letters of the word are marked' }));
  [...ALPHABET].forEach((ch, i) => {
    const on = used.has(ch);
    children.push(svgEl('rect', { x: LEFT + i * CELL, y: RULER_Y, width: CELL, height: 24, rx: 3, class: `ad-cell${on ? ' is-on' : ''}` }));
    children.push(svgEl('text', { x: LEFT + (i + 0.5) * CELL, y: RULER_Y + 12, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: `ad-letter${on ? ' is-on' : ''}`, text: ch }));
    children.push(svgEl('text', { x: LEFT + (i + 0.5) * CELL, y: RULER_Y + 38, 'text-anchor': 'middle', class: `ad-pos${on ? ' is-on' : ''}`, text: String(i + 1) }));
  });

  // Forward pairs arc above the word, backward pairs below its positions.
  for (const p of plot.pairs) {
    const x1 = wx(p.i) + 5;
    const x2 = wx(p.j) - 5;
    const up = p.dir === 'forward';
    const rise = riseOf(p);
    const y0 = up ? WORD_Y - 20 : WORD_Y + 36;
    const yTop = up ? y0 - rise : y0 + rise;
    children.push(svgEl('path', { d: `M ${x1} ${y0} Q ${(x1 + x2) / 2} ${yTop} ${x2} ${y0}`, class: `ad-arc is-${p.dir}${p.counted ? '' : ' is-off'}` }));
    children.push(svgEl('text', { x: (x1 + x2) / 2, y: up ? y0 - rise / 2 - 3 : y0 + rise / 2 + 12, 'text-anchor': 'middle', class: `ad-gap is-${p.dir}${p.counted ? '' : ' is-off'}`, text: String(p.between) }));
  }

  [...word].forEach((ch, i) => {
    children.push(svgEl('rect', { x: wx(i) - 17, y: WORD_Y - 18, width: 34, height: 32, rx: 6, class: 'ad-tile' }));
    children.push(svgEl('text', { x: wx(i), y: WORD_Y - 2, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'ad-tile__letter', text: ch }));
    children.push(svgEl('text', { x: wx(i), y: WORD_Y + 30, 'text-anchor': 'middle', class: 'ad-tile__pos', text: String(pos(ch)) }));
  });
  children.push(svgEl('text', { x: W - LEFT, y: RULER_Y + 62, 'text-anchor': 'end', class: 'ad-caption is-forward', text: fwd.length ? 'forward pairs above the word' : '' }));
  children.push(svgEl('text', { x: W - LEFT, y: height - 4, 'text-anchor': 'end', class: 'ad-caption is-backward', text: bwd.length ? 'backward pairs below' : '' }));

  const items = plot.pairs.map((p) =>
    el('li', { class: `ad-pair is-${p.dir}${p.counted ? '' : ' is-off'}` }, [
      el('strong', { text: p.pair }),
      el('span', { text: ` ${p.between} between in the word and in the alphabet, ${p.dir}${p.counted ? '' : ' (not counted)'}` })
    ])
  );
  return el('div.sim-figure.rp-figure', {}, [
    el('div.ad-scroll', {}, [svgEl('svg', { viewBox: `0 0 ${W} ${height}`, class: 'sim-plot rp-svg ad-svg', role: 'img', 'aria-label': plot.summary }, children)]),
    items.length ? el('ul.ad-pairs', { 'aria-label': 'Letter pairs' }, items) : el('p.ad-none', { text: 'No pair in this word.' })
  ]);
}

export const alphaDigitPlots = { digitrows: digitRowsPlot, alpharuler: alphaRulerPlot };
