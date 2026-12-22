/** The interface in Hindi or Tamil: chosen in the footer or Settings, remembered, and questions stay in English. */

import { expect, test, watchForErrors } from './helpers.js';

test('choosing Tamil in the footer turns the interface Tamil, keeps the question English, and is remembered', async ({ page }) => {
  const errors = watchForErrors(page);
  // Every level open, so the test can go straight to a question.
  await page.addInitScript(() => {
    if (!localStorage.getItem('quantmaster:v1:settings')) localStorage.setItem('quantmaster:v1:settings', JSON.stringify({ unlockAllLevels: true }));
  });
  await page.goto('/#/practice');
  await expect(page.getByRole('heading', { level: 1, name: 'Practice' })).toBeVisible();

  const languages = page.getByRole('group', { name: 'Language' });
  await expect(languages.locator('[aria-current="true"]')).toHaveText('English');
  await languages.getByRole('button', { name: 'தமிழ்' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'பயிற்சி' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ta');
  await expect(page.getByRole('navigation', { name: 'முதன்மை' }).first()).toContainText('தலைப்புகள்');

  // A level: the buttons are Tamil, the question itself is not.
  await page.goto('/#/topics/trains/levels/trains-level-2');
  await page.getByRole('button', { name: 'நிலையைத் தொடங்கு' }).click();
  await expect(page.getByRole('button', { name: 'விடையைச் சமர்ப்பி' })).toBeVisible();
  await expect(page.locator('.question-card__stem')).toHaveText(/[a-z]{4}/i);
  await expect(page.locator('.question-card__stem')).not.toHaveText(/[\u0B80-\u0BFF]/);

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ta');
  expect(errors).toEqual([]);
});

test('Settings switches Hindi back to English', async ({ page }) => {
  const errors = watchForErrors(page);
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('quantmaster:v1:settings', JSON.stringify({ language: 'hi' }));
      sessionStorage.setItem('seeded', '1');
    }
  });
  await page.goto('/#/settings');
  await expect(page.getByRole('heading', { level: 1, name: 'सेटिंग्स' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');

  const row = page.locator('.setting-row', { hasText: 'इंटरफ़ेस की भाषा' });
  await expect(row.getByRole('button', { name: 'हिन्दी' })).toHaveAttribute('aria-pressed', 'true');
  await row.getByRole('button', { name: 'English' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(errors).toEqual([]);
});
