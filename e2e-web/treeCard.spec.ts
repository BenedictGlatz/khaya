// The tree on Start (#563): the points of the day reach it while Start is open, and say what smoking took away (#568).
import { expect, test } from '@playwright/test';
import { dayKey, openApp, stored } from './app';

const PLANTED = { '@fit_fuel_tree_plantings': { phone: { seed: 'moon', plantedAt: '2026-12-01T08:00:00.000Z' } } };
const cards = (shown: string[], active: string[]) => ({
    '@fit_fuel_setting_home_cards': { order: ['tree', ...shown], hidden: [], compact: [], active },
});

test('what is ticked off on Start gives points at once', async ({ page }) => {
    await openApp(page, { storage: { ...PLANTED, ...cards(['contacts'], ['contacts']) } });
    const waiting = page.getByTestId('tree-card-waiting');
    await expect(waiting).toBeVisible();
    const before = Number.parseInt(await waiting.innerText(), 10);
    await page.getByTestId('contacts-tick').click();
    await expect.poll(async () => Number.parseInt(await waiting.innerText(), 10)).toBeGreaterThan(before);
});

test('a day with smoking gives nothing, says what it would have been, and can be taken back', async ({ page }) => {
    await openApp(page, { storage: { ...PLANTED, ...cards(['smoking'], []) } });
    await expect(page.getByTestId('tree-card-waiting')).toBeVisible();
    await page.getByTestId('smoking-tick').click();
    await expect(page.getByText(/Today would have given \d+ points/)).toBeVisible();
    await expect(page.getByTestId('tree-card-waiting')).toHaveCount(0);
    await page.getByTestId('smoking-tick').click();
    await expect(page.getByTestId('tree-card-waiting')).toBeVisible();
    await expect(page.getByText(/Today would have given/)).toHaveCount(0);
});

test('a smoke-free month gives the missed points back, once (#568)', async ({ page }) => {
    const daily = Object.fromEntries(await Promise.all(Array.from({ length: 10 }, async (_unused, back) => [await dayKey(page, -33 - back), { smokeFree: false, missedPoints: 60 }])));
    await openApp(page, { storage: { ...PLANTED, '@fit_fuel_daily_data': daily, ...cards(['smoking'], []) } });
    await expect(page.getByTestId('smoking-status')).toHaveText('A month smoke-free! Your tree gets 600 points back.');
    expect((await stored<Record<string, number>>(page, '@fit_fuel_tree_points'))?.smokeFree).toBe(600);
    await expect.poll(async () => Number.parseInt((await page.getByTestId('tree-card-waiting').innerText()).replace(/\D/g, ''), 10)).toBeGreaterThan(600);
});

test('alcohol says what the day counts for the tree', async ({ page }) => {
    await openApp(page, { storage: { ...PLANTED, ...cards(['alcohol'], ['alcohol']) } });
    await expect(page.getByTestId('alcohol-tree')).toHaveCount(0);
    for (let wine = 0; wine < 3; wine++) await page.getByTestId('alcohol-wine').click();
    await expect(page.getByTestId('alcohol-tree')).toHaveText('Today counts half for your tree.');
});

test('the card says where the points come from, and leads to the month and to the tree (#563)', async ({ page }) => {
    await openApp(page, { storage: { ...PLANTED, '@fit_fuel_tree_points': { '2026-12-10': 64 } } });
    await expect(page.getByTestId('tree-card-points')).toHaveText('Today 20 points');
    await expect(page.getByTestId('tree-card-parts').getByTestId('points-part-food')).toContainText(/0\/\d+/);
    await page.getByTestId('tree-card-open').click();
    await expect(page.getByTestId('points-day-number')).toHaveText('20');
    await expect(page.getByTestId('points-day').getByTestId('points-part-food')).toBeVisible();
    await page.getByTestId('points-open-tree').click();
    await expect(page.getByTestId('screen-tree')).toBeVisible();
    await page.getByTestId('tree-points').click();
    // The same page again, not a second one on top, so that one step back leads to Start.
    await expect(page.getByTestId('screen-points')).toBeVisible();
    await expect(page.getByTestId('screen-tree')).toHaveCount(0);
    await page.getByTestId('points-back').click();
    await expect(page.getByTestId('tree-card')).toBeInViewport();
});
