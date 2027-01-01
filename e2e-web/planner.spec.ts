// The meal planner as on the iPhone: planning, portions, fine-tuning, one-off
// meals, checking off, and turning the week with a swipe.
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { BOLOGNESE, MINCE, PASTA, SAUCE, dayKey, longPressDrag, openApp, openTab, settled, stored, storedEntries, swipe, swipeDown } from './app';
import type { StoredMeal } from './app';

type MealPlans = Record<string, Record<string, StoredMeal[]>>;

const KITCHEN = { ingredients: [PASTA, SAUCE, MINCE], dishes: [BOLOGNESE] };
// One Bolognese for lunch today: 3650 kcal for 4, so 913 kcal a portion.
const LUNCH_TODAY = { ...KITCHEN, mealsByDayOffset: { 0: { lunch: [{ entryId: 'e1', dishId: 100, servingsEaten: 1, consumedAt: null }] } } };

const todaysMeals = async (page: Page): Promise<Record<string, StoredMeal[]>> => {
    const plans = await stored<MealPlans>(page, '@fit_fuel_meal_plans');
    return plans?.[await dayKey(page, 0)] ?? {};
};

const dayCalories = (page: Page) => page.getByTestId('planner-calories');

test('the pinned week ends right above the targets, and the end of the page keeps clear of the chameleon', async ({ page }) => {
    await openApp(page, KITCHEN);
    await openTab(page, 'planner', 'screen-diet');
    const week = await page.getByTestId('week-swipe-area').boundingBox();
    const target = await page.getByTestId('planner-target').boundingBox();
    expect((target?.y ?? Infinity) - ((week?.y ?? 0) + (week?.height ?? 0))).toBeLessThan(24);

    await page.getByTestId('planner-add-snack').scrollIntoViewIfNeeded();
    await page.getByTestId('planner-scroll').evaluate((scroll) => { scroll.scrollTop = scroll.scrollHeight; });
    const last = await page.getByTestId('planner-add-snack').boundingBox();
    const chameleon = await page.getByTestId('assistant').boundingBox();
    expect((last?.y ?? Infinity) + (last?.height ?? 0)).toBeLessThan(chameleon?.y ?? 0);
});

test('a dish chosen in the picker is planned, and the day total follows', async ({ page }) => {
    await openApp(page, KITCHEN);
    await openTab(page, 'planner', 'screen-diet');
    await expect(dayCalories(page)).toHaveText('0');

    // The first slot is breakfast.
    await page.getByTestId('slot-add-dish').first().click();
    await expect(page.getByTestId('dish-picker')).toBeVisible();
    await page.getByTestId('picker-dish-100').click();

    await expect(page.getByTestId('screen-diet').getByText('Bolognese')).toBeVisible();
    await expect(dayCalories(page)).toHaveText('913');
    expect((await todaysMeals(page)).breakfast).toEqual([expect.objectContaining({ dishId: 100, servingsEaten: 1 })]);
});

test('a meal is checked off as eaten, and Start counts it', async ({ page }) => {
    await openApp(page, LUNCH_TODAY);
    await openTab(page, 'planner', 'screen-diet');
    // On the web a real switch lies over the box, so the iPhone gives a haptic tick: the finger hits it.
    await page.getByTestId('screen-diet').getByRole('switch', { name: 'Not eaten' }).click();
    await expect(page.getByTestId('screen-diet').getByRole('checkbox', { name: 'Eaten' })).toBeVisible();
    expect((await todaysMeals(page)).lunch?.[0]?.consumedAt).toEqual(expect.any(String));

    await openTab(page, 'home', 'screen-dashboard');
    await expect(page.getByTestId('screen-dashboard').getByText('All meals checked off.')).toBeVisible();
});

