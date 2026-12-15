// Backup and restore on the web (M3): a backup file made in one browser brings
// everything back in another, fresh one, and Clear All Data starts over.
import { readFile } from 'node:fs/promises';
import { devices, expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { BOLOGNESE, MINCE, PASTA, SAUCE, openApp, openTab, stored } from './app';

// Everything the app keeps that a backup must carry.
const DATA_KEYS = ['@fit_fuel_user_profile', '@fit_fuel_ingredients', '@fit_fuel_dishes', '@fit_fuel_meal_plans'];

const PLANNED = {
    ingredients: [PASTA, SAUCE, MINCE],
    dishes: [BOLOGNESE],
    mealsByDayOffset: { 0: { lunch: [{ entryId: 'e1', dishId: 100, servingsEaten: 1.5, consumedAt: null, tuning: { 1: 80 } }] } },
};

/**
 * Opens Settings and scrolls the given button into view.
 * @param page - The page
 * @param testId - The button's test id
 * @returns The button
 */
const settingsButton = async (page: Page, testId: string): Promise<Locator> => {
    await page.getByTestId('dashboard-settings').click();
    const button = page.getByTestId(testId);
    await button.scrollIntoViewIfNeeded();
    return button;
};

const snapshot = async (page: Page): Promise<Record<string, unknown>> => {
    const values: Record<string, unknown> = {};
    for (const key of DATA_KEYS) values[key] = await stored(page, key);
    return values;
};

test('a backup restores everything in a fresh browser', async ({ page, browser }) => {
    await openApp(page, PLANNED);
    const before = await snapshot(page);

    // Export: the browser downloads the backup file.
    const download = page.waitForEvent('download');
    await (await settingsButton(page, 'settings-export-data')).click();
    const file = await (await download).path();
    const backup = JSON.parse(await readFile(file, 'utf8')) as { app?: string };
    expect(backup).toBeTruthy();

    // A fresh browser with only a profile, as after the welcome screen.
    const { baseURL, locale, timezoneId } = test.info().project.use;
    const fresh = await browser.newContext({ ...devices['iPhone 13'], baseURL, locale, timezoneId, serviceWorkers: 'block' });
    const freshPage = await fresh.newPage();
    await openApp(freshPage);
    expect(await stored(freshPage, '@fit_fuel_dishes')).toEqual([]);

    // Restore: pick the file, confirm, and the app starts over with the backup's data.
    freshPage.on('dialog', dialog => void dialog.accept());
    const chooser = freshPage.waitForEvent('filechooser');
    await (await settingsButton(freshPage, 'settings-restore-data')).click();
    await (await chooser).setFiles(file);
    await expect(freshPage.getByTestId('screen-dashboard')).toBeVisible();
    await expect.poll(() => snapshot(freshPage)).toEqual(before);

    // The planner shows the restored meal, with its tuning and portions.
    await openTab(freshPage, 'planner', 'screen-diet');
    await expect(freshPage.getByTestId('portion-badge')).toHaveText('1.5x');
    await expect(freshPage.getByTestId('meal-tuned')).toBeVisible();
    await fresh.close();
});

test('Clear All Data deletes everything and starts at the welcome screen', async ({ page }) => {
    await openApp(page, PLANNED);
    page.on('dialog', dialog => void dialog.accept());
    await (await settingsButton(page, 'settings-clear-all-data')).click();

    await expect(page.getByTestId('screen-welcome')).toBeVisible();
    expect(await stored(page, '@fit_fuel_user_profile')).toBeNull();
    const dishes = await stored<unknown[]>(page, '@fit_fuel_dishes');
    expect(dishes ?? []).toEqual([]);
});
