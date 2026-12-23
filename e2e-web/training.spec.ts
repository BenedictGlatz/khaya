/** The Training tab (#457): an example plan, a day changed, an exercise changed, all still there after a reload. */
import { expect, test } from '@playwright/test';
import { openApp, openTab, settled, stored } from './app';

interface StoredSplit { name: string; days: { name: string; exercises: { exerciseId: string; sets: number; reps: number }[] }[] }

test('an example plan is added in the settings, and its days and exercises are changed', async ({ page }) => {
    await openApp(page);
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-data').click();
    await page.getByTestId('settings-seed-plans').click();
    await page.getByText('OK', { exact: true }).click();
    await openTab(page, 'training', 'screen-training');
    await expect(page.getByTestId('training-plans')).toBeVisible();
    await expect(page.getByTestId('training-day-4')).toContainText('Legs');
    const chest = page.getByTestId('weekly-sets-chest-count');
    await expect(chest).toHaveText('12.8 + 2');

    // The range of sets follows the experience in the profile, whose saving leads back here.
    await page.getByTestId('best-range-profile').click();
    const more = page.getByTestId('profile-experience-more');
    for (let tap = 0; tap < 5; tap++) await more.click();
    await expect(page.getByTestId('profile-level')).toContainText('Intermediate');
    await page.getByTestId('profile-save').click();
    await expect(page.getByTestId('screen-profile-setup')).toHaveCount(0);
    await expect(page.getByTestId('screen-training')).toHaveCount(1);
    await expect(page.getByTestId('best-range-note')).toContainText('8–15');
    await page.getByTestId('weekly-sets-chest').click();
    await page.getByTestId('focus-weak').click();
    // Each leg muscle has a row of its own, and one with too few sets is pointed out.
    await expect(page.getByTestId('weekly-sets-legs')).toHaveCount(0);
    await expect(page.getByTestId('weekly-sets-quads-warning')).toHaveCount(0);
    await expect(page.getByTestId('weekly-sets-hamstrings-minimum')).toBeVisible();
    await expect(page.getByTestId('weekly-sets-chest-mark')).toHaveText('Weak');
    await expect.poll(() => stored(page, '@fit_fuel_setting_muscle_focus')).toEqual({ chest: 'weak' });

    // A day: one set more of the butterfly, with 12 reps, and an exercise added.
    await page.getByTestId('training-day-3').click();
    await settled(page.getByTestId('planned-butterfly'));
    await page.getByTestId('planned-butterfly').click();
    await page.getByTestId('planned-sets-more').click();
    await page.getByTestId('planned-reps').fill('12');
    await page.getByTestId('day-add-exercise').click();
    await page.getByTestId('exercise-search').fill('push-ups');
    await page.getByTestId('exercise-pushups').click();
    await expect(page.getByTestId('picked-pushups')).toBeVisible();
    await page.getByTestId('exercise-picker-done').click();
    await page.getByTestId('day-save').click();
    await expect(page.getByTestId('day-editor')).toHaveCount(0);
    await expect(chest).toHaveText('16.8 + 2');

    // An exercise: the push-ups count half for the chest.
    await page.getByTestId('training-exercises').click();
    await settled(page.getByTestId('exercise-filter-chest'));
    await page.getByTestId('exercise-filter-chest').click();
    await page.getByTestId('exercise-pushups').click();
    for (let tap = 0; tap < 5; tap++) await page.getByTestId('share-chest-less').click();
    await page.getByTestId('exercise-save').click();
    await expect(page.getByTestId('exercise-form')).toHaveCount(0);
    await page.getByTestId('exercise-library-close').click();
    await expect(page.getByTestId('exercise-library')).toHaveCount(0);
    await expect(chest).toHaveText('15.3 + 2');

    await page.reload();
    await openTab(page, 'training', 'screen-training');
    await expect(chest).toHaveText('15.3 + 2');
    const splits = Object.values(await stored<Record<string, StoredSplit>>(page, '@fit_fuel_training_splits') ?? {});
    expect(splits).toHaveLength(4);
    const hybrid = splits.find(split => split.name === 'Hybrid 4');
    expect(hybrid?.days[2]?.exercises.find(exercise => exercise.exerciseId === 'butterfly')).toMatchObject({ sets: 4, reps: 12 });
});
