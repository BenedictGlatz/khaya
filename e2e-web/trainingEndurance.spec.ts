/** Endurance beside the sets of the training plan (ADR 0073). */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { stored } from './app';
import { PLAN, openPlan, openTraining } from './trainingPlan';

const rounds = (count: number) => ({ id: 'e-bag', exerciseId: 'heavyBag', sets: count, reps: 0, drops: 0, seconds: 180 });
// Three times a week eighteen hard minutes, on Thursday before the shoulders of Friday.
const BOXING = { id: 'boxing', name: 'Boxing', weekdays: [1, 4, 6], exercises: [rounds(6)] };
const SHOULDERS = { id: 'shoulders', name: 'Shoulders', weekdays: [5], exercises: [{ id: 'e-raises', exerciseId: 'lateralRaises', sets: 6, reps: 10, drops: 0 }] };
const STRENGTH = PLAN.days.filter(day => ['legs', 'back'].includes((day as { id: string }).id));

test('the figure goes by the plan: sets, or endurance when there is nothing else', async ({ page }) => {
    await openTraining(page, { workouts: [], days: [BOXING, SHOULDERS] });
    await expect(page.getByTestId('weekly-endurance')).toContainText('54 min');
    await openPlan(page, 'muscles');
    await expect(page.getByTestId('cover-best')).toBeVisible();
    await expect(page.getByTestId('endurance-goal')).toContainText('21 min');
    await expect(page.getByTestId('endurance-shoulders')).toHaveText('Endurance high');
});

test('a plan with endurance alone asks for no sets', async ({ page }) => {
    await openTraining(page, { workouts: [], days: [BOXING] });
    await openPlan(page, 'muscles');
    await expect(page.getByTestId('endurance-overview')).toBeVisible();
    await expect(page.getByTestId('load-shoulders')).toContainText('High');
    await expect(page.getByTestId('plan-tab-muscles-open')).toHaveCount(0);
});

test('a plan with strength alone looks as before', async ({ page }) => {
    await openTraining(page, { workouts: [], days: STRENGTH });
    await expect(page.getByTestId('weekly-endurance')).toHaveCount(0);
    await openPlan(page, 'flow');
    await expect(page.getByTestId('back-to-back')).toHaveCount(0);
    await page.getByTestId('plan-tab-muscles').click();
    await expect(page.getByTestId('cover-best')).toBeVisible();
    await expect(page.getByTestId('endurance-week')).toHaveCount(0);
});

test('the hint about two days in a row is closed for good, and the days work below it', async ({ page }) => {
    await openTraining(page, { workouts: [], days: [BOXING, SHOULDERS] });
    await openPlan(page, 'flow');
    await expect(page.getByTestId('back-to-back')).toContainText('Thursday Boxing, Friday Shoulders');
    // The hint moves the days down: the choice of the last one still fits above the buttons.
    await page.getByTestId('weekday-sat').click();
    const choice = await page.getByTestId('unit-new').boundingBox();
    const footer = await page.getByTestId('flow-done').boundingBox();
    expect(choice && footer && choice.y + choice.height).toBeLessThanOrEqual(footer?.y ?? 0);
    await page.getByTestId('weekday-sat').click();
    await page.getByTestId('back-to-back-close').click();
    await expect(page.getByTestId('back-to-back')).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('training_tired_closed'))).toContain('boxing>shoulders');
});

const lastExercise = async (page: Page): Promise<Record<string, unknown> | undefined> =>
    Object.values((await stored<Record<string, Record<string, unknown>>>(page, '@fit_fuel_exercises')) ?? {}).at(-1);

test('a new sport is asked once, its muscles by a tap on the figure', async ({ page }) => {
    await openTraining(page, { workouts: [] });
    await page.getByTestId('training-exercises').click();
    await page.getByTestId('exercise-add').click();
    await page.getByTestId('exercise-name').fill('Hall');
    await page.getByTestId('exercise-sport-').click();
    await page.getByTestId('exercise-sport-name').fill('Climbing');
    await page.getByTestId('exercise-measure-minutes').click();
    await page.getByTestId('exercise-effort-hard').click();
    await page.getByTestId('exercise-muscles').click();
    // The left half of the back: the middle between both halves is no muscle.
    const back = page.getByTestId('figure-1-back');
    await back.scrollIntoViewIfNeeded();
    const box = await back.boundingBox();
    if (!box) throw new Error('The back is not drawn.');
    const tapBack = () => page.mouse.click(box.x + box.width * 0.25, box.y + box.height * 0.3);
    await tapBack();
    await expect(page.getByTestId('demand-back')).toHaveText('Back');
    await tapBack();
    await expect(page.getByTestId('demand-back')).toHaveText('Back strongly');
    await page.getByTestId('exercise-save').click();
    await expect.poll(() => lastExercise(page)).toMatchObject({ sport: 'Climbing', trains: 'endurance', effort: 'hard', demands: { lats: 'strong' } });

    // The second exercise of the sport has the answers already.
    await page.getByTestId('exercise-add').click();
    await page.getByTestId('exercise-sport-Climbing').click();
    await expect(page.getByTestId('exercise-endurance')).toContainText('Endurance, mostly hard');
});
