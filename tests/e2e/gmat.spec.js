/** The GMAT Data Insights paper: every new format answered on screen, a table sorted, sources read on tabs. */

import { expect, test, watchForErrors } from './helpers.js';

const sidewaysBy = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** Answer whatever is on screen; returns the kind of question it was. */
async function answerAnything(page) {
  const card = page.locator('.question-card');
  if (await card.locator('.part-grid').count()) {
    const radios = card.locator('.part-grid input');
    const names = [...new Set(await radios.evaluateAll((all) => all.map((r) => r.name)))];
    for (const name of names) await card.locator(`input[name="${name}"]`).first().check();
    return (await card.locator('.part-grid--columns').count()) ? 'two-part' : 'statements';
  }
  if (await card.locator('.blanks').count()) {
    const menus = card.locator('.blanks select');
    for (let i = 0; i < (await menus.count()); i++) await menus.nth(i).selectOption({ index: 1 });
    return 'blanks';
  }
  await card.getByRole('radio').first().click();
  return 'choice';
}

test('a whole GMAT paper is answered, marked and reviewed @phone', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = watchForErrors(page);
  await page.goto('/#/mock');
  await page.locator('.mock-card', { hasText: 'GMAT Data Insights' }).getByRole('button', { name: 'Start' }).click();
  await page.getByRole('button', { name: 'Start the test' }).click();
  await expect(page.locator('.mock__palette-grid .mock-dot')).toHaveCount(20);

  const kinds = {};
  let sorted = false;
  let tabs = false;
  for (let n = 1; n <= 20; n++) {
    await expect(page.getByText(`Question ${n} of 20`)).toBeVisible();
    const card = page.locator('.question-card');

    const sort = card.getByLabel('Sort the table by');
    if (!sorted && (await sort.count())) {
      await sort.selectOption({ index: 2 });
      const values = () => card.locator('.sortable-table tbody tr td:nth-child(2)').allTextContents();
      const inOrder = (await values()).map((v) => Number(v.replace(/,/g, '')));
      expect(inOrder).toEqual([...inOrder].sort((a, b) => a - b));
      // Half an answer is not an answer, and answering does not undo the sorting.
      await card.locator('.part-grid input').first().check();
      await expect(page.getByRole('button', { name: `Question ${n}: Not answered` })).toBeVisible();
      expect((await values()).map((v) => Number(v.replace(/,/g, '')))).toEqual(inOrder);
      sorted = true;
    }

    const second = card.getByRole('tab').nth(1);
    if (!tabs && (await second.count())) {
      await second.click();
      await expect(card.getByRole('tabpanel')).toHaveCount(1);
      await second.press('ArrowRight');
      await expect(card.getByRole('tab').nth(2)).toBeFocused();
      await expect(card.getByRole('tab').nth(2)).toHaveAttribute('aria-selected', 'true');
      tabs = true;
    }

    const kind = await answerAnything(page);
    kinds[kind] = (kinds[kind] || 0) + 1;
    await expect(page.getByRole('button', { name: `Question ${n}: Answered` })).toBeVisible();
    expect(await sidewaysBy(page), `question ${n} (${kind})`).toBeLessThanOrEqual(0);
    if (n < 20) await page.getByRole('button', { name: 'Next' }).click();
  }
  expect(kinds).toEqual({ choice: 8, 'two-part': 4, statements: 4, blanks: 4 });
  expect([sorted, tabs]).toEqual([true, true]);

  await page.getByRole('button', { name: 'Submit test' }).click();
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/^GMAT Data Insights: \d+ \/ 20$/);
  await expect(page.locator('.stat-tile', { hasText: 'Attempted' })).toContainText('20/20');
  await expect(page.getByRole('heading', { name: 'By section' })).toBeVisible();

  // A first paper earns achievements, each in a pop-up over the page.
  const popup = page.getByRole('dialog');
  await expect(popup).toBeVisible();
  await expect(async () => {
    if (await popup.count()) await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    expect(await popup.count()).toBe(0);
  }).toPass({ timeout: 15_000 });

  // The review shows what each question was about, and each part beside the learner's own answer.
  for (const n of [7, 11, 14, 18]) {
    const row = page.locator('.disclosure', { has: page.getByRole('button', { name: new RegExp(`^Q${n}\\.`) }) });
    await row.getByRole('button', { name: new RegExp(`^Q${n}\\.`) }).click();
    await expect(row.getByRole('columnheader', { name: 'Your answer' })).toBeVisible();
    await expect(row.getByRole('columnheader', { name: 'Correct answer' })).toBeVisible();
    // Both answers are in view beside the statements, without swiping the table sideways.
    const hidden = await row.locator('.part-answers .data-table-wrap').evaluate((box) => box.scrollWidth - box.clientWidth);
    expect(hidden, `answers of question ${n}`).toBeLessThanOrEqual(1);
    if (n === 11) await expect(row.locator('.sortable-table')).toBeVisible();
    if (n === 18) await expect(row.getByRole('tab')).toHaveCount(3);
  }
  await expect(page.locator('main')).not.toContainText('[object');
  expect(await sidewaysBy(page), 'review').toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});
