/**
 * Finds interface wording that has no Hindi or Tamil, by reading the source.
 *
 * It looks at the places where wording reaches the screen: properties such as
 * `text` and `title`, the first arguments of the building blocks (button,
 * sectionHead, statTile…), what is assigned to `textContent`, and strings that
 * are children in a list. A plain string must be a row of words.js; a template
 * with English in it must go through t() or tn(), so it is always a gap here.
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseAst } from 'vite';

/** Folders whose text a learner or teacher reads as interface. */
const FOLDERS = ['views', 'components', 'app', 'mock', 'teach', 'print', 'plan', 'services'];

/**
 * Files that stay in English on purpose: legal pages, the landing tour, exam
 * papers' names and descriptions, and the drawings inside simulations and
 * figures, which are part of the lessons.
 */
const ENGLISH_FILES = [
  /views\/(About|Disclaimer|Privacy|Landing)View\.js$/,
  /app\/community\.js$/,
  /mock\/patterns\.js$/,
  /components\/(reasoningPlots|sim|stats|matrix|binomial|optimisation|triangle)\w*Plots?\w*\.js$/,
  /components\/(reasoningPlots\w*|reasoningFigures|Chart|solid|venn|\w*[fF]igures?)\.js$/
];

/** Properties whose value is shown or read out. */
const PROPS = new Set([
  'text', 'title', 'body', 'message', 'hint', 'description', 'placeholder', 'aria-label', 'label', 'subtitle', 'howTo',
  'confirmLabel', 'cancelLabel', 'copiedTitle', 'reason', 'detail', 'blurb', 'pace'
]);

/** Building blocks, and how many of their first arguments are wording. */
const BLOCKS = { button: 1, linkButton: 1, sectionHead: 1, badge: 1, disclosure: 1, chip: 1, statTile: 2, aboutRow: 2, hubCard: 2, section: 1, cardFormula: 0 };

/** Names, units and text for people outside the app (messages to friends, the English forum). */
const ENGLISH_ON_PURPOSE = new Set(['QuantMaster', 'QuantMaster puzzle', 'RESET', 'Add', 'Add to Home Screen', 'XP', 'Q', 'Space', 'Enter', 'Notification']);
const LEAVES_THE_APP = /services\/shareService\.js$|components\/CommunityNudge\.js$/;

const hasWord = (text) => /[A-Za-z]{2}/.test(text.replace(/QuantMaster|\bXP\b|https?:\S+/g, ''));

function sourceFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name).replace(/\\/g, '/');
    return statSync(path).isDirectory() ? sourceFiles(path) : path.endsWith('.js') ? [path] : [];
  });
}

/** Every gap in one file's source, as `line: wording`. */
export function gapsIn(source, rows) {
  const gaps = [];
  const report = (node, text) => gaps.push(`${source.slice(0, node.start).split('\n').length}: ${text}`);

  /** A value that will be shown: follow choices and joins down to the strings themselves. */
  const shown = (node) => {
    if (!node) return;
    if (node.type === 'Literal' && typeof node.value === 'string') {
      if (hasWord(node.value) && !rows.has(node.value) && !ENGLISH_ON_PURPOSE.has(node.value)) report(node, node.value);
    } else if (node.type === 'TemplateLiteral') {
      if (node.quasis.some((q) => hasWord(q.value.cooked))) report(node, source.slice(node.start, node.end));
      node.expressions.forEach((e) => (e.type === 'ConditionalExpression' || e.type === 'TemplateLiteral') && shown(e));
    } else if (node.type === 'ConditionalExpression') {
      shown(node.consequent);
      shown(node.alternate);
    } else if (node.type === 'LogicalExpression' || node.type === 'BinaryExpression') {
      if (node.operator === '||' || node.operator === '??' || node.operator === '&&' || node.operator === '+') {
        if (node.operator !== '&&') shown(node.left);
        shown(node.right);
      }
    } else if (node.type === 'ArrayExpression') node.elements.forEach(shown);
  };

  /** A string that joins others: even a known wording is not translated later. */
  const pushed = (node) => {
    if (node.type === 'Literal' && hasWord(String(node.value))) report(node, `${node.value} (needs t())`);
    else if (node.type === 'ConditionalExpression') [node.consequent, node.alternate].forEach(pushed);
    else shown(node);
  };

  const visit = (node) => {
    if (!node || typeof node.type !== 'string') return;
    if (node.type === 'Property' && PROPS.has(node.key.name ?? node.key.value)) shown(node.value);
    if (node.type === 'CallExpression') {
      const name = node.callee.name;
      if (name === 'el') shown(node.arguments[2]);
      else if (BLOCKS[name]) node.arguments.slice(0, BLOCKS[name]).forEach(shown);
      // Sentences gathered in a list and joined later are not whole wordings any more, so each needs t().
      if (node.callee.property?.name === 'push' && /^(notes|parts|lines|tips|messages)$/.test(node.callee.object?.name || '')) {
        for (const argument of node.arguments) pushed(argument);
      }
    }
    if (node.type === 'AssignmentExpression' && node.left.property?.name === 'textContent') {
      // Text set by hand is not translated by el(), so even a known wording needs t().
      if (node.right.type === 'Literal' && hasWord(String(node.right.value))) report(node, `${node.right.value} (needs t())`);
      else shown(node.right);
    }
    for (const key of Object.keys(node)) {
      const child = node[key];
      if (Array.isArray(child)) child.forEach(visit);
      else if (child && typeof child === 'object') visit(child);
    }
  };
  visit(parseAst(source));
  return [...new Set(gaps)];
}

/** Every gap in the interface, as `file:line: wording`. */
export function untranslatedWording(words) {
  const rows = new Set(words.map(([english]) => english));
  return ['src/main.js', ...FOLDERS.flatMap((folder) => sourceFiles(`src/${folder}`))]
    .filter((file) => !ENGLISH_FILES.some((pattern) => pattern.test(file)) && !LEAVES_THE_APP.test(file))
    .flatMap((file) => gapsIn(readFileSync(file, 'utf8'), rows).map((gap) => `${file}:${gap}`));
}
