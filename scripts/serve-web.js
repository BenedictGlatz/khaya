/**
 * Serves the exported web app (`npx expo export --platform web`) for the
 * Playwright tests in e2e-web/: every path that is no file gets index.html,
 * as on Cloudflare Pages. The cloud API is not there: /api/* answers 404, so
 * the app behaves as when the server cannot be reached and works locally.
 *
 *   node scripts/serve-web.js [folder] [port]      (default: dist-web 8790)
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const folder = path.resolve(process.argv[2] || 'dist-web');
const port = Number(process.argv[3] || process.env.WEB_E2E_PORT || 8790);

const CONTENT_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json',
    '.css': 'text/css',
    '.png': 'image/png',
    '.ico': 'image/x-icon',
    '.ttf': 'font/ttf',
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp',
    '.mp3': 'audio/mpeg',
};

if (!fs.existsSync(path.join(folder, 'index.html'))) {
    console.error(`No web build in ${folder}. Run: npx expo export --platform web --output-dir dist-web`);
    process.exit(1);
}

http.createServer((request, response) => {
    const urlPath = decodeURIComponent((request.url || '/').split('?')[0]);
    if (urlPath.startsWith('/api/')) {
        response.writeHead(404, { 'Content-Type': 'application/json' });
        response.end('{"error":"no server in the web tests"}');
        return;
    }
    let file = path.join(folder, urlPath);
    // Stay inside the folder, and fall back to the app for every route.
    if (!file.startsWith(folder) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        file = path.join(folder, 'index.html');
    }
    response.writeHead(200, { 'Content-Type': CONTENT_TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(response);
}).listen(port, () => console.log(`Serving ${folder} on http://localhost:${port}`));
