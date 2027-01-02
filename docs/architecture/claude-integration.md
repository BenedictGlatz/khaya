# Claude integration — target

How Claude changes meal plans without the app ever calling the Claude API. Decisions:
[ADR 0002](../adr/0002-claude-through-subscription-via-mcp.md) (why MCP and the subscription) and
[ADR 0013](../adr/0013-every-users-data-in-the-cloud-local-first.md) (every user's data in D1,
synced with each device).

## A voice request, end to end

```mermaid
sequenceDiagram
    actor You
    participant CA as Claude iOS app
    participant C as Claude (Anthropic)
    participant M as Pages Function /api/mcp
    participant D as D1 database
    participant S as Pages Function /api/sync
    participant A as Khaya app

    You->>CA: "Plan pasta for Tuesday dinner"
    CA->>C: message
    C->>M: list_dishes()
    M->>D: SELECT the user's dish records
    D-->>M: records
    M-->>C: [{id, name, perServing}, ...]
    C->>M: set_meal(date, slot: "dinner", dishes: [{dishId}])
    M->>D: UPSERT the day's meal-plan record, new seq, updated_at = now
    M-->>C: ok
    C-->>CA: "Done — Tuesday dinner is pasta (640 kcal)"
    Note over A: later: app opens, or the network returns
    A->>S: pull changes since last sync
    S->>D: records with seq > cursor
    S-->>A: changed records
    A->>A: write into the local copy, re-render
```

## The MCP tools

Kept small on purpose: every tool is one clear action with a strict input schema, so Claude cannot
produce a half-broken plan. They live in `server/mcp/` (one module per group, registered in `tools.ts`) and read and write the same records the
devices sync ([ADR 0016](../adr/0016-sync-records-of-the-web-storage.md)), in the web backend's
formats, so a change by Claude reaches every device like an edit on another device.

