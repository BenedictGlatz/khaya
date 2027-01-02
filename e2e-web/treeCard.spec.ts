// The tree on Start (#563): a tap waters it right there (#618), the points of the day reach it while Start is open, and it
// says what smoking took away (#568).
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { dayKey, openApp, openTab, settled, store, stored, swipe } from './app';

const planted = (seed: string) => ({ '@fit_fuel_tree_plantings': { phone: { seed, plantedAt: '2026-12-01T08:00:00.000Z' } } });
const PLANTED = planted('moon');
const poured = (points: number) => ({ '2026-12-02_phone': { date: '2026-12-02', points } });
// Days of up to 100 points that together make a sum. Today gives 20 more by itself: nothing is entered yet (ADR 0086).
const earned = (sum: number): Record<string, number> => Object.fromEntries(
    Array.from({ length: Math.ceil(sum / 100) }, (_unused, index) => [`2026-${11 - Math.floor(index / 28)}-${String(28 - (index % 28)).padStart(2, '0')}`, Math.min(100, sum - index * 100)]),
);
const treeWith = (points: number, height = 0, seed = 'moon') => ({
    ...planted(seed), '@fit_fuel_tree_waterings': poured(height), '@fit_fuel_tree_points': earned(height + points - 20),
});
const waitingOn = (page: Page) => page.getByTestId('tree-waiting');
const metres = (page: Page) => page.getByTestId('tree-metres');
const tree = (page: Page) => page.getByTestId('tree-tap');
// The height this device notes once the tree has come to rest: a reload before that plays the growth again (ADR 0080).
const shownAs = (page: Page, heightCm: number): Promise<void> => expect.poll(() => page.evaluate(() => localStorage.getItem('@app_tree_shown'))).toContain(`:${heightCm}`);
const pouredToday = async (page: Page): Promise<number> => {
    const today = await dayKey(page, 0);
    const waterings = await stored<Record<string, { date: string; points: number }>>(page, '@fit_fuel_tree_waterings');
    return Object.values(waterings ?? {}).filter(({ date }) => date === today).reduce((sum, { points }) => sum + points, 0);
};
const cards = (shown: string[], active: string[]) => ({
    '@fit_fuel_setting_home_cards': { order: ['tree', ...shown], hidden: [], compact: [], active },
});

test('what is ticked off on Start gives points at once', async ({ page }) => {
    await openApp(page, { storage: { ...PLANTED, ...cards(['contacts'], ['contacts']) } });
    const waiting = waitingOn(page);
    await expect(waiting).toHaveText(/^\d+ points$/);
    const before = Number.parseInt(await waiting.innerText(), 10);
    await page.getByTestId('contacts-tick').click();
    await expect.poll(async () => Number.parseInt(await waiting.innerText(), 10)).toBeGreaterThan(before);
});

test('a day with smoking gives nothing, says what it would have been, and can be taken back', async ({ page }) => {
    await openApp(page, { storage: { ...PLANTED, ...cards(['smoking'], ['smoking']) } });
    await expect(waitingOn(page)).toHaveText(/^\d+ points$/);
    await page.getByTestId('smoking-smoked').click();
    await expect(page.getByText(/Today would have given \d+ points/)).toBeVisible();
    await expect(waitingOn(page)).toHaveText('');
    await page.getByTestId('smoking-tick').click();
    await expect(waitingOn(page)).toHaveText(/^\d+ points$/);
    await expect(page.getByText(/Today would have given/)).toHaveCount(0);
});

test('a smoke-free month gives the missed points back, once (#568)', async ({ page }) => {
    const daily = Object.fromEntries(await Promise.all(Array.from({ length: 10 }, async (_unused, back) => [await dayKey(page, -33 - back), { smokeFree: false, missedPoints: 60 }])));
    await openApp(page, { storage: { ...PLANTED, '@fit_fuel_daily_data': daily, ...cards(['smoking'], []) } });
    await expect(page.getByTestId('passive-smoking')).toContainText('+600 points');
    expect((await stored<Record<string, number>>(page, '@fit_fuel_tree_points'))?.smokeFree).toBe(600);
    await expect.poll(async () => Number.parseInt((await waitingOn(page).innerText()).replace(/\D/g, ''), 10)).toBeGreaterThan(600);
});

