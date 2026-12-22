/** The Hindi and Tamil interface: the word table is whole, its placeholders match, and content never changes language. */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { WORDS } from '../src/i18n/words.js';
import { gapsIn, untranslatedWording } from './helpers/uiWords.js';
import { CONTENT_WORDS, language, loadLanguage, t, tableFor, tn, translateUi, useTable } from '../src/i18n/index.js';
import { GLOSSARY } from '../src/data/glossary.js';
import { QUESTION_SETS, generateFromTemplate, generateSet, getTemplates } from '../src/generators/index.js';

const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

/** Every .js file under a folder. */
function sources(dir, skip = []) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (skip.some((s) => path.replace(/\\/g, '/').endsWith(s))) return [];
    return statSync(path).isDirectory() ? sources(path, skip) : path.endsWith('.js') ? [path] : [];
  });
}

/** Every string a learner can read in the content: questions, options, solutions, lessons, topics, the glossary. */
function contentStrings() {
  const out = new Set();
  const walk = (value) => {
    if (typeof value === 'string') out.add(value);
    else if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === 'object') Object.values(value).forEach(walk);
  };
  const data = join('src', 'data');
  for (const dir of ['content', 'questions', 'levels', 'concepts', 'formulas']) {
    let files = [];
    try {
      files = readdirSync(join(data, dir)).filter((f) => f.endsWith('.json'));
    } catch {
      continue;
    }
    for (const file of files) walk(JSON.parse(readFileSync(join(data, dir, file), 'utf8')));
  }
  walk(JSON.parse(readFileSync(join(data, 'topics.json'), 'utf8')));
  walk(GLOSSARY);
  return out;
}

afterEach(() => useTable('en', null));