test('the week is ticked off in one go after asking, and the stock gives up what the meals used', async ({ page }) => {
    // 1.2 kg pasta in stock; lunch and dinner today are each one portion of a Bolognese for 4 (125 g pasta each).
    const pasta = { ...PASTA, gramsInStock: 1200 };
    const meal = (entryId: string) => ({ entryId, dishId: 100, servingsEaten: 1, consumedAt: null });
    await openApp(page, { ingredients: [pasta, SAUCE, MINCE], dishes: [BOLOGNESE], mealsByDayOffset: { 0: { lunch: [meal('e1')], dinner: [meal('e2')] } } });
    await openTab(page, 'planner', 'screen-diet');

    // The target card shows the week, and its button ticks off every meal of it, after asking.
    await page.getByTestId('planner-view-week').click();
    await page.getByTestId('screen-diet').getByRole('switch', { name: 'Tick off week' }).click();
    await expect(page.getByText('All 2 meals of this week will be ticked off as eaten (2 of them still open)', { exact: false })).toBeVisible();
    await page.getByTestId('alert-confirm').click();
    // Every meal is ticked now, so the button offers to reopen the week.
    await expect(page.getByTestId('screen-diet').getByRole('checkbox', { name: 'Reopen week' })).toBeVisible();

    const meals = await todaysMeals(page);
    expect([meals.lunch?.[0]?.consumedAt, meals.dinner?.[0]?.consumedAt]).toEqual([expect.any(String), expect.any(String)]);
    const ingredients = await stored<{ id: number; gramsInStock: number }[]>(page, '@fit_fuel_ingredients');
    expect(ingredients?.find(item => item.id === PASTA.id)?.gramsInStock).toBe(950);
});

// A sheet sliding up from the bottom closes with a swipe down from its top (#348).
test('the meal sheet closes with a swipe down, and springs back from a short one', async ({ page }) => {
    await openApp(page, LUNCH_TODAY);
    await openTab(page, 'planner', 'screen-diet');
    await page.getByTestId('planned-meal-open').click();
    const sheet = page.getByTestId('portion-sheet');
    await settled(sheet);
    await swipeDown(page, sheet, 40);
    await page.waitForTimeout(400);
    await expect(sheet).toBeVisible();
    await expect(page.getByTestId('portion-value')).toBeInViewport();
    await swipeDown(page, sheet, 250);
    await expect(sheet).toBeHidden();
    // Nothing changed: still one portion.
    await expect(page.getByTestId('portion-badge')).toHaveText('1×');
});

test('a swipe down in the middle of a sheet leaves it open (#357)', async ({ page }) => {
    await openApp(page, LUNCH_TODAY);
    await openTab(page, 'planner', 'screen-diet');
    await page.getByTestId('planned-meal-open').click();
    const sheet = page.getByTestId('portion-sheet');
    await settled(sheet);
    await swipeDown(page, sheet, 200, 200);
    await page.waitForTimeout(400);
    await expect(page.getByTestId('portion-value')).toBeInViewport();
});

test('the portion dialog sets the portions in steps of 0.1', async ({ page }) => {
    await openApp(page, LUNCH_TODAY);
    await openTab(page, 'planner', 'screen-diet');
    await page.getByTestId('portion-badge').click();
    await settled(page.getByTestId('portion-slider'));
    await expect(page.getByTestId('portion-value')).toHaveText('1x');

    await page.getByLabel('0.1 portions more').click();
    await page.getByLabel('0.1 portions more').click();
    await expect(page.getByTestId('portion-value')).toHaveText('1.2x');
    await page.getByTestId('portion-save').click();

    await expect(page.getByTestId('portion-badge')).toHaveText('1.2×');
    // 912.5 kcal × 1.2
    await expect(dayCalories(page)).toHaveText('1,095');
    expect((await todaysMeals(page)).lunch?.[0]?.servingsEaten).toBe(1.2);
});

test('dragging the portion slider to the right gives more portions', async ({ page }) => {
    await openApp(page, LUNCH_TODAY);
    await openTab(page, 'planner', 'screen-diet');
    await page.getByTestId('portion-badge').click();
    await settled(page.getByTestId('portion-slider'));
    await swipe(page, page.getByTestId('portion-slider'), 120, { from: 0.3 });
    await expect(page.getByTestId('portion-value')).not.toHaveText('1x');
    const portions = parseFloat(await page.getByTestId('portion-value').innerText());
    expect(portions).toBeGreaterThan(1);
});

