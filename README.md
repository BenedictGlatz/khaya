<div align="center">

<img src="assets/logo/logo.svg" alt="Khaya's logo: a green chameleon with a leaf for a tail" width="140" />

# Khaya

**Plan your meals, shop for them and watch your progress, with a chameleon for company.**

[![CI](https://github.com/BenedictGlatz/khaya/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/BenedictGlatz/khaya/actions/workflows/ci.yml)
[![Web end-to-end](https://github.com/BenedictGlatz/khaya/actions/workflows/web-e2e.yml/badge.svg?branch=main)](https://github.com/BenedictGlatz/khaya/actions/workflows/web-e2e.yml)
![TypeScript: strict](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Expo SDK 54](https://img.shields.io/badge/Expo_SDK-54-000020?logo=expo)
![License: all rights reserved](https://img.shields.io/badge/license-all_rights_reserved-lightgrey)

<img src="docs/images/start.png" alt="Start: the goal phase with the chameleon on its branch, and today's next meal" width="24%" />
<img src="docs/images/planner.png" alt="Meal planner: the week, and the day's calories against the target" width="24%" />
<img src="docs/images/cart.png" alt="Shopping list by store section, with prices" width="24%" />
<img src="docs/images/dishes.png" alt="Dishes with calories and macros per portion" width="24%" />

</div>

*Ikhaya* is Zulu for home, and *Khaya* is a genus of trees: a fitting place for a chameleon to live.
One codebase runs as a web app on the iPhone's home screen, and on Android and iOS.

## What it does

- **Targets that fit you.** Calories and macros from your body, your days and your phase: bulk, cut
  or maintenance. Training and rest days can have their own.
- **Meal planner.** Weeks of meals from your own dishes, with portions, presets and meal prep.
- **Shopping list.** The week's ingredients by store section, minus what is in stock, with prices.
- **Weight.** A trend with your plan drawn beside it, and weigh-ins from Apple Health.
- **Start, your way.** Cards for water, stress, caffeine and activity, large, small or hidden.
- **Training plans.** Splits with their days and exercises, and how many sets each muscle gets in a week.
- **Claude as a planner.** Claude can plan your week over MCP, with your dishes and your targets.
- **Offline first.** Everything works without a network. The web app syncs when there is one.
- English and German, dark and light, in the accent colour you pick. The chameleon follows.

## How it is built

React Native 0.81 with Expo SDK 54, React 19 and strict TypeScript. SQLite stores the data on phones,
the browser's storage on the web. The web app runs on Cloudflare Pages, with Pages Functions and a D1
database for the sync and the MCP server. Jest, Playwright and Maestro test it.

| Read | About |
|---|---|
| [Architecture](docs/architecture/README.md) | Diagrams of the system, the app's layers and its data |
| [Decision records](docs/adr/README.md) | Why things are the way they are |
| [Roadmap](docs/roadmap.md) | What is done and what comes next |
| [Changelog](CHANGELOG.md) | What changed |

The project is developed together with Claude Code; [CLAUDE.md](CLAUDE.md) holds its working rules.

## Running it

You need [Node.js](https://nodejs.org/) (LTS).

```bash
git clone https://github.com/BenedictGlatz/khaya.git
cd khaya
npm install
npm run web        # in the browser; `npm start` for Expo Go, `npm run android` or `npm run ios`
```

| Command | What it does |
|---|---|
| `npm run check` | Lint, type check and unit tests, as CI runs them |
| `npm run test:web` | Builds the web app and tests it in Chromium and WebKit |
| `npm run test:e2e` | Builds the Android app and runs the Maestro flows on an emulator |

More in the guides on [testing](docs/guides/testing.md), the
[workflow](docs/guides/development-workflow.md) and [hosting](docs/guides/web-hosting.md).

## License

Copyright © 2026 Benedict Glatz and Lars Bolender. All rights reserved. The code is public to look
at, not to use, copy or distribute: see [LICENSE](LICENSE).
