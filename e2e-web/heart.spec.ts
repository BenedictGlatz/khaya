/** The heart card on Start: the pulse of the last weeks, and how regularly was trained (#556). */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { openApp, settled, stored } from './app';

const DAILY_KEY = '@fit_fuel_daily_data';
// The local day, counted from today.
const dayKey = (offset: number): string => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => String(part).padStart(2, '0')).join('-');
};
const EVERY_WEEKDAY = [0, 1, 2, 3, 4, 5, 6];

interface Setup { pulses: (back: number) => number | null; trainedDays: number; theme: string; isCompact?: boolean; cardio?: boolean }

// Ten planned trainings in the last ten days, the latest of which were done.
const openHeart = async (page: Page, { pulses, trainedDays, theme, isCompact = false, cardio = false }: Setup): Promise<void> => {
    const days = Object.fromEntries(Array.from({ length: 60 }, (_unused, back) => [dayKey(-back), {
        ...(pulses(back) === null ? {} : { healthPulse: pulses(back) }),
        ...(cardio && back === 2 ? { healthCardio: 44.1 } : {}), ...(cardio && back === 58 ? { healthCardio: 42 } : {}),
    }]));
    const day = { id: 'a', name: 'Ganzkörper', weekdays: EVERY_WEEKDAY, exercises: [] };
    const plan = { id: 'plan', name: 'Plan', createdAt: dayKey(-9), days: [day] };
    const workouts = Object.fromEntries(Array.from({ length: trainedDays }, (_unused, back) => [`w${back}`, {
        id: `w${back}`, date: dayKey(-back), startedAt: `${dayKey(-back)}T10:00:00.000Z`, endedAt: `${dayKey(-back)}T11:00:00.000Z`, dayId: 'a', dayName: 'Ganzkörper', exercises: [],
    }]));
    await openApp(page, { storage: {
        '@app_theme': theme, '@app_language': 'de', [DAILY_KEY]: days,
        '@fit_fuel_training_splits': { plan }, '@fit_fuel_setting_active_split': 'plan', '@fit_fuel_workouts': workouts,
        '@fit_fuel_setting_training_plan_history': [{ from: dayKey(-9), plan: { id: 'plan', createdAt: dayKey(-9), days: [{ id: 'a', name: 'Ganzkörper', weekdays: EVERY_WEEKDAY }] } }],
        '@fit_fuel_setting_home_cards': { order: ['heart', 'steps', 'today'], hidden: ['phase', 'weight'], compact: isCompact ? ['heart', 'steps', 'training'] : ['training'], active: ['steps'] },
    } });
};

for (const theme of ['dark', 'light'] as const) {
    test(`the heart card shows the pulse, the training and what helps, ${theme}`, async ({ page }, testInfo) => {
        await page.setViewportSize({ width: theme === 'dark' ? 360 : 390, height: 844 });
        const attach = async (name: string): Promise<void> => testInfo.attach(`${name}-${theme}`, { body: await page.screenshot(), contentType: 'image/png' });
        // Rising into a pulse too high, with seven of ten trainings done.
        await openHeart(page, { pulses: back => 68 - Math.round(back / 8), trainedDays: 7, theme });
        await expect(page.getByTestId('heart-level')).toHaveText('Etwas zu hoch');
        await expect(page.getByTestId('heart-training-count')).toHaveText('7 von 10 geplanten in 4 Wochen');
        await expect(page.getByTestId('heart-training-hint')).toHaveText(/Dafür fehlt noch 1\sTraining\./);
        await attach('heart-high');
        await page.getByTestId('heart-to-training').scrollIntoViewIfNeeded();
        await page.getByTestId('heart-to-training').click();
        await settled(page.getByTestId('screen-training'));
    });

    test(`the heart card in the good range and as a tile, ${theme}`, async ({ page }, testInfo) => {
        const attach = async (name: string): Promise<void> => testInfo.attach(`${name}-${theme}`, { body: await page.screenshot(), contentType: 'image/png' });
        await openHeart(page, { pulses: back => 55 + Math.round(back / 9), trainedDays: 9, theme, cardio: true, isCompact: true });
        await expect(page.getByTestId('heart-tile')).toContainText('Alles gut');
        await attach('heart-tile');
        await page.getByTestId('heart-tile').click({ position: { x: 30, y: 30 } });
        await settled(page.getByTestId('heart-pulse'));
        await expect(page.getByTestId('heart-level')).toHaveText('Guter Bereich');
        await expect(page.getByTestId('heart-training-percent')).toHaveText('90 %');
        await expect(page.getByTestId('heart-cardio')).toHaveText('44');
        await attach('heart-good');
    });
}

test('without a watch a pulse counted by hand is enough', async ({ page }, testInfo) => {
    await openHeart(page, { pulses: () => null, trainedDays: 0, theme: 'dark' });
    await expect(page.getByTestId('heart-note')).toHaveText('Noch kein Puls');
    await testInfo.attach('heart-none', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('heart-resting').fill('64');
    await expect(page.getByTestId('heart-level')).toHaveText('Woche 1 von 4');
    await expect.poll(async () => (await stored<Record<string, { restingPulse?: number }>>(page, DAILY_KEY))?.[dayKey(0)]?.restingPulse).toBe(64);
    await testInfo.attach('heart-first', { body: await page.screenshot(), contentType: 'image/png' });
});
