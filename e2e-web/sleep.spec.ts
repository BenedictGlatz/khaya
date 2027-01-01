import { expect, test } from '@playwright/test';
import { dayKey, openApp, settled, stored } from './app';

test('a typed night counts before the one from Apple Health, until it is removed (#530)', async ({ page }, testInfo) => {
    const date = await dayKey(page, 0);
    await page.route('**/api/sync**', route => route.fulfill({ json: route.request().method() === 'GET'
        ? { user: 'me@example.org', records: [], cursor: 0, more: false } : { user: 'me@example.org', rejected: [] } }));
    await page.route('**/api/imported-sleep', route => route.fulfill({ json: { nights: [{ date, asleep: '23:10', awake: '06:50', minutes: 431 }] } }));
    await openApp(page, { storage: {
        '@fit_fuel_setting_home_cards': { order: ['sleep', 'today', 'phase', 'weight', 'water', 'sauna', 'stress', 'caffeine', 'activity', 'training', 'steps'], hidden: [] },
    } });
    const duration = page.getByTestId('sleep-duration');
    await expect(duration).toHaveText('7 h 11 min');
    await page.getByTestId('sleep-enter').click();
    await settled(page.getByTestId('sleep-asleep'));
    await page.getByTestId('sleep-asleep').fill('22:30');
    await testInfo.attach('sleep-sheet', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('sleep-close').click();
    await expect(duration).toHaveText('8 h 20 min');
    await testInfo.attach('sleep-card', { body: await page.screenshot(), contentType: 'image/png' });
    await expect.poll(async () => JSON.stringify(await stored(page, '@fit_fuel_daily_data'))).toContain('"asleep":"22:30"');
    await page.reload();
    await expect(duration).toHaveText('8 h 20 min');
    await page.getByTestId('sleep-enter').click();
    await settled(page.getByTestId('sleep-asleep'));
    await page.getByTestId('sleep-clear').click();
    await page.getByTestId('sleep-close').click();
    await expect(duration).toHaveText('7 h 11 min');
});
