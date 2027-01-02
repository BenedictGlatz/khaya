# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

The app is called **Khaya**. Its first name, Fit Fuel, lives on in storage keys, the database, bundle ids and the
web address, on purpose: do not rename those ([ADR 0039](docs/adr/0039-the-app-is-called-khaya.md)).

## Start here

This project is developed AI-first: you start every session without memory, so the plan lives in
[`docs/`](docs/README.md), not in chat history.

- **What to work on:** GitHub Issues are the task queue, grouped into milestones that mirror
  [`docs/roadmap.md`](docs/roadmap.md). "Continue with the roadmap" means: take the
  lowest-numbered open issue of the earliest open milestone that does **not** carry the `owner`
  label (`gh issue list --milestone "<name>"`). "Work on #12" means that issue.
- **How work flows:** [`docs/guides/development-workflow.md`](docs/guides/development-workflow.md)
  (branch → push → PR → CI → squash merge → release tag). Testing by hand and automatically:
  [`docs/guides/testing.md`](docs/guides/testing.md).
- **Who does the work:** agents, not the main session: code on Opus 5.6 medium, 2D and design drafts on high, 3D on
  xhigh. See [Hand the work to an agent](#hand-the-work-to-an-agent) before you start.
- **The big picture:** Mermaid diagrams in [`docs/architecture/`](docs/architecture/README.md).
- **Why things are the way they are:** decision records in [`docs/adr/`](docs/adr/README.md). Read
  the index before proposing a structural change. Do not reverse an accepted ADR silently; propose a
  superseding one.

## Commands

All commands run from the repository root. There is exactly one Node package root — no workspaces,
no subprojects.

```bash
# Install
npm install

# Expo dev server (then scan the QR with Expo Go, or press a / i / w)
npm start

# Run on a device or emulator
npm run android
npm run ios
npm run web          # also the fastest way to check imports still resolve

# Unit + component tests (Jest, jest-expo preset)
npm test
npx jest src/features/dashboard              # a single folder
npx jest TodayCard                           # a single suite by name pattern
npx jest -t "renders with the given title"   # a single test by name

# Coverage — text + lcov + HTML in coverage/lcov-report/index.html
npm run test:coverage

# End-to-end (Maestro, flows in .maestro/). scripts/e2e.js starts the emulator if needed,
# builds and installs a release app (no dev server needed) and runs the flows.
npm run test:e2e
npm run test:e2e:flows                       # skip the build, reuse the installed app
npm run test:e2e:report                      # also writes reports/e2e-report.html

# End-to-end of the web app (Playwright, tests in e2e-web/, ADR 0020): builds dist-web/ and drives
# it as an iPhone in Chromium and WebKit. Once: npx playwright install chromium webkit
npm run test:web
npm run test:web:run                         # skip the build

# Lint (.js, .jsx, .ts, .tsx under src/)
npm run lint
npm run lint:fix

# Type check (tsc --noEmit for the app, tsc -p server for the server; Metro/Babel only strip types)
npm run typecheck
```

**Before calling a change done, all three must pass: `npm run lint` (0 errors), `npm run typecheck`
and `npm test`.**

`.eslintrc.json` is a classic eslintrc file, not a flat config — ESLint is pinned at 8.x for that
reason. `eslint-plugin-jsdoc` runs with `publicOnly: true`, so it demands JSDoc with described
`@param`/`@returns` on exported functions, classes and methods, and ignores module-private helpers.
Test files are exempted by an `overrides` block. `.ts`/`.tsx` files get their own override:
`@typescript-eslint/parser` with `plugin:@typescript-eslint/recommended` and
`plugin:jsdoc/recommended-typescript`, which wants JSDoc **without** `{type}` annotations, since the
types live in the signature. There, destructured parameters need no `@param props.x` lines: a
component documents its props once, on its exported `<Name>Props` interface, and its JSDoc says
`@param props - Component props, see {@link NameProps}`.

`npm run lint` covers `src/`, `server/`, `functions/`, `e2e-web/` and the entry files `App.tsx`, `index.ts` and `playwright.config.ts`. The config files
(`babel.config.js`, `metro.config.js`, `jest.setup*.js`) and the plain-Node tool scripts
`scripts/e2e.js`, `scripts/serve-web.js`, `scripts/build-web-test.js` and `scripts/tree/*.js` are the only JavaScript left, and are not linted.

**The lint is clean, and `npm run lint` keeps it so:** it runs with `--max-warnings 0`, so a single
warning fails it, the pre-push hook and CI. A warning that is genuinely wrong for one spot is
disabled there with a comment saying why (as in `logger.ts`), never globally. Per rule:

| Rule | Count |
|---|---|
| `react-native/no-unused-styles` | 0 |
| `no-unused-vars` | 0 |
| `no-console` | 0 (disabled, with reasons, in `logger.ts` and its test) |
| `react-hooks/exhaustive-deps` | 0 |
| **errors** | **0** |

`react-native/no-unused-styles` cannot follow the `createStyles(colors)` theme factory, so files
using that factory disable it with a file-level comment ([ADR 0009](docs/adr/0009-unused-styles-rule-per-file.md)).
A new file using the factory adds the same comment; do not restructure working code to satisfy the
rule.

Test baseline: **3088 tests across 468 suites, all passing.** A drop in that count means a test file
was moved somewhere Jest does not collect, not that tests were removed.

Jest uses the `jest-expo` preset. The `transformIgnorePatterns` list in `package.json` is
load-bearing and easy to break: React Native ships untranspiled ESM, so **every** RN/Expo package
the app imports must appear in that allowlist or the suite dies with a syntax error on `import`.
Adding a new native dependency usually means adding it there too.

## Architecture

A single React Native app — Expo SDK 54, RN 0.81, React 19. Android, iOS and web from one codebase.
**Local first.** Everything the app shows is read from and written to the device's own storage,
and the app works fully offline and, on native, without signing in.

The web app also keeps every user's data in a Cloudflare D1 database under their Cloudflare Access
login (M4, [ADR 0013](docs/adr/0013-every-users-data-in-the-cloud-local-first.md)), through
`@core/sync`: it splits the stored web entries into records (one per ingredient, dish, preset, day of
the meal plan, …), finds local changes by comparing with a shadow copy of the last synced state, and
pulls then pushes through `GET`/`POST /api/sync` ([ADR 0016](docs/adr/0016-sync-records-of-the-web-storage.md)).
The newer version of a record wins; only a day's tracking data is merged field by field (`mergeDay.ts`, [ADR 0081](docs/adr/0081-a-day-changed-on-two-sides-is-merged.md)).
It runs when the app opens, comes back to the front or gets the network back, every 10 s looks
for local changes, pulls at least every 30 s while the app is open, and on the sync button on Start. Screens never call it: `AppNavigator` starts it and mounts every screen afresh
when it pulled data. The native app stays local-only (its `cloudSync.ts` does nothing). The only
network calls allowed are those of `@core/sync` and `@core/healthImport` (web only: it pulls
weigh-ins, steps and nights iOS Shortcuts sent from Apple Health,
[ADR 0014](docs/adr/0014-weight-from-apple-health-through-a-shortcut.md), [ADR 0074](docs/adr/0074-steps-from-apple-health-the-higher-number-counts.md), [ADR 0075](docs/adr/0075-sleep-typed-nights-before-apple-health.md)); both fail quietly offline. The third is `@core/ai` ([ADR 0087](docs/adr/0087-the-ai-key-stays-on-the-device.md)): calls to the AI provider
the user chose, with a key of their own that never leaves the device otherwise, is never logged and is in no sync or backup.
M5 lets Claude edit meal plans over MCP ([ADR 0002](docs/adr/0002-claude-through-subscription-via-mcp.md)),
reading and writing the same records.

### The layer cake

`index.ts` → `App.tsx` → `AppNavigator` → feature screens.

`App.tsx` does three things in order and nothing else: imports `src/i18n/i18n` for its side effect
(this must stay the *first* import, since translations must be registered before any component
renders), awaits `initDatabase()` behind a loading gate, then mounts the provider stack
`GestureHandlerRootView → SafeAreaProvider → ThemeProvider → AppNavigator`. Screens can therefore
assume the database is open and the theme is available; they never re-check.

`src/navigation/AppNavigator.tsx` is a stack navigator without headers whose screens slide in from the
right (the start screens `Welcome` and `Tabs` stand still). `rootStack.ts` makes it the native stack;
`rootStack.web.ts` the JavaScript stack, since the native one cannot animate on the web. From a stack
screen, go back to the tabs with `popTo('Tabs', { screen: 'Pantry' })`, so no second set of tabs is mounted.
Its screens: `Welcome`, `ProfileSetup`, `Tabs`, `Settings`, `Workout` (the workout under way), `Exercises` (all exercises, opened from Training), `WeeklySets` (the sets per muscle, opened from the figure there), `Shopping` (the shopping list, opened from the pantry), `TrainingCalendar` (opened from the week on
Training), `Conversation` (what was said with the chameleon, opened by holding it on the bar, [ADR 0095](docs/adr/0095-the-conversation-stays-on-the-device.md)) and `WeightLog` (every weigh-in, opened from the goal-phase card on Start). Its
`initialRouteName` is chosen at runtime: `Tabs` if a profile with a name exists, otherwise `Welcome`.

`Tabs` is `TabsNavigator.tsx`, a material-top-tabs navigator (a pager; `react-native-pager-view` on
native, a pan responder on web) holding the five bottom-bar screens (Training, Planner, Start, Dishes, Pantry) side by side, in the order the
user gave the bar ([ADR 0015](docs/adr/0015-tab-screens-in-a-pager.md)). On web the pager is react-native-tab-view's `PanResponderAdapter`, which carries a
`patch-package` patch (`patches/`, applied by `postinstall`, [ADR 0018](docs/adr/0018-patch-dependencies-with-patch-package.md)): an upgrade of that package needs a look at it. A swipe drags the screen
with the finger and shows the neighbour moving in; all are mounted at the start
(`lazy: false`), so none mounts mid-swipe. The one bottom bar, `BottomBar` (it wraps `BottomNav`, a floating pill), is drawn by `AppNavigator` above all pages and stands still while they slide ([ADR 0043](docs/adr/0043-one-bottom-bar-above-all-pages.md)); `PagerTabBar` hands it the shown tab and the pager's position, so its accent circle and the active icon move with the pager, both drawn from that one position (#440). Tab screens do **not** render `BottomNav` themselves and pad only the top
of the safe area (`TAB_SCREEN_EDGES`); they load their data through `useLoadWhenShown` (`@shared`), on mount and whenever their page becomes the shown one, so a neighbour has its content mid-swipe.
The pantry ([ADR 0048](docs/adr/0048-one-pantry-tab.md), [ADR 0068](docs/adr/0068-the-shopping-list-is-a-page-of-its-own.md)) is `IngredientsScreen` with a `BarButton` to the shopping list, the stack route `Shopping` (`CartScreen`).
Inside a tab screen, `navigation.navigate('Pantry')` reaches a sibling tab. `TAB_ROUTES` in `BottomNav.tsx` says which route each tab opens.
A page over the tabs (`Settings`, `ProfileSetup`, `WeightLog`, `Workout`, `Exercises`, `WeeklySets`, `TrainingCalendar`, `Shopping`, `Conversation`) leaves room for the bar with `BottomBarSpace` (`@shared`) and uses `TAB_SCREEN_EDGES`, which names every edge because the library pads unnamed ones on the web. A layer over pages and bar, `LickHost` (`features/dashboard/ChameleonLick`, [ADR 0045](docs/adr/0045-the-chameleon-licks-the-screen.md)), is empty until a chameleon licks the screen (none does since ADR 0091, #621); what its black hole swallows (Start's cards, the bar) is wrapped in `SuctionPiece`, a plain view the rest of the time. A new card on Start gets one too. Each screen draws its own
`TopFade` (the fade under the status bar) as the last child of its root, so it moves with a swipe;
the shopping list leaves it out while its green header runs up to the edge, and asks for its tint
under the iOS status bar with `setRouteTint`, which `PagerTabBar` applies while the list covers the tabs.

The routes and their params are declared once, in `RootStackParamList` and `TabParamList` (`src/navigation/types.ts`),
which is also registered globally for React Navigation, so `navigation.navigate('Diet')` and
`useNavigation()` are type-checked everywhere. A new screen is added there first. Screens type their
props with `RootScreenProps<'Diet'>`.

### Persistence — the three-file trick

```
src/core/storage/
  storage.ts             the only API the app calls  ->  import from '@core/storage'
     ↓ imports './database'
  database.native.ts     iOS + Android — expo-sqlite, 21 tables
  database.web.ts        web — IndexedDB, key-value, through entryStore.web.ts (ADR 0056)
  types.ts               the contract: domain types + the StorageBackend interface
  database.d.ts          what './database' means to TypeScript: exactly StorageBackend
  database.contract.ts   type-level proof that both backends implement StorageBackend
```

Metro's **platform extensions** pick the implementation (and so a `name.web.ts` must never import values from `./name`: on web that is itself; `src/platformFiles.test.ts` checks it): a `./database` import resolves to
`database.native.ts` on iOS/Android and `database.web.ts` on web, automatically. Nothing imports
either file directly. TypeScript does not know that rule, so `database.d.ts` declares the import
as the `StorageBackend` contract, and `database.contract.ts` fails `npm run typecheck` if either
backend drifts from it.

The types in `types.ts` (`UserProfile`, `Ingredient`, `Dish`, `MealPlanEntry`, `WeekPreset`, …)
are the app's domain model. Rows (`snake_case`) never leave `native/`; each module there maps them
with a small `to<Thing>()` function.

`storage.ts` exists as a separate layer because the app once used AsyncStorage everywhere; it keeps
that original API shape so screens did not have to change when SQLite arrived in v0.15.0. It also
owns the `ensureDbInitialized()` guard, so any entry point is safe.

**The two implementations are not equivalent, and this is the main hazard in the codebase.** The
native side has foreign keys, indexes and real joins — the shopping cart aggregates a week of
ingredients by joining `meal_plans → dishes → dish_ingredients → ingredients`. The web side fakes
the same API over key-value blobs. A query that is one line of SQL on native can be a full
load-and-filter on web.

The 21 tables: `user_profile`, `user_activities`, `weight_history`, `weight_deletions`, `daily_data`, `day_targets`, `ingredients`,
`dishes`, `dish_ingredients`, `meal_plans`, `meal_plan_tuning`, `week_presets`, `week_preset_days`, `dynamic_slots`,
`app_settings`, `training_splits`, `exercises`, `workouts`, `tree_plantings`, `tree_waterings` and `tree_points` ([ADR 0080](docs/adr/0080-the-tree-is-the-sum-of-its-waterings.md)) (one JSON text by id, [ADR 0049](docs/adr/0049-training-plans-and-sets-per-muscle.md), [ADR 0054](docs/adr/0054-workouts-are-logged-on-their-own.md)), plus indexes. Schema changes go in the `CREATE TABLE IF NOT EXISTS` block, and
column additions to existing tables go through an `ensure*Schema()` migration helper (see
`ensureUserProfileSchema` / `ensureIngredientSchema`) which reads `PRAGMA table_info` and adds what
is missing. Those run on every open, so an old database upgrades itself.

`PRAGMA journal_mode = WAL` is set at open. Consequence worth remembering: the database on disk is
**three** files (`fitfuel.db`, `fitfuel.db-wal`, `fitfuel.db-shm`), so anything that copies the
database must checkpoint first or copy all three.

### Folder layout

Grouped by **app area**, not by kind. Every component and screen is a folder holding its module,
its test and an `index.ts` barrel.

```
src/
  core/         storage/ calculations/ training/ backup/ haptics/ healthImport/ share/ sound/ sync/ logger/ dishImage/ tree/ score/ dayPoints/ ai/
                constants/ utils/                                    -> @core
  shared/       Button/ InputField/ ConfirmModal/ DatePickerModal/ BottomNav/ BottomBarSpace/ BarButton/ TopFade/ pageTint/
                HapticSwitch/ HapticPressOverlay/ HapticTap/ HapticDrag/ SearchField/ SelectionBar/ SelectionCheckbox/
                SectionHeader/ ScreenHeader/ Card/ IconButton/ Tag/ ProgressBar/ MacroBars/
                SegmentedControl/ CheckCircle/ SelectableRow/ SheetHeader/ Dialog/
                MealArt/ DishImage/ DishAvatar/ AlertHost/ StartupOverlay/ BackButton/ MacroLine/ FormSection/ ArcGauge/ Chameleon/ ChameleonBadge/ DayChips/ Stepper/ EmptyState/ FilterChips/ MacroShareBar/ SheetEntry/ BottomSheet/ PageSheet/ FadeFooter/ SwipePages/
                useLoadWhenShown/ useSelection/ useGoalProfile/ useUsualMeals/
                SettingHint/ StudyNote/ Toggle/ ActivityHourRows/ useSettingInfo/
                logTraining/ useAutoSave/ AutoSaveNote/ useSheetInsets/ useSheetMotion/ useKeyboardAvoidance/ useAppResume/ useToday/ useReducedMotion/ useKeepAwake/
                icons/                                               -> @shared
  features/                                                          -> @features
    dashboard/  DashboardScreen/ TodayCard/ PhaseWeightCard/ (goal phase and weight, ADR 0091)
                PhasePickerModal/ PhasePlanSheet/ PhaseGoalSheet/ WeightChart/
                WeightInputModal/ WeightField/ WeightLogScreen/ WeighInRow/ WeighInSheet/ BodyFatCalculator/
                WaterCard/ WaterDrop/ CompactCards/ StressCard/ StressScale/ StressWeekSheet/ CaffeineCard/ CaffeineChart/ CaffeineSheet/ ActivityCard/ ActivitySheet/ StressDots/ TrainingCard/ TrainingToday/ SaunaCard/ SaunaSheet/ StepsCard/ StepsSheet/ SleepCard/ SleepSheet/ Tile/ (what the small tiles are made of) SettingsButton/ SmartTargetNote/ ChameleonLick/ RefeedRow/
    diet/       DietScreen/ WeekNavigator/ DayTabs/ PlanTargetCard/ MicronutrientSheet/ (sugar, fibre, vitamins and minerals, opened from that card) MealSlotSection/
                PlannedMealRow/ DishPickerModal/ CalendarModal/ MonthCalendar/
                PresetMenuModal/ PresetMenuHome/ SavePresetPage/ LoadPresetPage/
                AddSnackSheet/ CreatePresetPage/ PresetDayChips/ DraftSlotSection/ PresetDialogModal/
                EatenCheckbox/ MealPrepNote/
    pantry/     PantryScreen/ (the tab: the ingredients and the button to the shopping list)
    training/   TrainingScreen/ (`useTraining.ts` beside it) TrainingOverview/ TrainingTree/ TrainingCalendar/ WeeklySetsTile/ PopupMenu/ PlanSheet/ (the plan in three tabs) DayChoice/ (a day's key and the choice of its trainings) PlanIntro/ (the introduction over the sheet) PlannedExerciseCard/ ProgressionNote/ ProgressionNotes/ (what is asked about a progression, ADR 0077; `progression.i18n.ts` beside them) ExerciseBrowser/ ExercisePicture/ MuscleThumb/ DragGrip/ HintNote/
                ExercisesScreen/ ExerciseForm/ StretchFields/ SportField/ WeeklySetsScreen/ MuscleSheet/ StatusFill/ StatusLegend/ SetsBar/ FocusPicker/
                EnduranceCard/ EnduranceOverview/ EnduranceFields/ EffortChoice/ BackToBackNote/ (endurance beside the sets, ADR 0073; `useEndurance.ts` beside them)
                WorkoutScreen/ WorkoutProgress/ WorkoutExerciseRow/ WorkoutExerciseCard/ StretchCard/ TimerButton/ HoldTimerSheet/ RestTimer/ WorkoutDone/ ("Done!", mounted in `App.tsx`) ExerciseProgress/ WorkoutLogSheet/ TrainingCalendarScreen/
    cart/       CartScreen/ (the route `Shopping`)
    dishes/     DishesScreen/ AddDishModal/ DishGroupSection/ DishTile/ DishPictureField/ NewPicturesCard/
    ingredients/ IngredientsScreen/ AddIngredientModal/ MicronutrientFieldsCard/ IngredientSectionCard/ IngredientRow/
                StockFilterTiles/ StoreSectionField/ StoreSectionPicker/
    profile/    WelcomeScreen/ ProfileSetupScreen/ TrainingExperienceField/
    tree/       TreeScene/ (one tree at a height; web and native differ, ADR 0078) engine/ (draws it on the web, plain DOM without React; loaded when opened) data/ and pictures/ (generated by `scripts/tree/exportTree.js`) SeedChoice/ TreeScreen/ (the route `Tree`: the seed choice, then the tree; ADR 0080) PointParts/ PointsMonth/ PointsSum/ PointsScreen/ (the route `Points`) PointsPyramid/ (the “?” and its sheet, #623; the geometry in `cone.ts`, its colours in `theme/pyramidColors.ts`) TreeLab/ (`/#tree-lab` and the page at `/#tree-page`, only in the build of `npm run test:web`, see `navigation/treePage.tsx`)
    assistant/  AssistantProvider/ (the one state of bubble and page) AssistantLayer/ AssistantBubble/ SittingChameleon/ ConversationScreen/ (the route `Conversation`, ADR 0095) SpeakingChameleon/ PastTurn/ SaidWords/ ToolLines/ MessageField/
    settings/   SettingsScreen/ SettingsMenu/ AiSettings/ AiModelSheet/ AiSpending/ ProfileHero/ WaterCardSettings/ SaunaCardSettings/ CaffeineCardSettings/ StepsCardSettings/ RefeedSection/
  navigation/  theme/  i18n/
```

Server code (Cloudflare Pages Functions, deployed with the web app) lives outside `src/`:
`functions/` holds only the route files (`functions/api/import-key.ts` is `POST /api/import-key`,
`functions/api/sync.ts` is the sync's `GET`/`POST /api/sync`, `functions/api/mcp/index.ts` is
Claude's MCP endpoint `POST /api/mcp`, whose tools in `server/mcp/` read and write the same sync
records, and `functions/api/tools.ts` offers the same tools to the app's own AI chat behind the Access login; Claude signs in through `server/oauth/` (ADR 0017), whose routes are `functions/api/mcp/*`
and `functions/.well-known/`, a dot folder that `.eslintignore` and `server/tsconfig.json` name
explicitly, since both tools skip dot folders otherwise),
each a one-line hand-off to `server/`, which has the logic, its tests and its own `tsconfig.json`
(Workers types, no DOM, no React Native). That `tsconfig.json` maps `@core/*` too, so server code
may import the app's **pure** modules (`@core/calculations`, `@core/utils/dates`, `@core/utils/mealSlotOrder`, `@core/sync/records`, `@core/dishImage`, `@core/training` without its `*.i18n.ts`)
and work things out exactly as the app does; never a module that reaches React Native, AsyncStorage
or the DOM. `wrangler.toml` binds the D1 database and the Access
settings. A test or helper inside `functions/` would become a route, so none goes there. Server tests that need
the SQL itself to run use `sqliteD1.test-helper.ts`, a real in-memory SQLite (Node's `node:sqlite`)
behind D1's interface; `fakeD1.test-helper.ts` only records the statements. The native backend's tests do the same with
`src/core/storage/native/sqliteExpo.test-helper.ts`, a real in-memory SQLite behind expo-sqlite's methods.

A folder whose name ends in `Screen` is a navigator route; anything else is a component. A
component used by two or more features belongs in `shared/`; one used by a single feature lives
inside it.

**Imports use the aliases, not relative chains.** They are declared in `babel.config.js` and
mirrored in the `moduleNameMapper` block of `package.json` and the `paths` block of
`tsconfig.json`. **Add a new alias to all three**, or Jest, Metro and the type checker will
disagree. Two rules that are easy to break:

- A folder's `index.ts` re-exports with a **relative** path (`export { default } from './Button';`).
  Writing the alias there makes the barrel import itself and the module recurses until the stack
  blows.
- A test imports its own subject relatively (`import Button from './Button';`), everything else by
  alias.

Calendar dates go through `@core/utils/dates` (`toLocalISODate`, `fromLocalISODate`, …), never
`toISOString().slice(0, 10)` or `new Date('YYYY-MM-DD')`: both work in UTC and name the wrong day
near midnight or west of Greenwich.

Confirmation dialogs go through `confirmAlert()` (`@core/utils/confirmAlert`), never `Alert.alert`
with buttons: on web those buttons do nothing. A plain message goes through `messageAlert()` from the
same module, since react-native-web's `Alert.alert` shows nothing at all. Both show in the app's own
`Dialog` through `@shared/AlertHost`, mounted in `App.tsx`, and take an icon (`'check'`, `'trash'`,
`'warning'`, …); a question is about a loss (red) unless it passes `{ danger: false }`
([ADR 0026](docs/adr/0026-questions-and-messages-in-the-apps-own-dialog.md)). Without the host (tests,
native iOS) they fall back to the platform's dialog.

A form of something that exists saves itself through `useAutoSave` and shows an `AutoSaveNote` instead of a save button; only creating has a button
([ADR 0053](docs/adr/0053-forms-save-themselves.md)).

State that must follow a prop (a form refilled when a modal opens) is adjusted while rendering, not
with `setState` in a `useEffect`: the `react-hooks/set-state-in-effect` rule makes the latter a lint
**error**. See `AddIngredientModal.tsx` for the pattern.

### Domain calculations — `src/core/calculations/`

The one place with real domain logic, and fully unit-tested. The chain:

1. `calculateBMR(weight, height, age, gender)` — Harris-Benedict; with a recent body fat
   (`currentBodyFat`, `bodyFat.ts`) `calculateKatchMcArdleBMR` from the fat-free mass instead
   ([ADR 0030](docs/adr/0030-body-fat-with-the-weigh-in-and-targets-from-fat-free-mass.md)).
2. `calculateTDEE(bmr, activities)` — PAL weighting over six activity categories; the hours are the day's own
   (`activityHoursFor`, `activityWeek.ts`: normal, training or rest day) or the week's average
   ([ADR 0038](docs/adr/0038-activity-hours-by-kind-of-day.md)); a training plan in a rhythm
   decides the kind instead of the weekday (`rhythmDays.ts`, [ADR 0060](docs/adr/0060-a-rhythm-decides-training-and-rest-days.md)). **Returns 0
   unless the six hours sum to 24**; that guard is deliberate, not a bug.
3. `calculateTargetCalories(tdee, goal, adjustment, phasePercents)` — called through `phaseTargetCalories` (`ownGoal.ts`), which puts a phase's own goal
   weight or percentage in place of the general one ([ADR 0092](docs/adr/0092-a-phase-can-have-a-goal-of-its-own.md)) — applies the phase
   (bulk / cut / maintenance), then a manual offset plus the smart tracker's change
   (`smartTracker.ts`, [ADR 0032](docs/adr/0032-smart-calorie-target.md)), with a 1200 kcal floor. On a refeed day
   of a cut (`refeed.ts`, [ADR 0046](docs/adr/0046-refeed-days-earned-in-a-cut.md)) `dailyTargets` gives the TDEE instead.
4. `calculateMacros(target, weight, phase, bodyFat, proteinPerKg)` — minimums ([ADR 0029](docs/adr/0029-macro-targets-as-minimums-from-body-weight.md)):
   protein the user's g/kg body weight per phase (settings, default 1.8 / 2.0 / 2.2,
   [ADR 0031](docs/adr/0031-protein-per-kg-as-a-setting.md)), fat 1 g/kg, carbs the recommended 130 g
   or what the calories leave when that is less. With a known body fat, protein per kg of the weight
   the fat-free mass would have at 15 % body fat, and fat 1 g/kg fat-free mass.

A meal ticked off keeps its dish's name and nutrition of that moment (`eatenMeal.ts`, [ADR 0055](docs/adr/0055-eaten-meals-keep-what-they-were.md));
anything that reads eaten meals goes by that record, never by the dish.

The points of a day (`@core/score`, `dayScore()`, [ADR 0082](docs/adr/0082-the-score-shares-out-what-is-not-counted.md)) are worked out from what these
modules give; its weights and limits are in `constants/dayScore.ts`. Nothing calls it yet.

Vitamins and minerals (`micronutrients.ts`, [ADR 0076](docs/adr/0076-vitamins-and-minerals-as-marked-estimates.md)) are values per 100 g of an
ingredient, estimated by Claude over MCP or typed. A missing one is unknown, never 0. The nutrients, their reference amounts and upper
limits, each with its source, are one list in `@core/constants/micronutrients.ts`; no figure goes in that was not read in its source.
Sugar and fibre (`sugarFibre.ts`, [ADR 0079](docs/adr/0079-sugar-has-a-limit-fibre-a-minimum.md)) are known or unknown in the same way, on ingredients
and one-off meals; sums say when a part is missing, and an eaten meal keeps its own.

`normalizeProfileSettings()` is the defensive front door for anything read out of storage — every
screen calls it rather than trusting stored settings, because profiles written by older versions
are missing fields.

### Theme and i18n

`ThemeContext` provides `{ isDarkMode, colors, toggleTheme, setDarkMode, themeMode, setThemeMode, accentHue,
setAccentHue }`: the mode (dark, light or as the device, defaulting to dark) is kept in AsyncStorage on the device;
the accent colour is one hue the user picks, a synced app setting from which `src/theme/accent.ts` derives
`primary` and its kin with WCAG AA contrast ([ADR 0027](docs/adr/0027-accent-colour-from-a-hue.md)). Components take colors from `useTheme()` and build styles inside
the component (`const styles = createStyles(colors)`), because a module-level `StyleSheet.create`
cannot see the theme.
Text and icons drawn on a `primary` fill use `colors.onPrimary`, not a hard-coded `#0F0F0F`; the accent
as text or a line on a card is `colors.primaryText`. Likewise the macros, the warning and the error have a fill
(`colors.protein`, pastel in light mode) and a readable text shade (`colors.proteinText`). Type and shapes of the design refresh live next to
the colours ([ADR 0024](docs/adr/0024-design-tokens-from-the-redesign.md)): `TEXT` styles in
`typography.ts` (Fredoka and Nunito, set by `fontFamily`, never `fontWeight`; a `no-restricted-syntax` lint rule refuses `fontWeight`) and `cardSurface()` in
`surfaces.ts`.

Sounds (`@core/sound`) and haptic ticks only confirm ([ADR 0047](docs/adr/0047-sounds-and-haptics-only-confirm.md)): a sound only when something
is done, poured or saved or the chameleon is touched, its pitch telling the progress; one tick per real tap on a button that changes something;
navigating, opening, typing, deleting, cancelling, errors and the sync stay silent.

Pages are built from the redesign's shared parts, not restyled by hand: `ScreenHeader` (title, buttons
on the right as `IconButton`s), `SectionHeader` (a section's name and its link), `Card` (a section;
`compact` for a list row), `Tag`, `ProgressBar`, `MacroBars`, `SegmentedControl` (`onAccent` on a surface in the accent), `CheckCircle` (the
round tick; without `onToggle` it only shows the state, for a row that takes the tap itself), `Button`
(`compact`, with an `icon`), `SelectableRow` (a list row that opens on a tap and is
chosen on a long press, as the dishes and ingredients), `SearchField`, `InputField`, `Toggle` (an on/off switch that ticks), `BackButton` (the round back arrow before a page's title), `MacroLine` (macros as coloured letters and grams), `FormSection` (a form's group of fields: a small capitalised heading over a card), `SheetHeader` (the
title, a subtitle and round close button of a sheet), `BottomSheet` (a sheet sliding up from the bottom; a swipe down on its grip or header closes it; `isTall` for one with steps of its own, `isFlush` for a picture that reaches the lower edge), `FadeFooter` (the buttons at a sheet's lower edge over a fade), `SheetEntry` (one choice in a sheet that asks what to do: icon on the accent, title, a line), `PageSheet` (a form sliding up over the whole screen, closed the same way), `Dialog` (every small dialog in the middle of the screen),
`SettingHint` (an explanation in the settings, gone when the user switches hints off; results, states and warnings are plain `Text`s), `StudyNote` (what studies say about a setting, off by default; its sources are in `studies.ts`, and only figures read in the source go in),
`ArcGauge` (the calorie arc), `MealArt` (a meal's picture), `DishImage` (a dish's own picture, an SVG Claude drew, ADR 0025), `DishAvatar` (a dish in its round frame: its picture, its meal's drawing or a snack's or supplement's first letter), `FilterChips` (a row of chips filtering a list), `MacroShareBar` (the macros' share of the calories in one bar), `EmptyState` (the chameleon's card on an
empty page), `ChameleonBadge` (the chameleon on its round wash, one of four scenes), `ChameleonAvatar` (the chameleon from the front for a round avatar; the drawing itself is exported data in `@shared/Chameleon`, ADR 0033), `DayChips` (a row of round day chips), `Stepper` (a value between − and + buttons), `BarButton` (a page's main action, wide, right above the bottom bar, the list fading out behind it), and the floating `BottomNav`. A look two screens share becomes a part in `@shared` first.

`src/i18n/i18n.ts` initialises i18next with `en` and `de` synchronously, starting in the device
language; an explicit choice saved in the settings is applied right after, and `App.tsx` waits for
that (`i18nReady`) together with the database.

Texts live **next to the component** ([ADR 0010](docs/adr/0010-translations-next-to-components.md)):

```ts
// BottomNav/BottomNav.i18n.ts — both languages side by side, one i18next namespace per file
export default defineTranslations('BottomNav', {
    en: { home: 'Home' },
    de: { home: 'Start' },   // must have exactly the keys of `en`, or typecheck fails
});

// BottomNav/BottomNav.tsx
const { t } = useTranslations(strings);   // import strings from './BottomNav.i18n'
t('home'); t('common:cancel');            // own keys, plus shared words from common.i18n.ts
```

Shared words (Cancel, Save, nutrients, units) live once in `src/i18n/common.i18n.ts`; code outside
components reaches them as `i18n.t('common:cancel')`. `src/i18n/translations.test.ts` checks every
`*.i18n.ts` for equal keys, non-empty texts and matching `{{placeholders}}`.

Every text lives in a `*.i18n.ts`; the old `locales/<lang>/translation.json` files are gone. In
tests the
`react-i18next` mock returns keys, prefixed with the namespace for component files
(`'BottomNav:home'`, `'common:cancel'`).

## Project conventions

### Human readability is the top priority

- Write for a reader who is not holding the whole codebase in their head. Prefer straightforward
  code over clever one-liners; avoid dense chained transforms where a loop reads better.
- Every non-trivial block gets a plain-language comment explaining *what* and *why*, not *how*.
- Explicit names over abbreviations (`caloriesConsumed`, not `kcalC`).
- No micro-optimisation unless something is measurably slow, and then with a comment saying so.
- When a simpler approach exists, take it even if marginally less efficient.

### Hard rules

- **No source file over 400 lines.** Split into focused modules before growing past it.

  No file breaks it any more (down from 12). A file that outgrows it needs real extraction, not a
  mechanical split. The pattern the cart and the meal planner follow (see `features/cart/` and
  `features/diet/`): pure arithmetic in a React-free module with unit tests (`shoppingList.ts`, now in `@core/calculations` so the MCP server shares it,
  `plannerTotals.ts`), state and storage calls in a hook next to the screen (`useShoppingCart.ts`,
  `useDayPlan.ts`, tested with `renderHook`), each visual part its own component folder with its
  own `<Name>.i18n.ts`, and SVG icons only that feature draws in one `<Feature>Icons.tsx`;
  icons two features draw (tick, plus, cross, bin, back arrow) come from `@shared/icons`, sized
  per call with `size` and `strokeWidth`. Each part takes its own styles
  with it.

- **No hard-coded user-facing strings.** New texts go into the component's `<Name>.i18n.ts`, both
  languages at once (see *Theme and i18n*); Code outside
  React components translates through the i18n instance: `import i18n from '@i18n/i18n'`, then
  `i18n.t('common:cancel')`.
- **TypeScript only.** The migration from JavaScript is finished
  ([ADR 0007](docs/adr/0007-typescript-incremental-migration.md)) and `allowJs` is off: every file
  in `src/` and the entry files are `.ts`/`.tsx`; only the tool config files stay JavaScript. `strict` and `noUncheckedIndexedAccess` are on. No `any` (use
  `unknown` and narrow); no `@ts-ignore` (a `@ts-expect-error` with a reason, if truly needed).
  Types are declared and exported next to the code that owns them (e.g. `GoalPhase` in
  `calculations.ts`, `ThemeColors` in `colors.ts`), not in a central `types/` dump. Use
  `import type` for type-only imports.
- **No magic numbers.** Named constants live in `src/core/constants/`; colors in
  `src/theme/colors.ts`.
- **JSDoc on every exported function**, with described `@param` and `@returns`. Enforced by ESLint.
  In `.ts` files the description only: `@param weight - Body weight in kg`, no `{number}`.
- **Unit tests are required for all calculation and data-transformation functions.**
- **Platform parity.** A storage function is added or changed in three places: the
  `StorageBackend` interface in `types.ts`, `native/`, and `web/`. The type checker enforces the
  match (`database.contract.ts`), but not equal *behaviour*: the web backend has tests
  (`web/webBackend.test.ts`); keep them in step.
- **Naming.** `PascalCase.tsx` for components and screens, `camelCase.ts` for everything else,
  `kebab-case.md` for Markdown. `snake_case` for SQL columns, `camelCase` for the JS objects they
  map to — the database layer does the translation so the rest of the app never sees `snake_case`.

### Mandatory per-change steps

Workflow decided in [ADR 0008](docs/adr/0008-solo-trunk-workflow-with-issues.md); the full
how-to is [`docs/guides/development-workflow.md`](docs/guides/development-workflow.md).

1. **Branch.** Cut `<type>/<issue>-<kebab-name>` from an up-to-date `main` (e.g.
   `feat/12-ios-bundle-id`; types as in Conventional Commits). `main` is protected: there is no
   `dev`, and nothing lands on `main` except through a pull request with a green `ci` check.
2. **Changelog.** Record user-visible changes in `CHANGELOG.md` under `[Unreleased]`
   (Keep a Changelog categories), in the same commit as the change.
3. **Commit.** Every completed change is committed immediately and atomically, using
   [Conventional Commits](https://www.conventionalcommits.org/): `<type>(<scope>): <description>`
   with `feat`, `fix`, `refactor`, `test`, `chore`, `docs` or `perf`.
   **Push the branch after every commit** (`git push -u origin HEAD`): nothing may exist only on
   one machine. The pre-push hook runs lint, type check and tests; if it fails, fix the cause.
   **Never `--no-verify`, never force-push `main`, never edit the ruleset or CI to turn a red
   check green.**
4. **Tests.** Assess whether the change warrants automated tests. Either write them in the same
   step, or explicitly say which coverage is still outstanding.
5. **Docs.** In the same branch: tick a finished milestone in `docs/roadmap.md`, update any
   diagram in `docs/architecture/` the change makes wrong, and write an ADR for a new significant
   decision. Follow-up work you notice becomes a new issue in the right milestone, not a TODO.
6. **Pull request.** `gh pr create` with a Conventional-Commit title (it becomes the squash commit
   on `main`) and `Closes #<issue>` in the body, then `gh pr merge --squash --auto
   --delete-branch`. No approval is needed and none is asked for: pushing, opening the PR and
   enabling auto-merge are pre-authorized. If CI fails, fix it on the same branch.

### Hand the work to an agent

**Before you write code or draw anything, start an agent for it.** The main session plans, talks with the user and
checks the result; it does not do this work itself, so the user can go on talking meanwhile. This holds for every
design draft too, also a quick first one. Only small text edits (docs, this file) stay in the main session.

Every agent runs on Opus 5.6. Set model and effort explicitly when starting it:

| Work | Model | Effort |
|---|---|---|
| Code | Opus 5.6 | medium |
| 2D: design drafts, screens, cards, icons, SVG drawings, dish pictures | Opus 5.6 | high |
| 3D assets | Opus 5.6 | xhigh |

#### Token budget

Agents and the chat share one usage limit that starts afresh every five hours. The percentage is not visible from a
session, so go by the tokens the agents report when they finish, and add them up:

| | Until 2027-01-03 (limit doubled) | From 2027-01-04 |
|---|---|---|
| Budget per five hours | about 5 million | about 2.5 million |
| 1 % | about 50,000 | about 25,000 |
| Pause from (90 %) | 4.5 million | 2.25 million |

- A round of design drafts (high) takes about 250,000 to 480,000 tokens. Watching a pull request's CI (medium) took 75,000.
- Before starting an agent, add its expected tokens to the sum: start it only if it can finish below the pause line.
- Run at most two agents at once, and prefer one good draft over many variants.
- It is an estimate from two readings on a Pro plan (2026-12-28): about 725,000 agent tokens and a quiet chat took 12
  points, rounded down here. A long chat takes its own share, which the agents' numbers leave out. Correct the table when a better reading comes in;
  on another plan the numbers differ.

### Testing layout

Unit and component tests sit **next to the code they cover** as `<Module>.test.ts(x)`. Component and screen folders hold their own test:

```
Button/
  Button.tsx
  Button.test.tsx
  index.ts
```

Jest collects `src/**/*.test.{ts,tsx}` and `server/**/*.test.ts`. A test placed anywhere else silently never runs, so never invent
a new location. Component tests render through `ThemeProvider`, since `useTheme()` throws outside
it. Shared mocks — AsyncStorage, expo-sqlite, react-i18next, react-native-svg, gesture-handler,
navigation, and the storage layer — live in `jest.setup.js`; **if a module path moves, its mock
path in `jest.setup.js` must move with it**, or the mock stops applying and tests start hitting the
real database without failing loudly.

Maestro covers what Jest structurally cannot — real navigation and native rendering. Flows are
`.maestro/*.yaml`; `npm run test:e2e` starts the emulator and installs the app itself.
Playwright does the same for the web app (`e2e-web/*.spec.ts`, `npm run test:web`), and runs in
its own GitHub workflow on every pull request; Jest never collects those files.

## Current phase

Meal planning and meal check-off (M0) are done, and the app reaches the iPhone as the web app on
Cloudflare Pages behind a Cloudflare Access login (M2,
[ADR 0012](docs/adr/0012-web-app-is-the-iphone-path.md)); friends get in by being added to the Access
policy. Next: finishing codebase health (M1) and backup and restore (M3), then every user's data in
the cloud under their login with offline-capable sync (M4), then Claude planning meals over MCP
(M5). A native iOS release (paid developer account, App Store, M6–M7) is deferred.

The full plan is [`docs/roadmap.md`](docs/roadmap.md); the concrete next tasks are the open GitHub
issues of each milestone. A public, listed App Store app with open sign-up and a
watchOS companion are **out of scope**.
