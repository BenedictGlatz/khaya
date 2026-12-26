/** The sheet with the training plan in four steps (#511). */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { longPressDrag, stored } from './app';
import { closePlan, openPlan, openTraining } from './trainingPlan';

interface StoredPlan { rhythm?: boolean; days: { id: string; name: string; weekdays?: number[]; exercises: { exerciseId: string; sets: number }[] }[] }
const storedPlan = async (page: Page): Promise<StoredPlan | undefined> => (await stored<Record<string, StoredPlan>>(page, '@fit_fuel_training_splits'))?.plan;

test('trainings are put on a weekday in their order, up to four', async ({ page }, testInfo) => {
    await openTraining(page, { workouts: [] });
    await openPlan(page, 'flow');
    await expect(page.getByTestId('weekday-tue')).toContainText('Boxing, Stretching');
    await page.getByTestId('weekday-tue').click();
    await expect(page.getByTestId('units-menu-detail')).toHaveText('2 of 4');
    await page.getByTestId('unit-1').click();
    await page.getByTestId('unit-new').click();
    await expect(page.getByTestId('units-menu-detail')).toHaveText('4 of 4');
    // Full: no new one, and those not chosen cannot be.
    await expect(page.getByTestId('unit-new')).toHaveCount(0);
    await expect(page.getByTestId('unit-4')).toBeDisabled();
    await testInfo.attach('full', { body: await page.screenshot(), contentType: 'image/png' });
    // One taken off, the others move up.
    await page.getByTestId('unit-2').click();
    await expect(page.getByTestId('units-menu-detail')).toHaveText('3 of 4');
    await page.getByTestId('units-menu-close').click({ position: { x: 5, y: 5 } });
    await expect(page.getByTestId('weekday-tue')).toContainText('Stretching, Upper body and 1 more');

    // The tree behind the sheet follows.
    await closePlan(page);
    await expect(page.getByTestId('training-tree')).toContainText('Stretching');
    await expect(page.getByTestId('training-tree')).toContainText('Upper body');
});

test('a training opens from the tree, and its exercise in place: sets, time instead of reps, order, out', async ({ page }, testInfo) => {
    await openTraining(page, { workouts: [] });
    await page.getByTestId('training-tree').getByText('Stretching', { exact: true }).first().click();
    await expect(page.getByTestId('plan-title')).toHaveText('Stretching');
    await page.getByTestId('planned-hipFlexorStretch').click();
    await page.getByTestId('planned-sets-more').click();
    await expect(page.getByTestId('planned-hipFlexorStretch-summary')).toHaveText('3 × 45 s');
    await page.getByTestId('planned-by-reps').click();
    await expect(page.getByTestId('planned-hold')).toHaveCount(0);
    await expect(page.getByTestId('planned-reps')).toBeVisible();
    await testInfo.attach('stretch', { body: await page.screenshot(), contentType: 'image/png' });

    // An exercise added, then dragged up by its grip.
    await page.getByTestId('day-add-exercise').click();
    await page.getByTestId('exercise-tile-chest').click();
    await page.getByTestId('exercise-pushups-add').click();
    await page.getByTestId('exercises-done').click();
    await expect(page.getByTestId('planned-remove')).toHaveCount(0);
    await longPressDrag(page, page.getByTestId('planned-pushups-grip'), -110);
    await expect.poll(async () => (await storedPlan(page))?.days.find(day => day.id === 'stretching')?.exercises.map(exercise => exercise.exerciseId))
        .toEqual(['pushups', 'hipFlexorStretch']);
    await page.getByTestId('planned-pushups').click();
    await page.getByTestId('planned-remove').click();
    await expect.poll(async () => (await storedPlan(page))?.days.find(day => day.id === 'stretching')?.exercises.length).toBe(1);
});

test('a plan is copied, renamed and deleted, and a rhythm takes two trainings on a day', async ({ page }, testInfo) => {
    await openTraining(page, { workouts: [] });
    await openPlan(page, 'plan');
    await page.getByTestId('plan-more-1').click();
    await page.getByTestId('plan-more-1-copy').click();
    await page.getByTestId('plan-more-2').click();
    await page.getByTestId('plan-more-2-rename').click();
    await page.getByTestId('plan-name').fill('Holiday');
    await page.getByTestId('plan-name-save').click();
    await expect(page.getByTestId('plan-2')).toContainText('Holiday');
    await page.getByTestId('plan-more-2').click();
    await page.getByTestId('plan-more-2-delete').click();
    await page.getByTestId('alert-confirm').click();
    await expect(page.getByTestId('plan-2')).toHaveCount(0);

    await page.getByTestId('plan-rhythm').click();
    await page.getByTestId('rhythm-2-add').click();
    await page.getByTestId('unit-3').click();
    await expect(page.getByTestId('units-menu-detail')).toHaveText('2 of 4');
    await page.getByTestId('units-menu-close').click({ position: { x: 5, y: 5 } });
    // The second one of a day has no number of its own, so no plus either.
    await expect(page.getByTestId('rhythm-3-add')).toHaveCount(0);
    await expect(page.getByTestId('rhythm-4-add')).toBeVisible();
    await testInfo.attach('rhythm-two', { body: await page.screenshot(), contentType: 'image/png' });
    expect((await storedPlan(page))?.rhythm).toBe(true);
});
