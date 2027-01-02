import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { closeCardSheet, longPressDrag, openApp, settled, stored } from './app';

interface StoredCards { order: string[]; hidden: string[]; compact?: string[]; active: string[] }
const CARDS_KEY = '@fit_fuel_setting_home_cards';
const cardsOf = (page: Page) => stored<StoredCards>(page, CARDS_KEY);

const openCards = async (page: Page, cards: Partial<StoredCards>, theme = 'dark'): Promise<void> => {
    const order = ['phase', 'today', 'training', 'water', 'stress', 'heart', 'steps', 'caffeine', 'activity', 'sauna', 'sleep'];
    await openApp(page, { storage: {
        '@app_theme': theme, '@app_language': 'de',
        [CARDS_KEY]: { order, hidden: ['sauna', 'activity'], compact: ['training', 'water', 'stress', 'steps', 'caffeine'], active: ['water', 'stress'], ...cards },
    } });
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-home').click();
    await settled(page.getByTestId('home-card-row-today'));
};

test('a card is dropped at the area of the other group, wherever the list is scrolled to (#565)', async ({ page }, testInfo) => {
    await openCards(page, {});
    const attach = async (name: string): Promise<void> => testInfo.attach(name, { body: await page.screenshot(), contentType: 'image/png' });
    await attach('cards');

    // The passive sauna, switched off and far down: the area for active waits at the top.
    const sauna = page.getByTestId('home-card-open-sauna');
    await sauna.scrollIntoViewIfNeeded();
    const top = (await page.getByTestId('screen-settings-home').boundingBox())?.y ?? 0;
    const box = await sauna.boundingBox();
    if (!box) throw new Error('No sauna row.');
    await longPressDrag(page, sauna, top + 130 - (box.y + box.height / 2), async () => {
        await expect(page.getByTestId('card-drop-active')).toBeVisible();
        await expect(page.getByTestId('card-drop-passive')).toHaveCount(0);
        await attach('drag');
    });
    await expect.poll(async () => (await cardsOf(page))?.active).toEqual(['water', 'stress', 'sauna']);
    const after = await cardsOf(page);
    expect(after?.hidden).not.toContain('sauna');
    expect(after?.compact).toContain('sauna');
    await expect(page.getByTestId('home-card-switched')).toHaveText('Sauna ist jetzt aktiv');
    await expect(page.getByTestId('card-drop-active')).toHaveCount(0);
    await attach('dropped');

    // Back again at the area above the bar.
    const stress = page.getByTestId('home-card-open-stress');
    await stress.scrollIntoViewIfNeeded();
    const from = await stress.boundingBox();
    const bar = await page.getByTestId('tab-home').boundingBox();
    if (!from || !bar) throw new Error('No stress row or bar.');
    await longPressDrag(page, stress, bar.y - 60 - (from.y + from.height / 2), async () => {
        await expect(page.getByTestId('card-drop-passive')).toBeVisible();
        await attach('drag-back');
    });
    await expect.poll(async () => (await cardsOf(page))?.active).toEqual(['water', 'sauna']);
});

test('let go anywhere else a card is only sorted, and the main cards have no area (#565)', async ({ page }) => {
    await openCards(page, {});
    // Clear of the bar over the lower edge.
    await page.getByTestId('home-card-row-caffeine').scrollIntoViewIfNeeded();
    const heart = page.getByTestId('home-card-row-heart');
    const height = (await heart.boundingBox())?.height ?? 0;
    await longPressDrag(page, page.getByTestId('home-card-open-heart'), height);
    // Past the steps, the next passive card.
    await expect.poll(async () => (await cardsOf(page))?.order.slice(0, 8)).toEqual(['tree', 'phase', 'today', 'training', 'water', 'stress', 'steps', 'heart']);
    expect((await cardsOf(page))?.active).toEqual(['water', 'stress']);
    await page.getByTestId('home-cards-main').scrollIntoViewIfNeeded();
    await longPressDrag(page, page.getByTestId('home-card-open-today'), height, async () => {
        await expect(page.getByTestId('card-drop-passive')).toHaveCount(0);
        await expect(page.getByTestId('card-drop-active')).toHaveCount(0);
    });
    await expect.poll(async () => (await cardsOf(page))?.order.slice(0, 4)).toEqual(['tree', 'phase', 'training', 'today']);
});

