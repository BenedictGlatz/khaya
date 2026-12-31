# Testing the app

Three layers, from fast and automatic to slow and by hand. Use the cheap ones all the time and the
expensive ones before a release.

```mermaid
flowchart TB
    subgraph auto["Automatic: on every push and in CI"]
        U["Unit tests<br/>calculations, data helpers<br/>milliseconds"]
        C["Component tests<br/>render one component or screen<br/>seconds"]
        S["Static checks<br/>lint · type check"]
    end
    subgraph manual["You start these"]
        E["End-to-end (Maestro)<br/>taps through the Android app<br/>minutes"]
        H["Hands-on smoke test<br/>web, Android or iPhone<br/>10 minutes"]
    end
    subgraph web["Automatic: on every pull request"]
        W["End-to-end web (Playwright)<br/>the iPhone's web app, Chromium + WebKit<br/>about a minute"]
    end
    auto --> web --> manual
```

| Layer | Command | Runs where | Catches |
|---|---|---|---|
| Static checks | `npm run lint`, `npm run typecheck` | hook + CI | typos, wrong types, broken hook rules |
| Unit + component | `npm test` | hook + CI | wrong numbers, components that break |
| All three at once | `npm run check` | you | everything above |
| End-to-end, web | `npm run test:web` | you + the `Web end-to-end` workflow | swipes, taps, layout and storage in the browser the iPhone uses |
| End-to-end, Android | `npm run test:e2e` | you, on an emulator | navigation and native rendering |
| Smoke test | the checklist below | you, on a device | anything a user would notice |

## 1. Automatic tests (Jest)

```bash
npm test                                   # everything
npx jest src/features/dashboard            # one folder
npx jest TodayCard                         # one suite by name
npx jest -t "renders with the given title" # one test by name
npx jest --watch                           # re-runs on save while you work
npm run test:coverage                      # report in coverage/lcov-report/index.html
```

### Where tests live

Next to the code they test, as `<Name>.test.ts(x)`. Jest only collects `src/**/*.test.{ts,tsx}`; a test anywhere else never runs.

```
src/shared/Button/
  Button.tsx
  Button.test.tsx
  index.ts
```

### What must be tested

- **Every calculation and data transformation** (required): BMR, TDEE, macros, nutrition scaling,
  anything that turns stored data into numbers on screen.
- **Components** when they have logic worth protecting: conditional rendering, user input, what
  happens on press.

### Writing a component test

Render through `ThemeProvider`, since `useTheme()` needs it. Mocks for AsyncStorage, expo-sqlite,
react-i18next, react-native-svg, gesture-handler, navigation and the storage layer are set up
globally in `jest.setup.js`, so tests never touch a real database. **If a module moves, move its
mock path in `jest.setup.js` too**, or the mock silently stops applying.

Each test may take up to 20 s (`jest.setTimeout` in `jest.setup.js`), not Jest's 5 s. With a cold
transform cache (after a change to `package.json`, or `npx jest --no-cache`) the first test of a
heavy screen suite spends several seconds transforming React Native modules that load lazily, and
used to time out. A test that truly hangs still fails, only later.

## 2. End-to-end tests (Maestro)

Maestro taps through the installed app like a user. Flows are the `.maestro/*.yaml` files.

The flows find elements by `testID` (`screen-diet`, `tab-pantry`, `profile-save`, …), not by visible
text, so they pass in either language. Each screen's root carries `screen-<name>`, each bottom-bar
tab `tab-<id>`. A flow that just needs the app with a profile starts with
`runFlow: subflows/open_with_profile.yaml`: it keeps the data earlier flows left and fills in a
profile only when the welcome screen shows, which halves the run time. Only flows that test the
welcome screen or the profile form start from `subflows/create_profile.yaml` (a wiped app). Files
in `subflows/` are not run on their own. A new element a flow taps gets a `testID`; `Button`
and `InputField` pass one through.

What the flows cover, in the order they run:

| Flows | Covers |
|---|---|
| `01`–`03` | welcome screen, profile form, Start |
| `04`–`06` | bottom bar, sheets closing with Back, swiping between tabs |
| `07` | choosing several ingredients or dishes and deleting them |
| `08`–`10` | week swipe, portion slider, fine-tuning a dish and one-off meals |
| `11` | a new ingredient → a new dish from it → planned, with its kcal |
| `12` | buying from the shopping list puts the item in stock |
| `13` | saving this week as a preset and loading it into the next |
| `14` | checking a meal off as eaten, and back |
| `15` | logging a weight on Start |
| `16` | dark mode, and switching the language to German and back |

