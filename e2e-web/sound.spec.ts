/**
 * Sounds and ticks (#450): ticking off the shopping list plays one sound a tap, ending with the chord,
 * and toggles the switch the iPhone ticks with; with the app's sounds off it stays silent.
 */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { BOLOGNESE, MINCE, PASTA, SAUCE, openApp, openTab, stored } from './app';

// Notes how high each sound is played, and every haptic switch toggled.
const listen = (page: Page): Promise<unknown> => page.addInitScript(() => {
    const heard: number[] = [];
    Object.assign(window, { heard, ticks: 0 });
    document.addEventListener('input', () => { (window as unknown as { ticks: number }).ticks += 1; }, true);
    if (typeof AudioContext === 'undefined') return;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function play(...times) {
        heard.push(this.playbackRate.value);
        start.apply(this, times);
    };
});
const heard = (page: Page): Promise<number[]> => page.evaluate(() => (window as unknown as { heard: number[] }).heard);
const ticks = (page: Page): Promise<number> => page.evaluate(() => (window as unknown as { ticks: number }).ticks);

test('ticking off the list sounds higher each time and can be felt, until the sounds are off', async ({ page }) => {
    await listen(page);
    await openApp(page, {
        ingredients: [PASTA, SAUCE, MINCE], dishes: [BOLOGNESE],
        mealsByDayOffset: { 0: { lunch: [{ entryId: 'a', dishId: BOLOGNESE.id, servingsEaten: 4, consumedAt: null }] } },
    });
    // Playwright's WebKit on Windows has no Web Audio.
    const hasAudio = await page.evaluate(() => typeof AudioContext !== 'undefined');
    await openTab(page, 'cart', 'screen-cart');
    await page.waitForLoadState('networkidle');
    expect(await heard(page)).toEqual([]);

    const before = await ticks(page);
    for (const id of [1, 2, 3]) await page.getByTestId(`cart-item-${id}`).click();
    await expect(page.getByTestId('cart-in-cart')).toContainText('3');
    expect(await ticks(page)).toBe(before + 3);
    if (hasAudio) {
        const [first = 0, second = 0, chord] = await heard(page);
        expect(second).toBeGreaterThan(first);
        expect(chord).toBe(1);
    }

    await openTab(page, 'home', 'screen-dashboard');
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-general').click();
    await page.getByTestId('settings-app-sounds').click();
    await expect.poll(async () => (await stored<{ settings?: Record<string, unknown> }>(page, '@fit_fuel_user_profile'))?.settings?.appSounds).toBe(false);
    const soFar = (await heard(page)).length;
    await page.reload();
    await openTab(page, 'cart', 'screen-cart');
    await page.getByTestId('cart-item-1').click();
    await expect(page.getByTestId('cart-in-cart')).toBeVisible();
    expect(soFar).toBe(hasAudio ? 3 : 0);
    expect(await heard(page)).toEqual([]);
});
