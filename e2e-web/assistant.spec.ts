import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { PROFILE, openApp, settled } from './app';

// The chameleon as the app's AI (#559). The server and the AI provider are played here.
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type' };
const MODELS = { data: [{ id: 'm', name: 'M', input_modalities: ['text', 'image'], supported_features: ['tools'], pricing: { input: 1, output: 1 } }] };
const DAILY = '@fit_fuel_daily_data';
const SETTINGS = { provider: 'near', access: { near: { key: 'sk-test', chatModel: 'm' } } };
const TOOLS = [
    { name: 'log_water', description: 'Water', inputSchema: { type: 'object' }, annotations: { readOnlyHint: false, destructiveHint: false } },
    { name: 'delete_day_entry', description: 'Delete', inputSchema: { type: 'object' }, annotations: { readOnlyHint: false, destructiveHint: true } },
];
const today = (): string => new Date().toLocaleDateString('sv');

/** What the played AI does next: a tool call, or an answer. */
type Step = { tool: string; args: Record<string, unknown> } | { says: string; tokens?: number };

// A server with the records of one account, whose only tool adds glasses, and an AI that follows a script.
const play = async (page: Page, steps: Step[]): Promise<{ records: Map<string, { key: string; part: string; value: string | null; seq: number }> }> => {
    const records = new Map<string, { key: string; part: string; value: string | null; seq: number }>();
    let seq = 0;
    const put = (key: string, part: string, value: string | null): void => { records.set(`${key}|${part}`, { key, part, value, seq: ++seq }); };
    await page.route('**/api/sync**', async route => {
        const request = route.request();
        if (request.method() === 'POST') {
            const body = request.postDataJSON() as { records: { key: string; part: string; value: string | null }[] };
            for (const { key, part, value } of body.records) put(key, part, value);
            return route.fulfill({ json: { rejected: [], user: 'me@example.org' } });
        }
        const since = Number(new URL(request.url()).searchParams.get('since') ?? 0);
        const newer = [...records.values()].filter(record => record.seq > since);
        return route.fulfill({ json: { user: 'me@example.org', records: newer.map(({ key, part, value }) => ({ key, part, value, updatedAt: Date.now() })), cursor: seq, more: false } });
    });
    await page.route('**/api/tools', async route => {
        const { method, params } = route.request().postDataJSON() as { method: string; params: { name: string; arguments: { add?: number } } };
        if (method === 'initialize') return route.fulfill({ json: { result: { instructions: '' } } });
        if (method === 'tools/list') return route.fulfill({ json: { result: { tools: TOOLS } } });
        const day = JSON.parse(records.get(`${DAILY}|${today()}`)?.value ?? '{}') as { waterGlasses?: number };
        put(DAILY, today(), JSON.stringify({ ...day, waterGlasses: (day.waterGlasses ?? 0) + (params.arguments.add ?? 0) }));
        return route.fulfill({ json: { result: { content: [{ type: 'text', text: '{}' }], isError: false } } });
    });
    await page.route('https://cloud-api.near.ai/**', async route => {
        if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
        if (route.request().url().endsWith('/models')) return route.fulfill({ json: MODELS, headers: CORS });
        const step = steps.shift() ?? { says: 'Ende.' };
        const message = 'says' in step ? { role: 'assistant', content: step.says }
            : { role: 'assistant', content: null, tool_calls: [{ id: 'c', type: 'function', function: { name: step.tool, arguments: JSON.stringify(step.args) } }] };
        return route.fulfill({ json: { choices: [{ message }], usage: { prompt_tokens: 'says' in step ? step.tokens ?? 0 : 0, completion_tokens: 0 } }, headers: CORS });
    });
    return { records };
};

const ask = async (page: Page, text: string): Promise<void> => {
    await page.getByTestId('assistant').click({ delay: 700 });
    await page.getByTestId('assistant-input').fill(text);
    await page.getByTestId('assistant-send').click();
};

