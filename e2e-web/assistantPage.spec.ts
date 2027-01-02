import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { PROFILE, openApp } from './app';
import { DAILY, SETTINGS, play, today } from './playedAssistant';

// The page with the conversation (#614, ADR 0095). The server and the AI provider are played.
const SET_UP = { storage: { '@app_ai_settings': SETTINGS, '@fit_fuel_user_profile': PROFILE } };
const WATER = { tool: 'log_water', args: { date: today(), add: 2 } };
const KEYBOARD_HEIGHT = 336;

const openPage = async (page: Page): Promise<void> => {
    await page.getByTestId('assistant').click({ delay: 700 });
    // It has slid in, and its own chameleon is the only one.
    await expect.poll(async () => Math.round((await page.getByTestId('screen-conversation').boundingBox())?.x ?? -1)).toBe(0);
    await expect(page.getByTestId('assistant')).toHaveCount(0);
    await expect(page.getByTestId('conversation-chameleon')).toBeVisible();
};
const write = async (page: Page, text: string): Promise<void> => {
    await page.getByTestId('message-input').fill(text);
    await page.getByTestId('message-send').click();
};
const says = (page: Page) => page.getByTestId('conversation-says');

test('shows what was said in the bubble, and takes it back there', async ({ page }, testInfo) => {
    const { records } = await play(page, [WATER, { says: 'Snap, caught: two glasses.' }]);
    await openApp(page, SET_UP);
    await expect.poll(() => records.size).toBeGreaterThan(0);
    await page.getByTestId('tab-planner').click();
    await page.getByTestId('assistant').click();
    await page.getByTestId('assistant-write').click();
    await page.getByTestId('assistant-input').fill('Two glasses of water');
    await page.getByTestId('assistant-send').click();
    await expect(page.getByTestId('assistant-says')).toHaveText('Snap, caught: two glasses.');

    await openPage(page);
    await expect(page.getByTestId('assistant-bubble')).toHaveCount(0);
    await expect(page.getByTestId('conversation-list')).toContainText('Two glasses of water');
    await expect(page.getByTestId('conversation-bubble')).toContainText('+2 glasses');
    await testInfo.attach('page', { body: await page.screenshot(), contentType: 'image/png' });
    const water = (): unknown => (JSON.parse(records.get(`${DAILY}|${today()}`)?.value ?? '{}') as { waterGlasses?: number }).waterGlasses;
    expect(water()).toBe(2);
    await page.getByTestId('conversation-undo').click();
    await expect(says(page)).toContainText('Tongue back');
    await expect.poll(water).toBeFalsy();

    // Back to where one was, without the bubble.
    await page.getByTestId('conversation-back').click();
    await expect(page.getByTestId('screen-conversation')).toHaveCount(0);
    await expect(page.getByTestId('screen-diet')).toBeInViewport();
    await expect(page.getByTestId('assistant')).toBeVisible();
    await expect(page.getByTestId('assistant-bubble')).toHaveCount(0);
});

test('writes, asks before it deletes and says what went wrong, all on the page', async ({ page }) => {
    await play(page, [WATER, { says: 'Caught.' }, { tool: 'delete_day_entry', args: { date: today(), entry: 'sauna' } }, { says: 'It stays.' }, { fails: 401 }, 'waits']);
    await openApp(page, SET_UP);
    await openPage(page);
    // An example goes into the field, to be sent by the user.
    await page.getByTestId('conversation-exampleLog').click();
    await expect(page.getByTestId('message-input')).toHaveValue('Two glasses of water');
    await page.getByTestId('message-input').press('Enter');
    await expect(says(page)).toHaveText('Caught.');

    await write(page, 'Delete the sauna');
    await expect(says(page)).toHaveText('Delete the entry?');
    await page.getByTestId('conversation-no').click();
    await expect(says(page)).toHaveText('It stays.');
    // The water can still be taken back.
    await expect(page.getByTestId('past-undo')).toHaveCount(1);

    await write(page, 'How much protein?');
    await expect(page.getByTestId('conversation-set-up')).toBeVisible();
    await write(page, 'And now?');
    await expect(says(page)).toContainText('Taking aim');
    // What is going on goes on in the bubble.
    await page.getByTestId('conversation-back').click();
    await expect(page.getByTestId('assistant-says')).toContainText('Taking aim');
    await openPage(page);
    await page.getByTestId('message-stop').click();
    await expect(says(page)).toHaveText('Stopped.');
});

