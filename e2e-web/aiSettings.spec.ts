import { expect, test } from '@playwright/test';
import { openApp } from './app';

// The settings of the AI chat (#559). The provider is played here: no test calls a real one.
const KEY = 'sk-test-abcdefgh4f2a';
const MODELS = { data: [
    { id: 'a/reader', name: 'Reader', input_modalities: ['text', 'image'], supported_features: ['tools'], pricing: { input: 0.3, output: 1.2 } },
    { id: 'b/writer', name: 'Writer', input_modalities: ['text'], supported_features: ['tools'], pricing: { input: 0.1, output: 0.4 } },
] };
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type' };

test('sets up a key, which stays on the device, and chooses a model', async ({ page }, testInfo) => {
    await page.route('https://cloud-api.near.ai/**', async route => {
        const request = route.request();
        if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
        if (request.url().endsWith('/models')) return route.fulfill({ json: MODELS, headers: CORS });
        const isKnown = request.headers().authorization === `Bearer ${KEY}`;
        return route.fulfill({ status: isKnown ? 200 : 401, json: {}, headers: CORS });
    });
    await openApp(page);
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-ai').click();

    await page.getByTestId('ai-key').fill('sk-wrong-key-0000');
    await page.getByTestId('ai-test').click();
    await expect(page.getByTestId('ai-test-result')).toContainText('does not know this key');
    await testInfo.attach('ai-wrong', { body: await page.screenshot(), contentType: 'image/png' });

    await page.getByTestId('ai-key-stored').click();
    await page.getByTestId('ai-key').fill(KEY);
    await page.getByTestId('ai-test').click();
    await expect(page.getByTestId('ai-test-result')).toContainText('works');
    await expect(page.getByTestId('ai-key-stored')).toContainText('4f2a');

    await page.getByTestId('ai-choose-chat').click();
    await expect(page.getByTestId('ai-model-b/writer')).toHaveCount(0);
    await testInfo.attach('ai-models', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('ai-model-a/reader').click();
    await expect(page.getByTestId('ai-choose-chat')).toContainText('Reader');
    await testInfo.attach('ai-works', { body: await page.screenshot(), contentType: 'image/png' });

    // Still there after a new start, and not among the data that is synced or backed up.
    await page.reload();
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-ai').click();
    await expect(page.getByTestId('ai-key-stored')).toContainText('4f2a');
});
