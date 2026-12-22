/** Teacher mode: a teacher makes a paper, two students take it from the link, the teacher ranks them. */

import { expect, test, watchForErrors } from './helpers.js';

async function answerAnything(page) {
  const options = page.getByRole('radiogroup', { name: 'Answer options' }).getByRole('radio');
  if (await options.count()) await options.first().click();
  else await page.getByLabel('Numerical answer').fill('7');
}

/** A student opens the link, takes the paper, and returns the score shown and the score code. */
async function studentTakes(browser, baseURL, link, name, answer) {
  const context = await browser.newContext({ baseURL, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = watchForErrors(page);
  await page.goto(link.slice(link.indexOf('#') - 1));
  // A first visit loads every topic and the question generators; on a busy machine that is slow.
  await expect(page.getByRole('heading', { name: 'Before you start' })).toBeVisible({ timeout: 40_000 });
  await page.getByLabel('Your name').fill(name);
  await page.getByRole('button', { name: 'Start the test' }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page).toHaveURL(/#\/mock\/run$/);
  await expect(page.locator('.mock__palette-grid .mock-dot')).toHaveCount(6);
  const total = 6;
  let answered = 0;
  for (let i = 0; i < total; i++) {
    await expect(page.getByText(`Question ${i + 1} of ${total}`)).toBeVisible();
    if (answer(i)) {
      await answerAnything(page);
      answered += 1;
    }
    if (i < total - 1) await page.getByRole('button', { name: 'Next' }).click();
  }
  await page.getByRole('button', { name: 'Submit test' }).click();
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Send this code to your teacher' })).toBeVisible();
  await expect(page.locator('.stat-tile', { hasText: 'Attempted' })).toContainText(`${answered}/${total}`);
  const heading = await page.getByRole('heading', { level: 1 }).textContent();
  const score = heading.match(/: (-?[\d.]+) \/ \d+$/)[1];
  const code = (await page.locator('.batch-code__value').textContent()).trim();

  // Opening the link again gives the same code, and a second go is practice only.
  await page.goto(link.slice(link.indexOf('#') - 1));
  await expect(page.getByRole('heading', { name: 'You have taken this paper' })).toBeVisible();
  await expect(page.locator('.batch-code__value')).toHaveText(code);
  expect(errors).toEqual([]);
  await context.close();
  return { score, code };
}

test('a teacher shares one paper, students send codes, and the batch is ranked', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000);
  const errors = watchForErrors(page);
  await page.goto('/#/mock');
  await page.getByRole('link', { name: 'For teachers' }).click();
  await expect(page.getByRole('heading', { name: 'One paper for your batch', level: 1 })).toBeVisible();

  // A test on chosen topics.
  await page.getByLabel('Find a topic').fill('trains');
  await page.locator('.teach-topic', { hasText: 'Trains' }).getByRole('checkbox').check();
  await page.getByLabel('Number of questions').fill('6');
  await page.getByLabel('Minutes').fill('10');
  await page.getByLabel('Title').fill('Batch A, Monday');
  await page.getByRole('button', { name: 'Make the paper' }).click();
  // The first paper loads every topic and the question generators, which takes a while on a slow machine.
  await expect(page).toHaveURL(/#\/teach\/P-[0-9A-Z]{7}$/, { timeout: 40_000 });
  await expect(page.getByRole('heading', { name: 'Batch A, Monday', level: 1 })).toBeVisible();
  await expect(page.getByText('6 questions in 10 minutes')).toBeVisible();
  const link = await page.getByRole('textbox', { name: 'Student link' }).inputValue();
  expect(link).toMatch(/#\/batch\/[\w-]+$/);

  const asha = await studentTakes(browser, baseURL, link, 'Asha', () => true);
  const bala = await studentTakes(browser, baseURL, link, 'Bala', (i) => i < 2);

  // The teacher pastes a chat with both codes in it.
  await page.getByLabel('Score codes').fill(`Asha: ${asha.code}\nBala: sir my code ${bala.code} thanks`);
  await page.getByRole('button', { name: 'Add the results' }).click();
  await expect(page.getByText('2 results added.')).toBeVisible();
  const rows = page.locator('.teach-rank tbody tr');
  await expect(rows).toHaveCount(2);
  // The teacher's marking agrees with what each student saw.
  for (const [name, { score }, right, wrong, left] of [['Asha', asha, null, null, 0], ['Bala', bala, null, null, 4]]) {
    const cells = rows.filter({ hasText: name }).locator('td');
    await expect(cells.nth(2)).toHaveText(score);
    await expect(cells.nth(5)).toHaveText(String(left));
  }
  await expect(page.getByRole('heading', { name: 'Questions to go over' })).toBeVisible();

  // Pasting again adds nothing; a damaged code is reported.
  await page.getByLabel('Score codes').fill(`${asha.code}\n${bala.code.slice(0, -2)}`);
  await page.getByRole('button', { name: 'Add the results' }).click();
  await expect(page.getByRole('status').filter({ hasText: '1 code already added.' })).toContainText('damaged in copying');
  await expect(rows).toHaveCount(2);

  // The paper prints with an answer key.
  await page.getByRole('link', { name: 'Print the paper' }).click();
  await expect(page.getByRole('heading', { name: 'Batch A, Monday' })).toBeVisible();
  await expect(page.locator('ol.pqs > li')).toHaveCount(6);
  await expect(page.getByRole('heading', { name: /^Answer key · P-/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('a broken batch link says so', async ({ page }) => {
  await page.goto('/#/batch/not-a-paper');
  await expect(page.getByText('This link does not open a paper')).toBeVisible();
});
