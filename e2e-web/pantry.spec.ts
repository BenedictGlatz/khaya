/** The pantry (#448): one tab for the ingredients and the shopping list. */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { BOLOGNESE, MINCE, PASTA, SAUCE, openApp, openTab } from './app';

const SEED = {
    ingredients: [PASTA, SAUCE, MINCE], dishes: [BOLOGNESE],
    mealsByDayOffset: { 0: { lunch: [{ entryId: 'a', dishId: BOLOGNESE.id, servingsEaten: 4, consumedAt: null }] } },
};
// Whole pixels: the browser's own rounding differs in the fourth decimal.
const placeOf = async (page: Page, id: string): Promise<number[]> => {
    const box = await page.getByTestId(id).boundingBox();
    return box ? [box.x, box.y, box.width, box.height].map(Math.round) : [];
};

test('the switch stays in its place, and the view chosen last is there after a restart', async ({ page }) => {
    await openApp(page, SEED);
    await openTab(page, 'ingredients', 'screen-ingredients');
    const before = await placeOf(page, 'pantry-ingredients-to-shopping');
    await page.getByTestId('pantry-ingredients-to-shopping').click();
    await expect(page.getByTestId('cart-hero')).toBeVisible();
    await expect(page.getByTestId('screen-ingredients')).toBeHidden();
    expect(await placeOf(page, 'pantry-shopping-to-shopping')).toEqual(before);

    for (const [view, screen] of [['shopping', 'screen-cart'], ['ingredients', 'screen-ingredients']] as const) {
        const other = view === 'shopping' ? 'ingredients' : 'shopping';
        const button = page.getByTestId(`pantry-${other}-to-${view}`);
        if (await button.isVisible()) await button.click();
        await page.reload();
        await page.getByTestId('tab-pantry').click();
        await expect(page.getByTestId(screen)).toBeInViewport({ ratio: 0.9 });
    }
});

test('what is bought is in stock in the other view', async ({ page }) => {
    await openApp(page, SEED);
    await openTab(page, 'cart', 'screen-cart');
    await page.getByTestId('cart-select-all').click();
    await page.getByTestId('cart-confirm').click();
    await page.getByTestId('confirm-modal-confirm').click();
    await expect(page.getByTestId('cart-in-stock')).toBeVisible();
    await page.getByTestId('pantry-shopping-to-ingredients').click();
    await expect(page.getByTestId('screen-ingredients').getByText('Pasta', { exact: true })).toBeVisible();
});
