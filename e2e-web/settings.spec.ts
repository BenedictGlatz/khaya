// Start and Settings: logging a weight, the mode and accent colour, and the language.
import { expect, test } from '@playwright/test';
import { closeCardSheet, makeCardActive, openApp, openCardSheet, settled, store, stored } from './app';

test('a logged weight shows on Start and is kept', async ({ page }) => {
    await openApp(page);
    const start = page.getByTestId('screen-dashboard');
    const weight = start.getByTestId('weight-card');
    await weight.click();
    const field = page.getByLabel('Weight (kg)');
    await settled(field);
    await field.fill('78.5');
    await page.getByText('Save', { exact: true }).last().click();

    // The card shows it, and so does the history below it.
    await expect(weight).toContainText('78.5 kg');
    await expect(page.getByTestId('weight-label')).toHaveText('Weight today');
    const history = await stored<Record<string, { weight: number }> | { weight: number }[]>(page, '@fit_fuel_weight_history');
    expect(JSON.stringify(history)).toContain('78.5');
});

test('the mode switches to light and back to dark', async ({ page }) => {
    await openApp(page);
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-appearance').click();
    const settings = page.getByTestId('screen-settings-appearance');
    await expect(settings).toBeVisible();
    const background = () => settings.evaluate(element => getComputedStyle(element).backgroundColor);
    const dark = await background();

    await page.getByTestId('appearance-mode-light').click();
    await expect.poll(background).not.toBe(dark);
    await page.getByTestId('appearance-mode-dark').click();
    await expect.poll(background).toBe(dark);
});

test('an accent picked on the band is stored and can be reset', async ({ page }) => {
    await openApp(page);
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-appearance').click();

    // A tap near the band's right end picks a pink hue, kept with the synced settings.
    const band = page.getByTestId('appearance-accent-band');
    await band.scrollIntoViewIfNeeded();
    await settled(band);
    const box = await band.boundingBox();
    if (!box) throw new Error('The colour band is not shown');
    await page.mouse.click(box.x + box.width * 0.9, box.y + box.height * 0.75);
    await expect.poll(() => stored<number>(page, '@fit_fuel_setting_accent_hue')).toBeGreaterThan(300);

    await page.getByTestId('appearance-accent-reset').click();
    await expect.poll(() => stored<number | null>(page, '@fit_fuel_setting_accent_hue')).toBeNull();
});

test('with "count the plan as eaten" on, Start shows the day as planned', async ({ page }) => {
    await openApp(page);
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-general').click();
    const general = page.getByTestId('screen-settings-general');
    await general.getByRole('switch', { name: 'Count the plan as eaten' }).click();
    await expect.poll(async () => (await stored<{ settings?: Record<string, unknown> }>(page, '@fit_fuel_user_profile'))?.settings?.startCountsPlanned).toBe(true);

    await general.getByLabel('Back', { exact: true }).click();
    await page.getByTestId('screen-settings').getByLabel('Back', { exact: true }).click();
    await expect(page.getByTestId('today-counts-planned')).toHaveText('As planned');
});

test('switching to German changes the texts, and back', async ({ page }) => {
    await openApp(page);
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-appearance').click();
    const appearance = page.getByTestId('screen-settings-appearance');
    await appearance.getByText('Deutsch', { exact: true }).click();
    await expect(appearance.getByText('Darstellung', { exact: true })).toBeVisible();

    // Back to the menu, now in German, and on to Start.
    await appearance.getByLabel('Zurück', { exact: true }).click();
    const menu = page.getByTestId('screen-settings');
    await expect(menu.getByText('Einstellungen', { exact: true })).toBeVisible();
    await expect(menu.getByText('Daten zurücksetzen', { exact: true })).toBeVisible();
    await menu.getByLabel('Zurück', { exact: true }).click();
    await expect(menu).toHaveCount(0);
    // The current tab shows only its icon; its name is what a screen reader reads.
    await expect(page.getByTestId('tab-home')).toHaveAccessibleName('Start');

    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-appearance').click();
    await appearance.getByText('English', { exact: true }).click();
    await expect(appearance.getByText('Appearance', { exact: true })).toBeVisible();
});

