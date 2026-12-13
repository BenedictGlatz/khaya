/**
 * Runs the Maestro end-to-end flows with one command: `npm run test:e2e`.
 *
 * Steps, each skipped when already done:
 *   1. Find the Android SDK and a Java runtime (Android Studio ships one).
 *   2. Start an emulator if no device is connected, and wait until it has booted.
 *   3. Build a release version of the app and install it. A release build carries
 *      its JavaScript inside, so no dev server (`npm start`) has to run beside it.
 *   4. Run every flow in .maestro/ and write reports/e2e-results.xml.
 *
 * Options:
 *   --no-build   reuse the app already installed (fast, when only flows changed)
 *   --report     also write reports/e2e-report.html
 *   E2E_AVD=Name choose the emulator; otherwise the first one Android Studio lists
 *
 * Plain Node, no dependencies, so it runs before anything else is set up.
 */
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const IS_WINDOWS = process.platform === 'win32';
const REPORTS_DIR = path.join(ROOT, 'reports');
// Relative to the repository root, where every command runs; no spaces to quote.
const RESULTS_FILE = 'reports/e2e-results.xml';
const REPORT_FILE = 'reports/e2e-report.html';

// How long a cold emulator may take to boot, and how often to ask whether it has.
const BOOT_TIMEOUT_MS = 5 * 60 * 1000;
const BOOT_POLL_MS = 3000;

const args = process.argv.slice(2);
const skipBuild = args.includes('--no-build');
const writeHtmlReport = args.includes('--report');

const log = message => console.log(`\n[e2e] ${message}`);

const fail = message => {
    console.error(`\n[e2e] ${message}`);
    process.exit(1);
};

// The first of the given paths that exists, or undefined.
const firstExisting = candidates => candidates.find(candidate => candidate && fs.existsSync(candidate));

// Runs a command with its output shown live; returns its exit code.
// Windows needs a shell to run .cmd / .bat files such as npx and maestro.
// Through a shell, a path with spaces (C:\Users\First Last\…) must be quoted.
const run = (command, commandArgs) => {
    const quoted = IS_WINDOWS && command.includes(' ') ? `"${command}"` : command;
    return spawnSync(quoted, commandArgs, { stdio: 'inherit', shell: IS_WINDOWS, cwd: ROOT }).status ?? 1;
};

// Runs a command quietly and returns what it printed.
const capture = (command, commandArgs) =>
    spawnSync(command, commandArgs, { encoding: 'utf8', cwd: ROOT }).stdout ?? '';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// ---- 1. Tools ------------------------------------------------------------

const findAndroidSdk = () => firstExisting([
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    IS_WINDOWS && process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk'),
    path.join(os.homedir(), 'Library', 'Android', 'sdk'),
    path.join(os.homedir(), 'Android', 'Sdk'),
]);

// The Android C++ build breaks when the SDK path holds a space (C:\Users\First Last\…):
// the build then calls clang++ by its short 8.3 name (CLANG_~1.EXE), clang no longer sees
// the "++" and links without the C++ library ("undefined symbol: operator new").
// A junction gives the same SDK a path without spaces; nothing is copied.
const SPACE_FREE_SDK = 'C:\\Android\\Sdk';

const withoutSpaces = sdk => {
    if (!IS_WINDOWS || !sdk.includes(' ')) return sdk;
    if (!fs.existsSync(SPACE_FREE_SDK)) {
        log(`The Android SDK path contains a space; linking it as ${SPACE_FREE_SDK} …`);
        fs.mkdirSync(path.dirname(SPACE_FREE_SDK), { recursive: true });
        fs.symlinkSync(sdk, SPACE_FREE_SDK, 'junction');
    }
    return SPACE_FREE_SDK;
};

// Gradle needs a JDK; Android Studio's bundled one ("jbr") is fine.
const findJavaHome = () => firstExisting([
    process.env.JAVA_HOME,
    IS_WINDOWS && 'C:\\Program Files\\Android\\Android Studio\\jbr',
    '/Applications/Android Studio.app/Contents/jbr/Contents/Home',
]);

const findMaestro = () => {
    const onPath = spawnSync(IS_WINDOWS ? 'where' : 'which', ['maestro'], { encoding: 'utf8' });
    if (onPath.status === 0) return 'maestro';
    return firstExisting([
        path.join(os.homedir(), 'maestro', 'bin', IS_WINDOWS ? 'maestro.bat' : 'maestro'),
        path.join(os.homedir(), '.maestro', 'bin', IS_WINDOWS ? 'maestro.bat' : 'maestro'),
    ]);
};

