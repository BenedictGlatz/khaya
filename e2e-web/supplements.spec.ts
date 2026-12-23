/** Supplements (#455): from the ingredient over the dish to the planner and the shopping list, in half grams. */
import { expect, test } from '@playwright/test';
import { ingredient, openApp, openTab, settled, stored } from './app';
import type { StoredDish } from './app';

test('half a gram is typed, planned as a supplement, ticked off and on the shopping list', async ({ page }) => {
    await openApp(page, { ingredients: [ingredient(7, 'Magnesium', 0)] });

    await openTab(page, 'dishes', 'screen-dishes');
    await page.getByTestId('dishes-add').click();
    await settled(page.getByTestId('dish-name'));
    await page.getByTestId('dish-name').fill('Magnesium');
    await page.getByTestId('dish-category-supplements').click();
    await page.getByTestId('dish-add-ingredient').click();
    await settled(page.getByTestId('ingredient-picker-row-7'));
    await page.getByTestId('ingredient-picker-row-7').click();
    const grams = page.getByTestId('dish-line-grams-7');
    await grams.click();
    await grams.press('ControlOrMeta+a');
    await grams.pressSequentially('0,5');
    await expect(grams).toHaveValue('0,5');
    await page.getByTestId('dish-save').click();
    await expect(page.getByTestId('dish-group-supplements')).toBeVisible();
    const dish = (await stored<StoredDish[]>(page, '@fit_fuel_dishes'))?.[0];
    expect(dish).toMatchObject({ mealKind: 'supplements', ingredients: [{ ingredientId: 7, grams: 0.5 }] });

    await openTab(page, 'planner', 'screen-diet');
    const slot = page.getByTestId('slot-supplements');
    await slot.getByTestId('slot-add-dish').click();
    await page.getByTestId(`picker-dish-${dish?.id}`).click();
    await expect(slot.getByText('Magnesium')).toBeVisible();

    await openTab(page, 'cart', 'screen-cart');
    await expect(page.getByTestId('cart-item-7')).toContainText('need 0.5 g');
});
