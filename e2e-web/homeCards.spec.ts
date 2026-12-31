import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { longPressDrag, openApp, settled, stored } from './app';

interface StoredCards { order: string[]; hidden: string[]; compact?: string[]; active: string[] }
const CARDS_KEY = '@fit_fuel_setting_home_cards';
const cardsOf = (page: Page) => stored<StoredCards>(page, CARDS_KEY);

const openCards = async (page: Page, cards: Partial<StoredCards>, theme = 'dark'): Promise<void> => {
    const order = ['phase', 'today', 'weight', 'training', 'water', 'stress', 'steps', 'caffeine', 'activity', 'sauna', 'sleep'];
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
    expect(after?.hidden).toEqual(['activity']);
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

test('let go anywhere else a card is only sorted, and meals and training have no area (#565)', async ({ page }) => {
    await openCards(page, {});
    // Clear of the bar over the lower edge.
    await page.getByTestId('home-card-row-sleep').scrollIntoViewIfNeeded();
    const weight = page.getByTestId('home-card-row-weight');
    const height = (await weight.boundingBox())?.height ?? 0;
    await longPressDrag(page, page.getByTestId('home-card-open-weight'), height);
    // Past the steps, the next passive card.
    await expect.poll(async () => (await cardsOf(page))?.order.slice(0, 7)).toEqual(['phase', 'today', 'training', 'water', 'stress', 'steps', 'weight']);
    expect((await cardsOf(page))?.active).toEqual(['water', 'stress']);
    await page.getByTestId('home-cards-active').scrollIntoViewIfNeeded();
    await longPressDrag(page, page.getByTestId('home-card-open-today'), height, async () => {
        await expect(page.getByTestId('card-drop-passive')).toHaveCount(0);
        await expect(page.getByTestId('card-drop-active')).toHaveCount(0);
    });
    await expect.poll(async () => (await cardsOf(page))?.order.slice(0, 3)).toEqual(['phase', 'training', 'today']);
});

for (const [theme, compact] of [['dark', ['training', 'water', 'steps', 'stress', 'caffeine']], ['light', ['training', 'water', 'steps']]] as const) {
    test(`passive cards tick themselves off on Start, ${theme} (#565)`, async ({ page }, testInfo) => {
        const order = ['water', 'steps', 'stress', 'caffeine', 'today', 'phase', 'weight', 'training', 'activity', 'sauna', 'sleep'];
        await openApp(page, { storage: {
            '@app_theme': theme, '@app_language': 'de',
            [CARDS_KEY]: { order, hidden: ['activity', 'sauna', 'sleep', 'weight', 'phase'], compact, active: ['stress'] },
        } });
        await expect(page.getByTestId('water-tile')).toContainText('Von selbst');
        await expect(page.getByTestId('steps-tile')).toContainText('8.000');
        await page.getByTestId('steps-tile-tick').click();
        await expect(page.getByTestId('steps-tile')).toContainText('Heute nicht');
        await testInfo.attach(`start-${theme}`, { body: await page.screenshot(), contentType: 'image/png' });
    });
}
