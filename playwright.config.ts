/**
 * Playwright runs the end-to-end tests of the web app (e2e-web/), the app the
 * iPhone uses (ADR 0012). It serves the exported web build and drives it in an
 * iPhone-sized window with touch, in Chromium and in WebKit (Safari's engine).
 * Build first: `npm run test:web` does both.
 */
import { defineConfig, devices } from '@playwright/test';

const PORT = 8790;
const BASE_URL = `http://localhost:${PORT}`;

export default defineConfig({
    testDir: './e2e-web',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    // One more try on CI, where a slow runner can miss an animation's end.
    retries: process.env.CI ? 1 : 0,
    workers: process.env.CI ? 2 : undefined,
    timeout: 60_000,
    expect: { timeout: 10_000 },
    reporter: [
        ['list'],
        ['html', { outputFolder: 'reports/web-e2e', open: 'never' }],
        // The next run empties outputDir; this keeps the traces of failed local runs.
        ...(process.env.CI ? [] : [['./e2e-web/keepTraces.ts'] as const]),
    ],
    outputDir: 'reports/web-e2e-results',
    use: {
        baseURL: BASE_URL,
        locale: 'en-US',
        timezoneId: 'Europe/Berlin',
        // The service worker would serve cached files across tests; the offline test allows it.
        serviceWorkers: 'block',
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
    },
    projects: [
        { name: 'iphone-chromium', use: { ...devices['iPhone 13'], browserName: 'chromium' } },
        { name: 'iphone-webkit', use: { ...devices['iPhone 13'] } },
    ],
    webServer: {
        command: `node scripts/serve-web.js dist-web ${PORT}`,
        url: BASE_URL,
        reuseExistingServer: !process.env.CI,
    },
});
