/**
 * The weight page (#259): opened from Start's card of the goal phase, it lists every
 * weigh-in with where it came from, corrects one and deletes one, noting the
 * deletion so the Apple Health import does not bring it back.
 */
import { expect, test } from '@playwright/test';
import { dayKey, openApp, settled, stored } from './app';

interface StoredWeighIn {
    weight: number;
    timestamp: string;
    source?: 'manual' | 'health';
}

test('lists, corrects and deletes weigh-ins', async ({ page }) => {
    await openApp(page, { weighInsByDayOffset: { [-2]: { weight: 80, source: 'health' }, [-1]: { weight: 79.5, source: 'manual' } } });
    const twoDaysAgo = await dayKey(page, -2);
    const yesterday = await dayKey(page, -1);

    await page.getByTestId('weight-log-open').click();
    const screen = page.getByTestId('screen-weight-log');
    await expect(screen).toBeVisible();
    await expect(screen.getByTestId(`weigh-in-${twoDaysAgo}`)).toContainText('Apple Health');
    await expect(screen.getByTestId(`weigh-in-${yesterday}`)).toContainText('By hand');

    // Corrected by 0.1 kg; it keeps where it came from.
    await screen.getByTestId(`weigh-in-edit-${twoDaysAgo}`).click();
    const sheet = page.getByTestId('weigh-in-sheet');
    await settled(sheet);
    await sheet.getByTestId('weight-more').click();
    await sheet.getByTestId('weigh-in-sheet-save').click();
    await expect(sheet).toBeHidden();
    await expect.poll(async () => (await stored<Record<string, StoredWeighIn>>(page, '@fit_fuel_weight_history'))?.[twoDaysAgo])
        .toMatchObject({ weight: 80.1, source: 'health' });

    // Deleted after asking, and noted as deleted.
    await screen.getByTestId(`weigh-in-delete-${yesterday}`).click();
    await page.getByTestId('alert-confirm').click();
    await expect(screen.getByTestId(`weigh-in-${yesterday}`)).toHaveCount(0);
    const history = await stored<Record<string, StoredWeighIn>>(page, '@fit_fuel_weight_history');
    expect(Object.keys(history ?? {})).toEqual([twoDaysAgo]);
    expect(Object.keys((await stored<Record<string, string>>(page, '@fit_fuel_weight_deletions')) ?? {})).toEqual([yesterday]);

    // Back to Start.
    await page.getByTestId('weight-log-back').click();
    await expect(page.getByTestId('screen-dashboard')).toBeVisible();
});

test('works out a body fat with the tape and keeps it with the weigh-in (#319)', async ({ page }) => {
    await openApp(page, { weighInsByDayOffset: { [-1]: { weight: 80, source: 'manual' } } });
    const yesterday = await dayKey(page, -1);

    await page.getByTestId('weight-log-open').click();
    const screen = page.getByTestId('screen-weight-log');
    await screen.getByTestId(`weigh-in-edit-${yesterday}`).click();
    const sheet = page.getByTestId('weigh-in-sheet');
    await settled(sheet);
    await sheet.getByTestId('weigh-in-calculate-body-fat').click();

    const calculator = page.getByTestId('body-fat-calculator');
    await settled(calculator);
    await calculator.getByTestId('body-fat-height').fill('180');
    await calculator.getByTestId('body-fat-neck').fill('38');
    await calculator.getByTestId('body-fat-waist').fill('85');
    await expect(calculator.getByTestId('body-fat-result')).toContainText('16.1');
    await calculator.getByTestId('body-fat-apply').click();

    await settled(sheet);
    await expect(sheet.getByTestId('weigh-in-body-fat')).toHaveValue('16.1');
    await sheet.getByTestId('weigh-in-sheet-save').click();
    await expect(sheet).toBeHidden();
    await expect(screen.getByTestId(`weigh-in-body-fat-${yesterday}`)).toContainText('16.1');
    await expect.poll(async () => (await stored<Record<string, StoredWeighIn & { bodyFat?: unknown }>>(page, '@fit_fuel_weight_history'))?.[yesterday]?.bodyFat)
        .toEqual({ percent: 16.1, source: 'tape' });
});

test('plans the next phases on Start and draws them (#333, #611)', async ({ page }) => {
    await openApp(page, { weighInsByDayOffset: { [-3]: { weight: 80, source: 'manual' }, [-1]: { weight: 79.8, source: 'manual' } } });
    const planned = async () => (await stored<{ settings?: { plannedPhases?: unknown } }>(page, '@fit_fuel_user_profile'))?.settings?.plannedPhases;
    const forecast = page.getByTestId('weight-forecast');
    await expect(forecast).toHaveText(/^On \d\d\.\d\d\. about/);

    // By the phase's name (#637); the next test takes the link at the top.
    await page.getByTestId('phase-selector').click();
    const sheet = page.getByTestId('phase-plan-sheet');
    await settled(sheet);
    for (const phase of ['cut', 'bulk']) {
        await sheet.getByTestId('planned-append').click();
        await sheet.getByTestId(`planned-add-${phase}`).click();
    }
    await expect.poll(planned).toEqual([{ phase: 'cut', weeks: 12 }, { phase: 'bulk', weeks: 12 }]);
    await expect(sheet.getByTestId('phase-plan-until-0')).toContainText('kg');

    // The sheet of a phase: a week less, and after the cut's place the bulk's.
    const goal = page.getByTestId('phase-goal-sheet');
    await sheet.getByTestId('phase-plan-1').click();
    await settled(goal);
    await goal.getByTestId('phase-goal-weeks-less').click();
    await goal.getByTestId('phase-goal-done').click();
    await expect.poll(planned).toEqual([{ phase: 'cut', weeks: 12 }, { phase: 'bulk', weeks: 11 }]);
    await settled(sheet);
    await sheet.getByTestId('phase-plan-1').click();
    await settled(goal);
    await goal.getByTestId('phase-goal-up').click();
    await expect.poll(planned).toEqual([{ phase: 'bulk', weeks: 11 }, { phase: 'cut', weeks: 12 }]);
    await goal.getByTestId('phase-goal-remove').click();
    await expect.poll(planned).toEqual([{ phase: 'cut', weeks: 12 }]);

    // Another end of the running phase, and back to the list.
    await settled(sheet);
    await sheet.getByTestId('phase-plan-running').click();
    await settled(goal);
    await goal.getByTestId('phase-goal-end').click();
    await page.getByTestId('date-picker-confirm').click();
    await settled(sheet);
    await sheet.getByTestId('phase-plan-done').click();
    await expect(sheet).toBeHidden();

    // With a plan the phases are in view: the line stands where the running one ends.
    await expect(forecast).toHaveText(/^After the cut about \d+ kg$/);
    await expect(page.getByTestId('weight-phase-line')).toHaveCount(1);
    await expect(page.getByTestId('weight-plan')).toHaveCount(1);
});

