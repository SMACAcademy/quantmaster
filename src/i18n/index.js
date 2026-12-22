/**
 * The interface in English, Hindi or Tamil. Questions, lessons and the legal
 * pages stay in English; buttons, headings, navigation and messages follow the
 * learner's language.
 *
 * Text is keyed by its English wording, so code reads as it always did:
 * `t('Start practising')`, `t('{n} questions left', { n })`. A wording with no
 * translation yet shows in English, never as a broken key. Every wording is a
 * row of words.js ([English, Hindi, Tamil]), loaded only when Hindi or Tamil
 * is chosen, so a teacher can correct it without reading any code.
 *
 * Call t() where text is drawn, not at the top of a module: a module's own
 * constants are built before the language has loaded.
 */

export const LANGUAGES = [
  { id: 'en', name: 'English', english: 'English' },
  { id: 'hi', name: 'हिन्दी', english: 'Hindi' },
  { id: 'ta', name: 'தமிழ்', english: 'Tamil' }
];

/** Column of each language in words.js. */
const COLUMN = { hi: 1, ta: 2 };

let current = 'en';
let table = null;

/** For dates written out in words: the browser's own choice in English, else Hindi or Tamil as spoken in India. */
export function dateLocale() {
  return current === 'en' ? undefined : `${current}-IN`;
}

/** The language in use: 'en', 'hi' or 'ta'. */
export function language() {
  return current;
}

/** Loads a language's table and switches to it; an unknown id, or a failed load, keeps English. */
export async function loadLanguage(id) {
  if (!COLUMN[id]) {
    useTable('en', null);
    return 'en';
  }
  try {
    const { WORDS } = await import('./words.js');
    useTable(id, tableFor(WORDS, id));
    return id;
  } catch (error) {
    console.warn(`[i18n] could not load ${id}; staying in English`, error);
    useTable('en', null);
    return 'en';
  }
}

/** One language's column of words.js, as English → translation. */
export function tableFor(words, id) {
  return Object.fromEntries(words.map((row) => [row[0], row[COLUMN[id]]]).filter(([, text]) => text));
}

/** For tests, and for loading a table that is already in hand. */
export function useTable(id, words) {
  current = words ? id : 'en';
  table = words || null;
  if (typeof document !== 'undefined') document.documentElement.lang = current;
}

const fill = (text, vars) => (vars ? text.replace(/\{(\w+)\}/g, (whole, key) => (key in vars ? String(vars[key]) : whole)) : text);

/**
 * Wording that is also content: a heading in a question's table ("Section",
 * "Right", "About"), a lesson's "Why it works", difficulty names. el() leaves
 * these alone, so a question never changes language; the interface translates
 * them where it means them, with t(). tests/i18n.test.js keeps this list complete.
 */
export const CONTENT_WORDS = new Set([
  'About', 'All', 'Both', 'Left', 'Median', 'Minutes', 'Name', 'New', 'Paper', 'Right', 'Section', 'Students', 'Tables', 'Target score', 'Time',
  'Formula Recognition', 'Method Recognition', 'Mixed Practice', 'Why it works',
  'easy', 'medium', 'complex', 'hard', 'shortcut', 'yesterday'
]);

/** Wording drawn by el(): translated when the table has it, else exactly as given. */
export function translateUi(text) {
  if (CONTENT_WORDS.has(text)) return text;
  return (table && table[text]) || text;
}

/** The wording in the learner's language, with `{name}` places filled from `vars`. */
export function t(english, vars) {
  return fill((table && table[english]) || english, vars);
}

/**
 * Singular or plural: `tn(n, '{n} question', '{n} questions')`. Both forms are
 * keys of their own, so each language words them as it needs; `n` is always
 * available to fill.
 */
export function tn(n, one, many, vars) {
  return t(n === 1 ? one : many, { n, ...vars });
}