test('explains how to set the AI up before there is a key', async ({ page }, testInfo) => {
    await openApp(page);
    await page.getByTestId('assistant').click();
    await expect(page.getByTestId('assistant-says')).toContainText('I need an AI');
    await testInfo.attach('a-setup', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('assistant-set-up').click();
    await expect(page.getByTestId('ai-key')).toBeVisible();
    // It goes along to every page with the bar.
    await expect(page.getByTestId('assistant')).toBeVisible();
});

test('grows together with its bubble before the microphone holds up the page', async ({ page }) => {
    await play(page, []);
    await page.addInitScript(() => {
        // What moves by itself at the moment the microphone is asked for; it never opens here.
        navigator.mediaDevices.getUserMedia = () => {
            const moving = document.getAnimations().filter(({ playState }) => playState === 'running').map(motion => (motion instanceof CSSTransition ? motion.transitionProperty : (motion.effect as KeyframeEffect).getTiming().iterations === 1 ? 'opens' : 'swings'));
            document.title = [...new Set(moving)].sort().join(' ');
            return new Promise(() => undefined);
        };
    });
    await openApp(page, { storage: { '@app_ai_settings': SETTINGS, '@fit_fuel_user_profile': PROFILE } });
    await page.getByTestId('assistant').click();
    await expect(page).toHaveTitle('opens swings transform');
    await expect(page.getByTestId('assistant-says')).toBeVisible();
    await page.getByTestId('assistant-close').click();
    await expect(page.getByTestId('assistant-bubble')).toHaveCount(0);
});

test('sits on every tab, in the pantry on the shopping list', async ({ page }, testInfo) => {
    await openApp(page);
    const places: Record<string, number> = {};
    for (const tab of ['training', 'planner', 'home', 'dishes', 'pantry']) {
        await page.getByTestId(`tab-${tab}`).click();
        await settled(page.getByTestId('assistant'));
        places[tab] = Math.round((await page.getByTestId('assistant').boundingBox())?.y ?? 0);
        await testInfo.attach(`t-${tab}`, { body: await page.screenshot(), contentType: 'image/png' });
    }
    expect(new Set([places.training, places.planner, places.home, places.dishes]).size).toBe(1);
    // It does not cover the button there, which still opens the list.
    expect(places.pantry).toBeLessThan((places.home ?? 0) - 50);
    await page.getByTestId('pantry-shopping').click();
    await expect(page.getByTestId('screen-cart')).toBeVisible();
    await expect(page.getByTestId('assistant')).toBeVisible();
});

test('can be sent away, and comes back from the settings', async ({ page }, testInfo) => {
    await openApp(page);
    await page.getByTestId('assistant').click();
    await page.getByTestId('assistant-hide').click();
    await expect(page.getByTestId('assistant-says')).toContainText('Settings');
    await page.getByTestId('assistant-close').click();
    await expect(page.getByTestId('assistant')).toHaveCount(0);
    await page.reload();
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-ai').click();
    await testInfo.attach('a-settings', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('ai-show').click();
    await page.getByTestId('tab-home').click();
    await expect(page.getByTestId('assistant')).toBeVisible();
});

test('logs what it is told, shows it, and takes it back', async ({ page }, testInfo) => {
    const { records } = await play(page, [{ tool: 'log_water', args: { date: today(), add: 2 } }, { says: 'Snap, caught: two glasses.' }]);
    await openApp(page, { storage: { '@app_ai_settings': SETTINGS, '@fit_fuel_user_profile': PROFILE } });
    await expect.poll(() => records.size).toBeGreaterThan(0);
    await ask(page, 'Two glasses of water');
    await expect(page.getByTestId('assistant-says')).toHaveText('Snap, caught: two glasses.');
    await expect(page.getByTestId('assistant-bubble')).toContainText('+2 glasses');
    await testInfo.attach('a-answer', { body: await page.screenshot(), contentType: 'image/png' });
    const water = (): unknown => (JSON.parse(records.get(`${DAILY}|${today()}`)?.value ?? '{}') as { waterGlasses?: number }).waterGlasses;
    expect(water()).toBe(2);
    await page.getByTestId('assistant-undo').click();
    await expect(page.getByTestId('assistant-says')).toContainText('Tongue back');
    await expect.poll(water).toBeFalsy();
    await page.getByTestId('assistant-close').click();
    await expect(page.getByTestId('assistant-bubble')).toHaveCount(0);
});

test('asks before it deletes, and leaves it after a no', async ({ page }, testInfo) => {
    await play(page, [{ tool: 'delete_day_entry', args: { date: today(), entry: 'sauna' } }, { says: 'It stays.' }]);
    await openApp(page, { storage: { '@app_ai_settings': SETTINGS, '@fit_fuel_user_profile': PROFILE } });
    await ask(page, 'Delete the sauna');
    await expect(page.getByTestId('assistant-says')).toHaveText('Delete the entry?');
    await expect(page.getByTestId('assistant-bubble')).toContainText('Sauna');
    await testInfo.attach('a-asking', { body: await page.screenshot(), contentType: 'image/png' });
    // A tap beside the bubble decides nothing.
    await page.getByTestId('assistant-backdrop').click({ position: { x: 10, y: 10 } });
    await page.getByTestId('assistant-no').click();
    await expect(page.getByTestId('assistant-says')).toHaveText('It stays.');
    await expect(page.getByTestId('assistant-undo')).toHaveCount(0);
});

test('says once when the month is over its limit, and the settings show the amount', async ({ page }, testInfo) => {
    // The played model costs 1 $ for a million tokens.
    await play(page, [{ says: 'Cheap.', tokens: 120_000 }, { says: 'Dear.', tokens: 1_000_000 }, { says: 'Still here.', tokens: 1000 }]);
    await openApp(page, { storage: { '@app_ai_settings': SETTINGS, '@fit_fuel_user_profile': PROFILE } });
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-ai').click();
    await expect(page.getByTestId('ai-limit')).toHaveText('Off');
    await page.getByTestId('ai-limit-more').click();
    await expect(page.getByTestId('ai-limit')).toHaveText('$1');

    await ask(page, 'One');
    await expect(page.getByTestId('assistant-says')).toHaveText('Cheap.');
    await expect(page.getByTestId('assistant-limit')).toHaveCount(0);
    await page.getByTestId('assistant-close').click();
    // The page that lay under the bubble already knows.
    await expect(page.getByTestId('ai-spent')).toHaveText('about $0.12');
    await page.getByTestId('ai-spent').scrollIntoViewIfNeeded();
    await testInfo.attach('a-spent', { body: await page.screenshot(), contentType: 'image/png' });

    await ask(page, 'Two');
    await expect(page.getByTestId('assistant-says')).toHaveText('Dear.');
    await expect(page.getByTestId('assistant-limit')).toContainText('more than $1');
    await testInfo.attach('a-limit', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('assistant-close').click();
    await ask(page, 'Three');
    await expect(page.getByTestId('assistant-says')).toHaveText('Still here.');
    await expect(page.getByTestId('assistant-limit')).toHaveCount(0);
});
