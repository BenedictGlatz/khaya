// Vitamins and minerals (#528): typed in the ingredient, seen from the planner's target card.
import { expect, test } from '@playwright/test';
import { BOLOGNESE, MINCE, PASTA, SAUCE, openApp, openTab, settled } from './app';

const SAUCE_ESTIMATED = { ...SAUCE, micronutrients: { iron: { amount: 1.1, origin: 'estimate' }, vitaminC: { amount: 14, origin: 'estimate' }, potassium: { amount: 300, origin: 'estimate' } } };
const TABLET = { ...PASTA, id: 9, name: 'Magnesium tablet', micronutrients: { magnesium: { amount: 30000, origin: 'typed' } } };
const TABLETS = { ...BOLOGNESE, id: 109, name: 'Magnesium', servings: 1, ingredients: [{ ingredientId: 9, grams: 1 }] };

test('the target card opens the vitamins and minerals, and its own buttons do not', async ({ page }) => {
    const meal = (entryId: string, dishId: number) => ({ entryId, dishId, servingsEaten: 1, consumedAt: null });
    await openApp(page, {
        ingredients: [PASTA, SAUCE_ESTIMATED, MINCE, TABLET],
        dishes: [BOLOGNESE, TABLETS],
        mealsByDayOffset: { 0: { lunch: [meal('e1', 100)], supplements: [meal('e2', 109)] } },
    });
    await openTab(page, 'planner', 'screen-diet');
    const sheet = page.getByTestId('micronutrient-sheet');

    // Ticking the day off and switching to the week leave the sheet closed.
    await page.getByTestId('screen-diet').getByRole('switch', { name: 'Tick off day' }).click();
    await page.getByTestId('planner-view-week').click();
    await expect(sheet).toHaveCount(0);

    await page.getByTestId('planner-calories').click();
    await expect(sheet).toBeVisible();
    await settled(sheet);
    await expect(page.getByTestId('micronutrient-iron')).toContainText('≈');
    await expect(page.getByTestId('micronutrient-magnesium')).toContainText('Supplements alone are above their upper limit of 250 mg a day');
    await expect(page.getByTestId('micronutrient-zinc')).toContainText('unknown');
});

test('a value typed in the ingredient is saved as typed', async ({ page }) => {
    await openApp(page, { ingredients: [SAUCE_ESTIMATED] });
    await openTab(page, 'pantry', 'screen-ingredients');
    await page.getByTestId(`ingredient-row-${SAUCE.id}`).click();
    await page.getByTestId('ingredient-micronutrients').click();
    await expect(page.getByText('Iron, estimated')).toBeVisible();
    await page.getByTestId('ingredient-iron').fill('2');
    await expect(page.getByText('Iron, estimated')).toHaveCount(0);
    await expect(page.getByText('3 of 12 entered, 2 estimated')).toBeVisible();
});
