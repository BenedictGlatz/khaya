# Roadmap

Where Khaya is going, in order. Each milestone has a goal and a "done when" so it is clear when
to move on. The concrete next tasks are GitHub issues in the milestone of the same name; the reasons behind the
big choices live in [adr/](adr/).

**Status legend:** ✅ done · 🔄 in progress · ⏳ planned · ⏸ deferred

## M0 — Track what was eaten ✅

Meal check-off (`consumed_at`), portions per entry (`servings_eaten`), and the Dashboard **Today**
card showing consumed vs target. Merged in `de6a204`.

## M1 — Codebase health 🔄

Goal: a clean base before the app grows a backend.

- ~~Lint at zero warnings.~~ Done in #18; `npm run lint` now fails on any warning.
- ~~The files over 400 lines split into hooks and sub-components.~~ Done; the meal planner last, in #16.
- ~~`confirmAlert` strings moved into i18n.~~ Done in #7.
- ~~TypeScript migration ([ADR 0007](adr/0007-typescript-incremental-migration.md)).~~ Done in
  #17: no JavaScript left outside the tool config files, `allowJs` off.

Done when: `npm run lint` shows 0 problems (genuine ones fixed, false positives suppressed with a
reason), no source file is over 400 lines, no `.js` file is left in `src/` (`allowJs` off), and
`npm run typecheck` and all tests pass.

## M2 — Khaya on the iPhone, free ✅

Goal: the app runs on the owner's iPhone without a Mac and without paying.

- ~~`app.json`: iOS bundle identifier, follow the system light/dark setting, real icon and splash.~~
  Done; the real icon in #85.
