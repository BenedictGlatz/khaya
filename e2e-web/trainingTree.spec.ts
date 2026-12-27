/** The tree on the Training tab (#509): today's trainings ticked and started, the change of day, and long names. */
import { expect, test } from '@playwright/test';
import { settled, stored } from './app';
import { PLAN, openTraining } from './trainingPlan';

interface StoredWorkout { date: string; dayId: string; endedAt: string | null }
const workoutsOf = async (page: Parameters<typeof stored>[0]) => Object.values(await stored<Record<string, StoredWorkout>>(page, '@fit_fuel_workouts') ?? {});

test('the tree shows yesterday, today and what is ahead; a training is ticked, taken back and started', async ({ page }, testInfo) => {
    await openTraining(page);
    await expect(page.getByTestId('tree-check-0')).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('tree-check-1')).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('tree-play-2')).toBeVisible();
    await expect(page.getByTestId('training-tree')).toContainText('Rest day');
    await testInfo.attach('tree', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('training-weekly-sets').scrollIntoViewIfNeeded();
    await testInfo.attach('tree-below', { body: await page.screenshot(), contentType: 'image/png' });

    await page.getByTestId('tree-check-2').click();
    await expect(page.getByTestId('tree-check-2')).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('tree-play-2')).toHaveCount(0);
    expect((await workoutsOf(page)).filter(workout => workout.dayId === 'stretching')).toHaveLength(1);
    await page.getByTestId('tree-check-2').click();
    await expect(page.getByTestId('tree-check-2')).toHaveAttribute('aria-checked', 'false');
    await expect.poll(async () => (await workoutsOf(page)).length).toBe(3);

    await page.getByTestId('tree-play-2').click();
    await expect(page.getByTestId('screen-workout')).toBeVisible();
    expect((await workoutsOf(page)).find(workout => workout.endedAt === null)?.dayId).toBe('stretching');
});

test('a training missed yesterday is logged for its own day', async ({ page }) => {
    await openTraining(page, { workouts: [] });
    await page.getByTestId('tree-check-0').click();
    await expect(page.getByTestId('tree-check-0')).toHaveAttribute('aria-checked', 'true');
    expect(await workoutsOf(page)).toMatchObject([{ date: '2026-12-21', dayId: 'upper' }]);
});

test('on a rest day a training of the plan is chosen', async ({ page }, testInfo) => {
    await openTraining(page, { workouts: [], days: PLAN.days.map(day => ({ ...day, weekdays: [] })) });
    await page.getByTestId('tree-play-1').click();
    await expect(page.getByTestId('train-anyway')).toHaveCSS('opacity', '1');
    await testInfo.attach('train-anyway', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('train-anyway-1').click();
    await expect(page.getByTestId('screen-workout')).toBeVisible();
    await expect(page.getByTestId('train-anyway')).toHaveCount(0);
});

test('on a new day the tree turns once', async ({ page }, testInfo) => {
    await openTraining(page, { treeSeen: '2026-12-21' });
    // Nothing can be ticked until it stands still.
    await expect(page.getByTestId('tree-check-0')).toHaveCount(0);
    await testInfo.attach('turning', { body: await page.screenshot(), contentType: 'image/png' });
    await expect(page.getByTestId('tree-check-2')).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('training_tree_day'))).toBe('2026-12-22');
});

test('with less motion the tree of the new day stands there at once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openTraining(page, { treeSeen: '2026-12-21' });
    await expect(page.getByTestId('tree-check-2')).toBeVisible();
    await page.getByTestId('tree-check-2').click();
    await expect(page.getByTestId('tree-check-2')).toHaveAttribute('aria-checked', 'true');
});

test('four trainings a day make the tree a row longer, and long names stay in the row', async ({ page }, testInfo) => {
    const name = 'Chest, back and shoulders';
    const days = PLAN.days.map((day, index) => ({ ...day, name: index === 1 ? name : day.name, weekdays: index < 4 ? [2] : [3] }));
    await openTraining(page, { workouts: [], days });
    await settled(page.getByTestId('tree-play-4'));
    await expect(page.getByTestId('tree-play-1')).toBeVisible();
    const word = await page.getByTestId('training-tree').getByText(name).boundingBox();
    const button = await page.getByTestId('tree-play-2').boundingBox();
    expect((word?.x ?? 0) + (word?.width ?? 0)).toBeLessThanOrEqual(button?.x ?? 0);
    await testInfo.attach('four', { body: await page.getByTestId('training-tree').screenshot(), contentType: 'image/png' });
});

test('after the last set the workout ends by itself, and its branch grows with what went better', async ({ page }, testInfo) => {
    const set = (kg: number, reps: number, at: number) => ({ kg, reps, at });
    const last = { id: 'last', date: '2026-12-15', startedAt: '2026-12-15T17:00:00.000Z', endedAt: '2026-12-15T17:30:00.000Z', dayId: 'rows', dayName: 'Rows', quick: false,
        exercises: [{ id: 'e-row', exerciseId: 'cableRowsWide', name: 'Cable rows', rest: 120, sets: [set(55, 8, 60), set(55, 8, 240)] }] };
    await openTraining(page, { workouts: [last], days: [{ id: 'rows', name: 'Rows', weekdays: [2], exercises: [{ id: 'e-row', exerciseId: 'cableRowsWide', sets: 2, reps: 8, drops: 0 }] }] });
    await page.locator('[data-testid^="tree-play-"]').first().click();
    await settled(page.getByTestId('workout-cableRowsWide-options'));
    await page.getByTestId('workout-cableRowsWide-kg-more').click();
    await page.getByTestId('workout-cableRowsWide-1-done').click();
    await settled(page.getByTestId('rest-close'));
    await page.getByTestId('rest-close').click();
    await expect(page.getByTestId('rest-sheet')).toHaveCount(0);
    await page.getByTestId('workout-cableRowsWide-2-done').click();
    await expect(page.getByTestId('workout-done-detail')).toContainText('2 sets in');
    // A slip: its arrow goes on with the workout, which then ends on a tap.
    await page.getByTestId('workout-done-back').click();
    await expect(page.getByTestId('workout-done')).toHaveCount(0);
    await expect(page.getByTestId('screen-workout')).toBeVisible();
    await page.getByTestId('workout-end').click();
    await expect(page.getByTestId('workout-done')).toHaveCount(1);
    await expect(page.getByTestId('workout-done')).toHaveCount(0);
    await expect(page.getByTestId('screen-workout')).toHaveCount(0);
    await expect(page.getByTestId('tree-gain')).toContainText('+ 2.5 kg');
    await testInfo.attach('gain', { body: await page.screenshot(), contentType: 'image/png' });
});

test('a tick can be taken back at its branch, and the chameleon is there again', async ({ page }) => {
    await openTraining(page, { workouts: [] });
    await expect(page.getByTestId('tree-play-1')).toBeVisible();
    await page.getByTestId('tree-check-1').click();
    await expect(page.getByTestId('tree-play-1')).toHaveCount(0);
    // Right away, while the branch still grows.
    await page.getByTestId('tree-check-1').click();
    await expect(page.getByTestId('tree-play-1')).toBeVisible();
    await expect(page.getByTestId('tree-check-1')).toHaveAttribute('aria-checked', 'false');
    await expect(page.getByTestId('tree-play-1')).toHaveCSS('opacity', '1');
});
