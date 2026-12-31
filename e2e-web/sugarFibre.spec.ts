// Sugar and fibre (#567): typed in the ingredient, seen from the planner's target card.
import { expect, test } from '@playwright/test';
import { BOLOGNESE, MINCE, PASTA, SAUCE, openApp, openTab, settled } from './app';

test('sugar shows its limit, and what has no value is said', async ({ page }) => {
    await openApp(page, {
        ingredients: [
            { ...PASTA, sugarFibre: { sugar: { amount: 3, origin: 'typed' }, fibre: { amount: 5, origin: 'estimate' } } }, SAUCE, MINCE,
        ],
        dishes: [BOLOGNESE],
        mealsByDayOffset: {
            0: {
                lunch: [{ entryId: 'e1', dishId: 100, servingsEaten: 1, consumedAt: null }],
                dinner: [{
                    entryId: 'e2', servingsEaten: 1, consumedAt: null,
                    oneOff: { name: 'Cake', calories: 900, protein: 5, carbs: 300, fat: 20, sugarFibre: { sugar: { amount: 250, origin: 'typed' } } },
                }],
            },
        },
    });
    await openTab(page, 'planner', 'screen-diet');
    await page.getByTestId('planner-calories').click();
    const sheet = page.getByTestId('micronutrient-sheet');
    await expect(sheet).toBeVisible();
    await settled(sheet);
    await expect(page.getByTestId('nutrient-sugar')).toContainText('at most');
    await expect(page.getByTestId('nutrient-sugar')).toContainText('g above the guidance value');
    await expect(page.getByTestId('nutrient-fibre')).toContainText('≈');
    await expect(page.getByTestId('nutrient-fibre')).toContainText('Values are missing for 2 of 2 meals');
});

test('sugar typed in the ingredient is kept, and an estimate says so until then', async ({ page }) => {
    await openApp(page, { ingredients: [{ ...SAUCE, sugarFibre: { sugar: { amount: 7, origin: 'estimate' } } }] });
    await openTab(page, 'pantry', 'screen-ingredients');
    await page.getByTestId(`ingredient-row-${SAUCE.id}`).click();
    await expect(page.getByText('Of which sugar, estimated')).toBeVisible();
    await expect(page.getByTestId('ingredient-fibre')).toHaveValue('');
    await page.getByTestId('ingredient-sugar').fill('6,5');
    await expect(page.getByText('Of which sugar, estimated')).toHaveCount(0);
    await page.getByTestId('ingredient-sheet-close').click();
    await page.getByTestId(`ingredient-row-${SAUCE.id}`).click();
    await expect(page.getByTestId('ingredient-sugar')).toHaveValue('6.5');
});
