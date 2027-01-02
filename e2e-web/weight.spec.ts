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

    await page.getByTestId('phase-plan').click();
    const sheet = page.getByTestId('phase-plan-sheet');
    await settled(sheet);
    for (const phase of ['cut', 'bulk']) {
        await sheet.getByTestId('planned-append').click();
        await sheet.getByTestId(`planned-add-${phase}`).click();
    }
    await sheet.getByTestId('planned-weeks-1-less').click();
    await expect(sheet.getByTestId('planned-weeks-1')).toContainText('11');
    await expect(sheet.getByTestId('planned-dates-0')).toContainText('kg');
    await expect.poll(planned).toEqual([{ phase: 'cut', weeks: 12 }, { phase: 'bulk', weeks: 11 }]);
    await sheet.getByTestId('planned-down-0').click();
    await expect.poll(planned).toEqual([{ phase: 'bulk', weeks: 11 }, { phase: 'cut', weeks: 12 }]);
    await sheet.getByTestId('planned-remove-0').click();
    await expect.poll(planned).toEqual([{ phase: 'cut', weeks: 12 }]);

    // Another end of the running phase, and back to the sheet.
    await sheet.getByTestId('phase-plan-end').click();
    await page.getByTestId('date-picker-confirm').click();
    await settled(sheet);
    await sheet.getByTestId('phase-plan-done').click();
    await expect(sheet).toBeHidden();

    // With a plan the phases are in view: the line stands where the running one ends.
    await expect(forecast).toHaveText(/^After the cut about \d+ kg$/);
    await expect(page.getByTestId('weight-phase-line')).toHaveCount(1);
    await expect(page.getByTestId('weight-plan')).toHaveCount(1);
});