test('Start shows the main cards, then the active, then the passive ones, and a main card can go (ADR 0089)', async ({ page }, testInfo) => {
    // Mixed as older versions stored them.
    await openApp(page, { storage: { '@app_language': 'de', [CARDS_KEY]: { order: ['water', 'today', 'steps', 'phase', 'stress', 'training'], hidden: ['tree', 'sauna', 'caffeine', 'activity', 'sleep', 'heart', 'contacts', 'sunscreen', 'alcohol', 'smoking'], compact: ['water', 'steps', 'stress', 'training', 'today'], active: ['stress'] } } });
    const top = async (testId: string): Promise<number> => (await page.getByTestId(testId).boundingBox())?.y ?? NaN;
    await settled(page.getByTestId('passive-card'));
    await testInfo.attach('groups', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
    expect(await top('stress-tile')).toBeLessThan(await top('passive-card'));
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-home').click();
    await settled(page.getByTestId('home-card-row-today'));
    await testInfo.attach('groups-settings', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('home-card-off-today').click();
    await expect.poll(async () => (await cardsOf(page))?.hidden).toContain('today');
    await page.getByTestId('tab-home').click();
    await settled(page.getByTestId('passive-card'));
    await expect(page.getByTestId('today-tile')).toHaveCount(0);
});

test('whoever showed the weight without the goal phase finds both in one card, and can switch it off for good (#611)', async ({ page }) => {
    const order = ['today', 'weight', 'phase', 'training'];
    await openApp(page, { storage: { [CARDS_KEY]: { order, hidden: ['phase', 'tree'], active: [] } }, weighInsByDayOffset: { [-1]: { weight: 80 } } });
    await expect(page.getByTestId('weight-card')).toContainText('80 kg');
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-home').click();
    await settled(page.getByTestId('home-card-row-phase'));
    await page.getByTestId('home-card-off-phase').click();
    await expect.poll(async () => (await cardsOf(page))?.hidden).toContain('phase');
    expect((await cardsOf(page))?.order).not.toContain('weight');
    await page.reload();
    await expect(page.getByTestId('screen-dashboard')).toBeVisible();
    await expect(page.getByTestId('today-to-planner')).toBeVisible();
    await expect(page.getByTestId('weight-card')).toHaveCount(0);
});

for (const theme of ['dark', 'light'] as const) {
    test(`all that goes by itself is one card, and asks what it was instead, ${theme} (#612)`, async ({ page }, testInfo) => {
        const order = ['water', 'steps', 'sleep', 'sauna', 'stress', 'sunscreen', 'contacts', 'alcohol', 'smoking', 'caffeine', 'today', 'phase', 'training', 'activity'];
        await openApp(page, { storage: {
            '@app_theme': theme, '@app_language': 'de', '@fit_fuel_setting_sunscreen_months': [new Date().getMonth() + 1], '@fit_fuel_setting_bedtime': '23:00',
            [CARDS_KEY]: { order, hidden: ['tree', 'activity', 'phase', 'heart'], compact: ['training', 'caffeine'], active: [] },
        } });
        const attach = async (name: string): Promise<void> => { await page.waitForTimeout(500); await testInfo.attach(`${name}-${theme}`, { body: await page.screenshot(), contentType: 'image/png' }); };
        const day = async (): Promise<string> => JSON.stringify(await stored(page, '@fit_fuel_daily_data'));
        await settled(page.getByTestId('passive-card'));
        await page.getByTestId('passive-card').scrollIntoViewIfNeeded();
        await attach('passive');
        await page.getByTestId('passive-steps').click();
        await settled(page.getByTestId('steps-sheet'));
        await attach('passive-steps');
        await page.getByTestId('steps-input').fill('4200');
        await page.getByTestId('steps-close').click();
        await expect(page.getByTestId('passive-steps')).toContainText('4.200');
        await page.getByTestId('passive-water').click();
        await settled(page.getByTestId('water-amount-sheet'));
        for (let glass = 0; glass < 5; glass += 1) await page.getByTestId('water-amount-more').click();
        await attach('passive-water');
        await page.getByTestId('water-amount-done').click();
        await expect(page.getByTestId('passive-water')).toContainText('1,25 l');
        await expect(page.getByTestId('passive-water')).not.toBeChecked();
        await page.getByTestId('passive-contacts').click();
        await expect(page.getByTestId('passive-contacts')).not.toBeChecked();
        await expect.poll(day).toContain('"waterGlasses":5');
        await expect.poll(day).toContain('"contacts":false');
        await attach('passive-changed');
    });
}

for (const theme of ['dark', 'light'] as const) {
    test(`contacts, sunscreen and smoking are one tick a day, ${theme} (#557, #568)`, async ({ page }, testInfo) => {
        const cards = { order: ['contacts', 'sunscreen', 'smoking', 'today'], hidden: ['phase'], active: ['contacts', 'sunscreen', 'smoking'] };
        const attach = async (name: string): Promise<void> => testInfo.attach(name, { body: await page.screenshot(), contentType: 'image/png' });
        await openApp(page, { storage: {
            '@app_theme': theme, '@app_language': 'de', [CARDS_KEY]: { ...cards, compact: ['training'] },
            '@fit_fuel_setting_sunscreen_months': [new Date().getMonth() + 1],
        } });
        await expect(page.getByTestId('contacts-status')).toHaveText('Noch offen');
        await expect(page.getByTestId('sunscreen-status')).toHaveText('Noch offen');
        await attach(`ticks-${theme}`);
        await page.getByTestId('contacts-tick').click();
        await expect(page.getByTestId('contacts-status')).toHaveText('Erledigt. Schön!');
        await page.getByTestId('smoking-smoked').click();
        await expect(page.getByTestId('smoking-status')).toHaveText('Morgen ist ein neuer Tag.');
        await expect.poll(async () => Object.values(await stored<Record<string, unknown>>(page, '@fit_fuel_daily_data') ?? {})[0])
            .toEqual({ contacts: true, smokeFree: false });
        await attach(`ticked-${theme}`);

        // Out of season the sunscreen stays away; its months are in the card's own settings.
        await page.getByTestId('sunscreen-settings').click();
        await settled(page.getByTestId('sunscreen-month-jan'));
        await attach(`months-${theme}`);
        const month = (await stored<number[]>(page, '@fit_fuel_setting_sunscreen_months'))?.[0] ?? 1;
        const names = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
        await page.getByTestId(`sunscreen-month-${names[month - 1]}`).click();
        await closeCardSheet(page);
        for (const card of ['contacts', 'smoking']) await page.getByTestId(`home-card-compact-${card}`).click();
        await page.getByTestId('tab-home').click();
        await expect(page.getByTestId('contacts-tile')).toContainText('Erledigt');
        await expect(page.getByTestId('sunscreen-card')).toHaveCount(0);
        await attach(`tick-tiles-${theme}`);
    });
}

for (const theme of ['dark', 'light'] as const) {
    test(`the alcohol card logs drinks and names the risk of the week, ${theme} (#568)`, async ({ page }, testInfo) => {
        await page.setViewportSize(theme === 'dark' ? { width: 360, height: 640 } : { width: 390, height: 844 });
        const attach = async (name: string): Promise<void> => testInfo.attach(name, { body: await page.screenshot(), contentType: 'image/png' });
        await openApp(page, { storage: {
            '@app_theme': theme, '@app_language': 'de', [CARDS_KEY]: { order: ['alcohol', 'today'], hidden: ['phase'], compact: ['training'], active: ['alcohol'] },
        } });
        await expect(page.getByTestId('alcohol-status')).toHaveText('Noch offen');
        await attach(`alcohol-open-${theme}`);
        await page.getByTestId('alcohol-none').click();
        await expect(page.getByTestId('alcohol-status')).toHaveText('Eingetragen');
        await page.getByTestId('alcohol-beer').click();
        await attach(`alcohol-beer-${theme}`);
        await page.getByTestId('alcohol-beer-large').click();
        await expect(page.getByTestId('alcohol-today')).toHaveText('Heute 1 Bier');
        await expect(page.getByTestId('alcohol-risk')).toHaveText('Unter 27 g ist das Risiko gering. Gar keiner ist am besten.');
        await page.getByTestId('alcohol-wine').click();
        await expect(page.getByTestId('alcohol-today')).toHaveText('Heute 1 Bier, 1 Wein');
        await expect(page.getByTestId('alcohol-grams')).toHaveText('32 g Alkohol');
        await expect(page.getByTestId('alcohol-risk')).toHaveText('27 bis 81 g: mittleres Risiko.');
        await attach(`alcohol-${theme}`);
        await page.reload();
        await expect(page.getByTestId('alcohol-today')).toHaveText('Heute 1 Bier, 1 Wein');
        await page.getByTestId('alcohol-undo').click();
        await page.getByTestId('alcohol-undo').click();
        await expect(page.getByTestId('alcohol-status')).toHaveText('Noch offen');
        await expect.poll(async () => JSON.stringify(await stored(page, '@fit_fuel_daily_data'))).not.toContain('alcohol');

        await page.getByTestId('alcohol-settings').click();
        await settled(page.getByTestId('home-card-switch-group'));
        await closeCardSheet(page);
        await page.getByTestId('home-card-compact-alcohol').click();
        await page.getByTestId('tab-home').click();
        await page.getByTestId('alcohol-tile').click({ position: { x: 30, y: 30 } });
        await settled(page.getByTestId('alcohol-spirits'));
        await page.getByTestId('alcohol-spirits').click();
        await attach(`alcohol-sheet-${theme}`);
        await page.getByTestId('alcohol-close').click();
        await expect(page.getByTestId('alcohol-tile')).toContainText('1 in 7 Tagen');
        await expect(page.getByTestId('alcohol-sheet')).toHaveCount(0);
        await attach(`alcohol-tile-${theme}`);
    });
}
