// The page that asks which cards to show, and the note that leads existing users there (#566).
import { expect, test } from '@playwright/test';
import { openApp, stored } from './app';

test('the first start leads from the profile over the cards to Start', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('welcome-get-started').click();
    await expect(page.getByTestId('startup-overlay')).toHaveCount(0);
    await page.getByTestId('profile-name').fill('Mia');
    await page.getByTestId('profile-birthday').click();
    await page.getByTestId('date-picker-confirm').click();
    await page.getByTestId('profile-height').fill('170');
    await page.getByTestId('profile-weight').fill('65');
    await page.getByTestId('profile-save').click();
    await expect(page.getByTestId('screen-card-setup')).toBeVisible();
    await page.getByTestId('bedtime').fill('23:00');
    await page.getByTestId('home-card-compact-sleep').click();
    await page.getByTestId('setup-water-active').click();
    await page.getByTestId('card-setup-done').click();
    await expect(page.getByTestId('screen-dashboard')).toBeVisible();
    await expect(page.getByTestId('sleep-tile')).toContainText('23:00');
    await expect(page.getByTestId('water-tile')).toBeVisible();
    // Whoever just chose is not asked again.
    await expect(page.getByTestId('card-setup-note')).toHaveCount(0);
});

test('an existing user is asked once', async ({ page }) => {
    await openApp(page, { storage: { '@fit_fuel_setting_card_setup_seen': 'false' } });
    await page.getByTestId('card-setup-open').click();
    await page.getByTestId('home-card-compact-sunscreen').click();
    await expect(page.getByTestId('sunscreen-month-jan')).toBeVisible();
    // The sunscreen has its months, so another card shows that the choice arrives on Start.
    await page.getByTestId('setup-contacts-active').click();
    await page.getByTestId('card-setup-done').click();
    await expect(page.getByTestId('contacts-tile')).toBeVisible();
    await expect(page.getByTestId('card-setup-note')).toHaveCount(0);
    expect(await stored(page, '@fit_fuel_setting_card_setup_seen')).toBe(true);
    await page.reload();
    await expect(page.getByTestId('screen-dashboard')).toBeVisible();
    await expect(page.getByTestId('card-setup-note')).toHaveCount(0);
});
