/**
 * Glossary: the words exam papers use, in plain English with the Hindi and Tamil
 * textbook words. Searchable in any of the three, and printable like the quick sheets.
 */

import { el, render } from '../utils/dom.js';
import { t, tn } from '../i18n/index.js';

import { navigate } from '../app/router.js';
import { button, linkButton, segmented } from '../components/ui.js';
import { GLOSSARY_LANGUAGES, searchGlossary } from '../data/glossary.js';
import { topicRepository } from '../repositories/contentRepository.js';
import { appLink, withPrintFooter } from '../print/printPage.js';

const ALL = 'all';

function entryRow(entry, languages) {
  const topic = topicRepository.getById(entry.topicId);
  return el('div.glossary__entry', {}, [
    el('dt', { text: entry.term }),
    el('dd', {}, [
      el('p.glossary__words', {}, languages.map((language) => el('span', { lang: language.id, text: entry[language.id] }))),
      el('p', { text: entry.meaning }),
      topic ? el('a.glossary__topic', { href: `#/topics/${topic.id}`, text: topic.name }) : null
    ])
  ]);
}

export function GlossaryView(ctx) {
  const chosen = GLOSSARY_LANGUAGES.some((l) => l.id === ctx.query.lang) ? ctx.query.lang : ALL;
  const languages = GLOSSARY_LANGUAGES.filter((l) => chosen === ALL || l.id === chosen);
  const list = el('div.sheet__body');
  const count = el('p.text-sm.text-subtle', { role: 'status' });

  function show(query) {
    const sections = searchGlossary(query);
    const total = sections.reduce((sum, section) => sum + section.entries.length, 0);
    count.textContent = total ? tn(total, '{n} word', '{n} words') : t('No word matches. Try part of it, or the word in your own language.');
    render(
      list,
      sections.map((section) =>
        el('section.sheet__topic', {}, [el('h2.sheet__topic-name', { text: section.title }), el('dl.glossary', {}, section.entries.map((entry) => entryRow(entry, languages)))])
      )
    );
  }

  const search = el('input.input.input--text', {
    type: 'search',
    placeholder: 'Search: LCM, मूलधन, வட்டி…',
    'aria-label': 'Search the glossary',
    on: { input: (event) => show(event.target.value) }
  });
  show('');

  const element = el('div.sheet', {}, [
    el('div.sheet__bar', {}, [
      linkButton('Done', '/revise', { variant: 'ghost', size: 'sm', iconName: 'arrowLeft' }),
      segmented(
        [{ id: ALL, label: t('Both') }, ...GLOSSARY_LANGUAGES],
        chosen,
        (id) => navigate(id === ALL ? '/glossary' : `/glossary?lang=${id}`, { replace: true })
      ),
      button('Print', { size: 'sm', onClick: () => window.print() })
    ]),
    withPrintFooter(
      [
        el('header.sheet__head', {}, [
          el('h1', { text: 'Glossary' }),
          el('p.text-sm.text-muted', { text: 'The words exam papers use, in plain English, with the usual Hindi and Tamil textbook words.' }),
          el('div.glossary__search', {}, [search, count])
        ]),
        list
      ],
      { link: appLink('/glossary'), howTo: 'Cover the meanings and say each one, then check.' }
    )
  ]);
  return { element, title: 'Glossary', focusMode: true, bare: true };
}