test('the chameleon in the profile card gives way to the finger and calms down (#382)', async ({ page }) => {
    await openApp(page);
    await page.getByTestId('dashboard-settings').click();
    const chameleon = page.getByTestId('profile-chameleon');
    await settled(chameleon);
    const box = await chameleon.boundingBox();
    if (!box) throw new Error('The chameleon is not shown');
    const middle = box.y + box.height / 2;
    // The eyes' places tell where its head is.
    const eyesX = () => chameleon.locator('circle').evaluateAll(eyes => eyes.reduce((sum, eye) => sum + Number(eye.getAttribute('cx')), 0));

    await page.mouse.move(box.x + 10, middle);
    await page.mouse.down();
    await expect(page.getByTestId('profile-chameleon-lid')).toHaveCount(2);
    await expect.poll(eyesX).toBeGreaterThan(3);
    await page.mouse.up();
    await expect(page.getByTestId('profile-chameleon-lid')).toHaveCount(0);

    await page.mouse.move(box.x + box.width - 10, middle);
    await page.mouse.down();
    await expect.poll(eyesX).toBeLessThan(-3);
    await page.mouse.up();
    // A tap toggles the hidden switch the iPhone ticks for.
    const wasOn = await chameleon.locator('input').isChecked();
    await chameleon.click();
    expect(await chameleon.locator('input').isChecked()).toBe(!wasOn);
});

test('notes for Claude are saved as typed and kept', async ({ page }) => {
    await openApp(page);
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-claude').click();
    const notes = page.getByTestId('claude-notes');
    await notes.fill('Mornings muesli. Dinner warm.');
    await expect(page.getByTestId('claude-notes-state')).toHaveText('Saved');
    await expect.poll(() => stored(page, '@fit_fuel_setting_claude_notes')).toBe('Mornings muesli. Dinner warm.');

    await page.reload();
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-claude').click();
    await expect(page.getByTestId('claude-notes')).toHaveValue('Mornings muesli. Dinner warm.');
});

test('the fonts load from a path Cloudflare Pages uploads', async ({ page }) => {
    // Pages leaves out every folder named node_modules, so a font served from one works here but is
    // missing in the deployed app, which then shows the system font (ADR 0024).
    const fontUrls: string[] = [];
    page.on('request', request => {
        if (request.url().endsWith('.ttf')) fontUrls.push(request.url());
    });
    await openApp(page);
    await expect.poll(() => page.evaluate(() => document.fonts.check('16px Nunito_800ExtraBold'))).toBe(true);
    expect(fontUrls.length).toBeGreaterThan(0);
    expect(fontUrls.filter(url => url.includes('node_modules'))).toEqual([]);
});

test('the water card is switched on in the settings and counts glasses on Start (#257)', async ({ page }) => {
    await openApp(page);
    await expect(page.getByTestId('water-card')).toHaveCount(0);
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-home').click();
    await makeCardActive(page, 'water');
    // Shown now; other optional cards (the stress card) stay hidden.
    await expect.poll(async () => (await stored<{ hidden: string[] }>(page, '@fit_fuel_setting_home_cards'))?.hidden).not.toContain('water');

    await page.getByTestId('screen-settings-home').getByLabel('Back', { exact: true }).click();
    await page.getByTestId('screen-settings').getByLabel('Back', { exact: true }).click();
    await page.getByTestId('water-add').click();
    await page.getByTestId('water-add').click();
    await expect(page.getByTestId('water-litres')).toHaveText('0.5 l');
    await expect.poll(async () => JSON.stringify(await stored(page, '@fit_fuel_daily_data'))).toContain('"waterGlasses":2');

    // Made passive, the water is a part of the card that goes by itself; the glasses stay stored (#527, #612).
    await page.getByTestId('water-change-goal').click();
    await settled(page.getByTestId('home-card-switch-group'));
    await page.getByTestId('home-card-switch-group').click();
    await expect.poll(async () => (await stored<{ active: string[] }>(page, '@fit_fuel_setting_home_cards'))?.active).toEqual([]);
    await closeCardSheet(page);
    await page.getByTestId('screen-settings-home').getByLabel('Back', { exact: true }).click();
    await expect(page.getByTestId('passive-water')).toBeChecked();
    await expect(page.getByTestId('water-add')).toHaveCount(0);
    expect(JSON.stringify(await stored(page, '@fit_fuel_daily_data'))).toContain('"waterGlasses":2');
    await page.getByTestId('passive-water').click();
    await expect(page.getByTestId('passive-water')).toContainText('0.5 l');
    await expect.poll(async () => JSON.stringify(await stored(page, '@fit_fuel_daily_data'))).toContain('"waterMissed":true');
});