| Tool | Does |
|---|---|
| `get_planner_weeks(today?)` | The weekday the user's weeks start on (their shopping day) and the days of this and next week; the start day also comes with the instructions at `initialize`, so Claude never takes "this week" as Monday to Sunday by default |
| `get_targets()` | Daily calorie and macro targets in the goal phase, worked out on the server from the synced profile, latest weigh-in and a recent body fat (`bodyFat`, from the fat-free mass then) with the app's own `@core/calculations`; `calorieTolerance` is the plan rule's ±50 kcal (`PLAN_CALORIE_TOLERANCE`), `plannerCalorieTolerance` the app's colouring |
| `check_plan_targets(start, days?)` | The plan rule (#242): every planned day has at least the protein target and kcal within ±50 of the target (`checkDayAgainstTargets`); lists each day's gap, the failing and the empty days. `get_week_plan` and every meal-changing tool (`set_meal`, `clear_meal`, `tune_meal`, `add_one_off_meal`, `make_dish_from_one_off`, `apply_preset`) answer with a `targetCheck` of the days they show or changed (`withTargetChecks` in `targetTools.ts`) |
| `list_dishes()` | Dishes Claude may plan, with per-serving macros and their ingredients, whether they have a picture (`hasImage`), and how the user plans each: `usualSlots` (how often in breakfast, lunch, dinner, snack over the last 8 weeks and next 2) and `lastPlanned` |
| `list_ingredients(includeMicronutrients?)` | Ingredients with what 100 g hold, sugar and fibre with their origin, on request with their vitamins and minerals, for `add_dish` (and to check before `add_ingredient`) |
| `get_week_plan(start, days?)` | Meals of 1–31 days (default 7) by slot, with entry ids, dish names, tuned amounts, one-off meals, nutrition, whether eaten, and day totals; plus `mealPreps`, the meal preps covering those days with the cooking day, the days, the portions and the grams to cook (#241, ADR 0023) |
| `set_meal(date, slot, dishes[])` | A slot holds exactly these dishes afterwards; a dish already there stays checked off; empty clears |
| `clear_meal(date, slot?)` | Empty a slot, or the whole day |
| `tune_meal(date, entryId, ingredients[]?, reset?, servings?)` | Change grams per portion of some ingredients in one planned meal (0 leaves one out, a new one is added); the dish stays as it is ([ADR 0019](../adr/0019-tuned-and-one-off-planned-meals.md)) |
| `add_one_off_meal(date, slot, name, calories, protein, carbs, fat, servings?, replace?)` | Plan a meal that is no dish, with its values per portion (from a photo or a description); `replace` empties the slot first |
| `make_dish_from_one_off(date, entryId, ingredients[], name?, servings?)` | Save a planned one-off meal as a dish of stored ingredients and plan the dish in its place |
| `add_dish(name, servings?, ingredients[])` | Create a dish from existing ingredients; totals computed as the app does |
| `add_ingredient(name, calories, protein, carbs, fat, sugar?, fibre?, gramsPerPackage?, pricePerPackage?)` | Create an ingredient from values per 100 g (a label photo, or looked up); refuses a name that exists |
| `update_ingredient(id, …?)` | Correct any of an ingredient's name, values, package size and price; every dish using it gets its totals worked out again |
| `set_ingredient_micronutrients(ingredients[], replaceTyped?)` | Store estimates of sugar, fibre, vitamins and minerals for up to 50 ingredients; values the user typed stay unless `replaceTyped` ([ADR 0076](../adr/0076-vitamins-and-minerals-as-marked-estimates.md), [ADR 0079](../adr/0079-sugar-has-a-limit-fibre-a-minimum.md)) |
| `update_dish(id, name?, servings?, ingredients[]?)` | Change a dish; a given ingredient list replaces the old one; totals worked out again |
| `list_presets()` | Saved week presets: dishes per day and slot, kcal per day and the average, to pick the closest |
| `save_preset(name, start)` | Save the meals of the week from `start` as a preset, as the app's "save this week" does, with portions, tuned amounts and one-off meals |
| `apply_preset(presetId, start)` | Lay a preset over the week from `start`: each preset day replaces that day, the others stay |
| `delete_dishes(ids, removeFromPlans?, today?)` | Delete dishes on every device; none at all while one is planned from today on or in a preset (named in the answer), unless `removeFromPlans` takes those meals out too; past days stay |
| `delete_ingredients(ids)` | Delete ingredients on every device; none at all while a dish still uses one, and the answer names those dishes |
| `delete_preset(presetId)` | Delete a preset on every device; weeks it was applied to keep their meals |
| `list_store_sections()` | The store sections in the shopping list's order, each with its ingredients, and the ingredients in none |
| `set_ingredient_sections(assignments)` | File ingredients under sections (`section: 0` for none) |
| `update_store_sections(sections)` | The whole list of sections in the store's order: rename, add, reorder, remove; ingredients follow their section's new number, those of a removed one end up in none |
| `get_shopping_list(from?, days?, today?)` | What to buy for the planned meals of some days (default: the 7 from today, as the cart), worked out with the cart's own arithmetic: packages, price, by store section; and what the stock covers |
| `set_meal_prep(date, entryId, freshlyCooked?)` | Mark a planned meal as cooked fresh on its own day, so it is not eaten from the day before's meal prep and starts a new cook (or, with `false`, take it from the prep again) (#241, ADR 0023) |
| `check_meal(date, entryId \| slot, days?, eaten?)` | Check planned meals off as eaten (or not eaten again): one by its entryId, every meal of a slot, or (neither) whole days, with `days` a week at once; the ingredients' stock follows as in the app (ADR 0021), and an eaten meal keeps its nutrition when its dish changes (ADR 0055) |
| `get_weight_history(from?, to?, today?)` | The weigh-ins of a range (default the last 90 days), with Apple Health ones the app has not taken in yet (not on a day the user deleted); the latest, monthly averages and the trend in kg per week over the last 4 weeks; `bodyFatPercent` on days the body fat was measured |
| `set_phase(phase, start?, end?, goalWeight?, goalPercent?, resetGoal?)` | Switch between bulk, cut and maintenance and set the phase's dates (left out: they stay). A phase planned in the app starts by itself on its day (ADR 0098); give a cut or bulk a goal of its own, a weight by its end or its calories in % of the TDEE ([ADR 0092](../adr/0092-a-phase-can-have-a-goal-of-its-own.md)); returns the daily kcal before and after, and whether the pace is gentle, good or too fast |
| `set_refeed_days(date, wholeWeek?, taken?, today?)` | Make a day of the cut a refeed day, seven from it a refeed week, or take one back (#446, ADR 0046), by the app's own rule; `get_targets` says how many are saved and planned |
| `get_training_plans()`, `list_exercises()` | The training plans with weekdays, exercises and the week's sets per body part beside minimum and best range at the user's level (ADR 0049 to 0052); every exercise with its muscle shares, and those by minutes or rounds with their effort and the muscles they demand. A plan with endurance also says its minutes, what is missing for the WHO's recommendation and how much it demands each part ([ADR 0073](../adr/0073-endurance-stands-beside-the-sets.md)). An exercise's `progression` comes with the week its percent cycle is in, and can be set with the plan ([ADR 0077](../adr/0077-progression-per-exercise.md)). Worked out with `@core/training` (#485) |
| `save_training_plan(name, days[], planId?, schedule?, activate?)`, `delete_training_plan(planId)` | Create a plan or replace one's name and days (days given with their `dayId` keep weekdays and rests that are left out); delete one, the log stays |
| `get_workouts(from?, to?, exerciseId?, today?)` | The logged workouts with the sets done, the last 28 days by default; read-only |
| `get_day(date)` | A day at a glance in one call (#560): targets, eaten, planned with its distance to the target, meals, trainings and whether they are done, and the cards the user keeps on Start with their goals |
| `get_day_log(from?, to?, cards?, today?)` | What was logged on up to 31 days (default the last 7): water, caffeine, sauna, stress, steps with cycling, activity, sleep, contacts, sunscreen, alcohol, smoking and the heart, with Apple Health's values the app has not taken in yet |
| `get_tree(from?, to?, today?)` | The tree's height, stage and waiting points, and for up to 31 days (default the last 7) the points with where they came from. Read only: the app works the points out and the user waters (ADR 0080) |
| `log_water(date, add \| total)`, `log_caffeine(at, drink?, mg?)`, `log_sauna(date, minutes?, temperature?)`, `log_stress(date, level)`, `log_steps(date, steps?, cyclingMinutes?)`, `log_activity(date, kind?, hours?)`, `log_sleep(date, asleep, awake)` | Log on one card, stored as the app stores it. Steps and nights are refused where Apple Health measured them. The day is changed as it is at that moment, so nothing a device pushed meanwhile is lost ([ADR 0081](../adr/0081-a-day-changed-on-two-sides-is-merged.md)) |
| `log_habit(date, habit, done)`, `log_smoking(date, smoked)`, `log_alcohol(date, drink, count? \| none)` | Note contacts, sunscreen, smoking and alcohol. The heart's values are measured and only read |
| `delete_day_entry(date, entry, id?)` | Take one entry back: a caffeine intake or a drink by its id, or the day's sauna, stress, typed night, changed activity, or answer on contacts, sunscreen or smoking; never a whole day |
| `get_planning_notes()`, `update_planning_notes(notes)` | The user's planning notes from Settings → Claude (app setting `claude_notes`); they also come with the instructions at `initialize`, like an extra system prompt |
| `get_dish_image_style()`, `set_dish_image(dishId, svg)`, `clear_dish_image(dishId)` | Dish pictures (#288, [ADR 0025](../adr/0025-dish-pictures-are-svg-drawn-by-claude.md)): the style rules, palette and reference SVGs; a picture is checked by the shared `validateDishImage` and stored rewritten in the dish's `pendingImage`, or refused with every problem named. The app shows it at the top of Dishes beside the old picture, and only the user's yes there moves it to `image` (#290); `list_dishes` says `hasImage` and `newImageWaiting` |

## Sync between app and cloud

```mermaid
flowchart LR
    subgraph device["Phone or PC (web app)"]
        ui["Screens"] --> storage["@core/storage"]
        storage --> local[("Local copy<br/>works offline")]
        storage -- "marks row dirty" --> queue["sync module<br/>(new, core/sync)"]
    end
    queue -- "push dirty rows" --> sync["Pages Function /api/sync<br/>behind Cloudflare Access"]
    sync -- "pull rows changed<br/>since cursor" --> queue
    queue --> local
    sync <--> d1[("D1<br/>every row has its user")]
    mcp["/api/mcp<br/>own OAuth, Access bypass"] <--> d1
```

Rules (details in ADR 0013):

- Every device works offline; sync runs on app open, when the network returns and shortly after a
  local edit. While changes are only on the device, the app says so.
- Every synced row carries a globally unique id and `updated_at`. On conflict, the newer
  `updated_at` wins. Only a day's tracking data (water, caffeine, sauna, …) is merged field by field
  when both sides changed it ([ADR 0081](../adr/0081-a-day-changed-on-two-sides-is-merged.md)).
- Deletions are soft (`deleted_at`) so they sync like any other change.
- All user data syncs: profile, weight and daily data included.

## Who gets in

The web app sits behind Cloudflare Access: only people on the Access policy can open it, and every
call to `/api/sync` carries Access's signed token with their verified e-mail address. That address
is the user; every query is scoped to it. Claude's `/api/mcp` cannot pass Access, so it keeps its own
OAuth sign-in through GitHub ([ADR 0017](../adr/0017-claude-signs-in-through-github-oauth.md),
`server/oauth/`), maps to the same address, and lets it in only when that account has synced data,
so the Access policy stays the only list.

```mermaid
flowchart TB
    req["Call to /api/sync"] --> access{"Cloudflare Access:<br/>on the policy?"}
    access -- no --> login["Login page,<br/>never reaches the function"]
    access -- yes --> auth{"Function checks the<br/>Access token<br/>(signature, audience, expiry)"}
    auth -- no --> r401["401 — rejected"]
    auth -- yes --> scope["Run the request,<br/>every query scoped<br/>to that e-mail"]

    mcpreq["Call to /api/mcp<br/>(from Claude)"] --> oauth{"Valid OAuth<br/>access token?"}
    oauth -- no --> r401b["401, pointing to<br/>the sign-in"]
    oauth -- yes --> scope
    r401b -.-> gh["Sign-in through GitHub:<br/>a verified e-mail<br/>with synced data?"]
    gh -- no --> r403["403 page"]
    gh -- yes --> token["Code, then<br/>access + refresh token"]
    token -.-> mcpreq
```

## The AI chat in the app

The chat of #559 uses the same tools with an AI provider of the user's choice ([ADR 0087](../adr/0087-the-ai-key-stays-on-the-device.md)). The engine is in `src/core/ai/` (`conversation.ts` runs a turn); the chameleon on the bottom bar and its bubble are in `src/features/assistant/` ([ADR 0088](../adr/0088-the-chameleon-is-the-ai.md)).

```mermaid
sequenceDiagram
    participant U as User
    participant A as App (core/ai)
    participant P as AI provider
    participant T as /api/tools, behind the login
    U->>A: says something
    loop until the AI answers, 16 requests at most
        A->>P: conversation and tools, with the user's own key
        P-->>A: a tool call, or the answer
        opt the tool deletes or overwrites
            A->>U: asks first
        end
        A->>T: tool call
        T-->>A: its answer
    end
    A-->>U: the answer and what was changed
```
