# Testing

This document covers the full testing setup for **fit-fuel-mobile**, including unit tests, component tests, and end-to-end tests.

## Unit & Component Tests

The project uses [Jest](https://jestjs.io/) with the `jest-expo` preset and [@testing-library/react-native](https://callstack.github.io/react-native-testing-library/) for unit and component testing.

### Running Tests

```bash
npm test
```

### Running Tests with Coverage Report

```bash
npm run test:coverage
```

The HTML coverage report is generated at `coverage/lcov-report/index.html` and can be opened directly in a browser.

### Test Structure

| Directory | Contents |
|---|---|
| `src/__tests__/utils/` | Calculation logic (BMR, TDEE, macros) and logger tests |
| `src/__tests__/data/` | Food database and meal plan helper function tests |
| `src/__tests__/components/` | Component tests (Button, InputField, MacroCard, CalorieRing) |
| `src/__tests__/screens/` | Screen tests (WelcomeScreen, DashboardScreen) |

### Mocks

Jest setup files (`jest.setup.js`, `jest.setup.afterFramework.js`) provide mocks for:

- `@react-native-async-storage/async-storage`
- `expo-sqlite`
- `react-i18next`
- `react-native-svg`
- Storage abstraction layer

## E2E Tests (Maestro)

End-to-end tests use [Maestro](https://maestro.mobile.dev/). Test flows are located in the `.maestro/` directory.

### Flows

| Flow | Description |
|---|---|
| `01_welcome.yaml` | Welcome screen navigation |
| `02_profile_setup.yaml` | Profile setup form completion |
| `03_dashboard.yaml` | Dashboard feature verification |
| `04_navigation.yaml` | Bottom navigation and tab switching |

### Prerequisites

- Maestro CLI installed (`scoop install maestro` on Windows or [manual installation](https://maestro.mobile.dev/getting-started/installing-maestro))
- Android Emulator or iOS Simulator running
- Expo dev server started (`npm start`)

### Running E2E Tests

```bash
npm run test:e2e
```

### Running E2E Tests with HTML Report

```bash
npm run test:e2e:report
```

The HTML report is generated at `reports/e2e-report.html`.
