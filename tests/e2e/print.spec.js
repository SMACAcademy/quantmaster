/** Printables: sheets fit their pages, every page carries the footer, and a printed worksheet reopens in the app. */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, watchForErrors } from './helpers.js';

const topicIds = JSON.parse(readFileSync(join(process.cwd(), 'src', 'data', 'topics.json'), 'utf8')).topics.map((t) => t.id);
const patternIds = ['bank-prelims', 'ssc-cgl', 'cat-qa', 'campus', 'bank-prelims-reasoning', 'ssc-cgl-reasoning', 'campus-reasoning'];

/** Pages in a PDF made by Chromium: one /Type /Page object each. */
const pageCount = (pdf) => (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;

/** Opens a sheet by changing the hash (no reload), then waits for it. */
async function openSheet(page, path, { oneSide = false } = {}) {
  await page.evaluate((p) => {
    window.location.hash = p;
  }, path);
  await expect(page).toHaveURL(new RegExp(`#${path.replace(/[?]/g, '\\?')}$`));
  await expect(page.locator('.paper')).toBeVisible();
  if (oneSide) await expect(page.locator('.paper--one')).toHaveAttribute('data-fit', /fits|overflows/);
}

const pdf = (page) => page.pdf({ preferCSSPageSize: true });

test('the hub opens a topic summary with the footer, QR code and licence on it', async ({ page }) => {
  const errors = watchForErrors(page);
  await page.goto('/#/print');
  await expect(page.getByRole('heading', { name: 'Printables', level: 1 })).toBeVisible();
  await page.getByRole('combobox', { name: 'Topic' }).selectOption('percentages');
  await page.getByRole('button', { name: 'One-page summary' }).click();
  await expect(page).toHaveURL(/#\/print\/summary\/percentages$/);
  const sheet = page.locator('.paper--one');
  await expect(sheet).toHaveAttribute('data-fit', 'fits');
  await expect(sheet.getByRole('heading', { name: 'Percentages', level: 1 })).toBeVisible();
  for (const part of ['The big idea', 'Key formulas', 'Traps', 'Solved examples', 'Test yourself']) {
    await expect(sheet.getByRole('heading', { name: part })).toBeVisible();
  }
  const footer = sheet.locator('.print-footer');
  await expect(footer).toContainText('github.com/SMACAcademy/quantmaster');
  await expect(footer).toContainText('CC BY-SA 4.0');
  await expect(footer).toContainText('How to use:');
  await expect(footer).toContainText(/Edition \d{4}-\d\d-\d\d \(\w+\)/);
  await expect(footer.getByRole('img', { name: /QR code: .*#\/topics\/percentages$/ })).toBeVisible();

  // The toolbar is for the screen only.
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.printable__bar')).toBeHidden();
  await expect(footer).toBeVisible();
  expect(errors).toEqual([]);
});

test('every topic summary and every exam-day kit fits on one side of A4', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('/#/print');
  const overflowing = [];
  for (const id of topicIds) {
    await openSheet(page, `/print/summary/${id}`, { oneSide: true });
    if ((await page.locator('.paper--one').getAttribute('data-fit')) !== 'fits') overflowing.push(id);
  }
  for (const id of patternIds) {
    await openSheet(page, `/print/exam/${id}`, { oneSide: true });
    if ((await page.locator('.paper--one').getAttribute('data-fit')) !== 'fits') overflowing.push(id);
  }
  expect(overflowing).toEqual([]);

  // The screen measure is what prints: check real PDFs for some of the fullest sheets.
  for (const path of ['/print/summary/time-and-work', '/print/summary/di-bar-graphs', '/print/summary/puzzles', '/print/exam/bank-prelims-reasoning']) {
    await openSheet(page, path, { oneSide: true });
    expect(pageCount(await pdf(page)), path).toBe(1);
  }
});

test('the night-before master sheet fits on four sides, and long sheets repeat the footer', async ({ page }) => {
  await page.goto('/#/print');
  await openSheet(page, '/print/master');
  expect(pageCount(await pdf(page))).toBeLessThanOrEqual(4);
  // The footer lives in a table footer, which the browser repeats on every printed page.
  await expect(page.locator('table.paper--flow > tfoot .print-footer')).toHaveCount(1);
  await openSheet(page, '/print/formulas');
  await expect(page.locator('.pi__entry').first()).toBeVisible();
});

test('a printed worksheet reopens in the app from the code on the sheet', async ({ page }) => {
  const errors = watchForErrors(page);
  await page.goto('/#/print/worksheet/time-and-work?seed=4821');
  const code = (await page.locator('.pw-code__value').textContent()).trim();
  expect(code).toMatch(/^[0-9A-Z]{3}-4821-[0-9A-Z]{2}$/);
  const firstStem = (await page.locator('.pqs--sheet > li .pq__stem').first().textContent()).trim();
  await expect(page.locator('.pqs--sheet > li')).toHaveCount(12);
  await expect(page.getByRole('heading', { name: `Answer key · ${code}` })).toBeAttached();
  await expect(page.locator('.print-footer').getByRole('img', { name: new RegExp(`#/worksheet/${code}$`) })).toBeAttached();

  // Leaving out the key keeps the same questions.
  await page.getByRole('button', { name: 'Leave out the key' }).click();
  await expect(page).toHaveURL(/seed=4821&key=0$/);
  await expect(page.locator('.pw-key')).toHaveCount(0);
  await expect(page.locator('.pq__stem').first()).toHaveText(firstStem);

  // Typed in lower case with spaces, as someone copying it from paper might.
  await page.goto('/#/print');
  await page.getByRole('textbox', { name: 'Worksheet code' }).fill(code.toLowerCase().replace(/-/g, ' '));
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(page).toHaveURL(/#\/quiz$/);
  await expect(page.getByText(`Worksheet ${code}`).first()).toBeVisible();
  await expect(page.getByText('1/12')).toBeVisible();
  await expect(page.getByRole('heading', { level: 2 }).filter({ hasText: firstStem })).toBeVisible();
  expect(errors).toEqual([]);
});

test('the existing formula sheet and tables print with the same footer', async ({ page }) => {
  await page.goto('/#/sheet?kind=formula');
  await expect(page.locator('.print-wrap__foot')).toBeHidden();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.print-wrap__foot .print-footer')).toBeVisible();
  await expect(page.locator('.print-wrap__foot')).toContainText('github.com/SMACAcademy/quantmaster');
  await page.goto('/#/tables');
  await expect(page.locator('.print-wrap__foot .print-footer')).toBeVisible();
});
