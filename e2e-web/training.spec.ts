/** The Training tab (#457): an example plan, a day changed, an exercise changed, all still there after a reload. */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { longPressDrag, openApp, openTab, settled, stored } from './app';

// The bars behind the tile with the body: opened, looked at and closed again.
const lookAtSets = async (page: Page, look: () => Promise<void>): Promise<void> => {
    await page.getByTestId('training-weekly-sets').click();
    await settled(page.getByTestId('weekly-sets-close'));
    await look();
    await page.getByTestId('weekly-sets-close').click();
    await expect(page.getByTestId('weekly-sets')).toHaveCount(0);
};
const expectChestSets = (page: Page, sets: string): Promise<void> =>
    lookAtSets(page, () => expect(page.getByTestId('weekly-sets-chest-count')).toHaveText(sets));

// The calendar page, which opens on today with what was done.
const openToday = async (page: Page): Promise<void> => {
    await page.getByTestId('training-week').click();
    await settled(page.getByTestId('calendar-unit-0'));
};

interface StoredSplit { name: string; days: { name: string; weekdays?: number[]; exercises: { exerciseId: string; sets: number; reps: number }[] }[] }

test('an example plan is added in the settings, and its days and exercises are changed', async ({ page }, testInfo) => {
    await openApp(page);
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-data').click();
    await page.getByTestId('settings-seed-plans').click();
    await page.getByText('OK', { exact: true }).click();
    await openTab(page, 'training', 'screen-training');
    await expect(page.getByTestId('training-plans')).toBeVisible();
    await expect(page.getByTestId('training-day-4')).toContainText('Legs');
    await expectChestSets(page, '12.8 + 2');

    // The range of sets follows the experience in the profile, which saves itself.
    await page.getByTestId('training-weekly-sets').click();
    await settled(page.getByTestId('weekly-sets-close'));
    await page.getByTestId('best-range-profile').click();
    const more = page.getByTestId('profile-experience-more');
    for (let tap = 0; tap < 5; tap++) await more.click();
    await expect(page.getByTestId('profile-level')).toContainText('Intermediate');
    await page.getByTestId('profile-back').click();
    await expect(page.getByTestId('screen-profile-setup')).toHaveCount(0);
    await expect(page.getByTestId('screen-training')).toHaveCount(1);
    await page.getByTestId('training-weekly-sets').click();
    await settled(page.getByTestId('weekly-sets-close'));
    await expect(page.getByTestId('best-range-note')).toContainText('8–15');
    // A tap on a muscle of the body opens its row.
    await page.getByTestId('body-map').scrollIntoViewIfNeeded();
    await testInfo.attach('body-map', { body: await page.getByTestId('weekly-sets').screenshot(), contentType: 'image/png' });
    await page.getByTestId('body-front-chest').click();
    await expect(page.getByTestId('body-chosen')).toHaveText('Chest · 12.8 + 2');
    await page.getByTestId('focus-weak').click();
    // Each leg muscle has a row of its own, and one with too few sets is pointed out.
    await expect(page.getByTestId('weekly-sets-legs')).toHaveCount(0);
    await expect(page.getByTestId('weekly-sets-quads-warning')).toHaveCount(0);
    await expect(page.getByTestId('weekly-sets-hamstrings-minimum')).toBeVisible();
    await expect(page.getByTestId('weekly-sets-chest-mark')).toHaveText('Weak');
    await expect.poll(() => stored(page, '@fit_fuel_setting_muscle_focus')).toEqual({ chest: 'weak' });
    await page.getByTestId('weekly-sets-close').click();
    await expect(page.getByTestId('weekly-sets')).toHaveCount(0);

    // A day: one set more of the butterfly, with 12 reps, and an exercise added.
    await page.getByTestId('training-day-3').click();
    await settled(page.getByTestId('planned-butterfly'));
    await page.getByTestId('planned-butterfly').click();
    await page.getByTestId('planned-sets-more').click();
    await page.getByTestId('planned-reps').fill('12');
    await page.getByTestId('day-add-exercise').click();
    await page.getByTestId('exercise-search').fill('push-ups');
    await page.getByTestId('exercise-pushups').click();
    await page.getByTestId('exercise-pushups').click();
    await expect(page.getByTestId('picked-pushups')).toHaveText('2 ×');
    await testInfo.attach('picked-twice', { body: await page.screenshot(), contentType: 'image/png' });
    // The minus takes one out, down to none, without adding one by the tap.
    await page.getByTestId('remove-pushups').click();
    await expect(page.getByTestId('picked-pushups')).toHaveText('1 ×');
    await page.getByTestId('remove-pushups').click();
    await expect(page.getByTestId('remove-pushups')).toHaveCount(0);
    await page.getByTestId('exercise-pushups').click();
    await expect(page.getByTestId('picked-pushups')).toHaveText('1 ×');
    await page.getByTestId('exercise-picker-done').click();
    await page.getByTestId('day-close').click();
    await expect(page.getByTestId('day-editor')).toHaveCount(0);
    await expectChestSets(page, '16.8 + 2');

    // An exercise: the push-ups count half for the chest.
    await page.getByTestId('training-exercises').click();
    await settled(page.getByTestId('exercise-filter-chest'));
    await page.getByTestId('exercise-filter-chest').click();
    await page.getByTestId('exercise-pushups').click();
    for (let tap = 0; tap < 5; tap++) await page.getByTestId('share-chest-less').click();
    await page.getByTestId('exercise-form-back').click();
    await expect(page.getByTestId('exercise-form')).toHaveCount(0);
    await page.getByTestId('exercise-library-close').click();
    await expect(page.getByTestId('exercise-library')).toHaveCount(0);
    await expectChestSets(page, '15.3 + 2');

    await page.reload();
    await openTab(page, 'training', 'screen-training');
    await expectChestSets(page, '15.3 + 2');
    const splits = Object.values(await stored<Record<string, StoredSplit>>(page, '@fit_fuel_training_splits') ?? {});
    expect(splits).toHaveLength(4);
    const hybrid = splits.find(split => split.name === 'Hybrid 4');
    expect(hybrid?.days[2]?.exercises.find(exercise => exercise.exerciseId === 'butterfly')).toMatchObject({ sets: 4, reps: 12 });
});

