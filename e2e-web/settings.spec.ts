// Start and Settings: logging a weight, the dark mode, and the language.
import { expect, test } from '@playwright/test';
import { openApp, settled, stored } from './app';

test('a logged weight shows on Start and is kept', async ({ page }) => {
    await openApp(page);
    const start = page.getByTestId('screen-dashboard');
    await start.getByRole('button').filter({ hasText: 'Current Weight' }).click();
    const field = page.getByLabel('Weight (kg)');
    await settled(field);
    await field.fill('78.5');
    await page.getByText('Save', { exact: true }).last().click();

    // The card shows it, and so does the history below it.
    await expect(start.getByRole('button').filter({ hasText: 'Current Weight' })).toContainText('78.5 kg');
    const history = await stored<Record<string, { weight: number }> | { weight: number }[]>(page, '@fit_fuel_weight_history');
    expect(JSON.stringify(history)).toContain('78.5');
});

test('dark mode can be switched off and on', async ({ page }) => {
    await openApp(page);
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-general').click();
    const settings = page.getByTestId('screen-settings-general');
    await expect(settings).toBeVisible();
    const background = () => settings.evaluate(element => getComputedStyle(element).backgroundColor);
    const dark = await background();

    await settings.getByRole('switch', { name: 'Dark Mode' }).click();
    await expect.poll(background).not.toBe(dark);
    await settings.getByRole('switch', { name: 'Dark Mode' }).click();
    await expect.poll(background).toBe(dark);
});

test('with "count the plan as eaten" on, Start shows the day as planned', async ({ page }) => {
    await openApp(page);
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-general').click();
    const general = page.getByTestId('screen-settings-general');
    await general.getByRole('switch', { name: 'Count the plan as eaten' }).click();
    await expect.poll(async () => (await stored<{ settings: Record<string, unknown> }>(page, '@fit_fuel_user_profile'))?.settings.startCountsPlanned).toBe(true);

    await general.getByLabel('Back', { exact: true }).click();
    await page.getByTestId('screen-settings').getByLabel('Back', { exact: true }).click();
    await expect(page.getByTestId('today-counts-planned')).toHaveText('As planned');
});

test('switching to German changes the texts, and back', async ({ page }) => {
    await openApp(page);
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-general').click();
    const general = page.getByTestId('screen-settings-general');
    await general.getByText('Deutsch', { exact: true }).click();
    await expect(general.getByText('Allgemein', { exact: true })).toBeVisible();

    // Back to the menu, now in German, and on to Start.
    await general.getByLabel('Zurück', { exact: true }).click();
    const menu = page.getByTestId('screen-settings');
    await expect(menu.getByText('Einstellungen', { exact: true })).toBeVisible();
    await expect(menu.getByText('Daten zurücksetzen', { exact: true })).toBeVisible();
    await menu.getByLabel('Zurück', { exact: true }).click();
    // The current tab shows only its icon; its name is what a screen reader reads.
    await expect(page.getByTestId('tab-home')).toHaveAccessibleName('Start');

    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-general').click();
    await general.getByText('English', { exact: true }).click();
    await expect(general.getByText('General', { exact: true })).toBeVisible();
});

test('notes for Claude are saved as typed and kept', async ({ page }) => {
    await openApp(page);
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-claude').click();
    const notes = page.getByTestId('claude-notes');
    await notes.fill('Mornings muesli. Dinner warm.');
    await expect(page.getByTestId('claude-notes-state')).toHaveText('Saved');
    await expect.poll(() => stored(page, '@fit_fuel_setting_claude_notes')).toBe('Mornings muesli. Dinner warm.');

    await page.reload();
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-claude').click();
    await expect(page.getByTestId('claude-notes')).toHaveValue('Mornings muesli. Dinner warm.');
});

test('the fonts load from a path Cloudflare Pages uploads', async ({ page }) => {
    // Pages leaves out every folder named node_modules, so a font served from one works here but is
    // missing in the deployed app, which then shows the system font (ADR 0024).
    const fontUrls: string[] = [];
    page.on('request', request => {
        if (request.url().endsWith('.ttf')) fontUrls.push(request.url());
    });
    await openApp(page);
    await expect.poll(() => page.evaluate(() => document.fonts.check('16px Nunito_800ExtraBold'))).toBe(true);
    expect(fontUrls.length).toBeGreaterThan(0);
    expect(fontUrls.filter(url => url.includes('node_modules'))).toEqual([]);
});
