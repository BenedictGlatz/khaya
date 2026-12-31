/**
 * The tree (#563, ADR 0078), on its page for trying it out: `/#tree-lab:<height in cm>`, which only the
 * test build contains. How it looks was compared with the approved prototype by hand; here it is about
 * what a tap does, on every tree, and that the tree is there offline.
 */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const openLab = async (page: Page, heightCm = 1200): Promise<void> => {
    await page.goto(`/#tree-lab:${heightCm}`);
    await expect(page.getByTestId('tree-tap')).toBeVisible();
    await expect(page.getByTestId('startup-overlay')).toHaveCount(0);
};
const metres = (page: Page) => page.getByTestId('tree-metres');
const tap = (page: Page): Promise<void> => page.getByTestId('tree-tap').click();
// A second tap skips what is playing, but only after a moment: right away it would be a double tap.
const skip = async (page: Page): Promise<void> => {
    await page.waitForTimeout(500);
    await tap(page);
};

test('a tap pours all waiting points, several times a day', async ({ page }) => {
    await openLab(page);
    await page.getByTestId('lab-50').click();
    await expect(page.getByTestId('tree-waiting')).toHaveText('50 points');
    await tap(page);
    await expect(metres(page)).toHaveText('12.50 m');
    await page.getByTestId('lab-20').click();
    // The watering has to be over before the next one; a tap in between only skips it.
    await expect(page.getByTestId('tree-waiting')).toHaveText('20 points');
    await tap(page);
    await expect(metres(page)).toHaveText('12.70 m');
    await expect(page.getByText('Today +0.70 m')).toBeVisible();
});

test('a day gives 100 points at most, and what is not poured waits for the next', async ({ page }) => {
    await openLab(page);
    for (let count = 0; count < 3; count += 1) await page.getByTestId('lab-50').click();
    await expect(page.getByTestId('tree-waiting')).toHaveText('100 points');
    await page.getByTestId('lab-day').click();
    await page.getByTestId('lab-20').click();
    await expect(page.getByTestId('tree-waiting')).toHaveText('120 points');
});

for (const seed of ['moon', 'curl', 'lantern']) {
    test(`the ${seed} tree grows through all its stages`, async ({ page }) => {
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await openLab(page, 0);
        await page.getByTestId(`lab-${seed}`).click();
        for (const stage of ['Sprout', 'Seedling', 'Sapling', 'Young tree', '1 year', '5 years', '20 years', '50 years']) {
            await page.getByTestId('lab-stage').click();
            await tap(page);
            await skip(page);
            await expect(page.getByTestId('tree-title')).toContainText(stage);
            await expect(page.getByTestId('tree-title')).toHaveCSS('opacity', '1');
        }
        await expect(metres(page)).toHaveText('13,697.20 m');
        expect(errors).toEqual([]);
    });
}

test('a change of stage plays to its end by itself, and the height comes back', async ({ page }) => {
    await openLab(page, 547_870);
    await page.getByTestId('lab-50').click();
    await tap(page);
    await expect(page.getByTestId('tree-title')).toHaveCSS('opacity', '1');
    await expect(page.getByTestId('tree-title')).toHaveCSS('opacity', '0');
    await expect(metres(page)).toHaveText('5,479.20 m');
});

test('much water that waited can carry the tree over a stage', async ({ page }) => {
    await openLab(page, 0);
    for (let day = 0; day < 6; day += 1) {
        await page.getByTestId('lab-day').click();
        await page.getByTestId('lab-50').click();
        await page.getByTestId('lab-50').click();
    }
    await tap(page);
    await skip(page);
    await expect(page.getByTestId('tree-title')).toContainText('Seedling');
    await expect(metres(page)).toHaveText('6.00 m');
});

test.describe('with less motion', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } });

    test('watering shows no falling water', async ({ page }) => {
        await openLab(page);
        await page.getByTestId('lab-50').click();
        await tap(page);
        await expect(page.locator('.tree-fall')).toHaveCount(0);
        await expect(metres(page)).toHaveText('12.50 m');
    });
});

test.describe('with the service worker', () => {
    test.use({ serviceWorkers: 'allow' });

    test('a tree opened once is there without a connection, also after the app was loaded again', async ({ page, context }) => {
        await openLab(page);
        await page.evaluate(() => navigator.serviceWorker.ready);
        await page.reload();
        await expect(page.getByTestId('tree-tap')).toBeVisible();
        // Every picture of this tree is fetched a few seconds later, the last stage's at the end.
        const keptPictures = () => page.evaluate(async () => {
            const cache = await caches.open('fit-fuel-v1');
            return (await cache.keys()).filter(({ url }) => url.includes('/pictures/moon/')).length;
        });
        await expect.poll(keptPictures, { timeout: 20_000 }).toBe(33);
        // Loading the app without opening the tree must not throw the tree away.
        await page.goto('/?start');
        await expect(page.getByTestId('startup-overlay')).toHaveCount(0);
        await page.waitForTimeout(1000);

        await context.setOffline(true);
        await page.goto('/#tree-lab:1369650');
        await page.reload();
        await expect(page.getByTestId('tree-tap')).toBeVisible();
        await page.getByTestId('lab-50').click();
        await tap(page);
        await expect(page.getByTestId('tree-title')).toContainText('50 years');
        await expect(metres(page)).toHaveText('13,697.00 m');
    });
});
