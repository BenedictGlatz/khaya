/**
 * The smart calorie target on Start (#316): with three weeks of weigh-ins
 * losing weight in maintenance, it asks to raise the daily target, and a tap
 * stores the change.
 */
import { expect, test } from '@playwright/test';
import { openApp, stored } from './app';

interface StoredProfile {
    settings?: { smartTracker?: { adjustment?: { kcal: number } | null } };
}

// A weigh-in every other day for three weeks, losing 0.3 kg a week from 80 kg.
const losingWeighIns: Record<number, { weight: number }> = {};
for (let offset = -20; offset <= 0; offset += 2) {
    losingWeighIns[offset] = { weight: Math.round((80 - (0.3 * (offset + 20)) / 7) * 10) / 10 };
}

test('asks to raise the target when the weight drops in maintenance, and stores the change', async ({ page }) => {
    await openApp(page, { weighInsByDayOffset: losingWeighIns });
    // The tracker set to ask first, as Settings → Profile & goals would.
    await page.evaluate(() => {
        const profile = JSON.parse(localStorage.getItem('@fit_fuel_user_profile') ?? '{}');
        profile.settings = { ...profile.settings, smartTracker: { mode: 'confirm' } };
        localStorage.setItem('@fit_fuel_user_profile', JSON.stringify(profile));
    });
    await page.reload();

    const note = page.getByTestId('smart-target-note');
    await expect(note).toContainText('Raise your daily target by 150 kcal?');
    await note.getByTestId('smart-target-apply').click();
    await expect(note).toBeHidden();
    await expect.poll(async () => (await stored<StoredProfile>(page, '@fit_fuel_user_profile'))?.settings?.smartTracker?.adjustment?.kcal)
        .toBe(150);
});
