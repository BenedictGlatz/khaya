// The web app without a connection: it keeps working on the device, the sync
// button says why it cannot sync, and once loaded it opens again offline.
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { BOLOGNESE, MINCE, PASTA, SAUCE, dayKey, openApp, openTab, settled, stored } from './app';

/**
 * Taps the sync button on Start and returns the message the app shows.
 * @param page - The page
 * @returns The message's text
 */
const syncMessage = async (page: Page): Promise<string> => {
    await page.getByTestId('dashboard-sync').click();
    const dialog = page.getByTestId('alert-dialog');
    await expect(dialog).toBeVisible();
    const text = await dialog.innerText();
    await page.getByTestId('alert-ok').click();
    await expect(dialog).toHaveCount(0);
    return text;
};

test('offline, planning still works and the sync button says there is no connection', async ({ page, context }) => {
    await openApp(page, { ingredients: [PASTA, SAUCE, MINCE], dishes: [BOLOGNESE] });
    await context.setOffline(true);

    await openTab(page, 'planner', 'screen-diet');
    await page.getByTestId('slot-add-dish').first().click();
    await page.getByTestId('picker-dish-100').click();
    await expect(page.getByTestId('planner-calories')).toHaveText('913');
    const plans = await stored<Record<string, unknown>>(page, '@fit_fuel_meal_plans');
    expect(plans?.[await dayKey(page, 0)]).toBeDefined();

    await openTab(page, 'home', 'screen-dashboard');
    expect(await syncMessage(page)).toContain('No connection');
});

test('when the server cannot sync, the sync button says so and nothing is lost', async ({ page }) => {
    // The test server has no /api/sync: every sync request fails.
    await openApp(page);
    const message = await syncMessage(page);
    expect(message).toMatch(/Sync failed|Signed out/);
    await expect(page.getByTestId('screen-dashboard')).toBeVisible();
});

test.describe('with the service worker', () => {
    test.use({ serviceWorkers: 'allow' });

    test('the app opens again without a connection once it was loaded', async ({ page, context }) => {
        await openApp(page);
        // The worker takes over the page once it is active; then it serves the app's files.
        await page.evaluate(() => navigator.serviceWorker.ready);
        await page.reload();
        await expect(page.getByTestId('screen-dashboard')).toBeVisible();
        await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);

        await context.setOffline(true);
        await page.reload();
        await settled(page.getByTestId('screen-dashboard'));
        await openTab(page, 'planner', 'screen-diet');
    });
});