test('one meal is fine-tuned without changing the dish, and the shopping list follows', async ({ page }) => {
    await openApp(page, LUNCH_TODAY);
    await openTab(page, 'planner', 'screen-diet');
    // A tap on the meal itself opens the dialog, as the badge does.
    await page.getByTestId('planned-meal-open').click();
    await settled(page.getByTestId('tuning-grams-1'));

    // 80 g pasta instead of 125 g, and no mince.
    await page.getByTestId('tuning-grams-1').fill('80');
    await page.getByLabel('Leave out Mince').click();
    await expect(page.getByText('changed').first()).toBeVisible();
    await page.getByTestId('portion-save').click();

    await expect(page.getByTestId('meal-tuned')).toBeVisible();
    // 80 g pasta (280 kcal) + 200 g sauce (100 kcal).
    await expect(dayCalories(page)).toHaveText('380');
    expect((await todaysMeals(page)).lunch?.[0]?.tuning).toEqual({ 1: 80, 3: 0 });
    const dishes = await stored<{ ingredients: unknown }[]>(page, '@fit_fuel_dishes');
    expect(dishes?.[0]?.ingredients).toEqual(BOLOGNESE.ingredients);

    // The one planned portion buys its 80 g pasta.
    await openTab(page, 'cart', 'screen-cart');
    const cart = page.getByTestId('screen-cart');
    await expect(cart.getByText('need 80 g', { exact: false })).toBeVisible();
    await expect(cart.getByText('Mince')).toHaveCount(0);

    // "As in the dish" undoes it.
    await openTab(page, 'planner', 'screen-diet');
    await page.getByTestId('portion-badge').click();
    await page.getByText('As in the dish').click();
    await page.getByTestId('portion-save').click();
    await expect(page.getByTestId('meal-tuned')).toHaveCount(0);
    await expect(dayCalories(page)).toHaveText('913');
});

test('a one-off meal counts towards the day but not the shopping list', async ({ page }) => {
    await openApp(page, KITCHEN);
    await openTab(page, 'planner', 'screen-diet');
    await page.getByTestId('slot-add-dish').nth(2).click();
    await page.getByTestId('picker-one-off').click();
    // The picker slides away first; while it is still there, its focus trap can take the typing.
    await expect(page.getByTestId('dish-picker')).toHaveCount(0);
    await settled(page.getByTestId('one-off-name'));
    await page.getByTestId('one-off-name').fill('Döner at the station');
    await expect(page.getByTestId('one-off-name')).toHaveValue('Döner at the station');
    await page.getByTestId('one-off-calories').fill('750');
    await expect(page.getByTestId('one-off-calories')).toHaveValue('750');
    await page.getByTestId('one-off-save').click();

    await expect(page.getByTestId('screen-diet').getByText('Döner at the station')).toBeVisible();
    await expect(page.getByTestId('meal-oneOff')).toBeVisible();
    await expect(dayCalories(page)).toHaveText('750');
    expect((await todaysMeals(page)).dinner?.[0]?.oneOff).toMatchObject({ name: 'Döner at the station', calories: 750 });

    await openTab(page, 'cart', 'screen-cart');
    await expect(page.getByTestId('screen-cart').getByText('Nothing to buy!')).toBeVisible();
});

test('a swipe on the row of days turns the week, the arrows too', async ({ page }) => {
    await openApp(page);
    await openTab(page, 'planner', 'screen-diet');
    const days = page.getByTestId('swipe-page-current');
    const thisWeek = await days.textContent() ?? '';

    await swipe(page, page.getByTestId('week-swipe-area'), -200, { from: 0.8 });
    await expect(days).not.toHaveText(thisWeek);
    const nextWeek = await days.textContent() ?? '';

    await swipe(page, page.getByTestId('week-swipe-area'), 200, { from: 0.2 });
    await expect(days).toHaveText(thisWeek);

    await page.getByLabel('Next week').click();
    await expect(days).toHaveText(nextWeek);
    await page.getByLabel('Previous week').click();
    await expect(days).toHaveText(thisWeek);

    // A short drag springs back.
    await swipe(page, page.getByTestId('week-swipe-area'), -25, { from: 0.5 });
    await expect(days).toHaveText(thisWeek);
});

