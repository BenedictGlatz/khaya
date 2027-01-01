/** Today's training on Start: the large card and the tile start it, log it as done and lead to its tab (#481, #526). */
import { expect, test } from '@playwright/test';
import { openApp, openTab, settled, stored } from './app';
import { closePlan, openPlan } from './trainingPlan';

interface StoredSplit { days: { weekdays?: number[] }[] }
interface StoredWorkout { endedAt: string | null; quick?: boolean }

test('a day gets today as its weekday, and the card and the tile on Start start it (#481)', async ({ page }, testInfo) => {
    const weekday = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][new Date().getDay()];
    await openApp(page);
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-data').click();
    await page.getByTestId('settings-seed-plans').click();
    await page.getByText('OK', { exact: true }).click();
    await openTab(page, 'training', 'screen-training');
    await openPlan(page, 'flow');
    await page.getByTestId(`weekday-${weekday}`).click();
    await page.getByTestId('unit-3').click();
    const today = new Date().getDay();
    await expect.poll(async () => Object.values(await stored<Record<string, StoredSplit>>(page, '@fit_fuel_training_splits') ?? {})
        .flatMap(split => split.days.flatMap(day => day.weekdays ?? []))).toEqual([today]);
    await testInfo.attach('weekday-menu', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId(`weekday-${weekday}`).click();
    await expect(page.getByTestId('day-choice')).toHaveCount(0);
    await page.getByTestId(`weekday-${weekday}-1`).click();
    const name = await page.getByTestId('plan-title').innerText();
    await closePlan(page);

    await openTab(page, 'home', 'screen-dashboard');
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-home').click();
    await settled(page.getByTestId('home-card-full-training'));
    await page.getByTestId('home-card-full-training').click();
    await expect.poll(async () => (await stored<{ compact: string[] }>(page, '@fit_fuel_setting_home_cards'))?.compact).toEqual([]);
    await page.reload();
    await expect(page.getByTestId('training-card-name')).toHaveText(name);
    await page.getByTestId('training-card-open').scrollIntoViewIfNeeded();
    await testInfo.attach('training-card', { body: await page.screenshot(), contentType: 'image/png' });

    // Done as planned with one tap, and taken back (#500).
    await page.getByTestId('training-card-done').click();
    await expect(page.getByTestId('training-card-note')).toHaveText('Done!');
    const logged = Object.values(await stored<Record<string, StoredWorkout>>(page, '@fit_fuel_workouts') ?? {});
    expect(logged).toHaveLength(1);
    expect(logged[0]?.quick).toBe(true);
    await page.getByTestId('training-card-undo').click();
    await expect(page.getByTestId('training-card-done')).toBeVisible();
    expect(await stored(page, '@fit_fuel_workouts')).toEqual({});

    // Being ill leaves it out without counting as missed, and can be taken back (#577).
    await page.getByTestId('training-card-ill').click();
    await expect(page.getByTestId('training-card-note')).toContainText('Get well soon');
    await testInfo.attach('training-card-ill', { body: await page.screenshot(), contentType: 'image/png' });
    await page.reload();
    await expect(page.getByTestId('training-card-note')).toContainText('Get well soon');
    await page.getByTestId('training-card-train').click();
    await expect(page.getByTestId('training-card-done')).toBeVisible();

    // As a tile: its play button starts the training and later goes on with it; a tap beside it opens the tab.
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-home').click();
    await settled(page.getByTestId('home-card-compact-training'));
    await page.getByTestId('home-card-compact-training').click();
    await page.getByTestId('tab-home').click();
    await settled(page.getByTestId('training-tile-play'));
    await page.getByTestId('training-tile-play').scrollIntoViewIfNeeded();
    await testInfo.attach('training-tile', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('training-tile').click({ delay: 700, position: { x: 30, y: 30 } });
    await settled(page.getByTestId('training-card-done'));
    await testInfo.attach('training-tile-sheet', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('training-sheet-close').click();
    await expect(page.getByTestId('training-card-done')).toHaveCount(0);
    for (let time = 0; time < 2; time++) {
        await page.getByTestId('training-tile-play').click();
        await settled(page.getByTestId('workout-back'));
        await page.getByTestId('workout-back').click();
        await expect(page.getByTestId('screen-workout')).toHaveCount(0);
    }
    const started = Object.values(await stored<Record<string, StoredWorkout>>(page, '@fit_fuel_workouts') ?? {});
    expect(started).toHaveLength(1);
    await page.getByTestId('training-tile').click({ position: { x: 30, y: 30 } });
    await expect.poll(async () => Math.round((await page.getByTestId('screen-training').boundingBox())?.x ?? -1)).toBe(0);
    await expect(page.getByTestId('plan-title')).toHaveCount(0);
});
