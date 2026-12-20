# fit-fuel-mobile

A fitness and nutrition tracking app built with React Native and Expo.

[![GitHub](https://img.shields.io/badge/GitHub-BenedictGlatz%2Ffit--fuel--mobile-181717?logo=github)](https://github.com/BenedictGlatz/fit-fuel-mobile)
![Version](https://img.shields.io/badge/version-1.0.0-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript)
![Expo SDK](https://img.shields.io/badge/Expo_SDK-54-000020?logo=expo)
![Platform](https://img.shields.io/badge/platform-Android%20%7C%20iOS%20%7C%20Web-lightgrey)

## Features

- **Profile & Onboarding** — Profile setup with personal data, activity hours (PAL weighting) and gym cost
- **Dashboard** — Today's meals to check off with calories and macros eaten against the day's targets, the current phase (bulk / cut / maintenance) with its dates, and a weight history chart
- **Meal Planner** — Week view with a month calendar, meal slots (breakfast, lunch, dinner and any number of snacks), portion counts per meal, meal check-off, day and week totals against the targets, and reusable week presets
- **Dishes** — Dishes composed of ingredients, with per-serving nutrition and price
- **Ingredients** — Ingredients with nutrition, stock, store section and price per kg
- **Shopping Cart** — The week's ingredients aggregated from the meal plan, grouped by store section, with stock check-off and price totals
- **Settings** — Dark/light theme, English/German, phase percentages with a calorie preview, range limiter and the first day of the week

Everything is stored on the device; the app has no accounts and makes no network calls.

## Tech Stack

| Technology | Purpose |
|---|---|
| [TypeScript](https://www.typescriptlang.org/) (strict) | The whole app; only tool config files are JavaScript |
| [React Native](https://reactnative.dev/) 0.81, React 19 | Cross-platform mobile UI |
| [Expo](https://expo.dev/) SDK 54 | Build toolchain & native modules |
| [React Navigation](https://reactnavigation.org/) 7 | Native-stack navigation |
| [expo-sqlite](https://docs.expo.dev/versions/latest/sdk/sqlite/) | Relational database on Android and iOS |
| [AsyncStorage](https://react-native-async-storage.github.io/async-storage/) | Key-value storage on web, and the theme and language choice |
| [i18next](https://www.i18next.com/) + react-i18next | English and German, with the texts next to each component |
| [react-native-svg](https://github.com/software-mansion/react-native-svg) | Icons and the weight chart |
| [Jest](https://jestjs.io/) + Testing Library | Unit & component tests |
| [Maestro](https://maestro.mobile.dev/) | End-to-end tests |
| [ESLint](https://eslint.org/) + typescript-eslint + JSDoc | Linting and documentation enforcement, at zero warnings |

## Project Structure

Grouped by app area. Every component and screen is a folder with its module, its test, its
translations (`<Name>.i18n.ts`) and an `index.ts`.

```
App.tsx              # opens the database, applies the language, mounts the providers
src/
├── core/            # storage (SQLite / web), calculations, logger, constants, utils  -> @core
├── shared/          # UI used by several features: Button, InputField, BottomNav, ...  -> @shared
├── features/        # one folder per app area                                       -> @features
│   ├── dashboard/  diet/  cart/  dishes/  ingredients/  profile/  settings/
├── navigation/      # the native-stack navigator and its route types
├── theme/           # color palettes and ThemeContext
├── i18n/            # i18next setup and the shared words (common.i18n.ts)
└── data/            # static data that predates the database (unused)
docs/                # roadmap, architecture diagrams, decision records, guides
```

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (LTS recommended)
- [Expo CLI](https://docs.expo.dev/get-started/installation/) (`npx expo`)
- Android Emulator, iOS Simulator, or [Expo Go](https://expo.dev/go) on a physical device

### Installation

```bash
git clone https://github.com/BenedictGlatz/fit-fuel-mobile.git
cd fit-fuel-mobile
npm install
```

### Running the App

```bash
# Start Expo dev server
npm start

# Run on Android
npm run android

# Run on iOS
npm run ios

# Run in browser
npm run web
```

## Available Scripts

| Script | Description |
|---|---|
| `npm start` | Start Expo dev server |
| `npm run android` | Run on Android emulator/device |
| `npm run ios` | Run on iOS simulator/device |
| `npm run web` | Run in browser |
| `npm test` | Run unit & component tests |
| `npm run test:coverage` | Run tests with HTML coverage report |
| `npm run test:e2e` | Start the emulator if needed, install a release build, run the Maestro E2E flows |
| `npm run test:e2e:flows` | Same, without rebuilding the app |
| `npm run test:e2e:report` | Full E2E run with HTML report |
| `npm run lint` | Lint; fails on any warning |
| `npm run lint:fix` | Lint and auto-fix issues |
| `npm run typecheck` | Type-check with `tsc` |
| `npm run check` | Lint, type check and tests, as CI and the pre-push hook run them |

## Architecture

Diagrams are in [docs/architecture/](docs/architecture/README.md), the reasons behind the
structure in the decision records in [docs/adr/](docs/adr/README.md).

### Database Strategy

The app has one storage API (`@core/storage`) over two backends that Metro picks per platform:
**expo-sqlite** on Android and iOS (`database.native.ts`, relational tables with real joins) and
**AsyncStorage** on web (`database.web.ts`, key-value). Both implement the same `StorageBackend`
interface, which the type checker enforces.

### Calorie & Macro Calculations

Basal Metabolic Rate (BMR) uses the **Harris-Benedict formula**. Total Daily Energy Expenditure
(TDEE) comes from **PAL weighting** over six activity categories. The phase's percentage (bulk,
cut or maintenance, set in the settings) and a manual offset are applied on top, with a 1200 kcal
floor. The macro targets are minimums: protein per kg of body weight as set per phase in the
settings (default 1.8 in a bulk, 2.0 in maintenance, 2.2 in a cut), fat 1 g per kg, and carbs the
recommended 130 g, or what the calories leave when that is less.

### Internationalization

English and German via i18next, switchable at runtime. Each component keeps its texts in a
`<Name>.i18n.ts` file beside it, both languages side by side; shared words live in
`src/i18n/common.i18n.ts`. The device language is used until one is chosen in the settings.

## Testing and Workflow

Unit and component tests run with Jest, end-to-end flows with Maestro. See
[docs/guides/testing.md](docs/guides/testing.md) for how to run them and how to test the app by
hand, and [docs/guides/development-workflow.md](docs/guides/development-workflow.md) for how a
change goes from an issue to `main`. What comes next is in [docs/roadmap.md](docs/roadmap.md).

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for a detailed list of changes per version.
