# fit-fuel-mobile
A detailed fitness and nutrition tracker built with React Native.

* Link zu OneDrive: https://1drv.ms/f/c/8ef7fca36501aba0/IgBruqazOql4T6tmzBj9h7VUARCrZ5QyZXKV2sTKSCE_VwA?e=7DsovZ
* Link zu GitHub: https://github.com/BenedictGlatz/fit-fuel-mobile

## Tests

### Unit Tests

Das Projekt nutzt [Jest](https://jestjs.io/) mit dem `jest-expo` Preset und [@testing-library/react-native](https://callstack.github.io/react-native-testing-library/) für Unit- und Component-Tests.

**Tests ausführen:**

```bash
npm test
```

**Tests mit Coverage-Report:**

```bash
npm run test:coverage
```

Der HTML-Coverage-Report wird unter `coverage/lcov-report/index.html` generiert und kann direkt im Browser geöffnet werden.

**Teststruktur:**

| Verzeichnis | Inhalt |
|---|---|
| `src/__tests__/utils/` | Tests für Berechnungslogik und Logger |
| `src/__tests__/data/` | Tests für Food-Datenbank und Meal-Plan-Hilfsfunktionen |
| `src/__tests__/components/` | Component-Tests (Button, InputField, MacroCard, CalorieRing) |
| `src/__tests__/screens/` | Screen-Tests (WelcomeScreen, DashboardScreen) |

### E2E Tests (Maestro)

Für End-to-End-Tests wird [Maestro](https://maestro.mobile.dev/) verwendet. Die Flows liegen im Verzeichnis `.maestro/`.

**Voraussetzungen:**
- Maestro CLI installiert (`scoop install maestro` auf Windows oder [manuelle Installation](https://maestro.mobile.dev/getting-started/installing-maestro))
- Android Emulator oder iOS Simulator läuft
- Expo Dev-Server gestartet (`npm start`)

**E2E Tests ausführen:**

```bash
npm run test:e2e
```

**E2E Tests mit HTML-Report:**

```bash
npm run test:e2e:report
```

Der HTML-Report wird unter `reports/e2e-report.html` generiert.
