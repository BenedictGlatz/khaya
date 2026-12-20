/**
 * The weight page (#259): opened from Start's weight card, it lists every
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

    await page.getByTestId('weight-adjust').click();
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