test('stays on the device over a new start, and goes when it is deleted', async ({ page }) => {
    const { records } = await play(page, [{ says: 'Hello yourself.' }, { says: 'New here?' }]);
    const asked: string[] = [];
    page.on('request', request => { if (request.url().endsWith('/chat/completions')) asked.push(request.postData() ?? ''); });
    await openApp(page, SET_UP);
    await openPage(page);
    await write(page, 'Hello chameleon');
    await expect(says(page)).toHaveText('Hello yourself.');

    await page.reload();
    await expect(page.getByTestId('startup-overlay')).toHaveCount(0);
    await openPage(page);
    await expect(says(page)).toHaveText('Hello yourself.');
    await write(page, 'Once more');
    await expect(says(page)).toHaveText('New here?');
    await expect(page.getByText(/^Today, /)).toHaveCount(2);
    // The model begins afresh, and the account knows nothing of it.
    expect(asked[1]).not.toContain('Hello chameleon');
    expect(JSON.stringify([...records.values()])).not.toContain('Hello chameleon');

    await page.getByTestId('conversation-delete').click();
    await page.getByText('Delete', { exact: true }).click();
    await expect(page.getByTestId('conversation-exampleLog')).toBeVisible();
    await page.reload();
    await openPage(page);
    await expect(page.getByTestId('conversation-exampleLog')).toBeVisible();
});

test('keeps its field and its end above the keyboard', async ({ page }, testInfo) => {
    await play(page, []);
    const turns = [1, 2, 3, 4, 5, 6].map(id => ({ id: String(id), at: Date.now(), talk: 1, said: `Question ${id}`, answer: { text: `Answer ${id}`, lines: [{ label: 'Water', value: '+1' }] } }));
    await openApp(page, { storage: { ...SET_UP.storage, '@app_ai_conversation': turns } });
    await openPage(page);
    await page.getByTestId('message-input').focus();
    // An iPhone lays its keyboard over the page, and tells only the size of what is left.
    await page.evaluate(keyboard => {
        const viewport = window.visualViewport;
        if (!viewport) return;
        const height = window.innerHeight - keyboard;
        Object.defineProperty(viewport, 'height', { configurable: true, get: () => height });
        viewport.dispatchEvent(new Event('resize'));
    }, KEYBOARD_HEIGHT);
    const visible = (page.viewportSize()?.height ?? 0) - KEYBOARD_HEIGHT;
    const bottomOf = async (testID: string): Promise<number> => { const box = await page.getByTestId(testID).boundingBox(); return box ? box.y + box.height : Infinity; };
    await expect.poll(() => bottomOf('message-field')).toBeLessThanOrEqual(visible);
    // The field also grows with what is written, and the last answer stays above it.
    await page.getByTestId('message-input').fill('I had eight slices of bread for lunch, four of them with cottage cheese and four with turkey, and half an apple');
    const topOfField = async (): Promise<number> => (await page.getByTestId('message-field').boundingBox())?.y ?? 0;
    await expect.poll(async () => await topOfField() - await bottomOf('conversation-bubble')).toBeGreaterThanOrEqual(0);
    expect(await bottomOf('message-field')).toBeLessThanOrEqual(visible);
    await testInfo.attach('keyboard', { body: await page.screenshot(), contentType: 'image/png' });
});

test('leads to the settings before there is a key', async ({ page }) => {
    await openApp(page);
    await openPage(page);
    await expect(says(page)).toContainText('I need an AI');
    await expect(page.getByTestId('message-field')).toHaveCount(0);
    await page.getByTestId('conversation-set-up').click();
    await expect(page.getByTestId('ai-key')).toBeVisible();
    await expect(page.getByTestId('assistant')).toBeVisible();
});
