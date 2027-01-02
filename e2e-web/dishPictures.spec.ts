// Dish pictures drawn with the user's own AI (#615). The provider is played here: no test calls a real one.
import { expect, test } from '@playwright/test';
import type { Page, TestInfo } from '@playwright/test';
import { BOLOGNESE, MINCE, PASTA, SAUCE, openApp, stored } from './app';

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type' };
const SVG = '<svg viewBox="0 0 48 48"><path d="M7 25 H41 C 41 34.5 33 41 24 41 C 15 41 7 34.5 7 25 Z" fill="#EEDFC4"/><circle cx="24" cy="20" r="9" fill="#D9483B"/></svg>';
const ACCESS = { address: 'https://cloud-api.near.ai/v1', key: 'sk-test', chatModel: 'a/reader', imageModel: null };
const SETTINGS = { provider: 'near', access: { near: ACCESS } };

const play = async (page: Page): Promise<void> => void await page.route('https://cloud-api.near.ai/**', async route => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    if (request.url().endsWith('/models')) return route.fulfill({ headers: CORS, json: { data: [{ id: 'a/reader', name: 'Reader', input_modalities: ['text', 'image'], supported_features: ['tools'], pricing: { input: 0.3, output: 1.2 } }] } });
    // As slow as it takes to see it at work.
    await new Promise(resolve => setTimeout(resolve, 1500));
    return route.fulfill({ headers: CORS, json: { choices: [{ message: { role: 'assistant', content: SVG } }], usage: { prompt_tokens: 3000, completion_tokens: 800 } } });
});
const attach = async (page: Page, testInfo: TestInfo, name: string): Promise<void> => {
    await page.waitForTimeout(400);
    await testInfo.attach(name, { body: await page.screenshot(), contentType: 'image/png' });
};
const open = (page: Page): Promise<unknown> => openApp(page, {
    ingredients: [PASTA, SAUCE, MINCE], dishes: [BOLOGNESE, { ...BOLOGNESE, id: 101, name: 'Lasagne' }],
    storage: { '@app_language': 'de', '@app_ai_settings': SETTINGS },
});

test('draws the missing pictures, which then wait for a yes', async ({ page }, testInfo) => {
    await play(page);
    await open(page);
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-ai').click();
    await expect(page.getByTestId('pictures-missing')).toHaveText('2 Gerichte haben kein Bild');
    await page.getByTestId('pictures-draw').click();
    await expect(page.getByText('2 Bilder zeichnen?')).toBeVisible();
    await attach(page, testInfo, 'pictures-ask');
    await page.getByTestId('alert-confirm').click();
    await expect(page.getByTestId('pictures-running')).toHaveText('Zeichnet 2 von 2');
    await attach(page, testInfo, 'pictures-running');
    await expect(page.getByTestId('pictures-result')).toContainText('2 Bilder warten');
    await attach(page, testInfo, 'pictures-done');
    await page.getByTestId('tab-dishes').click();
    await expect(page.getByTestId('new-pictures')).toContainText('Lasagne');
    await attach(page, testInfo, 'pictures-waiting');
    await page.getByTestId('new-pictures-take-all').click();
    await expect(page.getByTestId('new-pictures')).toHaveCount(0);
    const dishes = await stored<{ image: string | null }[]>(page, '@fit_fuel_dishes');
    expect(dishes?.every(({ image }) => image?.includes('<svg'))).toBe(true);
});

test('draws one dish from its editor', async ({ page }, testInfo) => {
    await play(page);
    await open(page);
    await page.getByTestId('tab-dishes').click();
    await page.getByTestId('dish-row-101').click();
    await page.getByTestId('dish-draw-picture').click();
    await expect(page.getByTestId('dish-draw-picture')).toContainText('Zeichnet');
    await expect(page.getByTestId('dish-draw-result')).toContainText('Fertig');
    await attach(page, testInfo, 'picture-editor');
    await page.getByTestId('dish-sheet-close').click();
    await expect(page.getByTestId('new-picture-take-101')).toBeVisible();
});