test('the water card fills up on a long press, and the sauna asks for more (#368, #433)', async ({ page }, testInfo) => {
    await openApp(page);
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-home').click();
    await makeCardActive(page, 'water');
    await openCardSheet(page, 'water');
    // 80 kg: 2 l recommended. Changed, it can be set back.
    await expect(page.getByTestId('water-goal')).toHaveText('2.0 l');
    await page.getByTestId('water-goal-more').click();
    await expect(page.getByTestId('water-goal')).toHaveText('2.25 l');
    await page.getByTestId('water-goal-reset').click();
    await expect(page.getByTestId('water-goal')).toHaveText('2.0 l');
    await closeCardSheet(page);
    await makeCardActive(page, 'sauna');
    await expect.poll(async () => (await stored<{ hidden: string[] }>(page, '@fit_fuel_setting_home_cards'))?.hidden).not.toContain('sauna');
    // Ticked and unticked on the card first: that must not win over the weekday picked afterwards (#426).
    const backToStart = async (): Promise<void> => {
        await page.getByTestId('screen-settings-home').getByLabel('Back', { exact: true }).click();
        await page.getByTestId('screen-settings').getByLabel('Back', { exact: true }).click();
    };
    await backToStart();
    await page.getByTestId('sauna-on').click();
    // 20 minutes at 90 °C cost half a litre, 40 a whole one.
    await expect(page.getByTestId('water-card')).toContainText('of 2.5 l');
    for (let step = 0; step < 4; step += 1) await page.getByTestId('sauna-minutes-more').click();
    await expect(page.getByTestId('water-card')).toContainText('of 3.0 l');
    await testInfo.attach('sauna-card', { body: await page.screenshot(), contentType: 'image/png' });
    for (let step = 0; step < 4; step += 1) await page.getByTestId('sauna-minutes-less').click();
    await page.getByTestId('sauna-on').click();
    await expect(page.getByTestId('water-card')).toContainText('of 2.0 l');
    // What versions before #426 left behind for such a day.
    const days = await stored<Record<string, object>>(page, '@fit_fuel_daily_data') ?? {};
    await store(page, '@fit_fuel_daily_data', Object.fromEntries(
        Object.entries(days).map(([day, data]) => [day, { ...data, saunaDay: false }]),
    ));
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-home').click();
    await openCardSheet(page, 'sauna');
    await page.getByTestId('home-card-switch-group').click();
    // Today's weekday as a weekly sauna day: ticked by itself, and it can be unticked (#399).
    const weekday = await page.evaluate(() => ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][new Date().getDay()] ?? '');
    await page.getByTestId(`sauna-weekday-${weekday}`).click();
    await expect.poll(() => stored<number[]>(page, '@fit_fuel_setting_sauna_weekdays')).toHaveLength(1);
    await testInfo.attach('sauna-weekdays', { body: await page.screenshot(), contentType: 'image/png' });
    await closeCardSheet(page);
    await backToStart();

    await expect(page.getByTestId('water-card')).toContainText('of 2.5 l');
    await page.getByTestId('passive-sauna').click();
    await expect(page.getByTestId('water-card')).toContainText('of 2.0 l');
    await page.getByTestId('passive-sauna').click();
    await expect(page.getByTestId('water-card')).toContainText('of 2.5 l');
    await page.getByTestId('water-add').click({ delay: 700 });
    await expect(page.getByTestId('water-litres')).toHaveText('2.5 l');
    await expect.poll(async () => JSON.stringify(await stored(page, '@fit_fuel_daily_data'))).toContain('"waterGlasses":10');
    expect(JSON.stringify(await stored(page, '@fit_fuel_daily_data'))).not.toContain('sauna');

    // Holding the minus takes every glass back. Held on past the last one, where it is switched off,
    // it is let go all the same, and the next press counts (#388).
    await page.getByTestId('water-remove').hover();
    await page.mouse.down();
    await expect(page.getByTestId('water-litres')).toHaveText('0.0 l');
    await page.mouse.up();
    await expect(page.getByTestId('water-remove')).toBeDisabled();
    await page.getByTestId('water-drop').click({ delay: 700 });
    await expect(page.getByTestId('water-litres')).toHaveText('2.5 l');

    // A tap on the drop is one glass, not two.
    await page.getByTestId('water-remove').click({ delay: 700 });
    await expect(page.getByTestId('water-litres')).toHaveText('0.0 l');
    await expect.poll(async () => JSON.stringify(await stored(page, '@fit_fuel_daily_data'))).toContain('"waterGlasses":0');
    await page.getByTestId('water-drop').click();
    await expect(page.getByTestId('water-litres')).toHaveText('0.25 l');
});

