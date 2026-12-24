/**
 * The app's data moving from localStorage to IndexedDB (ADR 0056).
 */
import { expect, test } from '@playwright/test';
import { BOLOGNESE, PASTA, openApp, openTab, storedEntries } from './app';

const localDataKeys = () => Object.keys(localStorage).filter(key => key.startsWith('@fit_fuel_')).sort();

test('data from before moves over whole, and the old copy goes at the next start (#470)', async ({ page }) => {
    await openApp(page, { ingredients: [PASTA], dishes: [BOLOGNESE] });
    // The old copy is still there, and the new one has every entry of it.
    const old = await page.evaluate(() => Object.fromEntries(
        Object.entries(localStorage).filter(([key]) => key.startsWith('@fit_fuel_')),
    ) as Record<string, string>);
    expect(Object.keys(old).length).toBeGreaterThan(3);
    const moved = await storedEntries(page);
    expect(Object.keys(moved)).toEqual(expect.arrayContaining(Object.keys(old)));
    expect(moved['@fit_fuel_dishes']).toBe(old['@fit_fuel_dishes']);

    await page.reload();
    await expect(page.getByTestId('screen-dashboard')).toBeVisible();
    expect(await page.evaluate(localDataKeys)).toEqual([]);
    await openTab(page, 'dishes', 'screen-dishes');
    await expect(page.getByText('Bolognese').first()).toBeVisible();
});

test('more than localStorage could hold is kept', async ({ page }) => {
    await openApp(page);
    const length = 12_000_000;
    // Over twice the limit of localStorage: far more than many years of data.
    const kept = await page.evaluate(size => new Promise<number>((resolve, reject) => {
        const opening = indexedDB.open('fitfuel');
        opening.onerror = () => reject(opening.error);
        opening.onsuccess = () => {
            const transaction = opening.result.transaction('entries', 'readwrite');
            transaction.objectStore('entries').put('x'.repeat(size), '@fit_fuel_setting_e2e_large');
            transaction.onabort = () => reject(transaction.error);
            transaction.oncomplete = () => {
                opening.result.close();
                resolve(size);
            };
        };
    }), length);
    expect(kept).toBe(length);
    await page.reload();
    await expect(page.getByTestId('screen-dashboard')).toBeVisible();
    expect((await storedEntries(page))['@fit_fuel_setting_e2e_large']).toHaveLength(length);
});
