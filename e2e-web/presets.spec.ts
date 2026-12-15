// Week presets: a week saved under a name is laid over another week, with its
// portions, fine-tuned amounts and one-off meals kept (ADR 0019).
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { BOLOGNESE, MINCE, PASTA, SAUCE, dayKey, openApp, openTab, settled, stored } from './app';
import type { StoredMeal } from './app';

type MealPlans = Record<string, Record<string, StoredMeal[]>>;

const KEBAB = { name: 'Kebab', calories: 700, protein: 35, carbs: 60, fat: 30 };
// Today: 1.5 portions of a Bolognese with 80 g pasta a portion for lunch, and a kebab for dinner.
const PLANNED_WEEK = {
    ingredients: [PASTA, SAUCE, MINCE],
    dishes: [BOLOGNESE],
    mealsByDayOffset: {
        0: {
            lunch: [{ entryId: 'e1', dishId: 100, servingsEaten: 1.5, consumedAt: null, tuning: { 1: 80 } }],
            dinner: [{ entryId: 'e2', oneOff: KEBAB, servingsEaten: 1, consumedAt: null }],
        },
    },
};

/**
 * Opens the preset dialog from the planner.
 * @param page - The page
 */
const openPresets = async (page: Page): Promise<void> => {
    await page.getByTestId('screen-diet').getByRole('button', { name: 'Presets' }).click();
    await settled(page.getByText('Week Presets'));
};

test('a saved week, loaded into the next week, keeps portions, tuning and one-off meals', async ({ page }) => {
    await openApp(page, PLANNED_WEEK);
    await openTab(page, 'planner', 'screen-diet');

    await openPresets(page);
    await page.getByText('Save Current Week', { exact: true }).click();
    await page.getByPlaceholder('e.g. High Protein Week').fill('Pasta week');
    await page.getByText('Save Preset', { exact: true }).click();
    await page.getByRole('alert').getByText('OK', { exact: true }).click();

    const presets = await stored<{ name: string }[]>(page, '@fit_fuel_week_presets');
    expect(presets?.map(preset => preset.name)).toContain('Pasta week');

    // Saving leads back to the preset menu; close it, and go to the next week.
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.getByLabel('Next week').click();
    await openPresets(page);
    await page.getByText('Load Preset', { exact: true }).first().click();
    await page.getByText('Pasta week', { exact: true }).click();
    await page.getByRole('alert').getByText('Confirm', { exact: true }).click();

    await expect.poll(async () => {
        const plans = await stored<MealPlans>(page, '@fit_fuel_meal_plans');
        return plans?.[await dayKey(page, 7)] ?? null;
    }).toMatchObject({
        lunch: [expect.objectContaining({ dishId: 100, servingsEaten: 1.5, tuning: { 1: 80 } })],
        dinner: [expect.objectContaining({ oneOff: KEBAB, servingsEaten: 1 })],
    });
});
