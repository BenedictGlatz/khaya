// Moving around the app as on the iPhone: the bottom bar, and swiping between tabs.
import { expect, test } from '@playwright/test';
import { BOLOGNESE, MINCE, PASTA, SAUCE, openApp, openTab, settled, swipe } from './app';

test('the bottom bar opens every tab', async ({ page }) => {
    await openApp(page);
    await openTab(page, 'training', 'screen-training');
    await openTab(page, 'planner', 'screen-diet');
    await openTab(page, 'cart', 'screen-cart');
    await openTab(page, 'dishes', 'screen-dishes');
    await openTab(page, 'ingredients', 'screen-ingredients');
    await openTab(page, 'home', 'screen-dashboard');
});

// The bar's default order: training, planner, home, dishes, pantry.
test('a sideways swipe moves to the neighbouring tab and back', async ({ page }) => {
    await openApp(page);
    const width = page.viewportSize()?.width ?? 390;
    await swipe(page, page.getByTestId('screen-dashboard'), -width * 0.6, { from: 0.8 });
    await expect(page.getByTestId('screen-dishes')).toBeInViewport({ ratio: 0.9 });
    await swipe(page, page.getByTestId('screen-dishes'), width * 0.6, { from: 0.2 });
    await expect(page.getByTestId('screen-dashboard')).toBeInViewport({ ratio: 0.9 });
    await swipe(page, page.getByTestId('screen-dashboard'), width * 0.6, { from: 0.2 });
    await expect(page.getByTestId('screen-diet')).toBeInViewport({ ratio: 0.9 });
});

// The meal chips on Dishes keep a sideways swipe to themselves (#342).
test('a sideways swipe on the dishes chips stays on Dishes', async ({ page }) => {
    await openApp(page, { ingredients: [PASTA, SAUCE, MINCE], dishes: [BOLOGNESE] });
    await openTab(page, 'dishes', 'screen-dishes');
    const width = page.viewportSize()?.width ?? 390;
    await swipe(page, page.getByTestId('dishes-filter-swipe'), -width * 0.6, { from: 0.8 });
    await page.waitForTimeout(400);
    await expect(page.getByTestId('screen-dishes')).toBeInViewport({ ratio: 0.9 });
    await swipe(page, page.getByTestId('dishes-filter-swipe'), width * 0.6, { from: 0.2 });
    await page.waitForTimeout(400);
    await expect(page.getByTestId('screen-dishes')).toBeInViewport({ ratio: 0.9 });
});

test('a short drag springs back to the same tab', async ({ page }) => {
    await openApp(page);
    await swipe(page, page.getByTestId('screen-dashboard'), -30, { from: 0.6 });
    await expect(page.getByTestId('screen-dashboard')).toBeInViewport({ ratio: 0.9 });
});

test('settings open from the gear on Start and lead back', async ({ page }) => {
    await openApp(page);
    await page.getByTestId('dashboard-settings').click();
    await expect(page.getByTestId('screen-settings')).toBeVisible();
    await page.getByLabel('Back', { exact: true }).click();
    await expect(page.getByTestId('screen-dashboard')).toBeVisible();
});

test('a settings page slides in from the right, and a tab slides the settings away (#378)', async ({ page }) => {
    await openApp(page);
    await page.getByTestId('dashboard-settings').click();
    await settled(page.getByTestId('settings-open-general'));
    // Note where the page's left edge is on every frame while it opens.
    await page.evaluate(() => {
        const lefts: number[] = [];
        (window as unknown as { lefts: number[] }).lefts = lefts;
        const note = (): void => {
            const opened = document.querySelector('[data-testid="screen-settings-general"]');
            if (opened) lefts.push(opened.getBoundingClientRect().left);
            requestAnimationFrame(note);
        };
        note();
    });
    await page.getByTestId('settings-open-general').click();
    const general = page.getByTestId('screen-settings-general');
    await expect.poll(async () => (await general.boundingBox())?.x).toBe(0);
    const lefts = await page.evaluate(() => (window as unknown as { lefts: number[] }).lefts);
    expect(lefts.some(left => left > 20)).toBe(true);

    // The tab bar leads back to the tabs underneath: the settings leave, and there is one planner.
    await page.getByTestId('tab-planner').click();
    await expect(page.getByTestId('screen-diet')).toBeInViewport({ ratio: 0.9 });
    await expect(page.getByTestId('screen-settings-general')).toHaveCount(0);
    await expect(page.getByTestId('screen-diet')).toHaveCount(1);
});

// Zooming got in the way while editing text: iOS zoomed in on every focused field.
test('the app does not zoom, also not into a focused text field', async ({ page }) => {
    await openApp(page);
    const viewport = await page.locator('meta[name="viewport"]').getAttribute('content');
    expect(viewport).toContain('maximum-scale=1');
    expect(viewport).toContain('user-scalable=no');
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).touchAction))
        .toBe('manipulation');
});

// Holding a row to drag it must not mark the page's text, as iOS did (Settings, the store sections).
test('a long press selects no text, while text fields still do', async ({ page }) => {
    await openApp(page);
    await openTab(page, 'ingredients', 'screen-ingredients');
    const userSelect = (selector: string) => page.locator(selector).first()
        .evaluate(element => getComputedStyle(element).webkitUserSelect || getComputedStyle(element).userSelect);
    expect(await userSelect('[data-testid="screen-ingredients"] div[dir="auto"]')).toBe('none');
    // A text field inside the app, as every form has.
    await page.evaluate(() => document.querySelector('[data-testid="screen-ingredients"]')?.appendChild(document.createElement('input')));
    expect(await userSelect('[data-testid="screen-ingredients"] input')).toBe('text');
});

