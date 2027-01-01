/**
 * The chameleon on Start licks the screen after a few strokes (#444). What it does is chance, so the
 * tests fix the die before the app loads.
 */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { openApp, openTab, settled } from './app';

// More strokes than it ever wants.
const STROKES = 8;
const FLOWER_ROLL = 0.5;
const BLACK_HOLE_ROLL = 0.01;

const openWithRoll = async (page: Page, roll: number): Promise<void> => {
    await page.addInitScript((fixed) => { Math.random = () => fixed; }, roll);
    await openApp(page);
    // The tree stands above it (#563).
    await page.getByTestId('phase-chameleon').evaluate(chameleon => chameleon.scrollIntoView({ block: 'center' }));
    await settled(page.getByTestId('phase-chameleon'));
};

const stroke = async (page: Page): Promise<void> => {
    const box = await page.getByTestId('phase-chameleon').boundingBox();
    if (!box) throw new Error('The chameleon is not there');
    for (let count = 0; count < STROKES; count += 1) await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.getByTestId('lick-layer')).toHaveCount(1);
};

// Where the parts of the page stand, which must be the same before and after.
const places = (page: Page) => Promise.all(['dashboard-settings', 'phase-selector', 'today-to-planner', 'weight-adjust', 'tab-home', 'tab-pantry']
    .map(async (id) => ({ id, box: await page.getByTestId(id).boundingBox() })));

test('its tongue lets go at a tap, and the page works as before', async ({ page }) => {
    const sounds: string[] = [];
    page.on('response', (response) => { if (response.url().endsWith('.mp3') && response.ok()) sounds.push(response.url()); });
    await openWithRoll(page, FLOWER_ROLL);
    const before = await places(page);
    await stroke(page);
    // The tongue sticks after 1.4 s; from then on a tap makes it let go, well before the 3 s it would stay.
    await page.waitForTimeout(1700);
    await page.mouse.click(200, 500);
    await expect(page.getByTestId('lick-layer')).toHaveCount(0);
    expect(await places(page)).toEqual(before);
    // Playwright's WebKit on Windows has no Web Audio; then the app stays silent and loads none.
    if (await page.evaluate(() => typeof AudioContext !== 'undefined')) expect(new Set(sounds).size).toBe(25);
    await openTab(page, 'cart', 'screen-cart');
});

test('the black hole gives every piece of the page back, also when cut short', async ({ page }) => {
    await openWithRoll(page, BLACK_HOLE_ROLL);
    const before = await places(page);
    await stroke(page);
    // In the middle of it the cards are on their way in.
    await expect.poll(async () => JSON.stringify(await places(page)) !== JSON.stringify(before)).toBe(true);
    await page.waitForTimeout(3000);
    await page.mouse.click(200, 500);
    await expect(page.getByTestId('lick-layer')).toHaveCount(0);
    expect(await places(page)).toEqual(before);
    await openTab(page, 'cart', 'screen-cart');
});
