/**
 * Refeed days (#446): switched on in the settings, a cut's saved days are taken on Start's phase
 * card, stored, and shown in the planner.
 */
import { expect, test } from '@playwright/test';
import { openApp, stored } from './app';

interface StoredProfile {
    settings?: { refeedOn?: boolean; refeedDays?: string[] };
}
const PROFILE_KEY = '@fit_fuel_user_profile';

test('takes a saved refeed day on Start and marks it in the planner', async ({ page }) => {
    await openApp(page);
    // Twenty days into a cut, so two days are saved.
    await page.evaluate(key => {
        const profile = JSON.parse(localStorage.getItem(key) ?? '{}');
        const inDays = (days: number): string => new Date(Date.now() + days * 86_400_000).toISOString();
        profile.settings = { ...profile.settings, goalPhase: 'cut', refeedOn: true, phaseStartDate: inDays(-20), phaseEndDate: inDays(60) };
        localStorage.setItem(key, JSON.stringify(profile));
    }, PROFILE_KEY);
    await page.reload();

    await expect(page.getByTestId('refeed-saved')).toHaveText('2 saved');
    await page.getByTestId('refeed-row').click();
    await page.getByTestId('refeed-day-0').click();
    await expect.poll(async () => (await stored<StoredProfile>(page, PROFILE_KEY))?.settings?.refeedDays?.length).toBe(1);
    await page.getByTestId('refeed-sheet-close').click();
    await expect(page.getByTestId('refeed-saved')).toHaveText('1 saved');
    await expect(page.getByTestId('refeed-today')).toBeVisible();

    await page.getByRole('tab', { name: 'Planner' }).click();
    await expect(page.getByTestId('planner-refeed')).toBeVisible();
});