describe('the word table', () => {
  it('has English, Hindi and Tamil for every wording, each English wording once', () => {
    const seen = new Set();
    for (const row of WORDS) {
      expect(row, JSON.stringify(row)).toHaveLength(3);
      for (const cell of row) expect(typeof cell === 'string' && cell.length > 0, JSON.stringify(row)).toBe(true);
      expect(seen.has(row[0]), `"${row[0]}" appears twice`).toBe(false);
      seen.add(row[0]);
    }
    expect(WORDS.length).toBeGreaterThan(400);
  });

  it('keeps every {placeholder} in the Hindi and Tamil', () => {
    for (const [english, hindi, tamil] of WORDS) {
      expect(placeholders(hindi), `Hindi for "${english}"`).toEqual(placeholders(english));
      expect(placeholders(tamil), `Tamil for "${english}"`).toEqual(placeholders(english));
    }
  });

  it('really is Hindi and Tamil: Devanagari and Tamil script in every row that has words', () => {
    for (const [english, hindi, tamil] of WORDS) {
      if (/^[^a-z]*$/i.test(english.replace(/\{\w+\}/g, '')) || english === 'XP') continue;
      expect(/[\u0900-\u097F]/.test(hindi), `Hindi for "${english}"`).toBe(true);
      expect(/[\u0B80-\u0BFF]/.test(tamil), `Tamil for "${english}"`).toBe(true);
    }
  });

  it('holds only wording the app still uses', () => {
    const code = [...sources('src', ['src/i18n/words.js', 'src/data']), 'src/data/achievements.json'].map((file) => readFileSync(file, 'utf8')).join('\n');
    const unused = WORDS.map(([english]) => english).filter((english) => {
      const written = english.replace(/\n/g, '\\n');
      const quoted = [`'${written.replace(/'/g, "\\'")}'`, `"${written}"`, `\`${written}\``];
      return !quoted.some((q) => code.includes(q));
    });
    expect(unused).toEqual([]);
  });

  it('keeps the space at the start or end of a wording that is joined to something else', () => {
    const edges = (text) => [/^\s/.test(text), /\s$/.test(text)].join();
    expect(WORDS.filter(([english, ...others]) => others.some((other) => edges(other) !== edges(english)))).toEqual([]);
  });

  it('has every wording of the interface: nothing on screen is left in English by oversight', () => {
    expect(untranslatedWording(WORDS)).toEqual([]);
  });

  it('has the name and description of every achievement', () => {
    const rows = new Set(WORDS.map(([english]) => english));
    const { achievements } = JSON.parse(readFileSync(join('src', 'data', 'achievements.json'), 'utf8'));
    expect(achievements.length).toBeGreaterThan(10);
    expect(achievements.flatMap((a) => [a.name, a.description]).filter((text) => !rows.has(text))).toEqual([]);
  });

  it('would notice wording that was left out', () => {
    const rows = new Set(['Start']);
    expect(gapsIn("el('p', { text: 'Not in the table' })", rows)).toEqual(['1: Not in the table']);
    expect(gapsIn("el('p', { text: `${n} questions left` })", rows)).toEqual(['1: `${n} questions left`']);
    expect(gapsIn("button(done ? 'Start' : 'Start again', {})", rows)).toEqual(['1: Start again']);
    expect(gapsIn("note.textContent = 'Start';", rows)).toEqual(['1: Start (needs t())']);
    expect(gapsIn("el('p', { text: t('{n} left', { n }) }); el('div.card', { class: 'is-open' }, ['Start'])", rows)).toEqual([]);
  });

  it('lists in CONTENT_WORDS any wording that is also content, so a question never changes language', () => {
    const content = contentStrings();
    const shared = WORDS.map(([english]) => english).filter((english) => content.has(english));
    expect(shared.filter((english) => !CONTENT_WORDS.has(english))).toEqual([]);
  });

  it('never matches a whole piece of generated question text, so a generated question never changes language', () => {
    const translated = new Set(WORDS.map(([english]) => english).filter((english) => !CONTENT_WORDS.has(english)));
    const found = new Set();
    const walk = (value) => {
      if (typeof value === 'string') {
        if (translated.has(value)) found.add(value);
      } else if (Array.isArray(value)) value.forEach(walk);
      else if (value && typeof value === 'object') Object.values(value).forEach(walk);
    };
    for (const template of getTemplates()) for (const seed of [11, 4099, 70001]) walk(generateFromTemplate(template.id, seed));
    for (const set of QUESTION_SETS) walk(generateSet(set.id, { seed: 977 }));
    expect([...found]).toEqual([]);
  }, 120_000);
});

describe('translating', () => {
  it('stays English until a language loads, and falls back to English for an unknown one', async () => {
    expect(language()).toBe('en');
    expect(t('Start practising')).toBe('Start practising');
    expect(await loadLanguage('fr')).toBe('en');
    expect(t('Start practising')).toBe('Start practising');
  });

  it('switches to Hindi or Tamil, filling the places', async () => {
    expect(await loadLanguage('hi')).toBe('hi');
    expect(t('Start practising')).toBe('अभ्यास शुरू करें');
    expect(t('{n} of {total} correct', { n: 3, total: 5 })).toBe('5 में से 3 सही');
    await loadLanguage('ta');
    expect(tn(1, '{n} new question', '{n} new questions')).toBe('1 புதிய கேள்வி');
    expect(tn(4, '{n} new question', '{n} new questions')).toBe('4 புதிய கேள்விகள்');
  });

  it('leaves wording it does not know as it is', () => {
    useTable('hi', tableFor(WORDS, 'hi'));
    expect(t('A question about trains')).toBe('A question about trains');
    expect(translateUi('Kavya R')).toBe('Kavya R');
  });

  it('translates content words only when the interface asks for them', () => {
    useTable('hi', tableFor(WORDS, 'hi'));
    expect(translateUi('Section')).toBe('Section');
    expect(t('Section')).toBe('सेक्शन');
    expect(translateUi('Submit test')).toBe('टेस्ट जमा करें');
  });
});
