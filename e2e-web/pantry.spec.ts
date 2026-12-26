/** The pantry and the shopping list behind its button (#448, #514). */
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

test('the button opens the list, and the purchase is confirmed in the same place', async ({ page }) => {
    await openApp(page, SEED);
    await openTab(page, 'ingredients', 'screen-ingredients');
    await expect(page.getByTestId('pantry-shopping')).toContainText(/[1-9]/);
    const before = await placeOf(page, 'pantry-shopping');
    // Right above the bar, and clear of it.
    const bar = await page.getByTestId('tab-pantry').boundingBox();
    expect((before[1] ?? 0) + (before[3] ?? 0)).toBeLessThan(bar?.y ?? 0);
    await page.getByTestId('pantry-shopping').click();
    await expect(page.getByTestId('cart-hero')).toBeVisible();
    await expect(page.getByTestId('cart-confirm')).toHaveCount(0);
    await page.getByTestId('cart-select-all').click();
    await expect.poll(() => placeOf(page, 'cart-confirm')).toEqual(before);
    await page.getByTestId('cart-back').click();
    await expect(page.getByTestId('screen-ingredients')).toBeInViewport({ ratio: 0.9 });
});

test('what is bought is in stock in the pantry, and no longer counted', async ({ page }) => {
    await openApp(page, SEED);
    await openTab(page, 'cart', 'screen-cart');
    await page.getByTestId('cart-select-all').click();
    await page.getByTestId('cart-confirm').click();
    await page.getByTestId('confirm-modal-confirm').click();
    await expect(page.getByTestId('cart-in-stock')).toBeVisible();
    await page.getByTestId('cart-back').click();
    await expect(page.getByTestId('screen-ingredients').getByText('Pasta', { exact: true })).toBeVisible();
    await expect(page.getByTestId('pantry-shopping')).not.toContainText(/\d/);
});

test('the bar leads from the list to another tab', async ({ page }) => {
    await openApp(page, SEED);
    await openTab(page, 'cart', 'screen-cart');
    await openTab(page, 'home', 'screen-dashboard');
    await expect(page.getByTestId('screen-cart')).toHaveCount(0);
});
