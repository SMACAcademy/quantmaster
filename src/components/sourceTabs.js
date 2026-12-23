/** The sources of a multi-source question, one tab each: `[{ title, text } | { title, table }]`. */

import { el } from '../utils/dom.js';
import { dataTable } from './ui.js';

let groups = 0;
/** The open tab of each set of sources, so moving between a set's questions keeps it. */
const lastOpen = new Map();

/** One source's body: its text (a paragraph a line) and its table. */
export function sourceBody(source) {
  return [
    ...(source.text ? source.text.split('\n').filter(Boolean).map((line) => el('p', { text: line, raw: true })) : []),
    source.table ? dataTable(source.table) : null
  ].filter(Boolean);
}

export function sourceTabs(sources) {
  groups += 1;
  const base = `sources-${groups}`;
  const key = JSON.stringify(sources);
  const start = Math.min(lastOpen.get(key) ?? 0, sources.length - 1);
  const panels = sources.map((source, i) =>
    el('div.sources__panel', { id: `${base}-p${i}`, role: 'tabpanel', 'aria-labelledby': `${base}-t${i}`, hidden: i !== start }, sourceBody(source))
  );
  const tabs = sources.map((source, i) =>
    el('button.sources__tab', {
      type: 'button',
      id: `${base}-t${i}`,
      role: 'tab',
      raw: true,
      text: source.title,
      tabindex: i === start ? '0' : '-1',
      'aria-selected': String(i === start),
      'aria-controls': `${base}-p${i}`,
      on: {
        click: () => open(i),
        keydown: (event) => {
          const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
          if (!step) return;
          event.preventDefault();
          const next = (i + step + tabs.length) % tabs.length;
          open(next);
          tabs[next].focus();
        }
      }
    })
  );
  function open(index) {
    if (lastOpen.size > 50) lastOpen.clear();
    lastOpen.set(key, index);
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.setAttribute('tabindex', i === index ? '0' : '-1');
      panels[i].hidden = i !== index;
    });
  }
  return el('div.sources', {}, [el('div.sources__tabs', { role: 'tablist', 'aria-label': 'Sources' }, tabs), ...panels]);
}
