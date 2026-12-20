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
 * Opens the preset sheet from the planner.
 * @param page - The page
 */
const openPresets = async (page: Page): Promise<void> => {
    await page.getByTestId('screen-diet').getByRole('button', { name: 'Presets' }).click();
    await settled(page.getByText('Week presets'));
};

test('a saved week, loaded into the next week, keeps portions, tuning and one-off meals', async ({ page }) => {
    await openApp(page, PLANNED_WEEK);
    await openTab(page, 'planner', 'screen-diet');

    await openPresets(page);
    await page.getByTestId('preset-menu-save').click();
    await page.getByTestId('preset-name').fill('Pasta week');
    await page.getByTestId('preset-save').click();
    await page.getByTestId('preset-dialog-ok').click();

    const presets = await stored<{ name: string }[]>(page, '@fit_fuel_week_presets');
    expect(presets?.map(preset => preset.name)).toContain('Pasta week');

    // Saving leads back to the preset menu; close it, and go to the next week.
    await page.getByTestId('preset-close').click();
    await expect(page.getByTestId('preset-sheet')).toHaveCount(0);
    await page.getByLabel('Next week').click();
    await openPresets(page);
    await page.getByTestId('preset-menu-load').click();
    await page.getByText('Pasta week', { exact: true }).click();
    await expect(page.getByText('Load "Pasta week"?')).toBeVisible();
    await page.getByTestId('preset-dialog-confirm').click();

    await expect.poll(async () => {
        const plans = await stored<MealPlans>(page, '@fit_fuel_meal_plans');
        return plans?.[await dayKey(page, 7)] ?? null;
    }).toMatchObject({
        lunch: [expect.objectContaining({ dishId: 100, servingsEaten: 1.5, tuning: { 1: 80 } })],
        dinner: [expect.objectContaining({ oneOff: KEBAB, servingsEaten: 1 })],
    });
});

test('a preset built from scratch on its own page is saved with the picked dishes', async ({ page }) => {
    await openApp(page, { ingredients: [PASTA, SAUCE, MINCE], dishes: [BOLOGNESE] });
    await openTab(page, 'planner', 'screen-diet');
    await openPresets(page);
    await page.getByTestId('preset-menu-create').click();
    await settled(page.getByTestId('preset-create-page'));

    await page.getByTestId('preset-create-name').fill('Pasta days');
    await page.getByTestId('preset-day-2').click();
    await page.getByTestId('draft-add-dinner').click();
    await page.getByTestId('picker-dish-100').click();
    await expect(page.getByTestId('draft-dish-dinner-0')).toContainText('Bolognese');
    await page.getByTestId('preset-create-save').click();
    await page.getByTestId('preset-dialog-ok').click();

    const presets = await stored<{ name: string; days: Record<string, Record<string, number[]>> }[]>(page, '@fit_fuel_week_presets');
    const saved = presets?.find(preset => preset.name === 'Pasta days');
    expect(saved?.days).toEqual({ '2': { dinner: [100] } });
});