- ~~A cloud build that produces an unsigned `.ipa`.~~ Done (`ios-unsigned.yml`), unused for now.
- ~~SideStore on the iPhone.~~ Dropped: blocked since Apple removed LocalDevVPN (#23), and no longer
  needed.
- ~~The web build on Cloudflare Pages after every merge, behind Cloudflare Access with GitHub
  login~~ ([ADR 0011](adr/0011-web-app-on-cloudflare-pages-behind-access.md), #67, #68; how-to
  [guides/web-hosting.md](guides/web-hosting.md)). This became the way onto the iPhone, for the owner
  and invited friends: [ADR 0012](adr/0012-web-app-is-the-iphone-path.md).

Done: the web app runs from the iPhone home screen behind the login, with its own icon.

## M3 — Backup and restore ⏳

Goal: the database can leave the device safely. M4 changes the schema, so this comes first.

- Export to a file via the share sheet; import from a file. ✅ Export (#57): one JSON file
  (`src/core/backup/`) with every user-data table's rows (native) or every data entry (web), read
  through SQLite, so the WAL needs no checkpoint. ✅ Restore (#58): replaces all data in one
  transaction, ids kept; a backup restores on the kind of platform (native or web) that made it.
  Still to do: try it once on a device (export, *Clear All Data*, restore).
- ~~Same on web.~~ Done: the browser downloads the file and restores it from a file dialog. The
  "done when" below is tested on every pull request for the web app
  (`e2e-web/backup.spec.ts`: a backup from one browser restores everything in a fresh one).

Done when: a backup made on one install restores completely on a fresh install.

## M4 — Your data in the cloud, per person ⏳

Goal: everything a person enters is kept in a cloud database under their login, and every device
they sign in on shows it, also after working offline. See
[ADR 0013](adr/0013-every-users-data-in-the-cloud-local-first.md).

- ~~The web app starts offline: a service worker keeps the app on the device.~~ Done in #95
  (`public/sw.js`).
- ~~Schema migration on both backends~~ Replaced by
  [ADR 0016](adr/0016-sync-records-of-the-web-storage.md): the sync splits the web app's stored
  entries into records (`src/core/sync/records.ts`) and finds changes by comparing with the last
  synced state; ids and stored formats stay. Done in #96.
- Server: Pages Functions (`functions/api/`) with a D1 database; every call checks the Cloudflare
  Access token and is scoped to that user's e-mail. ~~Owner: create the D1 database and bindings.~~
  Done in #97: D1 `fit-fuel` (EU), bound as `DB` in `wrangler.toml` with the Access AUD tag.
  ~~`/api/sync`~~ Done in #98 (`server/sync.ts`): pull since a cursor, push with newer-wins per
  record, tombstones; tested against real SQLite (`node:sqlite`).
- The weight from Apple Health through an iOS Shortcut (#112,
  [ADR 0014](adr/0014-weight-from-apple-health-through-a-shortcut.md)): built, including the Access
  token check in `server/accessAuth.ts` the sync server reuses. Works once the database is there.
- ~~`src/core/sync/` in the app: pull, then push, on open, when the network returns and after edits;
  a note while changes are not saved yet.~~ Done in #99: Settings → Cloud sync shows the state and
  the changes not saved yet.
- ~~First sign-in on a device: an empty account takes the device's data; otherwise the account's data
  replaces the device's, after offering an export.~~ Done in #100 (`FirstSyncPrompt`).
- Owner: check on the iPhone and the PC that an edit on one shows on the other (the "done when"
  below).

Done when: an edit on the phone appears on the PC after signing in, also after a period offline;
removing and re-adding the home-screen app brings all data back; a friend signed in with another
address sees none of it.

## M5 — Claude plans meals ⏳

Goal: the owner talks to Claude in the Claude app and the meal plan changes. See
[ADR 0002](adr/0002-claude-through-subscription-via-mcp.md).

- ✅ `/api/mcp` route with the first tool set (`get_week_plan`, `list_dishes`, `list_ingredients`,
  `get_targets`, `set_meal`, `clear_meal`, `add_dish`) over the sync records; behind the Access
  login until the OAuth sign-in exists.
- ✅ OAuth for the connector (code): logging in through GitHub, mapped to the same e-mail key as the
  app's data, allowed when that account has synced data (ADR 0017).
- ✅ OAuth for the connector (owner, #139): GitHub OAuth app, its id and secret as Pages secrets, an
  Access bypass for `/api/mcp` and `/.well-known` (`docs/guides/web-hosting.md`, section 7).
- ✅ Connector added in the Claude app; a week of dinners planned through it.
- ✅ More tools (#163): `add_ingredient`, `get_planner_weeks` (weeks from the shopping day),
  `list_presets`, `save_preset`, `apply_preset`.
- ✅ Corrections (#168): `update_ingredient` (the dishes' totals follow), `update_dish`, `delete_preset`.
- ✅ Store sections (#207): `list_store_sections`, `set_ingredient_sections`, `update_store_sections`.
- ✅ Deleting ingredients (#217): `delete_ingredients`, refused while a dish uses one.
- ✅ Planning habits (#234): `list_dishes` tells in which meals each dish is usually planned, and when last.
- ✅ Planning notes (#233): Settings → Claude, handed to Claude with the instructions; `get_planning_notes`, `update_planning_notes`.
- ✅ Refeed days in a cut (#446): `set_refeed_days`, and `get_targets` with what is saved.
- ✅ Goal phase (#223): `set_phase`, with the daily kcal before and after.
- ✅ Weight history (#222): `get_weight_history`, with the trend in kg per week.
- ✅ Check-off (#221): `check_meal`, one meal or a whole slot.
- ✅ Shopping list (#220): `get_shopping_list`, with the cart's own arithmetic (moved to `@core/calculations`).
- ✅ Deleting dishes (#219): `delete_dishes`, refused while planned or in a preset unless told to take those meals out.
- ✅ Single meals (#182): `tune_meal` (ingredient amounts of one planned meal, also to fit a preset
  to the target), `add_one_off_meal` (from a photo or a description), `make_dish_from_one_off`.
- ✅ Voice tested (#25): voice mode in the Claude app works with the connector.
- ✅ Meal prep (#241): the same dish in the same slot on following days is cooked once, on the first day; the planner and Claude say how many portions and grams to cook, a meal can be marked as cooked fresh, and the shopping list buys the planned portions (ADR 0022, ADR 0023).
- ✅ Hitting the targets (#242): the rule (protein at least the target, kcal within ±50) in the instructions, `check_plan_targets`, and a `targetCheck` in `get_week_plan` and every meal-changing tool's answer.
- ✅ Day and week check-off (#245): tick a whole day or week in the planner (and through `check_meal`), eaten meals take from the stock (ADR 0021), and Start can count the plan as eaten.

Done when: "plan next week's dinners from my dishes, around 700 kcal each" in the Claude app results
in a correct plan in Khaya after a refresh.

## M8 — Design refresh ⏳

Comes before the paused M6 and M7, though numbered after them.

Goal: a fresher, friendlier look, inspired by modern nutrition trackers such as Yazio, but Fit
Fuel's own: no copied layouts, icons, colours or brand elements.

- ⏳ Design refresh (#243): mock-ups of Start and the planner first, then a design ADR (colours,
  radii, spacing, type), then screen by screen, with a chameleon as the app's mascot.
- ✅ Choose the accent colour, and the chameleon follows (#256).
- ✅ Choose which cards Start shows, with an optional water card (#257).
- ✅ An optional caffeine card that suggests a bedtime (#332,
  [ADR 0035](adr/0035-caffeine-from-half-life-and-threshold.md)).
- ✅ Training and rest days with hours and calories of their own (#401,
  [ADR 0038](adr/0038-activity-hours-by-kind-of-day.md)).
- ✅ A weight page to see, correct and delete the exact weigh-ins, opened from the trend on Start (#259,
  [ADR 0028](adr/0028-weigh-ins-keep-their-source-and-deletions.md)).
- ✅ A running workout as a list in any order, with a large rest timer, that ends by itself with "Done!" (#532,
  [ADR 0069](adr/0069-a-running-workout-is-a-list-in-any-order.md)).
- ✅ The training plan in three tabs, one of which says how well it covers each muscle and suggests what is missing (#534,
  [ADR 0070](adr/0070-plan-sheet-has-tabs-and-says-what-is-missing.md)).
- ✅ The plan's days as keys, a rhythm that starts on a date, muscle colours at the exercises and an introduction to the first plan (#543,
  [ADR 0071](adr/0071-a-day-is-a-key-and-a-rhythm-starts-on-a-date.md)).
- ✅ Steps on Start, with easy cycling as the other way to the goal (#542,
  [ADR 0072](adr/0072-steps-with-cycling-in-their-place.md)). Taking them from Apple Health followed (#546,
  [ADR 0074](adr/0074-steps-from-apple-health-the-higher-number-counts.md)).
- Sleep on Start, typed or from Apple Health, is there ([ADR 0075](adr/0075-sleep-typed-nights-before-apple-health.md)); the
  calculation of the longevity score uses it, but is not connected yet (#564,
  [ADR 0082](adr/0082-the-score-shares-out-what-is-not-counted.md)).

Done when: the owner is happy with the new look on the iPhone web app and Android, in light and
dark mode.

## M6 — Signed builds, $99/year ⏸

Deferred by [ADR 0012](adr/0012-web-app-is-the-iphone-path.md): the web app covers the iPhone.
Reopen if something only a native app can do is wanted (widgets, a watch app, reminders).

Goal: prove the signed release pipeline. Stage 2 in ADR 0004.

- Apple Developer Program membership; EAS Build with managed credentials; TestFlight internal
  testing.

Done when: a TestFlight build installs on the iPhone and replaces the sideloaded copy.

## M7 — Unlisted App Store release ⏸

Deferred with M6 ([ADR 0012](adr/0012-web-app-is-the-iphone-path.md)).

Goal: a permanent install. Stage 3 in ADR 0004; access rules in ADR 0005.

- Sign in with Apple in the app and as the connector's OAuth login; cloud section hidden until an
  allowed user signs in.
- In-app account deletion (removes the user's rows from D1).
- Privacy policy page, App Store privacy labels, demo reviewer account on the allowlist.
- EAS Submit, App Review, unlisted distribution.

Done when: the app is installed from the App Store link and sync and Claude still work.

## M9 — Training ✅

Goal: plan and log workouts next to the meals (#447,
[ADR 0049](adr/0049-training-plans-and-sets-per-muscle.md)).

- ✅ The Training tab: exercises, plans with their days, weekly sets per muscle (#457).
- ✅ The best range of weekly sets by training experience, weak and strong points (#461,
  [ADR 0050](adr/0050-best-weekly-sets-by-experience-and-focus.md)).
- ✅ The minimum that keeps a muscle, and each leg muscle on its own (#463,
  [ADR 0051](adr/0051-a-minimum-of-weekly-sets-and-legs-by-muscle.md)); forearms, adductors and calves are optional
  (#465, [ADR 0052](adr/0052-optional-muscles-have-no-limits.md)).
- ✅ Logging in the gym: weights, reps and rests, and each exercise's progress as a graph (#468,
  [ADR 0054](adr/0054-workouts-are-logged-on-their-own.md)).
- ✅ Weekdays for the training days, and a card on Start that opens today's (#481,
  [ADR 0057](adr/0057-weekdays-belong-to-the-training-plan.md)). Calories and water follow the activity days of the
  profile (#401), not the plan.
- ✅ The list of past workouts, each exercise's best set, and a body map of the weekly sets (#486).
- ✅ Claude's tools for plans and the log (#485).
- ✅ A plan as a rhythm of trainings and rest days instead of weekdays (#489,
  [ADR 0059](adr/0059-a-training-plan-can-be-a-rhythm.md)); it also decides the training and rest days of calories and
  water (#493, [ADR 0060](adr/0060-a-rhythm-decides-training-and-rest-days.md)), and goes by the calendar (#496,
  [ADR 0061](adr/0061-a-rhythm-goes-by-the-calendar.md)).
- ✅ The training card on Start says whether today is done, left out or trained (#500,
  [ADR 0062](adr/0062-the-training-card-says-what-today-is.md)).
- ✅ The training pages in a design of their own, with several trainings a day, stretching, a calendar and a timer: the data
  behind it (#508, [ADR 0064](adr/0064-up-to-four-trainings-a-day.md), [ADR 0065](adr/0065-stretching-and-sets-by-time.md),
  [ADR 0066](adr/0066-the-calendar-goes-by-the-plan-of-that-day.md)), the page with the tree (#509), the calendar (#510), the plan's sheet (#511),
  the exercises, stretching and its timer (#512, [ADR 0067](adr/0067-the-timer-goes-by-the-clock.md)) and the weekly sets (#513).
- ✅ The shopping list as a page of its own behind a button in the pantry (#514,
  [ADR 0068](adr/0068-the-shopping-list-is-a-page-of-its-own.md)).
- ✅ Cardio in minutes, boxing in rounds and sports of one's own (#501, [ADR 0063](adr/0063-sports-and-exercises-by-time.md)).
- ✅ Endurance beside the sets: its minutes against the WHO's recommendation, what it demands of each muscle, and what studies say
  about both (#540, [ADR 0073](adr/0073-endurance-stands-beside-the-sets.md)).

Done when: a week is planned and logged in the app, without the spreadsheet.

## Out of scope

- A public, listed App Store app with open sign-up (the backend stays invite-only).
- A watchOS companion.
- Calling the Claude API from the app (token billing; see ADR 0002).
