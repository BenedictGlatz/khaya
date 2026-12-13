# fit-fuel-mobile

A fitness and nutrition tracking app built with React Native and Expo.

[![GitHub](https://img.shields.io/badge/GitHub-BenedictGlatz%2Ffit--fuel--mobile-181717?logo=github)](https://github.com/BenedictGlatz/fit-fuel-mobile)
![Version](https://img.shields.io/badge/version-0.15.1-blue)
![Expo SDK](https://img.shields.io/badge/Expo_SDK-54-000020?logo=expo)
![Platform](https://img.shields.io/badge/platform-Android%20%7C%20iOS%20%7C%20Web-lightgrey)

## Features

- **Profile & Onboarding** — Multi-step profile setup with personal data, activity levels (PAL weighting), and gym cost tracking
- **Dashboard** — Daily calorie ring visualization, macro cards (protein, carbs, fat), phase indicator (bulk/cut/maintenance), and weight history chart
- **Meal Planner** — Weekly calendar view with drag-and-drop date scroller, meal slots (breakfast, lunch, dinner, snacks), and reusable week presets
- **Dishes** — Full CRUD for dishes composed of ingredients, with per-serving nutritional breakdown and automatic price calculation
- **Ingredients** — Full CRUD for ingredients with nutritional values, stock tracking, store section categorization, and price-per-kg calculation
- **Shopping Cart** — Automatic ingredient aggregation from meal plans, grouped by store section, with stock check-off and price totals
- **Settings** — Dark/light theme, EN/DE language switching, phase configuration with calorie preview, range limiter, and week start day

## Tech Stack

| Technology | Purpose |
|---|---|
| [React Native](https://reactnative.dev/) 0.81 | Cross-platform mobile UI |
| [Expo](https://expo.dev/) SDK 54 | Build toolchain & native modules |
| [React Navigation](https://reactnavigation.org/) 7 | Stack-based screen navigation |
| [expo-sqlite](https://docs.expo.dev/versions/latest/sdk/sqlite/) | Local SQLite database (Android/iOS) |
| [AsyncStorage](https://react-native-async-storage.github.io/async-storage/) | Key-value storage (web fallback) |
| [i18next](https://www.i18next.com/) + react-i18next | Internationalization (EN/DE) |
| [react-native-svg](https://github.com/software-mansion/react-native-svg) | SVG-based charts and calorie ring |
| [react-native-calendars](https://github.com/wix/react-native-calendars) | Calendar UI for meal planner |
| [Jest](https://jestjs.io/) + Testing Library | Unit & component testing |
| [Maestro](https://maestro.mobile.dev/) | E2E testing |
| [ESLint](https://eslint.org/) + [JSDoc](https://jsdoc.app/) | Code linting & documentation enforcement |

## Project Structure

```
src/
├── components/        # Reusable UI components (15)
├── data/              # Static food database & meal plan templates
├── i18n/              # Internationalization (EN/DE translations)
│   └── locales/
├── navigation/        # React Navigation stack navigator
├── screens/           # App screens (8)
├── theme/             # Color palettes & ThemeContext
└── utils/             # Calculations, DB layer, logger, storage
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
| `npm run test:e2e` | Run Maestro E2E tests |
| `npm run test:e2e:report` | Run E2E tests with HTML report |
| `npm run lint` | Lint source code |
| `npm run lint:fix` | Lint and auto-fix issues |

## Architecture

### Database Strategy

The app uses a platform-specific database layer: **expo-sqlite** on Android/iOS for full relational queries, and **AsyncStorage** on web as a key-value fallback. A unified storage abstraction (`src/utils/storage.js`) provides a consistent API across platforms, with Metro bundler resolving the correct implementation at build time (`database.native.js` vs `database.web.js`).

### Calorie & Macro Calculations

Basal Metabolic Rate (BMR) is calculated using the **Harris-Benedict formula**. Total Daily Energy Expenditure (TDEE) is derived via **PAL weighting** across 6 activity categories. Phase-based targets (bulk +10%, cut −15%, maintenance) are applied on top, with configurable macro splits for protein, carbs, and fat.

### Internationalization

The app supports **English** and **German** via i18next with runtime language switching. Translations are organized per locale in `src/i18n/locales/`. The device language is detected automatically on first launch.

## Testing

Unit and component tests run with Jest, end-to-end flows with Maestro. See [docs/guides/testing.md](docs/guides/testing.md) for how to run them and how to test the app by hand.

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for a detailed list of changes per version.
