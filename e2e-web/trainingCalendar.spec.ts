/** The training calendar (#510): months turned by arrow and swipe, how days went, and a missed training logged. */
import { expect, test } from '@playwright/test';
import { settled, stored, swipe } from './app';
import { PLAN, openTraining, quickWorkout } from './trainingPlan';

test('the calendar shows a month by the plan of that time, turns by arrow and swipe, and logs what was missed', async ({ page }, testInfo) => {
    const workouts = [
        quickWorkout('n', '2026-11-03', 'boxing', 'Boxing'), quickWorkout('a', '2026-12-08', 'boxing', 'Boxing'),
        quickWorkout('b', '2026-12-19', 'legs', 'Legs'), quickWorkout('c', '2026-12-21', 'upper', 'Upper body'),
    ];
    // Until the 14th only Tuesdays were training days.
    const before = { ...PLAN, days: PLAN.days.map(day => ({ ...day, weekdays: day.weekdays.filter(weekday => weekday === 2) })) };
    await openTraining(page, { workouts, storage: { '@fit_fuel_setting_training_plan_history': [{ from: '2026-12-01', plan: before }, { from: '2026-12-14', plan: PLAN }] } });
    await page.getByTestId('training-week').click();
    await settled(page.getByTestId('calendar-2026-12-08'));
    await expect(page.getByTestId('calendar-2026-12-07')).toHaveAccessibleName(/Rest day/);
    await expect(page.getByTestId('calendar-2026-12-17')).toHaveAccessibleName(/Missed/);
    await expect(page.getByTestId('calendar-2026-12-08')).toHaveAccessibleName(/Partly done/);

    await page.getByTestId('calendar-2026-12-08').click();
    await testInfo.attach('calendar', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('calendar-log-1').click();
    await expect(page.getByTestId('calendar-2026-12-08')).toHaveAccessibleName(/All done/);
    const logged = Object.values(await stored<Record<string, { date: string; dayId: string }>>(page, '@fit_fuel_workouts') ?? {});
    expect(logged.filter(workout => workout.date === '2026-12-08').map(workout => workout.dayId).sort()).toEqual(['boxing', 'stretching']);

    // Back to the month of the first training, and no further; the page stays the same.
    await swipe(page, page.getByTestId('calendar-swipe'), 160);
    await expect(page.getByTestId('swipe-page-current').getByTestId('calendar-2026-11-03')).toBeVisible();
    await swipe(page, page.getByTestId('calendar-swipe'), 160);
    await expect(page.getByTestId('swipe-page-current').getByTestId('calendar-2026-11-03')).toBeVisible();
    await expect(page.getByTestId('screen-training-calendar')).toBeVisible();
    await page.getByTestId('swipe-page-current').getByTestId('calendar-next').click();
    await expect(page.getByTestId('swipe-page-current').getByTestId('calendar-2026-12-08')).toBeVisible();
    await expect(page.getByTestId('tab-training')).toBeVisible();

    await page.getByTestId('calendar-back').click();
    await expect(page.getByTestId('screen-training-calendar')).toHaveCount(0);
});