interface StoredWorkout { endedAt: string | null; exercises: { exerciseId: string; sets: { kg: number | null; reps: number }[] }[] }

test('a day is trained: weights entered, sets ticked off, left and gone on with, and seen in the progress', async ({ page }, testInfo) => {
    await openApp(page);
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-data').click();
    await page.getByTestId('settings-seed-plans').click();
    await page.getByText('OK', { exact: true }).click();
    await openTab(page, 'training', 'screen-training');
    await page.getByTestId('training-day-3').click();
    await settled(page.getByTestId('day-start'));
    await page.getByTestId('day-start').click();
    await expect(page.getByTestId('day-editor')).toHaveCount(0);
    await settled(page.getByTestId('workout-butterfly-1-kg'));
    await page.getByTestId('workout-butterfly-1-kg').fill('42.5');
    await expect(page.getByTestId('workout-butterfly-2-kg')).toHaveValue('42.5');
    await page.getByTestId('workout-butterfly-1-done').click();
    await expect(page.getByTestId('rest-left')).toHaveText(/^(2:00|1:5\d)$/);

    // It goes on where it was, also after the app was closed.
    await page.reload();
    await openTab(page, 'training', 'screen-training');
    await page.getByTestId('training-continue').click();
    await settled(page.getByTestId('workout-butterfly-2-done'));
    await expect(page.getByTestId('workout-butterfly-1-kg')).toHaveValue('42.5');
    await page.getByTestId('workout-butterfly-2-done').click();
    await page.getByTestId('workout-end').click();
    await page.getByTestId('alert-confirm').click();
    await expect(page.getByTestId('screen-workout')).toHaveCount(0);
    await expect(page.getByTestId('training-continue')).toHaveCount(0);
    const workouts = Object.values(await stored<Record<string, StoredWorkout>>(page, '@fit_fuel_workouts') ?? {});
    expect(workouts).toHaveLength(1);
    expect(workouts[0]?.endedAt).not.toBeNull();
    expect(workouts[0]?.exercises.map(exercise => [exercise.exerciseId, exercise.sets.length])).toEqual([['butterfly', 2]]);

    // It is in the calendar, with its sets and as the exercise's best set.
    await openToday(page);
    await page.getByTestId('calendar-unit-0').click();
    await settled(page.getByTestId('workout-log-sets'));
    await expect(page.getByTestId('workout-log-sets')).toContainText('42.5 kg');
    await testInfo.attach('workout-log', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('workout-log-close').click();
    await expect(page.getByTestId('workout-log')).toHaveCount(0);
    await page.getByTestId('calendar-back').click();
    await expect(page.getByTestId('screen-training-calendar')).toHaveCount(0);
    await page.getByTestId('training-exercises').click();
    await settled(page.getByTestId('exercise-butterfly'));
    await page.getByTestId('exercise-butterfly').click();
    await expect(page.getByTestId('progress-best')).toContainText('42.5 kg');
    await page.getByTestId('exercise-form-back').click();
    await page.getByTestId('exercise-library-close').click();
    await expect(page.getByTestId('exercise-library')).toHaveCount(0);

    // The next workout knows the last one.
    await page.getByTestId('training-day-3').click();
    await settled(page.getByTestId('day-start'));
    await page.getByTestId('day-start').click();
    await settled(page.getByTestId('workout-butterfly-1-kg'));
    await expect(page.getByTestId('workout-butterfly-1-kg')).toHaveValue('42.5');
    await expect(page.getByTestId('workout-butterfly-last')).toContainText('42.5 kg');

    // A deleted workout is gone from the calendar and the storage.
    await page.getByTestId('workout-end').click();
    await page.getByTestId('alert-confirm').click();
    await expect(page.getByTestId('screen-workout')).toHaveCount(0);
    await openToday(page);
    await page.getByTestId('calendar-unit-0').click();
    await settled(page.getByTestId('workout-log-delete'));
    await page.getByTestId('workout-log-delete').click();
    await page.getByTestId('alert-confirm').click();
    await expect(page.getByTestId('calendar-unit-0')).toHaveCount(0);
    expect(await stored(page, '@fit_fuel_workouts')).toEqual({});
});

test('a boxing day: a sport and an exercise of one\'s own, minutes and rounds, logged with one tap (#501)', async ({ page }, testInfo) => {
    await openApp(page);
    await openTab(page, 'training', 'screen-training');
    await page.getByTestId('training-new-plan').click();
    await page.getByTestId('training-add-day').click();
    await settled(page.getByTestId('day-add-exercise'));
    await page.getByTestId('day-add-exercise').click();
    await page.getByTestId('exercise-list-sport-cardio').click();
    await page.getByTestId('exercise-jumpRope').click();
    await page.getByTestId('exercise-list-sport-boxing').click();
    await expect(page.getByTestId('exercise-filter-chest')).toHaveCount(0);
    await page.getByTestId('exercise-heavyBag').click();
    await testInfo.attach('sports', { body: await page.screenshot(), contentType: 'image/png' });

    // A new exercise of a new sport goes straight into the day.
    await page.getByTestId('exercise-picker-new').click();
    await page.getByTestId('exercise-name').fill('Wall');
    await page.getByTestId('exercise-sport-').click();
    await page.getByTestId('exercise-sport-name').fill('Climbing');
    await testInfo.attach('own-sport', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('exercise-save').click();
    await expect(page.getByTestId('exercise-form')).toHaveCount(0);
    await expect(page.getByTestId('exercise-list-sport-Climbing')).toBeVisible();
    await page.getByTestId('exercise-picker-done').click();

    await page.getByTestId('planned-jumpRope').click();
    await page.getByTestId('planned-minutes').fill('10');
    await page.getByTestId('planned-heavyBag').click();
    for (let tap = 0; tap < 3; tap++) await page.getByTestId('planned-sets-more').click();
    await expect(page.getByTestId('planned-heavyBag')).toContainText('6 × 3 min');
    await testInfo.attach('rounds', { body: await page.screenshot(), contentType: 'image/png' });
    // 10 minutes, 6 rounds of 3 and the usual 20 of the new exercise.
    await expect(page.getByTestId('day-total')).toHaveText('48 min');

    await page.getByTestId('day-start').click();
    await settled(page.getByTestId('workout-heavyBag-all'));
    await page.getByTestId('workout-jumpRope-1-bpm').fill('140');
    await page.getByTestId('workout-jumpRope-1-done').click();
    await expect(page.getByTestId('rest-left')).toHaveCount(0);
    await page.getByTestId('workout-heavyBag-all').click();
    await expect(page.getByTestId('rest-left')).toBeVisible();
    await testInfo.attach('boxing', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('workout-end').click();
    await page.getByTestId('alert-confirm').click();
    await expect(page.getByTestId('screen-workout')).toHaveCount(0);

    // The same day with one tap.
    await page.getByTestId('training-day-1').click();
    await settled(page.getByTestId('day-log'));
    await page.getByTestId('day-log').click();
    await expect(page.getByTestId('day-editor')).toHaveCount(0);
    await openToday(page);
    await expect(page.getByTestId('calendar-unit-1')).toContainText('6 rounds, 48 minutes');
    await expect(page.getByTestId('calendar-unit-0')).toContainText('6 rounds, 28 minutes');
    await page.getByTestId('calendar-unit-0').click();
    await settled(page.getByTestId('workout-log-sets'));
    await expect(page.getByTestId('workout-log-sets')).toContainText('10 min · 140 bpm');
    await expect(page.getByTestId('workout-log-sets')).toContainText('6 × 3 min');
    await testInfo.attach('boxing-log', { body: await page.screenshot(), contentType: 'image/png' });
});

// The form lies in a sheet outside the page, so the page's own "no text selection" is checked here too.
test('an exercise is held and dragged to another place, without marking text (#491)', async ({ page }, testInfo) => {
    await openApp(page);
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-data').click();
    await page.getByTestId('settings-seed-plans').click();
    await page.getByText('OK', { exact: true }).click();
    await openTab(page, 'training', 'screen-training');
    await page.getByTestId('training-day-3').click();
    const rows = page.locator('[data-testid^="planned-"][role="button"]');
    await settled(rows.first());
    const order = () => rows.evaluateAll(all => all.map(row => row.getAttribute('data-testid')));
    const [first, second, third, ...others] = await order();
    const held = page.getByTestId(first ?? '');
    await held.click();
    await expect(page.getByTestId('planned-remove')).toBeVisible();
    expect(await held.evaluate(row => [row, ...Array.from(row.querySelectorAll('div'))]
        .map(part => getComputedStyle(part).webkitUserSelect || getComputedStyle(part).userSelect).every(value => value === 'none'))).toBe(true);

    const distance = await page.getByTestId(second ?? '').evaluate(row => row.getBoundingClientRect().height * 2);
    await held.scrollIntoViewIfNeeded();
    const cancelled = await longPressDrag(page, held, distance, async () => {
        await testInfo.attach('dragging', { body: await page.screenshot(), contentType: 'image/png' });
    });
    expect(cancelled).toBe(true);
    await expect.poll(order).toEqual([second, third, first, ...others]);
    await expect(page.getByTestId('planned-remove')).toHaveCount(0);
    expect(await page.evaluate(() => window.getSelection()?.toString())).toBe('');

    await page.getByTestId('day-close').click();
    await expect(page.getByTestId('day-editor')).toHaveCount(0);
    await page.reload();
    await openTab(page, 'training', 'screen-training');
    await page.getByTestId('training-day-3').click();
    await settled(rows.first());
    expect(await order()).toEqual([second, third, first, ...others]);
});

test('a plan runs as a rhythm: rest days, order, and the next training on Start (#489)', async ({ page }, testInfo) => {
    await openApp(page);
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-data').click();
    await page.getByTestId('settings-seed-plans').click();
    await page.getByText('OK', { exact: true }).click();
    await openTab(page, 'training', 'screen-training');
    await expectChestSets(page, '12.8 + 2');
    await page.getByTestId('schedule-rhythm').click();
    // Four trainings and a rest day: each comes round 7 / 5 times a week.
    await expect(page.getByTestId('schedule-today')).toContainText('Starts over every 5 days.');
    await expectChestSets(page, '17.9 + 2.8');
    await testInfo.attach('rhythm', { body: await page.screenshot(), contentType: 'image/png' });

    await page.getByTestId('training-day-1').click();
    await settled(page.getByTestId('day-rest-after-more'));
    const name = await page.getByTestId('day-name').inputValue();
    await page.getByTestId('day-rest-after-more').click();
    await page.getByTestId('day-place-more').click();
    await expect(page.getByTestId('day-place')).toContainText('2 / 4');
    await testInfo.attach('rhythm-day', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('day-close').click();
    await expect(page.getByTestId('day-editor')).toHaveCount(0);
    await expect(page.getByTestId('schedule-today')).toContainText('every 6 days');
    await expect(page.getByTestId('training-day-2')).toContainText(name);
    await expect(page.getByTestId('training-day-2')).toContainText('then 1 rest day');

    await page.reload();
    await openTab(page, 'training', 'screen-training');
    await expect(page.getByTestId('training-day-2')).toContainText('then 1 rest day');

    // Today is a rest day: said with a tap, and kept (#496). Then a training again.
    await page.getByTestId('schedule-step-6').click();
    await expect(page.getByTestId('schedule-today')).toContainText('Today: Rest.');
    await testInfo.attach('rhythm-moved', { body: await page.screenshot(), contentType: 'image/png' });
    await page.reload();
    await openTab(page, 'training', 'screen-training');
    await expect(page.getByTestId('schedule-today')).toContainText('Today: Rest.');
    await page.getByTestId('schedule-step-1').click();
    await expect(page.getByTestId('schedule-today')).not.toContainText('Today: Rest.');

    // It also makes today a training day for calories and water, with no weekday chosen (#493).
    await page.getByTestId('training-weekly-sets').click();
    await settled(page.getByTestId('weekly-sets-close'));
    await page.getByTestId('best-range-profile').click();
    await page.getByTestId('activity-per-weekday').click();
    await expect(page.getByTestId('activity-follows-rhythm')).toBeVisible();
    await expect(page.getByTestId('activity-weekday-mon')).toHaveCount(0);
    await page.getByTestId('activity-follows-rhythm').scrollIntoViewIfNeeded();
    await testInfo.attach('rhythm-profile', { body: await page.screenshot(), contentType: 'image/png' });
    await openTab(page, 'home', 'screen-dashboard');
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-home').click();
    await settled(page.getByTestId('home-card-activity'));
    await page.getByTestId('home-card-activity').click();
    await page.getByTestId('home-card-training').click();
    await page.getByTestId('tab-home').click();
    await expect(page.getByTestId('today-stressful')).toHaveText(/3\s*h/);
    await expect(page.getByTestId('today-reset')).toHaveCount(0);
    await testInfo.attach('rhythm-today', { body: await page.screenshot(), contentType: 'image/png' });

    // Left out it is a rest day, also after a reload; what was done on top stays (#500).
    await expect(page.getByTestId('today-day-rest')).toHaveCount(0);
    await page.getByTestId('today-walkStand-more').click();
    await page.getByTestId('training-card-skip').click();
    await expect(page.getByTestId('training-card-note')).toHaveText('Left out, counts as a rest day');
    await expect(page.getByTestId('today-stressful')).toHaveText(/0\s*h/);
    const walked = await page.getByTestId('today-walkStand').innerText();
    await testInfo.attach('training-skipped', { body: await page.screenshot(), contentType: 'image/png' });
    await page.reload();
    await expect(page.getByTestId('today-walkStand')).toHaveText(walked);
    await page.getByTestId('training-card-train').click();
    await expect(page.getByTestId('today-stressful')).toHaveText(/3\s*h/);
    await expect(page.getByTestId('training-card-open')).toBeVisible();
});

test('a day gets today as its weekday, and the card and the tile on Start open it (#481)', async ({ page }, testInfo) => {
    const weekday = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][new Date().getDay()];
    await openApp(page);
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-data').click();
    await page.getByTestId('settings-seed-plans').click();
    await page.getByText('OK', { exact: true }).click();
    await openTab(page, 'training', 'screen-training');
    await page.getByTestId('training-day-3').click();
    const chip = page.getByTestId(`day-weekday-${weekday}`);
    await settled(chip);
    await chip.click();
    const today = new Date().getDay();
    await expect.poll(async () => Object.values(await stored<Record<string, StoredSplit>>(page, '@fit_fuel_training_splits') ?? {})
        .flatMap(split => split.days.flatMap(day => day.weekdays ?? []))).toEqual([today]);
    await testInfo.attach('day-editor', { body: await page.screenshot(), contentType: 'image/png' });
    const name = await page.getByTestId('day-name').inputValue();
    await page.getByTestId('day-close').click();
    await expect(page.getByTestId('day-editor')).toHaveCount(0);

    await openTab(page, 'home', 'screen-dashboard');
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-home').click();
    await settled(page.getByTestId('home-card-training'));
    await page.getByTestId('home-card-training').click();
    await expect.poll(async () => (await stored<{ hidden: string[] }>(page, '@fit_fuel_setting_home_cards'))?.hidden).not.toContain('training');
    await page.reload();
    await expect(page.getByTestId('training-card-name')).toHaveText(name);
    await page.getByTestId('training-card-open').scrollIntoViewIfNeeded();
    await testInfo.attach('training-card', { body: await page.screenshot(), contentType: 'image/png' });

    // Done as planned with one tap, and taken back (#500).
    await page.getByTestId('training-card-done').click();
    await expect(page.getByTestId('training-card-note')).toHaveText('Done!');
    const logged = Object.values(await stored<Record<string, StoredWorkout & { quick?: boolean }>>(page, '@fit_fuel_workouts') ?? {});
    expect(logged).toHaveLength(1);
    expect(logged[0]?.quick).toBe(true);
    await page.getByTestId('training-card-undo').click();
    await expect(page.getByTestId('training-card-done')).toBeVisible();
    expect(await stored(page, '@fit_fuel_workouts')).toEqual({});

    // Twice: the request is cleared, so the same day opens again.
    for (let time = 0; time < 2; time++) {
        await page.getByTestId('training-card-open').click();
        await settled(page.getByTestId('day-close'));
        await expect(page.getByTestId('day-name')).toHaveValue(name);
        await page.getByTestId('day-close').click();
        await expect(page.getByTestId('day-editor')).toHaveCount(0);
        await openTab(page, 'home', 'screen-dashboard');
    }
});
