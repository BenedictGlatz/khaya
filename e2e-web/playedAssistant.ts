// The server and the AI provider of the chat with the chameleon (#559), played for the web tests.
import type { Page } from '@playwright/test';

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type' };
const MODELS = { data: [{ id: 'm', name: 'M', input_modalities: ['text', 'image'], supported_features: ['tools'], pricing: { input: 1, output: 1 } }] };
/** Where the app keeps what is logged for a day. */
export const DAILY = '@fit_fuel_daily_data';
/** A chat that is set up. */
export const SETTINGS = { provider: 'near', access: { near: { key: 'sk-test', chatModel: 'm' } } };
const TOOLS = [
    { name: 'log_water', description: 'Water', inputSchema: { type: 'object' }, annotations: { readOnlyHint: false, destructiveHint: false } },
    { name: 'add_one_off_meal', description: 'Meal', inputSchema: { type: 'object' }, annotations: { readOnlyHint: false, destructiveHint: false } },
    { name: 'delete_day_entry', description: 'Delete', inputSchema: { type: 'object' }, annotations: { readOnlyHint: false, destructiveHint: true } },
];
/**
 * Today, as the app names a day.
 * @returns The date, YYYY-MM-DD
 */
export const today = (): string => new Date().toLocaleDateString('sv');

/** What the played AI does next: a tool call, an answer, a refusal with its status, or nothing at all while one waits. */
export type Step = { tool: string; args: Record<string, unknown> } | { says: string; tokens?: number } | { fails: number } | 'waits';

/**
 * A microphone that is asked for and never opens. The WebKit of the test machines has none at all, unlike an iPhone.
 * It writes into the page's title what moves by itself at the moment it is asked for.
 * @param page - The page, before the app is opened
 * @returns Resolves once it is set up
 */
const silentMicrophone = async (page: Page): Promise<void> => void await page.addInitScript(() => {
    const getUserMedia = (): Promise<never> => {
        const moving = document.getAnimations().filter(({ playState }) => playState === 'running').map(motion => (motion instanceof CSSTransition ? motion.transitionProperty : (motion.effect as KeyframeEffect).getTiming().iterations === 1 ? 'opens' : 'swings'));
        document.title = [...new Set(moving)].sort().join(' ');
        return new Promise(() => undefined);
    };
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } });
    for (const name of ['MediaRecorder', 'AudioContext']) {
        if (!(name in window)) Object.defineProperty(window, name, { configurable: true, value: class { close(): Promise<void> { return Promise.resolve(); } } });
    }
});

/**
 * Plays a server with the records of one account, whose only tool adds glasses, an AI that follows a script, and a
 * microphone that hears nothing.
 * @param page - The page, before the app is opened
 * @param steps - What the AI does, one after the other
 * @returns The records on the server
 */
export const play = async (page: Page, steps: Step[]): Promise<{ records: Map<string, { key: string; part: string; value: string | null; seq: number }> }> => {
    await silentMicrophone(page);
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
        if (step === 'waits') return;
        if ('fails' in step) return route.fulfill({ status: step.fails, json: {}, headers: CORS });
        const message = 'says' in step ? { role: 'assistant', content: step.says }
            : { role: 'assistant', content: null, tool_calls: [{ id: 'c', type: 'function', function: { name: step.tool, arguments: JSON.stringify(step.args) } }] };
        return route.fulfill({ json: { choices: [{ message }], usage: { prompt_tokens: 'says' in step ? step.tokens ?? 0 : 0, completion_tokens: 0 } }, headers: CORS });
    });
    return { records };
};