test('two compact cards sit side by side on Start (#331)', async ({ page }) => {
    await openApp(page);
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-home').click();
    await makeCardActive(page, 'water');
    await makeCardActive(page, 'steps');
    // The training is a tile at first, and would take the place beside the water.
    await page.getByTestId('home-card-full-training').click();
    await page.getByTestId('home-card-compact-water').click();
    await page.getByTestId('home-card-compact-steps').click();
    await expect.poll(async () => (await stored<{ compact?: string[] }>(page, '@fit_fuel_setting_home_cards'))?.compact).toEqual(['water', 'steps']);
    await page.getByTestId('screen-settings-home').getByLabel('Back', { exact: true }).click();
    await page.getByTestId('screen-settings').getByLabel('Back', { exact: true }).click();

    const water = page.getByTestId('water-tile');
    await expect(water).toContainText('0.0 l');
    await page.getByTestId('water-tile-add').click();
    await expect(water).toContainText('0.25 l');
    const [stepsBox, waterBox] = [await page.getByTestId('steps-tile').boundingBox(), await water.boundingBox()];
    expect(waterBox?.y).toBeCloseTo(stepsBox?.y ?? -1, 0);
    // The active one first.
    expect(stepsBox?.x).toBeGreaterThan((waterBox?.x ?? 0) + (waterBox?.width ?? 0));
});

