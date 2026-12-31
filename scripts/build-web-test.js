/**
 * Builds the web app into dist-web/ for the Playwright tests in e2e-web/. It is the app people get,
 * plus the page for trying the tree out at /#tree-lab, which only this build contains (ADR 0078).
 * A script and not a line in package.json, since Windows sets environment variables differently.
 */
const { spawnSync } = require('child_process');

const build = spawnSync('npx expo export --platform web --output-dir dist-web', {
    stdio: 'inherit',
    shell: true,
    env: { ...process.env, EXPO_PUBLIC_TREE_LAB: '1' },
});
process.exit(build.status ?? 1);
