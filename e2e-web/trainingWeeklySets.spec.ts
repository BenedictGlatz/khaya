/** The page with the sets each muscle gets in a week, and the sheet of one muscle (#513). */
import { expect, test } from '@playwright/test';
import { settled, stored } from './app';
import { openTraining } from './trainingPlan';

const entry = (exerciseId: string, sets: number) => ({ id: `e-${exerciseId}`, exerciseId, sets, reps: 8, drops: 0 });
interface StoredPlan { days: { id: string; exercises: { exerciseId: string; sets: number }[] }[] }

test('the sets of a muscle are looked up and changed where they come from', async ({ page }, testInfo) => {
    await openTraining(page, { days: [
        { id: 'back', name: 'Back', weekdays: [4], exercises: [entry('cableRowsWide', 4), entry('cablePulldownsWide', 5)] },
        { id: 'push', name: 'Push', weekdays: [1], exercises: [entry('bbBenchpress1ct', 6)] },
    ] });
    await page.getByTestId('training-weekly-sets').click();
    await settled(page.getByTestId('weekly-sets-leave'));
    await page.getByTestId('weekly-sets-back').click();
    await expect(page.getByTestId('tip-back')).toBeVisible();
    await page.getByTestId('weekly-sets-muscle-traps').click();
    await settled(page.getByTestId('muscle-title'));
    const before = Number(await page.getByTestId('muscle-total').innerText());
    await testInfo.attach('muscle', { body: await page.screenshot(), contentType: 'image/png' });

    // Quick taps all count.
    const more = page.locator('[data-testid^="muscle-"][data-testid$="-more"]').first();
    await more.click();
    await more.click();
    await expect.poll(async () => Number(await page.getByTestId('muscle-total').innerText())).toBeGreaterThan(before + 1);

    // An exercise that hits it fully goes to the training one chooses.
    await page.getByTestId('muscle-add-shrugs').click();
    await page.getByTestId('muscle-add-to-push').click();
    await expect(page.getByTestId('muscle-source-shrugs')).toBeVisible();
    await expect.poll(async () => (await stored<Record<string, StoredPlan>>(page, '@fit_fuel_training_splits'))?.plan?.days.map(day => day.exercises.map(({ exerciseId }) => exerciseId)))
        .toEqual([['cableRowsWide', 'cablePulldownsWide'], ['bbBenchpress1ct', 'shrugs']]);
});
