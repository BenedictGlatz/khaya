/** The sheet with the training plan in its tabs (#511). */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { longPressDrag, settled, stored, swipe } from './app';
import { openPlan, openTraining } from './trainingPlan';

interface StoredPlan { rhythm?: boolean; days: { id: string; name: string; weekdays?: number[]; exercises: { exerciseId: string; sets: number }[] }[] }
const storedPlan = async (page: Page): Promise<StoredPlan | undefined> => (await stored<Record<string, StoredPlan>>(page, '@fit_fuel_training_splits'))?.plan;

test('trainings are put on a weekday in their order, up to four', async ({ page }, testInfo) => {
    await openTraining(page, { workouts: [] });
    await openPlan(page, 'flow');
    await expect(page.getByTestId('weekday-tue-1')).toContainText('Boxing');
    await expect(page.getByTestId('weekday-tue-2')).toContainText('Stretching');
    await page.getByTestId('weekday-tue').click();
    await expect(page.getByTestId('units-menu-detail')).toHaveText('2 of 4');
    await page.getByTestId('unit-1').click();
    await page.getByTestId('unit-new').click();
    // It goes on to the new training; done with it, back to the week.
    await expect(page.getByTestId('plan-title')).toHaveText('Training 6');
    await page.getByTestId('day-done').click();
    await page.getByTestId('weekday-tue').click();
    await expect(page.getByTestId('units-menu-detail')).toHaveText('4 of 4');
    // Full: no new one, and those not chosen cannot be.
    await expect(page.getByTestId('unit-new')).toHaveCount(0);
    await expect(page.getByTestId('unit-4')).toBeDisabled();
    await testInfo.attach('full', { body: await page.screenshot(), contentType: 'image/png' });
    // One taken off, the others move up.
    await page.getByTestId('unit-2').click();
    await expect(page.getByTestId('units-menu-detail')).toHaveText('3 of 4');
    await page.getByTestId('units-menu-close').click({ position: { x: 5, y: 5 } });
    await expect(page.getByTestId('weekday-tue-1')).toContainText('Stretching');
    await expect(page.getByTestId('weekday-tue-2')).toContainText('Upper body');
    await expect(page.getByTestId('weekday-tue-3')).toContainText('Training 6');

    // The tree behind the sheet follows.
    await page.getByTestId('flow-done').click();
    await expect(page.getByTestId('plan-sheet')).toHaveCount(0);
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
    // Anywhere on its row.
    await page.getByTestId('exercise-pushups-tap').click();
    await expect(page.getByTestId('picked-pushups')).toHaveText(/1/);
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
    // iOS opens the keyboard only for a field that gets the focus while a tap is handled, so note whether each one did.
    await page.evaluate(() => {
        const seen = window as unknown as { inTap: boolean; focusedInTap: boolean[] };
        seen.focusedInTap = [];
        window.addEventListener('click', () => {
            seen.inTap = true;
            setTimeout(() => { seen.inTap = false; }, 0);
        }, true);
        document.addEventListener('focusin', event => {
            if ((event.target as HTMLElement).dataset.testid === 'plan-name') seen.focusedInTap.push(seen.inTap);
        });
    });
    const focusedInTap = () => page.evaluate(() => (window as unknown as { focusedInTap: boolean[] }).focusedInTap.splice(0));
    await page.getByTestId('plan-new').click();
    await expect(page.getByTestId('plan-name')).toBeFocused();
    expect(new Set(await focusedInTap())).toEqual(new Set([true]));
    await page.keyboard.type('Third');
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('plan-2')).toContainText('Third');
    await page.getByTestId('plan-more-2').click();
    await page.getByTestId('plan-more-2-delete').click();
    await page.getByTestId('alert-confirm').click();
    await expect(page.getByTestId('plan-2')).toHaveCount(0);
    await page.getByTestId('plan-1').click();

    // A copy is renamed at once.
    await page.getByTestId('plan-more-1').click();
    await page.getByTestId('plan-more-1-copy').click();
    await expect(page.getByTestId('plan-name')).toBeFocused();
    expect(new Set(await focusedInTap())).toEqual(new Set([true]));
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

test('the muscles say what the plan lacks, and a suggestion goes into it and out again with a tap', async ({ page }, testInfo) => {
    await openTraining(page, { workouts: [] });
    await openPlan(page, 'muscles');
    const open = page.getByTestId('plan-tab-muscles-open');
    const before = Number(await open.innerText());
    await expect(page.getByTestId('cover-best')).toHaveText(`${9 - before} of 9`);
    await testInfo.attach('muscles', { body: await page.screenshot(), contentType: 'image/png' });
    const add = page.getByTestId('plan-muscles').locator('[data-testid^="exercise-"][data-testid$="-add"]').first();
    const id = (await add.getAttribute('data-testid'))?.split('-')[1] ?? '';
    await add.click();
    await expect(page.getByTestId(`picked-${id}`)).toHaveText(/1/);
    const planned = async () => (await storedPlan(page))?.days.flatMap(day => day.exercises.map(({ exerciseId }) => exerciseId));
    await expect.poll(planned).toContain(id);
    await testInfo.attach('muscles-added', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId(`exercise-${id}-remove`).click();
    await expect.poll(planned).not.toContain(id);
    await expect(open).toHaveText(String(before));

    // The exercises to add start with what is missing.
    await page.getByTestId('plan-tab-flow').click();
    await page.getByTestId('weekday-sat-1').click();
    await page.getByTestId('day-add-exercise').click();
    await expect(page.getByText('Still missing something')).toBeVisible();
    await testInfo.attach('missing', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('plan-tab-muscles').click();
    await page.getByTestId('muscles-done').click();
    await expect(page.getByTestId('plan-sheet')).toHaveCount(0);
});

test('a swipe turns to the tab beside the one shown, keeps a name being typed, and leaves a dragged row alone', async ({ page }) => {
    await openTraining(page, { workouts: [] });
    await openPlan(page, 'plan');
    const pages = page.getByTestId('plan-swipe');
    const width = page.viewportSize()?.width ?? 390;
    const isShown = async (tab: string) => {
        await expect(page.getByTestId(`plan-tab-${tab}`)).toHaveAttribute('aria-selected', 'true');
        await expect.poll(async () => Math.round((await pages.getByTestId('swipe-page-current').boundingBox())?.x ?? -999)).toBe(Math.round((await pages.boundingBox())?.x ?? 0));
    };
    await settled(pages);
    // Nothing lies before the first tab.
    await swipe(page, pages, width * 0.5, { from: 0.3 });
    await isShown('plan');
    await page.getByTestId('plan-more-1').click();
    await page.getByTestId('plan-more-1-rename').click();
    await page.getByTestId('plan-name').fill('Swiped');
    await swipe(page, pages, -width * 0.5, { from: 0.8 });
    await isShown('flow');
    await expect(page.getByTestId('plan-name')).toHaveCount(0);
    await expect.poll(async () => (await stored<Record<string, { name: string }>>(page, '@fit_fuel_training_splits'))?.plan?.name).toBe('Swiped');
    await swipe(page, pages, -width * 0.5, { from: 0.8 });
    await isShown('muscles');
    await swipe(page, pages, -width * 0.5, { from: 0.8 });
    await isShown('muscles');
    await swipe(page, pages, width * 0.5, { from: 0.2 });
    await isShown('flow');
    await swipe(page, pages, width * 0.5, { from: 0.2 });
    await isShown('plan');

    // A row held by its grip goes with the finger, also when that moves sideways.
    await page.getByTestId('plan-rhythm').click();
    await settled(page.getByTestId('rhythm-2-grip'));
    await swipe(page, page.getByTestId('rhythm-2-grip'), -width * 0.5, { holdMs: 200 });
    // Longer than a page takes to turn.
    await page.waitForTimeout(500);
    await isShown('flow');
    // The tab bar behind the sheet did not take any of it.
    await page.getByTestId('flow-done').click();
    await expect(page.getByTestId('plan-sheet')).toHaveCount(0);
    expect(Math.round((await page.getByTestId('screen-training').boundingBox())?.x ?? -1)).toBe(0);
});