test('the caffeine card logs a coffee and suggests a bedtime (#332)', async ({ page }, testInfo) => {
    await openApp(page);
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-home').click();
    await page.getByTestId('home-card-full-caffeine').click();
    await openCardSheet(page, 'caffeine');
    await expect(page.getByTestId('caffeine-half-life')).toContainText('5');
    await page.getByTestId('caffeine-half-life-more').click();
    await expect.poll(() => stored(page, '@fit_fuel_setting_caffeine')).toEqual({ halfLifeHours: 5.5, thresholdMg: 35 });
    await testInfo.attach('caffeine-settings', { body: await page.screenshot(), contentType: 'image/png' });
    await closeCardSheet(page);
    await page.getByTestId('screen-settings-home').getByLabel('Back', { exact: true }).click();
    await page.getByTestId('screen-settings').getByLabel('Back', { exact: true }).click();

    await expect(page.getByTestId('caffeine-bedtime')).toHaveText('Low enough to sleep');
    await page.getByTestId('caffeine-add').click();
    await settled(page.getByTestId('caffeine-drink-coffee'));
    await page.getByTestId('caffeine-drink-coffee').click();
    // The body has yet to absorb it, so the amount starts near 0 while the bedtime already counts it (#397).
    await expect(page.getByTestId('caffeine-mg')).toHaveText(/^\d mg$/);
    await expect(page.getByTestId('caffeine-card')).toContainText('still rising');
    await expect(page.getByTestId('caffeine-bedtime')).toContainText('Bed from');
    await expect.poll(async () => JSON.stringify(await stored(page, '@fit_fuel_daily_data'))).toContain('"drink":"coffee"');

    // An earlier capsule as well, for a curve with two rises.
    await page.getByTestId('caffeine-add').click();
    await settled(page.getByTestId('caffeine-time'));
    const earlier = await page.evaluate(() => new Date(Date.now() - 4 * 60 * 60 * 1000).toTimeString().slice(0, 5));
    await page.getByTestId('caffeine-time').fill(earlier);
    await page.getByTestId('caffeine-drink-capsule').click();
    await expect(page.getByTestId('caffeine-entry')).toHaveCount(0);
    const chart = page.getByTestId('caffeine-chart');
    await chart.scrollIntoViewIfNeeded();
    await expect(chart.locator('svg')).toBeVisible();
    await testInfo.attach('caffeine-card', { body: await page.getByTestId('caffeine-card').screenshot(), contentType: 'image/png' });

    // Taken back in the sheet, nothing is left.
    await page.getByTestId('caffeine-add').click();
    await settled(page.getByTestId('caffeine-entry').first());
    await testInfo.attach('caffeine-sheet', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('caffeine-entry').first().getByRole('button').click();
    await page.getByTestId('caffeine-entry').getByRole('button').click();
    await page.getByTestId('caffeine-close').click();
    await expect(page.getByTestId('caffeine-mg')).toHaveText('0 mg');
    await expect(chart).toHaveCount(0);
});

test('hints in the settings can be switched off, and studies on (#400)', async ({ page }, testInfo) => {
    await openApp(page);
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-general').click();
    const general = page.getByTestId('screen-settings-general');
    await expect(general).toContainText('Your meal planner week starts on this day');
    await general.getByTestId('settings-hints').click();
    await general.getByTestId('settings-studies').click();
    await expect(general).not.toContainText('Your meal planner week starts on this day');
    await expect.poll(() => stored(page, '@fit_fuel_setting_setting_info')).toEqual({ hints: false, studies: true });

    // After a reload the choice holds: no hints, the studies, and the figures all the same.
    await page.reload();
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-goals').click();
    const goals = page.getByTestId('screen-settings-goals');
    await expect(goals.getByTestId('study-protein')).toContainText('Morton et al. 2018');
    await expect(goals.getByTestId('protein-recommended-bulk')).toBeVisible();
    await expect(goals).not.toContainText('Compares your weight trend');
    await goals.getByTestId('study-protein').scrollIntoViewIfNeeded();
    await testInfo.attach('studies', { body: await page.screenshot(), contentType: 'image/png' });
    await page.screenshot({ path: testInfo.outputPath('studies.png') });
});

test('today\'s activity can be changed on Start, and calories and water follow (#420, #421)', async ({ page }, testInfo) => {
    await openApp(page, { weighInsByDayOffset: { [-1]: { weight: 80 } } });
    // The profile's usual day: 2 strenuous hours, and today's weekday is a training day with 3.
    await page.getByTestId('dashboard-settings').click();
    await page.getByTestId('settings-open-home').click();
    await page.getByTestId('home-card-full-activity').click();
    await makeCardActive(page, 'water');
    await openCardSheet(page, 'water');
    // The user's own amount per strenuous hour (#438).
    await page.getByTestId('water-per-hour-more').click();
    await expect.poll(() => stored<number>(page, '@fit_fuel_setting_water_per_strenuous_hour')).toBe(3);
    await testInfo.attach('water-per-hour', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('water-per-hour-less').click();
    await closeCardSheet(page);
    await page.getByTestId('screen-settings-home').getByLabel('Back', { exact: true }).click();
    await page.getByTestId('settings-open-goals').click();
    await page.getByTestId('goals-edit-profile').click();
    await page.getByTestId('activity-per-weekday').click();
    await page.getByTestId('activity-type-training').click();
    const weekday = await page.evaluate(() => ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][new Date().getDay()] ?? '');
    await page.getByTestId(`activity-weekday-${weekday}`).click();
    await expect(page.getByTestId('activity-stressful')).toHaveText(/3\s*h/);
    await page.getByTestId('tab-home').click();

    const target = page.getByTestId('today-target');
    const calories = async (): Promise<number> => Number((await target.innerText()).replace(/\D/g, ''));
    await expect(page.getByTestId('today-stressful')).toHaveText(/3\s*h/);
    const training = await calories();
    // 2 l for 80 kg, and half a litre for each strenuous hour.
    await expect(page.getByTestId('water-card')).toContainText('of 3.5 l');

    // An hour less training: fewer calories, less to drink, and it is kept.
    await page.getByTestId('today-stressful-less').click();
    await page.getByTestId('today-stressful-less').click();
    await expect.poll(calories).toBeLessThan(training);
    await expect(page.getByTestId('water-card')).toContainText('of 3.0 l');
    await expect.poll(async () => JSON.stringify(await stored(page, '@fit_fuel_daily_data'))).toContain('"stressful":2');
    await testInfo.attach('activity-card', { body: await page.screenshot(), contentType: 'image/png' });

    // The sheet has all six, and the kind of day.
    await page.getByTestId('activity-all').click();
    await settled(page.getByTestId('sheet-day-rest'));
    await page.getByTestId('sheet-day-rest').click();
    await expect(page.getByTestId('sheet-stressful')).toHaveText(/0\s*h/);
    await testInfo.attach('activity-sheet', { body: await page.screenshot(), contentType: 'image/png' });
    await page.getByTestId('activity-sheet-close').click();
    await expect(page.getByTestId('water-card')).toContainText('of 2.0 l');

    // Back to the usual, nothing is left to remember.
    await page.getByTestId('today-reset').click();
    await expect.poll(calories).toBe(training);
    await expect.poll(async () => JSON.stringify(await stored(page, '@fit_fuel_daily_data'))).not.toContain('dayType');
});