// A new snack comes after dinner and is dragged by its heading to between the main meals (#345).
test('a snack is dragged from after dinner to between breakfast and lunch, and keeps its place', async ({ page }) => {
    await openApp(page, LUNCH_TODAY);
    await openTab(page, 'planner', 'screen-diet');
    await page.getByLabel('Add snack').click();
    await settled(page.getByTestId('add-snack-day'));
    await page.getByTestId('add-snack-day').click();
    // Once the sheet is gone the focus goes back to the line that opened it, which can scroll the page.
    await expect(page.getByTestId('add-snack-sheet')).toHaveCount(0);
    const snack = page.getByTestId('slot-heading-snack1');
    await settled(snack);
    const slotOrder = () => page.getByTestId(/^slot-(breakfast|lunch|dinner|snack\d+)$/).evaluateAll(
        elements => elements.map(element => element.getAttribute('data-testid')),
    );
    expect(await slotOrder()).toEqual(['slot-breakfast', 'slot-lunch', 'slot-dinner', 'slot-snack1']);

    // The slots start below the targets on this small screen: scrolled until the snack is just above the bar.
    await page.getByTestId('planner-scroll').evaluate(element => { element.scrollTop = 0; });
    await page.getByTestId('slot-snack1').evaluate(element => element.scrollIntoView({ block: 'end' }));
    await settled(snack);
    // Up past dinner and lunch, to just under breakfast.
    const lunchTop = (await page.getByTestId('slot-lunch').boundingBox())?.y ?? 0;
    const snackTop = (await page.getByTestId('slot-snack1').boundingBox())?.y ?? 0;
    await longPressDrag(page, snack, lunchTop - snackTop - 10);
    await expect.poll(slotOrder).toEqual(['slot-breakfast', 'slot-snack1', 'slot-lunch', 'slot-dinner']);
    const key = `@fit_fuel_dynamic_slots_${await dayKey(page, 0)}`;
    expect(await stored<string[]>(page, key)).toEqual(['breakfast', 'snack1', 'lunch', 'dinner', 'supplements']);

    // It stays there after the app opens again.
    await page.reload();
    await openTab(page, 'planner', 'screen-diet');
    await expect.poll(slotOrder).toEqual(['slot-breakfast', 'slot-snack1', 'slot-lunch', 'slot-dinner']);
});

// Chosen in the sheet, no dragging is needed.
test('a snack is added right after breakfast', async ({ page }, testInfo) => {
    await openApp(page, { ...LUNCH_TODAY, storage: { '@app_language': 'de' } });
    await openTab(page, 'planner', 'screen-diet');
    await page.getByTestId('planner-add-snack').click();
    await settled(page.getByTestId('add-snack-after-breakfast'));
    await page.getByTestId('add-snack-after-breakfast').click();
    await testInfo.attach('add-snack', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('add-snack-day').click();
    const key = `@fit_fuel_dynamic_slots_${await dayKey(page, 0)}`;
    await expect.poll(() => stored<string[]>(page, key)).toEqual(['breakfast', 'snack1', 'lunch', 'dinner', 'supplements']);
});

// Added to the whole week, a snack is deleted day by day (#367).
test('a snack is added to the whole week, and deleting it leaves the other days alone', async ({ page }) => {
    await openApp(page, KITCHEN);
    await openTab(page, 'planner', 'screen-diet');
    await page.getByLabel('Add snack').click();
    await settled(page.getByTestId('add-snack-week'));
    await page.getByTestId('add-snack-week').click();
    await expect(page.getByTestId('slot-snack1')).toBeVisible();
    const daysWithSnack = async (): Promise<number> => Object.entries(await storedEntries(page))
        .filter(([key, value]) => key.startsWith('@fit_fuel_dynamic_slots_') && value.includes('snack1')).length;
    await expect.poll(daysWithSnack).toBe(7);

    await page.getByLabel('Delete snack').click();
    await page.getByTestId('alert-confirm').click();
    await expect(page.getByTestId('slot-snack1')).toHaveCount(0);
    await expect.poll(daysWithSnack).toBe(6);
});
