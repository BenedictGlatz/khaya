// The store sections put in the order of the store: a long press on a section,
// then dragging it up or down, in the shopping list and in the ingredient form.
import { expect, test } from '@playwright/test';
import { dish, ingredient, longPressDrag, openApp, openTab, settled, stored } from './app';
import type { StoredIngredient } from './app';

const APPLES = { ...ingredient(1, 'Apples', 50), storeSection: '1' };
const BREAD = { ...ingredient(2, 'Bread', 250), storeSection: '2' };
const MILK = { ...ingredient(3, 'Milk', 60), storeSection: '3' };
const BREAKFAST = dish(100, 'Breakfast', 1,
    [{ ingredientId: 1, grams: 200 }, { ingredientId: 2, grams: 100 }, { ingredientId: 3, grams: 300 }],
    [APPLES, BREAD, MILK]);
const STORE = {
    ingredients: [APPLES, BREAD, MILK],
    dishes: [BREAKFAST],
    sectionNames: { 1: 'Produce', 2: 'Bakery', 3: 'Dairy' },
    mealsByDayOffset: { 1: { breakfast: [{ entryId: 'e1', dishId: 100, servingsEaten: 1, consumedAt: null }] } },
};

// The section each ingredient is filed under, by name.
const sectionsOf = async (page: Parameters<typeof stored>[0]): Promise<Record<string, string | null>> => {
    const ingredients = (await stored<StoredIngredient[]>(page, '@fit_fuel_ingredients')) ?? [];
    return Object.fromEntries(ingredients.map(item => [item.name, item.storeSection]));
};

test('a section dragged up on the shopping list comes first, with its items', async ({ page }) => {
    await openApp(page, STORE);
    await openTab(page, 'cart', 'screen-cart');
    const sections = page.getByTestId(/^cart-section-/);
    await expect(sections).toHaveCount(3);

    // Bakery, the second section, to the top. The page must not scroll meanwhile.
    // (Dairy, the last, starts under the tab bar on this small screen.)
    expect(await longPressDrag(page, page.getByTestId('cart-section-2'), -250)).toBe(true);

    await expect.poll(() => stored(page, '@fit_fuel_setting_section_names'))
        .toEqual({ 1: 'Bakery', 2: 'Produce', 3: 'Dairy' });
    expect(await sectionsOf(page)).toEqual({ Apples: '2', Bread: '1', Milk: '3' });
    // The list unfolds again, Bakery first.
    await expect(sections.first()).toContainText('Bakery');
    await expect(page.getByTestId('cart-item-2')).toBeVisible();
});

test('the last section, reached by scrolling down, can be dragged to the top (#268)', async ({ page }) => {
    await openApp(page, STORE);
    await openTab(page, 'cart', 'screen-cart');
    const dairy = page.getByTestId('cart-section-3');
    // Dairy starts under the tab bar on this small screen: scrolled to the middle first.
    await dairy.scrollIntoViewIfNeeded();
    await dairy.evaluate(element => element.scrollIntoView({ block: 'center' }));
    const before = await dairy.boundingBox();

    // Held, the list folds to its headers; Dairy stays under the finger and follows it up.
    const movesCancelled = await longPressDrag(page, dairy, -300, async () => {
        const midway = await dairy.boundingBox();
        expect(midway?.y ?? 0).toBeLessThan((before?.y ?? 0) - 60);
    });
    expect(movesCancelled).toBe(true);

    await expect.poll(() => stored(page, '@fit_fuel_setting_section_names'))
        .toEqual({ 1: 'Dairy', 2: 'Produce', 3: 'Bakery' });
    expect(await sectionsOf(page)).toEqual({ Apples: '2', Bread: '3', Milk: '1' });
});

