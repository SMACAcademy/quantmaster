#!/usr/bin/env node
/**
 * Check or correct the Hindi and Tamil interface in a spreadsheet.
 *
 *   npm run words:export [-- --out <file.xlsx>]
 *       Write every interface wording as content-sheets/interface-words.xlsx:
 *       English, Hindi and Tamil side by side.
 *
 *   npm run words:import -- <file.xlsx> [--write]
 *       Show what the corrected sheet would change. With --write, save the
 *       changes into src/i18n/words.js.
 *
 * Only the Hindi and Tamil cells are read back. The English cell is how the
 * app finds a wording, so a row whose English was edited is reported, not saved.
 * Every {placeholder} in the English must stay in the Hindi and Tamil.
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ExcelJS from 'exceljs';
import { WORDS } from '../src/i18n/words.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const WORDS_FILE = join(ROOT, 'src', 'i18n', 'words.js');
const DEFAULT_OUT = join(ROOT, 'content-sheets', 'interface-words.xlsx');
const SHEET = 'Words';
const HEADER = ['English (do not edit)', 'Hindi', 'Tamil'];

const shown = (path) => relative(process.cwd(), path) || '.';
const placeholders = (text) => [...String(text).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

function fail(message) {
  console.error(message);
  process.exit(1);
}

async function exportSheet(out) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(SHEET, { views: [{ state: 'frozen', ySplit: 1 }] });
  sheet.addRows([HEADER, ...WORDS]);
  sheet.columns.forEach((column) => {
    column.width = 50;
    column.alignment = { vertical: 'top', wrapText: true };
    column.numFmt = '@';
  });
  sheet.getRow(1).font = { bold: true };
  const guide = workbook.addWorksheet('Guide');
  guide.getColumn(1).width = 100;
  guide.addRows([
    ['How to correct the interface wording'],
    ['Change the Hindi or Tamil cell. Leave the English cell as it is: the app finds each wording by its English.'],
    ['Keep every {name} in curly brackets exactly as it is in the English. The app puts a number or a name there.'],
    ['Keep a space at the start or end of a cell if the English has one: the wording joins onto a link or other text.'],
    ['Questions, lessons and exam names stay in English, as most exam papers print them, so they are not in this sheet.'],
    ['Then: npm run words:import -- <this file> to see the changes, and add --write to save them.']
  ]);
  guide.getRow(1).font = { bold: true };
  mkdirSync(dirname(out), { recursive: true });
  await workbook.xlsx.writeFile(out);
  console.log(`Wrote ${WORDS.length} wordings to ${shown(out)}`);
}

async function readSheet(path) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(path);
  const sheet = workbook.getWorksheet(SHEET);
  if (!sheet) fail(`${shown(path)} has no "${SHEET}" sheet.`);
  const rows = [];
  sheet.eachRow((row, number) => {
    if (number === 1) return;
    const cell = (i) => {
      const value = row.getCell(i).value;
      if (value === null || value === undefined) return '';
      if (typeof value === 'object' && value.richText) return value.richText.map((part) => part.text).join('');
      return String(value);
    };
    rows.push({ number, english: cell(1), hindi: cell(2), tamil: cell(3) });
  });
  return rows;
}

const quote = (text) => (text.includes("'") && !text.includes('"') ? JSON.stringify(text) : `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`);

async function importSheet(path, write) {
  const known = new Map(WORDS.map((row) => [row[0], row]));
  const changes = new Map();
  const problems = [];
  for (const { number, english, hindi, tamil } of await readSheet(path)) {
    if (!english && !hindi && !tamil) continue;
    const row = known.get(english);
    if (!row) {
      problems.push(`Row ${number}: the English "${english}" is not a wording the app uses (was the English cell edited?).`);
      continue;
    }
    for (const [name, text] of [['Hindi', hindi], ['Tamil', tamil]]) {
      if (!text.trim()) problems.push(`Row ${number}: the ${name} for "${english}" is empty.`);
      else if (placeholders(text) !== placeholders(english)) problems.push(`Row ${number}: the ${name} for "${english}" must keep ${placeholders(english) ? `{${placeholders(english).split(',').join('}, {')}}` : 'no {placeholders}'}.`);
    }
    if (hindi !== row[1] || tamil !== row[2]) changes.set(english, [english, hindi, tamil]);
  }
  if (problems.length) fail(`Nothing saved. Please fix:\n  ${problems.join('\n  ')}`);
  if (!changes.size) return console.log('No changes: the sheet matches src/i18n/words.js.');
  for (const [english, hindi, tamil] of changes.values()) {
    const [, oldHindi, oldTamil] = known.get(english);
    console.log(`"${english}"`);
    if (hindi !== oldHindi) console.log(`  Hindi: ${oldHindi}  →  ${hindi}`);
    if (tamil !== oldTamil) console.log(`  Tamil: ${oldTamil}  →  ${tamil}`);
  }
  if (!write) return console.log(`\n${changes.size} wording(s) would change. Run again with --write to save.`);

  // Rewrite only the changed rows, so comments and grouping in words.js stay as they are.
  const lines = readFileSync(WORDS_FILE, 'utf8').split('\n');
  let saved = 0;
  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(/^(\s*)(\[.*\])(,?)(\r?)$/);
    if (!match) continue;
    const row = Function(`"use strict"; return ${match[2]};`)();
    const change = changes.get(row[0]);
    if (!change) continue;
    lines[i] = `${match[1]}[${change.map(quote).join(', ')}]${match[3]}${match[4]}`;
    saved++;
  }
  writeFileSync(WORDS_FILE, lines.join('\n'));
  console.log(`\nSaved ${saved} wording(s) to ${shown(WORDS_FILE)}. Run npm test to check them.`);
}

const [command, ...rest] = process.argv.slice(2);
const outIndex = rest.indexOf('--out');
if (command === 'export') await exportSheet(outIndex >= 0 ? resolve(rest[outIndex + 1]) : DEFAULT_OUT);
else if (command === 'import') {
  const file = rest.find((arg) => !arg.startsWith('--'));
  if (!file) fail('Usage: npm run words:import -- <file.xlsx> [--write]');
  await importSheet(resolve(file), rest.includes('--write'));
} else fail('Usage: node scripts/words-sheet.js export [--out <file.xlsx>] | import <file.xlsx> [--write]');