test('a swipe that starts on the weight chart still turns to the next tab (#364)', async ({ page }) => {
    await openApp(page, { weighInsByDayOffset: { [-3]: { weight: 80 }, [-1]: { weight: 79.8 } } });
    const chart = page.getByTestId('weight-chart');
    await chart.scrollIntoViewIfNeeded();
    await settled(chart);
    const width = page.viewportSize()?.width ?? 390;
    await swipe(page, chart, width * 0.6);
    await expect(page.getByTestId('screen-diet')).toBeInViewport({ ratio: 0.9 });
});

// Leaving the settings always slid to the right, and the pager moved on its own underneath (#396).
for (const { tab, screen, side } of [
    { tab: 'dishes', screen: 'screen-dishes', side: 1 },
    { tab: 'planner', screen: 'screen-diet', side: -1 },
]) {
    test(`from the settings, ${tab} comes in from its own side (#396)`, async ({ page }) => {
        await openApp(page);
        await page.getByTestId('dashboard-settings').click();
        const settings = page.getByTestId('screen-settings');
        await settled(settings);

        // Where the tab and the settings are, frame by frame, until the settings are gone.
        const frames = await page.evaluate(({ tabId, screenId }) => new Promise<{ tab: number; settings: number }[]>(resolve => {
            const seen: { tab: number; settings: number }[] = [];
            const leftOf = (id: string) => document.querySelector(`[data-testid="${id}"]`)?.getBoundingClientRect().left;
            const look = (): void => {
                const left = leftOf('screen-settings');
                if (left === undefined) { resolve(seen); return; }
                seen.push({ tab: leftOf(screenId) ?? NaN, settings: left });
                requestAnimationFrame(look);
            };
            document.querySelector<HTMLElement>(`[data-testid="tab-${tabId}"]`)?.click();
            requestAnimationFrame(look);
        }), { tabId: tab, screenId: screen });

        const moving = frames.filter(frame => Math.abs(frame.settings) > 5);
        // A slow CI machine draws only two or three frames of the slide; each one shows the direction.
        expect(moving.length).toBeGreaterThan(0);
        const width = page.viewportSize()?.width ?? 390;
        for (const frame of moving) {
            // The tab stands right beside the settings, on its side, and both move as one.
            expect(Math.abs(frame.tab - frame.settings - side * width)).toBeLessThan(3);
        }
        await expect(page.getByTestId(screen)).toBeInViewport({ ratio: 0.9 });
    });
}

// The settings opened while the pager was just coming to rest: Start kept the highlight (#415).
test('the bar highlights the tab opened from the settings, round after round (#415)', async ({ page }) => {
    await openApp(page);
    const highlighted = () => page.evaluate(() => Array.from(document.querySelectorAll<HTMLElement>('[data-testid$="-active-look"]'))
        .filter(look => Number(getComputedStyle(look).opacity) > 0.01).map(look => look.dataset.testid));
    // The pager rests about this long after the tap on Start, in ms.
    for (const pause of [500, 600, 700, 800, 900]) {
        await page.getByTestId('dashboard-settings').click();
        await page.getByTestId('tab-dishes').click();
        await expect(page.getByTestId('screen-settings')).toHaveCount(0);
        await expect.poll(highlighted).toEqual(['tab-dishes-active-look']);
        await page.getByTestId('tab-home').click();
        await expect.poll(highlighted).toEqual(['tab-home-active-look']);
        await page.waitForTimeout(pause);
    }
});

test('there is one bar, which stands still while pages slide in and out (#423, #429)', async ({ page, browserName }) => {
    // Chromium can play the iPhone's safe area; WebKit runs without one.
    const isChromium = browserName === 'chromium';
    if (isChromium) {
        const devtools = await page.context().newCDPSession(page);
        await devtools.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47, bottom: 34 } });
    }
    await openApp(page);
    // Every place the bar takes from here on, frame by frame.
    await page.evaluate(() => {
        const places = new Set<string>();
        (window as unknown as { places: Set<string> }).places = places;
        const note = (): void => {
            const bars = Array.from(document.querySelectorAll('[data-testid="tab-home"]'));
            places.add(bars.map(bar => { const { x, y } = bar.getBoundingClientRect(); return `${Math.round(x)},${Math.round(y)}`; }).join(' ')
                + ` root ${document.getElementById('root')?.scrollLeft} body ${document.body.scrollLeft} html ${document.documentElement.scrollLeft} win ${window.scrollX},${window.scrollY}`);
            requestAnimationFrame(note);
        };
        note();
    });
    await page.getByTestId('dashboard-settings').click();
    await settled(page.getByTestId('screen-settings'));
    await page.getByTestId('settings-open-goals').click();
    await page.getByTestId('goals-edit-profile').click();
    await settled(page.getByTestId('auto-save-note'));

    // The page ends above the bar: its last line is not under it.
    const save = await page.getByTestId('auto-save-note').boundingBox();
    const tab = await page.getByTestId('tab-home').boundingBox();
    expect((save?.y ?? 0) + (save?.height ?? 0)).toBeLessThanOrEqual(tab?.y ?? 0);
    // 56 points above the edge of an iPhone; the tab is 5 points inside the bar.
    if (isChromium) expect((page.viewportSize()?.height ?? 0) - (tab?.y ?? 0) - (tab?.height ?? 0)).toBeCloseTo(56 + 5, 0);

    await page.getByTestId('tab-dishes').click();
    await expect(page.getByTestId('screen-dishes')).toBeInViewport({ ratio: 0.9 });
    await expect(page.getByTestId('screen-profile-setup')).toHaveCount(0);
    // The places themselves, so a failure says where it went.
    expect(await page.evaluate(() => Array.from((window as unknown as { places: Set<string> }).places))).toHaveLength(1);
});
