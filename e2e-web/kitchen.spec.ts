// Ingredients, dishes and the shopping list: from a new ingredient to a dish
// in the planner, and from the shopping list to the stock.
import { expect, test } from '@playwright/test';
import { BOLOGNESE, MINCE, PASTA, SAUCE, openApp, openTab, settled, stored, swipeDown } from './app';
import type { StoredDish, StoredIngredient } from './app';

test('a new ingredient becomes a dish that can be planned', async ({ page }) => {
    await openApp(page);

    // The ingredient: 130 kcal, 2.7 g protein, 28 g carbs, 0.3 g fat per 100 g.
    await openTab(page, 'ingredients', 'screen-ingredients');
    await page.getByTestId('ingredients-add').click();
    const ingredientSheet = page.getByTestId('ingredient-sheet');
    await settled(ingredientSheet.getByLabel('Ingredient Name'));
    await ingredientSheet.getByLabel('Ingredient Name').fill('Rice');
    await ingredientSheet.getByLabel('Grams per Package').fill('1000');
    await ingredientSheet.getByLabel('Calories').fill('130');
    await ingredientSheet.getByLabel('Protein').fill('2.7');
    await ingredientSheet.getByLabel('Carbs').fill('28');
    await ingredientSheet.getByLabel('Fat').fill('0.3');
    await ingredientSheet.getByLabel('Price per Package').fill('2.50');
    await ingredientSheet.getByText('Add Ingredient', { exact: true }).last().click();
    await expect(page.getByTestId('screen-ingredients').getByText('Rice', { exact: true })).toBeVisible();
    const ingredients = await stored<StoredIngredient[]>(page, '@fit_fuel_ingredients');
    expect(ingredients?.[0]).toMatchObject({ name: 'Rice', caloriesPer100g: 130, gramsPerPackage: 1000, pricePerKg: 2.5 });

    // The dish: 300 g of rice for 2 portions.
    await openTab(page, 'dishes', 'screen-dishes');
    await page.getByTestId('dishes-add').click();
    const dishSheet = page.getByTestId('dish-sheet');
    await settled(dishSheet.getByLabel('Dish Name'));
    await dishSheet.getByLabel('Dish Name').fill('Rice bowl');
    await dishSheet.getByTestId('dish-servings-more').click();
    await dishSheet.getByTestId('dish-add-ingredient').click();
    await page.getByText('Select Ingredient').waitFor();
    await page.getByText('Rice', { exact: true }).last().click();
    const ingredientId = ingredients?.[0]?.id ?? 0;
    await dishSheet.getByTestId(`dish-line-grams-${ingredientId}`).fill('300');
    await dishSheet.getByText('Create Dish', { exact: true }).last().click();
    await expect(page.getByTestId('screen-dishes').getByText('Rice bowl')).toBeVisible();
    const dishes = await stored<StoredDish[]>(page, '@fit_fuel_dishes');
    expect(dishes?.[0]).toMatchObject({ name: 'Rice bowl', servings: 2, totalCalories: 390 });

    // Planned for breakfast: one portion is 195 kcal.
    await openTab(page, 'planner', 'screen-diet');
    await page.getByTestId('slot-add-dish').first().click();
    await page.getByTestId(`picker-dish-${dishes?.[0]?.id ?? 0}`).click();
    await expect(page.getByTestId('planner-calories')).toHaveText('195');
});

test('items bought on the shopping list go into the stock', async ({ page }) => {
    // All four portions of a Bolognese this week: the whole recipe is bought, 500 g pasta.
    await openApp(page, {
        ingredients: [PASTA, SAUCE, MINCE],
        dishes: [BOLOGNESE],
        mealsByDayOffset: { 0: { lunch: [{ entryId: 'e1', dishId: 100, servingsEaten: 4, consumedAt: null }] } },
    });
    await openTab(page, 'cart', 'screen-cart');
    const cart = page.getByTestId('screen-cart');
    const pastaRow = cart.getByRole('checkbox').filter({ hasText: 'Pasta' });
    await expect(pastaRow).toContainText('need 500 g');

    await pastaRow.click();
    await expect(cart.getByTestId('cart-progress')).toHaveText(/^1 of \d+ in the cart$/);
    await cart.getByTestId('cart-confirm').click();
    await page.getByText('Confirm', { exact: true }).last().click();

    // A 500 g package of pasta is in stock now, which covers what the week needs.
    await expect.poll(async () => {
        const ingredients = await stored<StoredIngredient[]>(page, '@fit_fuel_ingredients');
        return ingredients?.find(item => item.name === 'Pasta')?.gramsInStock;
    }).toBe(500);
    // Pasta is no longer to buy: it is folded in with what is already here.
    await expect(cart.getByRole('checkbox').filter({ hasText: 'Pasta' })).toHaveCount(0);
    await cart.getByTestId('cart-in-stock').click();
    await expect(cart.getByText('in stock 500 g · need 500 g')).toBeVisible();
});

// The dish form slides up over the page and closes with a swipe down from its header (#348).
test('the dish form closes with a swipe down from its header', async ({ page }) => {
    await openApp(page);
    await openTab(page, 'dishes', 'screen-dishes');
    await page.getByTestId('dishes-add').click();
    const dishSheet = page.getByTestId('dish-sheet');
    await settled(dishSheet.getByLabel('Dish Name'));
    await swipeDown(page, dishSheet, 300, 30);
    await expect(dishSheet).toBeHidden();
    await expect(page.getByTestId('screen-dishes')).toBeVisible();
});

test('a new dish picture waits until it is taken or discarded (#290)', async ({ page }) => {
    const picture = (color: string): string => `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="14" fill="${color}"/></svg>`;
    const other = { ...BOLOGNESE, id: 101, name: 'Lasagne' };
    await openApp(page, {
        ingredients: [PASTA, SAUCE, MINCE],
        dishes: [
            { ...BOLOGNESE, image: picture('#E2B067'), pendingImage: picture('#E8665A') },
            { ...other, image: picture('#E2B067'), pendingImage: picture('#7DB66A') },
        ],
    });
    await openTab(page, 'dishes', 'screen-dishes');
    await page.getByTestId('new-picture-take-100').click();
    await expect(page.getByTestId('new-picture-take-100')).toHaveCount(0);
    await page.getByTestId('new-picture-discard-101').click();
    await expect(page.getByTestId('new-pictures')).toHaveCount(0);

    const dishes = await stored<StoredDish[]>(page, '@fit_fuel_dishes');
    const pictureOf = (id: number): StoredDish | undefined => dishes?.find(entry => entry.id === id);
    expect(pictureOf(100)?.image).toContain('#E8665A');
    expect(pictureOf(101)?.image).toContain('#E2B067');
    expect([pictureOf(100)?.pendingImage, pictureOf(101)?.pendingImage]).toEqual([null, null]);
});
