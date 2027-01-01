// The tree on Start (#563): the points of the day reach it while Start is open, and say what smoking took away (#568).
import { expect, test } from '@playwright/test';
import { openApp } from './app';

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

test('alcohol says what the day counts for the tree', async ({ page }) => {
    await openApp(page, { storage: { ...PLANTED, ...cards(['alcohol'], ['alcohol']) } });
    await expect(page.getByTestId('alcohol-tree')).toHaveCount(0);
    for (let wine = 0; wine < 3; wine++) await page.getByTestId('alcohol-wine').click();
    await expect(page.getByTestId('alcohol-tree')).toHaveText('Today counts half for your tree.');
});

test('the points of today lead to the month, from Start and from the tree (#563)', async ({ page }) => {
    await openApp(page, { storage: { ...PLANTED, '@fit_fuel_tree_points': { '2026-12-10': 64 } } });
    await expect(page.getByTestId('tree-card-points')).toHaveText('Today 20 points');
    await page.getByTestId('tree-card-points').click();
    await expect(page.getByTestId('points-of-day')).toHaveText('20');
    await expect(page.getByTestId('points-note')).toContainText('Without an entry');
    await page.getByTestId('points-back').click();
    await page.getByTestId('tree-card-open').click();
    await page.getByTestId('tree-points').click();
    await expect(page.getByTestId('screen-points')).toBeVisible();
    await page.getByTestId('points-back').click();
    await expect(page.getByTestId('screen-tree')).toBeVisible();
});
