import { expect, test } from '@playwright/test';
import { openApp, settled, stored } from './app';

test('the steps card says what is missing as steps or cycling, and cycling counts (#542)', async ({ page }, testInfo) => {
    await openApp(page, { storage: { '@fit_fuel_setting_setting_info': { hints: true, studies: true } } });
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-home').click();
    await page.getByTestId('home-card-steps').click();
    await expect(page.getByTestId('steps-goal')).toHaveText('8,000');
    await expect(page.getByTestId('study-steps')).toContainText('57 studies');
    await page.getByTestId('study-steps').scrollIntoViewIfNeeded();
    await testInfo.attach('steps-settings', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('screen-settings-home').getByLabel('Back', { exact: true }).click();
    await page.getByTestId('screen-settings').getByLabel('Back', { exact: true }).click();

    const missing = page.getByTestId('steps-missing');
    await expect(missing).toHaveText('8,000 steps to go, or 56 min of easy cycling');
    await page.getByTestId('steps-enter').click();
    await settled(page.getByTestId('steps-input'));
    await page.getByTestId('steps-input').fill('5200');
    await testInfo.attach('steps-sheet', { body: await page.screenshot(), contentType: 'image/png' });
    // Closed at once, the last change is kept too.
    await page.getByTestId('steps-close').click();
    await expect(missing).toHaveText('2,800 steps to go, or 20 min of easy cycling');
    await page.getByTestId('steps-enter').click();
    await settled(page.getByTestId('cycling-input'));
    await page.getByTestId('cycling-input').fill('10');
    await page.getByTestId('steps-close').click();
    await expect(missing).toHaveText('1,400 steps to go, or 10 min of easy cycling');
    await page.getByTestId('steps-card').scrollIntoViewIfNeeded();
    await testInfo.attach('steps-card', { body: await page.screenshot(), contentType: 'image/png' });
    await expect.poll(async () => JSON.stringify(await stored(page, '@fit_fuel_daily_data'))).toContain('"steps":5200,"cyclingMinutes":10');
    await page.reload();
    await expect(page.getByTestId('steps-today')).toHaveText('5,200');
});

for (const theme of ['dark', 'light']) {
    test(`two tiles side by side leave room for both ways to the goal, in German and ${theme}`, async ({ page }, testInfo) => {
        const order = ['phase', 'today', 'water', 'steps', 'weight', 'sauna', 'stress', 'caffeine', 'activity', 'training'];
        const cards = { order, hidden: ['weight', 'sauna', 'stress', 'caffeine', 'activity', 'training'] };
        await openApp(page, { storage: { '@app_theme': theme, '@app_language': 'de', '@fit_fuel_setting_home_cards': { ...cards, compact: ['water', 'steps'] } } });
        const tile = page.getByTestId('steps-tile');
        await expect(tile).toContainText('Noch 8.000 oder 56 min Rad');
        const isCut = await tile.getByText('Noch 8.000').evaluate(note => note.scrollHeight > note.clientHeight + 1);
        expect(isCut).toBe(false);
        await tile.scrollIntoViewIfNeeded();
        await testInfo.attach(`steps-tile-${theme}`, { body: await page.screenshot(), contentType: 'image/png' });
    });
}
