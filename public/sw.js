/*
 * Service worker of the web app: keeps the app itself on the device, so the
 * home-screen app starts without a network (ADR 0013, point 8).
 *
 * - Page loads go to the network first, so every deploy reaches the phone as soon
 *   as it is online; the copy kept here is used only when the network fails.
 *   A login redirect from Cloudflare Access passes through untouched.
 * - The script bundles and assets under /_expo/ and /assets/ carry a content hash
 *   in their name, so a kept copy never goes stale: they are served from the
 *   cache first and fetched only once.
 * - After each fresh page load, bundles the app no longer uses are dropped. A part of the app that is
 *   fetched only when it is opened, such as a tree, stays: a bundle the page loads names it.
 *
 * The data itself is not handled here; it lives in the browser's storage.
 * Plain JavaScript, served as it is from public/.
 */

// A new name here drops everything kept by older versions of this file.
const CACHE_NAME = 'fit-fuel-v1';
const PAGE_URL = '/';
const HASHED_PATHS = ['/_expo/', '/assets/'];
const BUNDLE_FOLDER = '/_expo/static/js/';

self.addEventListener('install', event => {
    event.waitUntil((async () => {
        // Keep the page and its bundles now: the first visit loaded them before
        // this worker was running, so it could not keep them on the way.
        try {
            const cache = await caches.open(CACHE_NAME);
            const response = await fetch(PAGE_URL);
            if (response.ok && !response.redirected) {
                const pageHtml = await response.clone().text();
                await cache.put(PAGE_URL, response);
                await cache.addAll(bundlePaths(pageHtml));
            }
        } catch (error) {
            // Offline or signed out while installing: the next page load fills the cache.
        }
        // Take over right away instead of waiting for every open tab to close.
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        for (const name of await caches.keys()) {
            if (name !== CACHE_NAME) await caches.delete(name);
        }
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', event => {
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    // Other origins (the Access login among them) are left to the browser.
    if (url.origin !== self.location.origin) return;
    // Sync calls (M4) must always see the real network.
    if (url.pathname.startsWith('/api/')) return;

    if (request.mode === 'navigate') {
        event.respondWith(pageFromNetworkFirst(event));
    } else if (HASHED_PATHS.some(path => url.pathname.startsWith(path))) {
        event.respondWith(fromCacheFirst(request));
    }
});

// The page: fresh when online, the kept copy when not.
async function pageFromNetworkFirst(event) {
    const cache = await caches.open(CACHE_NAME);
    try {
        const response = await fetch(event.request);
        // Keep only the app's own page, not a login page Access redirected to.
        if (response.ok && !response.redirected) {
            await cache.put(PAGE_URL, response.clone());
            // Tidying up must not hold up the page.
            event.waitUntil(response.clone().text().then(pageHtml => dropUnusedBundles(cache, pageHtml)));
        }
        return response;
    } catch (error) {
        const kept = await cache.match(PAGE_URL);
        if (kept) return kept;
        throw error;
    }
}

// Hashed files never change under the same name, so a kept copy is always right.
async function fromCacheFirst(request) {
    const cache = await caches.open(CACHE_NAME);
    const kept = await cache.match(request);
    if (kept) return kept;
    const response = await fetch(request);
    if (response.ok && !response.redirected) await cache.put(request, response.clone());
    return response;
}

// The script bundles a page loads, as site paths.
function bundlePaths(pageHtml) {
    const paths = [];
    for (const match of pageHtml.matchAll(/src="(\/_expo\/[^"]+)"/g)) {
        paths.push(match[1]);
    }
    return paths;
}

// Removes kept script bundles the app does not use any more, so old versions do
// not pile up after every deploy. Used are those the page loads, those they name,
// and so on.
async function dropUnusedBundles(cache, pageHtml) {
    const kept = [];
    for (const request of await cache.keys()) {
        const path = new URL(request.url).pathname;
        if (path.startsWith(BUNDLE_FOLDER)) kept.push(path);
    }
    const inPage = bundlePaths(pageHtml);
    if (kept.every(path => inPage.includes(path))) return;
    // A new version's own bundles are still on their way: tidy up at the next page load.
    if (!inPage.every(path => kept.includes(path))) return;
    const used = new Set(inPage);
    // The set grows while it is walked through; every bundle is read once.
    for (const path of used) {
        if (!kept.includes(path)) continue;
        const script = await (await cache.match(path)).text();
        for (const named of script.match(/\/_expo\/static\/js\/[\w./-]+\.js/g) || []) used.add(named);
    }
    for (const path of kept) {
        if (!used.has(path)) await cache.delete(path);
    }
}