`subflows/seed_and_plan.yaml` seeds the sample data and plans the first dish for breakfast, for
flows that need something planned. `subflows/create_dish.yaml` makes an ingredient and a dish of it
through the forms, named after its `NAME` (flows `11` and `12` pass a name with the time in it, so
a run never trips over what an earlier one left).

A swipe between tabs in `06` and `08` lasts 800 ms and may be tried twice (Maestro's `retry`): on
the emulator a fast injected swipe sometimes snaps back to the page it started on, which is
tracked in #195. Swipes that test something else (the week swipe) are not retried.

Setup, once (Windows):

1. Install Android Studio and create an emulator: *More Actions → Virtual Device Manager →
   Create Virtual Device*, e.g. Pixel 8 with an API 35 *Google APIs* x86_64 image.
2. Install Maestro: download
   `https://github.com/mobile-dev-inc/maestro/releases/latest/download/maestro.zip` (with
   `curl.exe -L -o`, since PowerShell 5.1's `Invoke-WebRequest` is very slow) and unzip it into
   your user folder, so `%USERPROFILE%\maestro\bin` holds `maestro.bat`.

Each run, one command from the repository root:

```bash
npm run test:e2e           # start emulator if needed, build + install release app, run all flows
npm run test:e2e:flows     # same, but reuse the installed app (no build): when only flows changed
npm run test:e2e:report    # full run, plus reports/e2e-report.html
```

`scripts/e2e.js` does the work: it finds the Android SDK, Android Studio's Java and Maestro by
their default locations (no PATH or environment variables needed), starts the first emulator
Android Studio lists (or `E2E_AVD=<name>`) unless a device is already connected, waits for it to
boot, installs a **release** build via `expo run:android --variant release`, and runs `.maestro/`.
The release build carries its JavaScript inside, so no `npm start` has to run beside it. The
emulator is left running, so the next run starts at once. Results: `reports/e2e-results.xml`.

Two things the script handles that once cost an afternoon:

- **A space in the Windows user name** (`C:\Users\First Last\…`) breaks the native C++ build with
  `ld.lld: error: undefined symbol: operator new`: the build calls `clang++` by its 8.3 short name
  and clang then links without the C++ library. The script points the build at a junction
  `C:\Android\Sdk` to the same SDK, creating it if needed. Building by hand with
  `npm run android`, set `ANDROID_HOME=C:\Android\Sdk` yourself.
- **Two builds at once** in the same `android/` folder (say `npm run android` in one terminal and
  this script in another) block or corrupt each other. Run one at a time.

Only the emulator's processor type is compiled (`reactNativeArchitectures`), so a rebuild takes
about two minutes; the very first one, which downloads Gradle and every library, about fifteen.

Expo Go cannot be used here: Maestro launches the app by its id (`com.fitfuel.mobile`), and inside
Expo Go the app has Expo Go's id, not its own.

## 3. End-to-end tests of the web app (Playwright)

The web app is the iPhone's app (ADR 0012), so it has its own end-to-end tests
([ADR 0020](../adr/0020-web-app-end-to-end-tests-with-playwright.md)). They live in `e2e-web/`,
one `*.spec.ts` per area, with the shared helpers in `e2e-web/app.ts`.

```bash
npx playwright install chromium webkit   # once: the two browser engines
npm run test:web                         # build the web app into dist-web/, then run every test
npm run test:web:run                     # run again without building (only tests changed)
npx playwright test e2e-web/planner.spec.ts --project iphone-webkit   # one file, one engine
npx playwright show-report reports/web-e2e                            # the last run's report
```

How they work:

- `playwright.config.ts` serves `dist-web/` with `scripts/serve-web.js` (port 8790), and runs every
  test twice: as an iPhone 13 in Chromium and in WebKit, with touch, in English.
- The server has no `/api/*`, so the app behaves as when the cloud cannot be reached.
- `openApp(page, data)` writes a profile and the test's ingredients, dishes and meals (by days from
  today) into localStorage before the app loads, which takes it over into IndexedDB (ADR 0056).
  `stored(page, key)` reads back what the app saved, `store` changes it as another tab would. `openTab` waits until the tab has slid in, `settled` until a dialog has, and `swipe`
  drags a finger across an element with touch events.
- The test build also contains the page for trying the tree out, `/#tree-lab` (ADR 0078): seeds, points, days and stages at
  a tap. `/#tree-lab:4670` begins at a height in centimetres. By hand: `node scripts/build-web-test.js`, then
  `node scripts/serve-web.js` and http://localhost:8790/#tree-lab.
- It has the tree's page too, with the real storage behind it (ADR 0080): `/#tree-page`, or `/#tree-page:50` to let today earn 50
  points first. The tests of two devices are in `src/core/storage/api/tree.test.ts`.
- Elements are found by `testID` (`page.getByTestId`), by role and accessible name, or by English
  text.
- A failed test leaves a screenshot and a trace in `reports/web-e2e-results/`; on GitHub the
  workflow keeps them as the `web-e2e-report` artifact. The next local run empties that folder, so
  the files are also copied to `reports/web-e2e-failures/`, which nothing cleans up but you.

What they cover: the bottom bar and tab swipes, Settings, the planner (picking a dish, check-off,
portions by button and slider, fine-tuning, one-off meals, the week swipe and arrows), presets
keeping portions, tuning and one-off meals, ingredient → dish → plan, buying from the shopping list
into the stock, store sections dragged to another place (shopping list and ingredient form), offline use and the sync button, opening again offline through the service worker,
a backup restored completely in a fresh browser, *Clear All Data* and the resets of the dishes and the planner, the weight entry, dark mode
and the language.

## 4. Trying the app by hand

### Fastest: in the browser

```bash
npm run web
```

Opens the app in the browser. Good for layout, navigation and logic. On web the data lives in
browser storage instead of SQLite, so database bugs may not show up here.

### On the iPhone with Expo Go

```bash
npm start                  # shows a QR code
npm start -- --tunnel      # if phone and PC are not on the same Wi-Fi
```

Scan the QR code with the iPhone camera; it opens in **Expo Go** (free in the App Store).
Changes appear on the phone as you save.

Limitation: the App Store version of Expo Go supports only the newest Expo SDK. The project is on
SDK 54; once Expo Go has moved past that, it refuses to open the project. Then use web or Android
until the app runs on the iPhone as its own installed app (roadmap M2).

### On an Android emulator

```bash
npm run android
```

Closest to a real native build you can get on Windows. Uses SQLite like the phone does.

### Smoke-test checklist

Run through this before a release, after a big refactor, or when something feels off. Start from a
fresh install (web: clear site data; emulator: uninstall the app) so onboarding runs.

**Onboarding**
- [ ] Welcome screen shows; *Get Started* opens the profile setup.
- [ ] Profile setup accepts name, birthday, height, weight, gender, activity hours; the hours
      total shows valid only at 24; saving lands on the dashboard.

**Dashboard**
- [ ] Calorie and macro targets are shown and plausible for the profile.
- [ ] Today card lists today's planned meals; checking one off updates the consumed numbers.
- [ ] Adding a weight entry updates the weight history.

**Planner**
- [ ] Add a dish to a meal slot; tap its portions (1x), drag the slider and save (e.g. 1,3x); check it off.
- [ ] In the portions dialog, change an ingredient's grams and save: the row says *adjusted*, the kcal and the shopping list follow; *As in the dish* undoes it.
- [ ] Plan a one-off meal from the dish picker (name, kcal): it counts in the day's total, says *one-off*, and is not on the shopping list.
- [ ] Switch days and weeks; the month calendar opens and jumps to a date.
- [ ] Save the week as a preset and apply it to another week.

**Dishes and ingredients**
- [ ] Create, edit and delete an ingredient; nutrition and price per kg are correct.
- [ ] Create a dish from ingredients; totals per portion add up.

**Cart**
- [ ] Ingredients of the planned meals appear, grouped by store section, with a price total.
- [ ] Checking items off works.

**Settings**
- [ ] The menu opens each page (General, Profile & goals, Cloud & Apple Health on the web, Data &
      backup, Reset data), and Back returns to the menu.
- [ ] Reset data: each reset asks first, and afterwards the tabs show what it left (emptying the
      planner keeps the dishes; resetting dishes keeps the ingredients).
- [ ] Dark/light switch changes every screen.
- [ ] Switching EN/DE changes every visible text (no raw keys like `diet.title`).
- [ ] Changing the goal phase changes the calorie target on the dashboard.

**Persistence**
- [ ] Close the app completely and reopen: profile, plans, dishes and settings are still there.

Found a problem? File it with the *Bug* issue template (steps, platform, screenshot).
