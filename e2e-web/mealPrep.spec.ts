// Meal prep in the planner (#241): the same dish in the same slot on following days is cooked once,
// on the first day, and the planner says how much; a meal can be cooked fresh instead.
import { expect, test } from '@playwright/test';
import { BOLOGNESE, MINCE, PASTA, SAUCE, dayKey, openApp, openTab, stored } from './app';
import type { StoredMeal } from './app';

const KITCHEN = { ingredients: [PASTA, SAUCE, MINCE], dishes: [BOLOGNESE] };
const dinner = (entryId: string): Record<string, StoredMeal[]> => ({ dinner: [{ entryId, dishId: 100, servingsEaten: 1, consumedAt: null }] });

test('the cooking day says how many portions to cook and the grams of each ingredient', async ({ page }) => {
    // One portion of a Bolognese for 4 today and tomorrow: two portions, 250 g of the 500 g pasta.
    await openApp(page, { ...KITCHEN, mealsByDayOffset: { 0: dinner('today'), 1: dinner('tomorrow') } });
    await openTab(page, 'planner', 'screen-diet');

    const note = page.getByTestId('meal-prep-cook');
    await expect(note).toContainText('Meal prep for');
    await page.getByTestId('meal-prep-toggle').click();
    const amounts = page.getByTestId('meal-prep-amounts');
    await expect(amounts).toContainText('2 portions to prepare');
    await expect(amounts).toContainText('Pasta');
    await expect(amounts).toContainText('250 g');
    await expect(amounts).toContainText('Mince');
    await expect(amounts).toContainText('300 g');
});

test('a meal eaten from yesterday\'s prep can be cooked fresh, and taken from the prep again', async ({ page }) => {
    await openApp(page, { ...KITCHEN, mealsByDayOffset: { [-1]: dinner('yesterday'), 0: dinner('today') } });
    await openTab(page, 'planner', 'screen-diet');

    await expect(page.getByTestId('meal-prep-prepped')).toContainText('Meal prep from');
    await page.getByTestId('meal-prep-cook-fresh').click();
    await expect(page.getByTestId('meal-prep-fresh')).toContainText('Prepared fresh today');
    const today = await dayKey(page, 0);
    const todaysDinner = async (): Promise<StoredMeal | undefined> =>
        (await stored<Record<string, Record<string, StoredMeal[]>>>(page, '@fit_fuel_meal_plans'))?.[today]?.dinner?.[0];
    expect((await todaysDinner())?.freshlyCooked).toBe(true);

    await page.getByTestId('meal-prep-take-from-prep').click();
    await expect(page.getByTestId('meal-prep-prepped')).toBeVisible();
    expect((await todaysDinner())?.freshlyCooked).toBeUndefined();
});