// ---- 2. Emulator ---------------------------------------------------------

const connectedDevices = adb =>
    capture(adb, ['devices'])
        .split('\n')
        .slice(1)
        .filter(line => /\tdevice\s*$/.test(line))
        .map(line => line.split('\t')[0]);

const hasBooted = adb => capture(adb, ['shell', 'getprop', 'sys.boot_completed']).trim() === '1';

// The device's processor type, e.g. x86_64 for an emulator on a PC, arm64-v8a for a phone.
const deviceAbi = adb => capture(adb, ['shell', 'getprop', 'ro.product.cpu.abi']).trim();

const ensureDeviceRunning = async (sdk, adb) => {
    if (connectedDevices(adb).length > 0) {
        log(`Device found: ${connectedDevices(adb).join(', ')}`);
    } else {
        const emulator = path.join(sdk, 'emulator', IS_WINDOWS ? 'emulator.exe' : 'emulator');
        const avds = capture(emulator, ['-list-avds']).split('\n').map(name => name.trim()).filter(Boolean);
        const avd = process.env.E2E_AVD || avds[0];
        if (!avd) fail('No emulator exists yet. Create one in Android Studio: Device Manager → Create Virtual Device.');

        log(`Starting emulator ${avd} …`);
        // Detached, so the emulator keeps running after this script ends and the next run is quick.
        spawn(emulator, ['-avd', avd], { detached: true, stdio: 'ignore' }).unref();
    }

    log('Waiting for the device to finish booting …');
    const deadline = Date.now() + BOOT_TIMEOUT_MS;
    while (!(connectedDevices(adb).length > 0 && hasBooted(adb))) {
        if (Date.now() > deadline) fail('The emulator did not finish booting within 5 minutes.');
        await sleep(BOOT_POLL_MS);
    }
    log('Device ready.');
};

// ---- Main ----------------------------------------------------------------

const main = async () => {
    const foundSdk = findAndroidSdk();
    if (!foundSdk) fail('Android SDK not found. Install Android Studio, or set ANDROID_HOME.');
    const sdk = withoutSpaces(foundSdk);
    const javaHome = findJavaHome();
    if (!javaHome && !skipBuild) fail('No Java found. Install Android Studio, or set JAVA_HOME.');
    const maestro = findMaestro();
    if (!maestro) fail('Maestro not found. See docs/guides/testing.md, section "End-to-end tests".');

    // Hand the tools to every command started below, whatever this terminal's PATH says.
    const adb = path.join(sdk, 'platform-tools', IS_WINDOWS ? 'adb.exe' : 'adb');
    process.env.ANDROID_HOME = sdk;
    process.env.ANDROID_SDK_ROOT = sdk;
    if (javaHome) process.env.JAVA_HOME = javaHome;
    process.env.PATH = [path.join(sdk, 'platform-tools'), process.env.PATH].join(path.delimiter);
    process.env.MAESTRO_CLI_NO_ANALYTICS = 'true';
    process.env.MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED = 'true';

    await ensureDeviceRunning(sdk, adb);

    if (skipBuild) {
        log('Skipping the build (--no-build): testing the app already installed.');
    } else {
        // Build the native code for this device's processor only, not all four Android
        // supports: several times faster. Gradle reads ORG_GRADLE_PROJECT_* as project properties.
        const abi = deviceAbi(adb);
        if (abi) process.env.ORG_GRADLE_PROJECT_reactNativeArchitectures = abi;
        log(`Building and installing the release app for ${abi || 'all processor types'} (the first build takes 5–15 minutes) …`);
        const buildCode = run('npx', ['expo', 'run:android', '--variant', 'release', '--no-bundler']);
        if (buildCode !== 0) fail('The build failed; see the output above.');
    }

    fs.mkdirSync(REPORTS_DIR, { recursive: true });
    log('Running the Maestro flows …');
    const testCode = run(maestro, ['test', '--format', 'junit', '--output', RESULTS_FILE, '.maestro/']);

    if (writeHtmlReport) {
        run('npx', ['junit2html', RESULTS_FILE, REPORT_FILE]);
        log(`HTML report: ${REPORT_FILE}`);
    }
    log(testCode === 0 ? 'All flows passed.' : `Some flows failed. Results: ${RESULTS_FILE}`);
    process.exit(testCode);
};

main().catch(error => fail(String(error)));
