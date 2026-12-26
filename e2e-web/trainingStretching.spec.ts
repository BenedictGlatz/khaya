/** The page with all exercises, and stretching with its timer (#512). */
import { expect, test } from '@playwright/test';
import { settled, stored } from './app';
import { openTraining } from './trainingPlan';

const TUESDAY = [2];
const held = (exerciseId: string, sets: number, seconds: number) => ({ id: `e-${exerciseId}`, exerciseId, sets, reps: 0, drops: 0, seconds, by: 'time' });
interface StoredWorkout { exercises: { exerciseId: string; sets: { at: number | null }[] }[] }

test('the timer runs through both sides, ticks them off and closes', async ({ page }, testInfo) => {
    await openTraining(page, { workouts: [], days: [{ id: 'stretching', name: 'Stretching', weekdays: TUESDAY, exercises: [
        { ...held('hipFlexorStretch', 1, 4), restSeconds: 1 }, { id: 'e-legSwings', exerciseId: 'legSwings', sets: 2, reps: 12, drops: 0 },
    ] }] });
    await page.locator('[data-testid^="tree-play-"]').first().click();
    await settled(page.getByTestId('workout-hipFlexorStretch-timer'));
    await expect(page.getByTestId('workout-legSwings-timer')).toHaveCount(0);
    await testInfo.attach('stretching', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('workout-hipFlexorStretch-timer').click();
    await settled(page.getByTestId('timer-pause'));
    await expect(page.getByTestId('timer-place')).toContainText('Left');
    await page.getByTestId('timer-pause').click();
    const stopped = await page.getByTestId('timer-time').innerText();
    await testInfo.attach('timer', { body: await page.screenshot(), contentType: 'image/png' });
    await page.waitForTimeout(1200);
    await expect(page.getByTestId('timer-time')).toHaveText(stopped);
    await page.getByTestId('timer-pause').click();
    await expect(page.getByTestId('timer-place')).toContainText('Right');
    await expect(page.getByTestId('hold-timer')).toHaveCount(0, { timeout: 15_000 });
    for (const set of [1, 2]) await expect(page.getByTestId(`workout-hipFlexorStretch-${set}-done`)).toHaveAttribute('aria-checked', 'true');

    // Repetitions are ticked off by hand.
    await page.getByTestId('workout-legSwings-1-done').click();
    await expect(page.getByTestId('workout-legSwings-1-done')).toHaveAttribute('aria-checked', 'true');
    await expect.poll(async () => Object.values(await stored<Record<string, StoredWorkout>>(page, '@fit_fuel_workouts') ?? {})
        .flatMap(workout => workout.exercises.map(exercise => exercise.sets.filter(set => set.at !== null).length))).toEqual([2, 1]);
});

test('a stretch of one\'s own is made on the page with all exercises', async ({ page }, testInfo) => {
    await openTraining(page);
    await page.getByTestId('training-exercises').click();
    await settled(page.getByTestId('exercise-tile-chest'));
    await testInfo.attach('exercises', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('exercise-tile-sport:stretching').click();
    await expect(page.getByTestId('exercises-title')).toHaveText('Stretching');
    await testInfo.attach('stretches', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('exercise-add').click();
    await settled(page.getByTestId('exercise-name'));
    await page.getByTestId('exercise-name').fill('Frog');
    await page.getByTestId('stretch-area-hips').click();
    await page.getByTestId('exercise-each-side').click();
    await testInfo.attach('stretch-form', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('exercise-save').click();
    await expect(page.getByTestId('exercise-form')).toHaveCount(0);
    await expect(page.getByTestId('exercise-section-hips')).toContainText('Frog');
    await expect(page.getByTestId('exercise-section-hips')).toContainText('4');
});
