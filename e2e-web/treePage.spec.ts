/**
 * The tree's page with its real storage (#563, ADR 0080): the seed is chosen once, waterings are kept, and growth
 * from another device is played. Its small tile on Start leads there, and the card while no seed is planted.
 */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { dayKey, openApp, shownBefore, stored } from './app';

type Entries = Record<string, unknown>;
interface Watering { date: string; points: number }

const openTree = async (page: Page): Promise<void> => {
    await expect(page.getByTestId('startup-overlay')).toHaveCount(0);
    // Planted, Start waters by itself (treeCard.spec.ts); its small tile leads to the page.
    await page.getByTestId('tree-tile').or(page.getByTestId('tree-card-choose')).click();
    await expect(page.getByTestId('screen-tree')).toBeVisible();
};
const TILE = { '@fit_fuel_setting_home_cards': { order: ['tree'], hidden: [], compact: ['tree'], active: [] } };
const openPage = async (page: Page, entries: Entries = {}): Promise<void> => {
    await openApp(page, { storage: { ...(entries['@fit_fuel_tree_plantings'] ? TILE : {}), ...entries } });
    await openTree(page);
};
const PLANTED = { '@fit_fuel_tree_plantings': { phone: { seed: 'curl', plantedAt: '2026-12-01T08:00:00.000Z' } } };
const pouredBefore = (points: number): Entries => ({ '@fit_fuel_tree_waterings': { '2026-12-02_phone': { date: '2026-12-02', points } } });
const metres = (page: Page) => page.getByTestId('tree-metres');

test('a seed is chosen from the sack, looked at, planted and watered, and stays', async ({ page }) => {
    await openPage(page);
    await page.getByTestId('seed-sack').click();
    await page.getByTestId('seed-lantern').click();
    await expect(page.getByTestId('seed-name')).toHaveText('Lantern tree');
    await page.getByTestId('look-moon').click();
    await expect(page.getByTestId('seed-name')).toHaveText('Moon tree');
    expect(await stored(page, '@fit_fuel_tree_plantings')).toBeNull();
    await page.getByTestId('plant-seed').click();
    await expect(page.getByTestId('seed-choice')).toHaveCount(0);
    expect(Object.values(await stored<Record<string, { seed: string }>>(page, '@fit_fuel_tree_plantings') ?? {}).map(({ seed }) => seed)).toEqual(['moon']);

    // The day earns points from now on: 20 at most, as nothing was entered yet.
    const scene = page.getByTestId('screen-tree');
    await expect(scene.getByTestId('tree-waiting')).toHaveText('20 points');
    await scene.getByTestId('tree-tap').click();
    await expect(scene.getByTestId('tree-metres')).toHaveText('0.20 m');
    const today = await dayKey(page, 0);
    expect(Object.values(await stored<Record<string, Watering>>(page, '@fit_fuel_tree_waterings') ?? {})).toEqual([{ date: today, points: 20 }]);

    // Opened again, there is nothing to choose any more, and the same points do not wait twice. Start shows the same tree.
    await page.reload();
    await expect(metres(page)).toHaveText('0.20 m');
    await expect(page.getByTestId('tree-scene').getByText('Today +0.20 m')).toBeVisible();
    await expect(page.getByTestId('tree-waiting')).toHaveText('');
    await expect(page.getByTestId('tree-card-choose')).toHaveCount(0);
});

test('growth from another device is played, a new stage with its name', async ({ page }) => {
    await openPage(page, { ...PLANTED, ...pouredBefore(560), ...shownBefore(470) });
    await expect(metres(page)).toHaveText('4.70 m');
    await expect(page.getByTestId('tree-title')).toContainText('Seedling');
    await expect(page.getByTestId('tree-title')).toHaveCSS('opacity', '1');
    await expect(metres(page)).toHaveText('5.60 m');
    await expect(page.getByTestId('tree-title')).toHaveCSS('opacity', '0');

    // Seen once, it is not played again.
    await page.reload();
    await openTree(page);
    await expect(metres(page)).toHaveText('5.60 m');
});

test('a page left in the middle of a change plays it again', async ({ page }) => {
    await openPage(page, { ...PLANTED, ...pouredBefore(560), ...shownBefore(470) });
    await expect(page.locator('.tree-fall').first()).toBeAttached();
    await page.reload();
    await openTree(page);
    await expect(metres(page)).toHaveText('4.70 m');
    await expect(page.getByTestId('tree-title')).toHaveCSS('opacity', '1');
});

test('a tap pours the waiting points along with the growth not seen yet', async ({ page }) => {
    // Today earns 20 by itself: nothing was entered, and the cards assume the rest (ADR 0086).
    const points = { '2026-12-02': 100, '2026-12-01': 20, '2026-12-03': 100, '2026-12-04': 100, '2026-12-05': 100, '2026-12-06': 100, '2026-12-07': 100, '2026-12-08': 60 };
    await openPage(page, { ...PLANTED, ...pouredBefore(630), ...shownBefore(600), '@fit_fuel_tree_points': points });
    await expect(page.getByTestId('tree-waiting')).toHaveText('70 points');
    await page.getByTestId('tree-tap').click();
    await expect(metres(page)).toHaveText('7.00 m');
    expect((await stored<Record<string, Watering>>(page, '@fit_fuel_tree_waterings'))?.['2026-12-02_phone']?.points).toBe(630);
});

test('the small tile leads to the tree, and after the watering back to Start (#618)', async ({ page }) => {
    await openApp(page, { storage: { ...PLANTED, ...TILE } });
    await expect(page.getByTestId('tree-tile')).toContainText('20 points waiting');
    await openTree(page);
    await page.getByTestId('tree-tap').click();
    await expect(metres(page)).toHaveText('0.20 m');
    await page.getByTestId('tree-back').click();
    await expect(page.getByTestId('screen-tree')).toHaveCount(0);
    await expect(page.getByTestId('tree-tile')).toContainText('0.20 m');
});
