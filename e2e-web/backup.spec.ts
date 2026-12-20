// Backup and restore on the web (M3): a backup file made in one browser brings
// everything back in another, fresh one, Clear All Data starts over, and the
// resets in Settings → Reset data delete one part with what is built on it.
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
 * Opens a page of Settings and scrolls the given button into view.
 * @param page - The page
 * @param settingsPage - The settings page holding the button
 * @param testId - The button's test id
 * @returns The button
 */
const settingsButton = async (page: Page, settingsPage: 'data' | 'reset', testId: string): Promise<Locator> => {
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId(`settings-open-${settingsPage}`).click();
    const button = page.getByTestId(testId);
    await button.scrollIntoViewIfNeeded();
    return button;
};

/**
 * Leaves the reset page of Settings through its own bar for a tab. The settings
 * menu below it has a bar too, so the tab is looked up on the page in front.
 * @param page - The page
 * @param tab - The tab's name, as in its test id
 * @param screen - The test id of the tab's screen
 */
const leaveResetPageTo = async (page: Page, tab: string, screen: string): Promise<void> => {
    await page.getByTestId('screen-settings-reset').getByTestId(`tab-${tab}`).click();
    const target = page.getByTestId(screen);
    await expect.poll(async () => Math.round((await target.boundingBox())?.x ?? -1)).toBe(0);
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
    await (await settingsButton(page, 'data', 'settings-export-data')).click();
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
    const chooser = freshPage.waitForEvent('filechooser');
    await (await settingsButton(freshPage, 'data', 'settings-restore-data')).click();
    await (await chooser).setFiles(file);
    await freshPage.getByTestId('alert-confirm').click();
    await expect(freshPage.getByTestId('screen-dashboard')).toBeVisible();
    await expect.poll(() => snapshot(freshPage)).toEqual(before);

    // The planner shows the restored meal, with its tuning and portions.
    await openTab(freshPage, 'planner', 'screen-diet');
    await expect(freshPage.getByTestId('portion-badge')).toHaveText('1.5×');
    await expect(freshPage.getByTestId('meal-tuned')).toBeVisible();
    await fresh.close();
});

test('Clear All Data deletes everything and starts at the welcome screen', async ({ page }) => {
    await openApp(page, PLANNED);
    await (await settingsButton(page, 'reset', 'settings-clear-all-data')).click();
    await page.getByTestId('alert-confirm').click();

    await expect(page.getByTestId('screen-welcome')).toBeVisible();
    expect(await stored(page, '@fit_fuel_user_profile')).toBeNull();
    const dishes = await stored<unknown[]>(page, '@fit_fuel_dishes');
    expect(dishes ?? []).toEqual([]);
});

test('resetting the dishes deletes them with the planner, and keeps the ingredients', async ({ page }) => {
    await openApp(page, PLANNED);
    await (await settingsButton(page, 'reset', 'settings-reset-dishes')).click();
    await page.getByTestId('alert-confirm').click();
    await page.getByTestId('alert-ok').click();

    await expect.poll(() => stored(page, '@fit_fuel_dishes')).toBeNull();
    expect(await stored(page, '@fit_fuel_meal_plans')).toBeNull();
    expect(await stored<unknown[]>(page, '@fit_fuel_ingredients')).toHaveLength(3);
    expect(await stored(page, '@fit_fuel_user_profile')).not.toBeNull();

    // The dishes tab shows the empty list right away.
    await leaveResetPageTo(page, 'dishes', 'screen-dishes');
    await expect(page.getByTestId('screen-dishes').getByText('Bolognese')).toHaveCount(0);
});

test('emptying the planner keeps the dishes', async ({ page }) => {
    await openApp(page, PLANNED);
    await (await settingsButton(page, 'reset', 'settings-reset-planner')).click();
    await page.getByTestId('alert-confirm').click();
    await page.getByTestId('alert-ok').click();

    await expect.poll(() => stored(page, '@fit_fuel_meal_plans')).toBeNull();
    expect(await stored<unknown[]>(page, '@fit_fuel_dishes')).toHaveLength(1);
    await leaveResetPageTo(page, 'planner', 'screen-diet');
    await expect(page.getByTestId('portion-badge')).toHaveCount(0);
});