test('the next planned phase starts by itself, and the running one ends today at the earliest (#637)', async ({ page }) => {
    const inDays = (days: number): string => new Date(Date.now() + days * 86_400_000).toISOString();
    const settings = { goalPhase: 'maintenance', phaseStartDate: inDays(-14), phaseEndDate: inDays(-1), plannedPhases: [{ phase: 'cut', weeks: 12 }] };
    const profile = { name: 'Tester', weight: 95, height: 188, gender: 'M', birthday: '1990-01-01', settings };
    await openApp(page, { weighInsByDayOffset: { [-3]: { weight: 95, source: 'manual' }, [-1]: { weight: 95, source: 'manual' } }, storage: { '@fit_fuel_user_profile': profile } });
    await expect(page.getByTestId('phase-selector')).toContainText('Cut');
    await expect(page.getByTestId('phase-day')).toHaveText('83 days left');

    await page.getByTestId('phase-selector').click();
    const sheet = page.getByTestId('phase-plan-sheet');
    const goal = page.getByTestId('phase-goal-sheet');
    await settled(sheet);
    await sheet.getByTestId('planned-append').click();
    await sheet.getByTestId('planned-add-bulk').click();
    await sheet.getByTestId('phase-plan-running').click();
    await settled(goal);
    await goal.getByTestId('phase-goal-end').click();
    // The wheels begin with today.
    await expect(page.getByTestId('date-picker-confirm')).toBeVisible();
    await expect(page.getByRole('button', { name: String(new Date().getFullYear() - 1), exact: true })).toHaveCount(0);
    await page.getByTestId('date-picker-confirm').click();
    await settled(sheet);
    await sheet.getByTestId('phase-plan-done').click();
    await expect(page.getByTestId('phase-selector')).toContainText('Cut');
});

test('a phase has a goal weight and calories of its own, and the daily target follows (#611)', async ({ page }) => {
    const inDays = (days: number): string => new Date(Date.now() + days * 86_400_000).toISOString();
    const profile = { name: 'Tester', weight: 95, height: 188, gender: 'M', birthday: '1990-01-01', settings: { goalPhase: 'cut', phaseStartDate: inDays(-7), phaseEndDate: inDays(84) } };
    await openApp(page, { weighInsByDayOffset: { [-1]: { weight: 95, source: 'manual' } }, storage: { '@fit_fuel_user_profile': profile } });
    interface StoredSettings { phaseGoal?: { goal: unknown; from: { weight: number } } | null }
    const phaseGoal = async () => (await stored<{ settings?: StoredSettings }>(page, '@fit_fuel_user_profile'))?.settings?.phaseGoal;
    const goal = page.getByTestId('phase-goal-sheet');
    const openRunning = async (): Promise<void> => {
        await settled(page.getByTestId('phase-plan-sheet'));
        await page.getByTestId('phase-plan-running').click();
        await settled(goal);
    };
    await page.getByTestId('phase-plan').click();
    await openRunning();
    await expect(goal.getByTestId('phase-goal-percent')).toContainText('15');

    // Down to where it is too fast, then the way out with more weeks.
    while (await goal.getByTestId('phase-goal-tooFast').count() === 0) await goal.getByTestId('phase-goal-weight-less').click();
    await expect(goal.getByTestId('phase-goal-done')).toHaveText('Plan it anyway');
    await goal.getByTestId('phase-goal-more-weeks').click();
    await expect(goal.getByTestId('phase-goal-good')).toBeVisible();
    const calories = ((await goal.getByTestId('phase-goal-calories').textContent()) ?? '').match(/[\d,]+/)?.[0];
    await goal.getByTestId('phase-goal-done').click();
    await expect.poll(phaseGoal).toMatchObject({ goal: { kind: 'weight' }, from: { weight: 95 } });
    await settled(page.getByTestId('phase-plan-sheet'));
    await expect(page.getByTestId('phase-plan-calories-running')).toHaveText(`${calories} kcal`);

    // Back to the general percentage.
    await openRunning();
    await goal.getByTestId('phase-goal-reset').click();
    await expect(goal.getByTestId('phase-goal-percent')).toContainText('15');
    await goal.getByTestId('phase-goal-done').click();
    await expect.poll(phaseGoal).toBeNull();
});