test('alcohol says what the day counts for the tree', async ({ page }) => {
    await openApp(page, { storage: { ...PLANTED, ...cards(['alcohol'], ['alcohol']) } });
    await expect(page.getByTestId('alcohol-tree')).toHaveCount(0);
    for (let wine = 0; wine < 3; wine++) await page.getByTestId('alcohol-wine').click();
    await expect(page.getByTestId('alcohol-tree')).toHaveText('Today counts half for your tree.');
});

test('the heading leads to where the points come from, and from there to the tree (#563)', async ({ page }) => {
    await openApp(page, { storage: { ...PLANTED, '@fit_fuel_tree_points': { '2026-12-10': 64 } } });
    await expect(page.getByTestId('tree-card-points')).toHaveText('Today 20 points');
    await page.getByTestId('tree-card-points').click();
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

test('a tap waters the tree on Start, and more on the same day adds up (#618)', async ({ page }) => {
    await openApp(page, { storage: treeWith(50, 1200) });
    await expect(waitingOn(page)).toHaveText('50 points');
    await expect(page.getByText('Tap the tree to water it.')).toHaveCSS('opacity', '1');
    await tree(page).click();
    await expect(metres(page)).toHaveText('12.50 m');
    await expect(page.getByText('Today +0.50 m')).toBeVisible();
    await expect(waitingOn(page)).toHaveText('');
    await expect(page.getByText('Tap the tree to water it.')).toHaveCSS('opacity', '0');
    expect(await pouredToday(page)).toBe(50);
    // Nothing opened.
    await expect(page.getByTestId('screen-dashboard')).toBeInViewport();

    await shownAs(page, 1250);
    await store(page, '@fit_fuel_tree_points', earned(1200 + 50));
    await page.reload();
    await expect(waitingOn(page)).toHaveText('20 points');
    await tree(page).click();
    await expect(metres(page)).toHaveText('12.70 m');
    await expect(page.getByText('Today +0.70 m')).toBeVisible();
});

test('a double tap counts once, and without waiting points a tap changes nothing (#618)', async ({ page }) => {
    await openApp(page, { storage: treeWith(50, 1200) });
    await expect(waitingOn(page)).toHaveText('50 points');
    await tree(page).dblclick();
    await expect(metres(page)).toHaveText('12.50 m');
    await expect(waitingOn(page)).toHaveText('');
    await tree(page).click();
    await page.waitForTimeout(1000);
    await expect(metres(page)).toHaveText('12.50 m');
    expect(await pouredToday(page)).toBe(50);
});

for (const [seed, height, stage] of [['moon', 470, 'Seedling'], ['curl', 2080, 'Sapling'], ['lantern', 4680, 'Young tree']] as const) {
    test(`a new stage of the ${seed} tree plays in the card, with its name (#618)`, async ({ page }) => {
        await openApp(page, { storage: treeWith(60, height, seed) });
        await expect(waitingOn(page)).toHaveText('60 points');
        await tree(page).click();
        await expect(page.locator('.tree-fall').first()).toBeAttached();
        await expect(page.getByTestId('tree-title')).toContainText(stage);
        await expect(page.getByTestId('tree-title')).toHaveCSS('opacity', '1');
        await expect(page.getByTestId('tree-title')).toHaveCSS('opacity', '0');
        await expect(metres(page)).toHaveText(`${((height + 60) / 100).toFixed(2)} m`);
    });
}

test('scrolling Start, swiping to a tab and dragging with a mouse do not water (#618)', async ({ page }) => {
    await openApp(page, { storage: treeWith(50, 1200) });
    await expect(waitingOn(page)).toHaveText('50 points');
    const width = page.viewportSize()?.width ?? 390;
    await swipe(page, tree(page), -width * 0.6, { from: 0.8 });
    await expect.poll(async () => Math.round((await page.getByTestId('screen-dishes').boundingBox())?.x ?? -1)).toBe(0);
    await swipe(page, page.getByTestId('screen-dishes'), width * 0.6, { from: 0.2 });
    await expect.poll(async () => Math.round((await page.getByTestId('screen-dashboard').boundingBox())?.x ?? -1)).toBe(0);
    await settled(tree(page));

    const box = await tree(page).boundingBox();
    if (!box) throw new Error('The tree is not on the screen.');
    await page.mouse.move(box.x + box.width / 2, box.y + 250);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y + 200, { steps: 5 });
    await page.mouse.up();
    await page.waitForTimeout(500);
    await expect(waitingOn(page)).toHaveText('50 points');
    expect(await pouredToday(page)).toBe(0);
});

test('growth from another device waits until the card is looked at, and plays once (#618)', async ({ page }) => {
    const order = ['tree', 'today', 'phase', 'training'];
    await openApp(page, { storage: { ...treeWith(50, 470), '@fit_fuel_setting_home_cards': { order, hidden: [], compact: [], active: [] } } });
    await expect(metres(page)).toHaveText('4.70 m');
    await shownAs(page, 470);
    await store(page, '@fit_fuel_tree_waterings', poured(500));
    await store(page, '@fit_fuel_setting_home_cards', { order: ['today', 'phase', 'training', 'tree'], hidden: [], compact: [], active: [] });
    await page.reload();
    await expect(tree(page)).toBeAttached();
    await expect(tree(page)).not.toBeInViewport();
    await page.waitForTimeout(2500);
    await expect(metres(page)).toHaveText('4.70 m');
    await tree(page).scrollIntoViewIfNeeded();
    await settled(tree(page));
    await expect(page.getByTestId('tree-title')).toContainText('Seedling');
    await expect(page.getByTestId('tree-title')).toHaveCSS('opacity', '1');
    await expect(metres(page)).toHaveText('5.00 m');
});

test('the scene stands still while Start is not shown, and goes on afterwards (#618)', async ({ page }) => {
    await openApp(page, { storage: treeWith(50, 1200) });
    await expect(waitingOn(page)).toHaveText('50 points');
    const scene = page.locator('.tree-scene');
    await expect(scene).not.toHaveClass(/tree-resting/);
    await tree(page).click();
    await page.getByTestId('tab-dishes').click();
    await expect(scene).toHaveClass(/tree-resting/);
    await page.waitForTimeout(3500);
    await expect(metres(page)).not.toHaveText('12.50 m');
    // Stored at the tap all the same.
    expect(await pouredToday(page)).toBe(50);
    await openTab(page, 'home', 'screen-dashboard');
    await expect(metres(page)).toHaveText('12.50 m');
});

test('with reduced motion the tree lights up softly instead (#618)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openApp(page, { storage: treeWith(50, 1200) });
    await expect(waitingOn(page)).toHaveText('50 points');
    await tree(page).click();
    await expect(page.locator('.tree-fall')).toHaveCount(0);
    await expect(metres(page)).toHaveText('12.50 m');
});

test('the small tile leads to the tree, where it is watered (#618)', async ({ page }) => {
    await openApp(page, { storage: { ...treeWith(50, 1200), '@fit_fuel_setting_home_cards': { order: ['tree'], hidden: [], compact: ['tree'], active: [] } } });
    await expect(page.getByTestId('tree-tile')).toContainText('12.00 m');
    await expect(page.getByTestId('tree-tile')).toContainText('50 points waiting');
    await page.getByTestId('tree-tile').click();
    await page.getByTestId('screen-tree').getByTestId('tree-tap').click();
    await expect(metres(page)).toHaveText('12.50 m');
    await page.getByTestId('tree-back').click();
    await expect(page.getByTestId('tree-tile')).toContainText('12.50 m');
});