// The green header and its link stay at the top while the list scrolls (#343).
test('the shopping list keeps its header and select-all link at the top when scrolled', async ({ page }) => {
    await openApp(page, STORE);
    await openTab(page, 'cart', 'screen-cart');
    const header = page.getByTestId('cart-sticky-header');
    const before = await header.boundingBox();
    await page.getByTestId('cart-list').evaluate(element => {
        const scroller = element.scrollHeight > element.clientHeight ? element : element.firstElementChild as HTMLElement;
        scroller.scrollTop = 10000;
    });
    await page.waitForTimeout(300);
    await expect(page.getByTestId('cart-section-3')).toBeInViewport();
    const after = await header.boundingBox();
    expect(after?.y).toBeCloseTo(before?.y ?? 0, 0);
    await expect(page.getByTestId('cart-select-all')).toBeInViewport();
});

test('a section held by its name follows the finger in the sections sheet, and the ingredient keeps it', async ({ page }) => {
    await openApp(page, STORE);
    await openTab(page, 'ingredients', 'screen-ingredients');
    await page.getByTestId('screen-ingredients').getByText('Apples').click({ force: true });
    // The form names Apples' section; the row opens the sheet of all sections.
    await expect(page.getByTestId('ingredient-section-field')).toContainText('Produce');
    await page.getByTestId('ingredient-section-field').click();
    const produce = page.getByTestId('section-row-1');
    await settled(produce);
    await produce.scrollIntoViewIfNeeded();
    const before = await produce.boundingBox();

    // Produce, the first section, held by its name and dragged below Dairy: Bakery 1, Dairy 2, Produce 3.
    // Halfway, the tile is under the finger, half the way down; the page does not scroll.
    const movesCancelled = await longPressDrag(page, page.getByTestId('section-name-1'), 300, async () => {
        const midway = await produce.boundingBox();
        expect((midway?.y ?? 0) - (before?.y ?? 0)).toBeGreaterThan(100);
    });
    expect(movesCancelled).toBe(true);

    await expect.poll(() => stored(page, '@fit_fuel_setting_section_names'))
        .toEqual({ 1: 'Bakery', 2: 'Dairy', 3: 'Produce' });
    expect(await sectionsOf(page)).toEqual({ Apples: '3', Bread: '1', Milk: '2' });

    // The pencil opens a name for typing.
    await page.getByTestId('section-rename-3').click();
    await expect(page.getByTestId('section-name-input-3')).toBeFocused();
    await page.getByTestId('section-name-input-3').fill('Fruit & veg');
    await expect.poll(() => stored(page, '@fit_fuel_setting_section_names'))
        .toEqual({ 1: 'Bakery', 2: 'Dairy', 3: 'Fruit & veg' });

    // Back in the form, the field shows the new name; Apples stays in that section, now number 3.
    await page.getByTestId('section-sheet-close').click();
    await expect(page.getByTestId('ingredient-section-field')).toContainText('Fruit & veg');
    await page.getByTestId('ingredient-sheet-close').click();
    await expect.poll(async () => (await sectionsOf(page)).Apples).toBe('3');
});

test('a section is picked up even while its name is open for typing or text is selected', async ({ page }) => {
    await openApp(page, STORE);
    await openTab(page, 'ingredients', 'screen-ingredients');
    await page.getByTestId('screen-ingredients').getByText('Apples').click({ force: true });
    await page.getByTestId('ingredient-section-field').click();
    const produceName = page.getByTestId('section-name-1');
    await settled(produceName);
    await produceName.scrollIntoViewIfNeeded();

    // Some text selected on the page, as when copying something.
    await page.evaluate(() => {
        const range = document.createRange();
        range.selectNodeContents(document.body);
        window.getSelection()?.addRange(range);
    });
    // And Produce's name open for typing, by its pencil.
    await page.getByTestId('section-rename-1').click();
    const input = page.getByTestId('section-name-input-1');
    await expect(input).toBeFocused();

    // A long press on the field picks the section up rather than staying in the text.
    expect(await longPressDrag(page, input, 300)).toBe(true);
    await expect.poll(() => stored(page, '@fit_fuel_setting_section_names'))
        .toEqual({ 1: 'Bakery', 2: 'Dairy', 3: 'Produce' });
    await expect(page.getByTestId('section-name-input-1')).toHaveCount(0);
    expect(await page.evaluate(() => window.getSelection()?.toString() ?? '')).toBe('');
});
