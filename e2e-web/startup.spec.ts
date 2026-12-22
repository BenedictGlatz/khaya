// The loading screen: drawn as plain HTML before the script runs, and taken over by the app's
// StartupScreen without a visible change (#301).
import { expect, test } from '@playwright/test';

type Box = { x: number; y: number; width: number; height: number };
type Sighting = [source: 'html' | 'react', badge: Box | undefined, bar: Box | undefined];

test('the page shows the loading screen at once, and the app takes it over in the same place', async ({ page }) => {
    // Notes where the chameleon's badge and the bar are: in the HTML as soon as it is read, and
    // in StartupScreen the moment React puts it on the page.
    await page.addInitScript(() => {
        const sightings: unknown[] = [];
        (window as unknown as { bootSightings: unknown[] }).bootSightings = sightings;
        const box = (element: Element | null | undefined) => {
            if (!element) return undefined;
            const { x, y, width, height } = element.getBoundingClientRect();
            return { x, y, width, height };
        };
        document.addEventListener('DOMContentLoaded', () => {
            sightings.push(['html', box(document.querySelector('.boot-badge')), box(document.querySelector('.boot-bar'))]);
            new MutationObserver((_records, observer) => {
                const screen = document.querySelector('[data-testid="startup-screen"]');
                if (!screen) return;
                sightings.push(['react', box(screen.firstElementChild), box(screen.lastElementChild)]);
                observer.disconnect();
            }).observe(document.body, { childList: true, subtree: true });
        });
    });

    await page.goto('/');
    await expect.poll(() => page.evaluate(() => (window as unknown as { bootSightings: unknown[] }).bootSightings.length)).toBe(2);
    const [html, react] = await page.evaluate(() => (window as unknown as { bootSightings: Sighting[] }).bootSightings);

    expect(html?.[1]).toBeDefined();
    expect(react?.[1]).toEqual(html?.[1]);
    expect(react?.[2]).toEqual(html?.[2]);

    // Once the app is ready, the loading screen fades away over it (#304).
    await expect(page.getByTestId('startup-overlay')).toHaveCount(0);
});

test('the chameleon turns from the lime to the chosen accent before the app shows (#435)', async ({ page }) => {
    await page.addInitScript(() => {
        localStorage.setItem('@fit_fuel_setting_accent_hue', '200');
        const colors: string[] = [];
        (window as unknown as { bootColors: string[] }).bootColors = colors;
        new MutationObserver(() => {
            const badge = document.querySelector('[data-testid="startup-screen"]')?.firstElementChild;
            if (!badge) return;
            const color = getComputedStyle(badge).backgroundColor;
            if (colors[colors.length - 1] !== color) colors.push(color);
        }).observe(document, { childList: true, subtree: true, attributes: true });
    });
    await page.goto('/');
    await expect(page.getByTestId('startup-overlay')).toHaveCount(0);
    const colors = await page.evaluate(() => (window as unknown as { bootColors: string[] }).bootColors);
    expect(colors[0]).toBe('rgba(181, 229, 80, 0.16)');
    // Over several steps, and at the end the blue of hue 200.
    expect(colors.length).toBeGreaterThan(3);
    expect(colors[colors.length - 1]).toBe('rgba(80, 177, 226, 0.16)');
});
