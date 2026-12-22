/**
 * Screen readers: every picture in a lesson or a simulation has words. A large
 * graphic is either named itself (role="img" with a label) or hidden from
 * screen readers beside a text description of what it shows.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, seedProgress, test, watchForErrors } from './helpers.js';
import { SIMULATION_META } from '../../src/simulations/meta.js';

const CONTENT = join(process.cwd(), 'src', 'data', 'content');
const lessonPages = readdirSync(CONTENT)
  .filter((f) => f.endsWith('.json'))
  .flatMap((file) => JSON.parse(readFileSync(join(CONTENT, file), 'utf8')).levels || [])
  .filter((level) => (level.lesson?.blocks || []).some((b) => ['figure', 'chart', 'simulation'].includes(b.type)))
  .map((level) => `/topics/${level.topicId}/levels/${level.id}`);
const simulationPages = SIMULATION_META.map((s) => `/explore/${s.id}`);

/** Large graphics on the page that a screen reader would skip in silence, or read with no name. */
function unspokenPictures() {
  const out = [];
  for (const graphic of document.querySelectorAll('main svg, main canvas, main img')) {
    const box = graphic.getBoundingClientRect();
    if (box.width < 70 || box.height < 50) continue;
    const hidden = graphic.closest('[aria-hidden="true"]');
    const name = graphic.getAttribute('aria-label') || graphic.getAttribute('aria-labelledby') || graphic.getAttribute('alt');
    if (!hidden) {
      if (!name?.trim()) out.push(`unnamed ${graphic.tagName} ${graphic.getAttribute('class') || ''}`);
      continue;
    }
    let words = null;
    for (let node = hidden.parentElement, i = 0; node && !words && i < 4; node = node.parentElement, i++) {
      words = node.querySelector('.sr-only, figcaption, [role="img"][aria-label]');
    }
    if (!words?.textContent.trim() && !words?.getAttribute('aria-label')) out.push(`silent ${graphic.tagName} ${graphic.getAttribute('class') || ''}`);
  }
  return out;
}

async function auditPages(page, paths) {
  await page.addInitScript(() =>
    window.localStorage.setItem('quantmaster:v1:settings', JSON.stringify({ unlockAllLevels: true, motion: 'reduced' }))
  );
  const errors = watchForErrors(page);
  const problems = [];
  for (const path of paths) {
    await page.goto(`/#${path}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    for (const problem of await page.evaluate(unspokenPictures)) problems.push(`${path}: ${problem}`);
  }
  expect(problems).toEqual([]);
  expect(errors).toEqual([]);
}

const half = (list, which) => list.filter((_, i) => i % 2 === which);

for (const which of [0, 1]) {
  test(`every simulation describes its picture (part ${which + 1})`, async ({ page }) => {
    test.setTimeout(150_000);
    await auditPages(page, half(simulationPages, which));
  });
  test(`every lesson picture has words (part ${which + 1})`, async ({ page }) => {
    test.setTimeout(150_000);
    await auditPages(page, half(lessonPages, which));
  });
}

test('the weekly practice chart reads day by day', async ({ page, context }) => {
  await seedProgress(context, { stats: { questionsAnswered: 3, correctAnswers: 3 } });
  await context.addInitScript(() => {
    const at = Date.now();
    const attempts = [0, 1, 2].map((i) => ({ questionId: `q${i}`, topicId: 'percentages', correct: true, at }));
    window.localStorage.setItem('quantmaster:v1:attempts', JSON.stringify(attempts));
  });
  await page.goto('/#/progress');
  const chart = page.getByRole('list', { name: 'Questions answered on each of the last 7 days' });
  await expect(chart.getByRole('listitem')).toHaveCount(7);
  const today = await page.evaluate(() => new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }));
  // What a screen reader gets: one sentence a day, without the bare numbers drawn for the eye.
  const spoken = async (item) => (await item.ariaSnapshot()).replace(/^- listitem: "?|"$/g, '');
  expect(await spoken(chart.getByRole('listitem').last())).toBe(`${today}: 3 questions`);
  expect(await spoken(chart.getByRole('listitem').first())).toMatch(/^[^:]+: no questions$/);
});
