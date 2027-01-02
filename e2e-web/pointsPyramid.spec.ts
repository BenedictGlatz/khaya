/** The points pyramid (#623): the question mark on the tree card, the sheet with its layers, and what it says when points do not count. */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { openApp, settled, swipeDown } from './app';
import { ORDINARY_DAY, openPointsDay, openPyramid } from './pointsDay';

const label = (page: Page, testID: string) => expect(page.getByTestId(testID));
const wine = [1, 2, 3].map(number => ({ id: `wine${number}`, drink: 'wine' }));

test('the question mark opens the pyramid, whose numbers are those of the tree card', async ({ page }, testInfo) => {
    await openPointsDay(page);
    await label(page, 'points-help').toHaveAccessibleName('How today’s points come about');
    const target = await page.getByTestId('points-help').boundingBox();
    expect(target?.width).toBeGreaterThanOrEqual(44);
    expect(target?.height).toBeGreaterThanOrEqual(44);
    await openPyramid(page);
    await label(page, 'tree-card-points').toHaveText('Today 74 points');
    await label(page, 'pyramid-total').toHaveText('74');
    await label(page, 'pyramid-movement').toHaveAccessibleName('Movement, 32 of 40');
    await label(page, 'pyramid-food').toHaveAccessibleName('Meals, 19 of 25');
    await label(page, 'pyramid-sleep').toHaveAccessibleName('Sleep, 18 of 20');
    await label(page, 'pyramid-contacts').toHaveAccessibleName('Contacts, 0 of 15');
    await label(page, 'pyramid-bonus').toHaveAccessibleName('Bonus, sauna: 5 of 5');
    await label(page, 'pyramid-water').toHaveAccessibleName('Water, 2.5 of 1.5 l');
    await expect(page.getByTestId('pyramid-note')).toHaveCount(0);
    await testInfo.attach('pyramid', { body: await page.screenshot(), contentType: 'image/png' });
    // The page with the points did not open below it.
    await page.getByTestId('pyramid-close').click();
    await expect(page.getByTestId('points-pyramid')).toHaveCount(0);
    await expect(page.getByTestId('tree-card')).toBeInViewport();
});

test('a tap on a layer opens what it consists of, and another closes it again', async ({ page }, testInfo) => {
    await openPointsDay(page);
    await openPyramid(page);
    const closed = (await page.getByTestId('points-pyramid').boundingBox())?.height ?? 0;
    const movement = page.getByTestId('pyramid-movement');
    await expect(movement).toHaveAttribute('aria-expanded', 'false');
    await movement.click();
    await expect(movement).toHaveAttribute('aria-expanded', 'true');
    await label(page, 'pyramid-row-training').toHaveAccessibleName('Training, 20 of 20');
    await label(page, 'pyramid-row-steps').toHaveAccessibleName('Steps, 4,200 of 9,000, 7 of 15');
    await settled(page.getByTestId('pyramid-row-heart'));
    await testInfo.attach('movement', { body: await page.screenshot(), contentType: 'image/png' });

    await page.getByTestId('pyramid-contacts').click();
    await label(page, 'pyramid-row-contacts').toHaveAccessibleName('Friends or family, no');
    await expect(page.getByTestId('pyramid-row-steps')).toHaveCount(0);
    await settled(page.getByTestId('pyramid-row-contacts'));
    expect((await page.getByTestId('pyramid-row-contacts').boundingBox())?.width).toBeGreaterThan(270);
    await page.getByTestId('pyramid-contacts').click();
    await expect(page.getByTestId('pyramid-row-contacts')).toHaveCount(0);
    expect((await page.getByTestId('points-pyramid').boundingBox())?.height).toBeCloseTo(closed, 0);
});

test('it scrolls on a small phone, and a swipe down closes it', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await openPointsDay(page);
    await openPyramid(page);
    await page.getByTestId('pyramid-movement').click();
    const water = page.getByTestId('pyramid-water');
    await settled(water);
    await page.getByTestId('pyramid-scroll').evaluate((element) => { element.scrollTop = element.scrollHeight; });
    await expect(water).toBeInViewport({ ratio: 1 });
    await expect(page.getByTestId('pyramid-total')).toBeInViewport({ ratio: 1 });
    await swipeDown(page, page.getByTestId('points-pyramid'), 300);
    await expect(page.getByTestId('points-pyramid')).toHaveCount(0);
});

for (const { name, day, note, block, said } of [
    { name: 'too little water', day: { waterGlasses: 3 }, note: '0.75 l more water, then all points count.', block: 'water', said: 'Water, 0.75 of 1.5 l' },
    { name: 'alcohol', day: { alcoholDrinks: wine }, note: 'Because of alcohol only 50 % of the points count.', block: 'alcohol', said: 'Alcohol, counts 50 %' },
    { name: 'smoking', day: { smokeFree: false }, note: 'Smoked today, so no points count.', block: 'smokeFree', said: 'Smoke-free, not today' },
]) {
    test(`it says what took points: ${name}`, async ({ page }) => {
        await openPointsDay(page, { day: { ...ORDINARY_DAY, ...day } });
        await openPyramid(page);
        await label(page, 'pyramid-note').toHaveText(note);
        await label(page, `pyramid-${block}`).toHaveAccessibleName(said);
    });
}

test('a day without an entry counts what the cards take as reached, and parts that are not counted are left out', async ({ page }) => {
    await openPointsDay(page, { day: {}, calories: 0, hasTrained: false, hasWeek: false, active: [], hidden: ['heart'] });
    await openPyramid(page);
    await label(page, 'pyramid-total').toHaveText('44');
    await expect(page.getByTestId('pyramid-note')).toHaveCount(0);
    await label(page, 'pyramid-water').toHaveAccessibleName('Water, reached');
    await label(page, 'pyramid-bonus').toHaveAccessibleName('Bonus: a sauna gives up to 5');
    await page.getByTestId('pyramid-movement').click();
    await label(page, 'pyramid-row-steps').toHaveAccessibleName(/^Steps, by itself, \d+ of \d+$/);
    await expect(page.getByTestId('pyramid-row-heart')).toHaveCount(0);
    await expect(page.getByTestId('pyramid-sleep')).toHaveCount(0);
});

test('the page with the points has it too', async ({ page }) => {
    await openPointsDay(page);
    await page.getByTestId('tree-card-points').click();
    await page.getByTestId('screen-points').getByTestId('points-help').click();
    await settled(page.getByTestId('pyramid-movement'));
    await label(page, 'pyramid-total').toHaveText('74');
});

test('without a planted tree there is no question mark', async ({ page }) => {
    await openApp(page);
    await expect(page.getByTestId('tree-card-choose')).toBeVisible();
    await expect(page.getByTestId('points-help')).toHaveCount(0);
});
