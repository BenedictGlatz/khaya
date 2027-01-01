# Data model

The same data lives in three shapes, one per place it is kept:

| Where | Shape | Defined in |
|---|---|---|
| iOS and Android (on the device) | The relational SQLite tables below | `src/core/storage/native/connection.ts` |
| Web app (in the browser) | One IndexedDB entry per kind of data (`@fit_fuel_dishes`, `@fit_fuel_meal_plans`, …), each a JSON list or map | `src/core/storage/web/`, [ADR 0056](../adr/0056-web-data-in-indexeddb.md) |
| Cloud (D1, per user) | The web entries cut into records: one row per ingredient, dish, day of the plan, … | `server/schema.ts`, [ADR 0016](../adr/0016-sync-records-of-the-web-storage.md) |

The diagram below is the **native** schema, the one modelled relationally. Only key columns are
shown; nutrition and price columns are left out. The web and cloud shapes hold the same entities and
fields (in `camelCase`), as described in *In the browser and in the cloud* below.

```mermaid
erDiagram
    user_profile ||--o{ user_activities : "has"
    dishes ||--o{ dish_ingredients : "made of"
    ingredients ||--o{ dish_ingredients : "used in"
    dishes |o--o{ meal_plans : "planned as"
    meal_plans ||--o{ meal_plan_tuning : "tuned by"
    ingredients ||--o{ meal_plan_tuning : "tuned in"
    week_presets ||--o{ week_preset_days : "contains"
    dishes ||--o{ week_preset_days : "planned as"

    user_profile {
        int id PK
        text name
        text settings_json "normalised by normalizeProfileSettings()"
    }
    user_activities {
        int id PK
        int user_id FK
        real sleep "six categories, must sum to 24 h"
    }
    ingredients {
        int id PK
        text name
        real grams_per_package
        real grams_in_stock
        text store_section
        text micronutrients_json "vitamins and minerals per 100 g, ADR 0076"
        text sugar_fibre_json "sugar and fibre per 100 g, ADR 0079"
    }
    dishes {
        int id PK
        text name
        int servings
        real total_calories
        text image "SVG drawn by Claude, ADR 0025"
    }
    dish_ingredients {
        int id PK
        int dish_id FK
        int ingredient_id FK
        real grams
    }
    meal_plans {
        int id PK
        text date
        text meal_slot
        int dish_id FK "null for a one-off meal"
        real servings_eaten
        text consumed_at "null until checked off"
        text one_off_name "one_off_* : a meal without a dish"
        real one_off_calories "per portion, like protein, carbs, fat"
        text eaten_json "name and nutrition when it was ticked off"
    }
    meal_plan_tuning {
        int meal_plan_id PK
        int ingredient_id PK
        real grams "per portion; 0 leaves it out"
    }
    week_presets {
        text id PK
        text name
    }
    week_preset_days {
        int id PK
        text preset_id FK
        int day_index
        text meal_slot
        int dish_id "no FK constraint; null for a one-off meal"
        text meal_json "portions, tuning or one-off values, if any"
    }
```

A planned meal is a dish and its portions, a dish with some amounts of its own (`meal_plan_tuning`:
less pasta in today's Bolognese), or a one-off meal with no dish, only a name and nutrition
([ADR 0019](../adr/0019-tuned-and-one-off-planned-meals.md)). Untuned lines follow later changes to
the dish until the meal is ticked off: then the dish's name and one portion's nutrition are kept with
it (`eaten_json`, `eaten` on the web, [ADR 0055](../adr/0055-eaten-meals-keep-what-they-were.md)). On the web and in the cloud the same is an entry's optional `tuning` (ingredient id →
grams per portion) and `oneOff` (`{ name, calories, protein, carbs, fat }`, no `dishId`). A week
preset keeps its meals the same way: a bare dish id for one plain portion, otherwise an object with
`dishId`, `servingsEaten`, `tuning` or `oneOff`.

An ingredient's `micronutrients_json` (`micronutrients` on the web and in the cloud) holds an `amount` per 100 g and its `origin`,
`estimate` or `typed`, for each nutrient of `@core/constants/micronutrients` that is known. One that is missing is unknown, never 0
([ADR 0076](../adr/0076-vitamins-and-minerals-as-marked-estimates.md)). An update that leaves the field out keeps what is stored.
`sugar_fibre_json` (`sugarFibre`) holds sugar and fibre in g in the same way. A one-off meal has them for one portion (`oneOff.sugarFibre`, natively
`one_off_sugar_fibre_json`), and an eaten meal's record as a sum that also says whether an estimate is in it and whether a part had no value
([ADR 0079](../adr/0079-sugar-has-a-limit-fibre-a-minimum.md)). A dish stores none: they are worked out from its ingredients.

Tables with no relations: `weight_history` (with each weigh-in's `source`, typed in or Apple
Health, and the day's body fat with where it came from, `body_fat` and `body_fat_source`,
[ADR 0030](../adr/0030-body-fat-with-the-weigh-in-and-targets-from-fat-free-mass.md)), `weight_deletions` (the days whose weigh-in was deleted, so the Apple Health import does
not bring it back, [ADR 0028](../adr/0028-weigh-ins-keep-their-source-and-deletions.md)), `daily_data` (a day's water glasses,
stress level and caffeine, `waterGlasses`, `stressLevel` and `caffeineIntakes`, among its tracking data,
the steps and the cycling beside them, `steps` and `cyclingMinutes`, [ADR 0072](../adr/0072-steps-with-cycling-in-their-place.md),
and Apple Health's highest total taken over, `healthSteps`, [ADR 0074](../adr/0074-steps-from-apple-health-the-higher-number-counts.md),
the night the user woke up from that day, as typed and as Apple Health has it, `sleep` and `healthSleep`, [ADR 0075](../adr/0075-sleep-typed-nights-before-apple-health.md),
the pulse asleep and the cardio fitness from Apple Health and the resting pulse counted by hand, `healthPulse`, `healthCardio` and `restingPulse`, [ADR 0084](../adr/0084-the-pulse-asleep-from-hourly-averages.md),
the sauna, `saunaDay` and `saunaSession`, [ADR 0044](../adr/0044-sauna-as-its-own-card.md),
and what the user changed about its activity, `dayType` and `activityHours`, [ADR 0042](../adr/0042-todays-activity-and-the-water-goal.md)),
`day_targets` (the targets each day had, [ADR 0058](../adr/0058-a-day-keeps-its-targets.md)),
`training_splits` and `exercises` (a JSON text by id, ADR 0049; one by minutes or rounds also says what it trains, how strenuous it is and which muscles it demands, [ADR 0073](../adr/0073-endurance-stands-beside-the-sets.md); a planned exercise may have a `progression`, which reads as off when it is missing or unknown, [ADR 0077](../adr/0077-progression-per-exercise.md)), `workouts` (the same, each a copy of its day, [ADR 0054](../adr/0054-workouts-are-logged-on-their-own.md); with the `reason` of a proposed weight), `tree_plantings`, `tree_waterings` and `tree_points` (the tree: a seed by the device that planted, points poured by day and device, points earned by day; the tree is their sum, [ADR 0080](../adr/0080-the-tree-is-the-sum-of-its-waterings.md)), `dynamic_slots` (keyed by date) and `app_settings` (key-value).

## In the browser and in the cloud

The web app keeps each kind of data as one JSON entry, and the cloud stores that data as records in
a single table, so it looks nothing like the tables above when opened in the D1 console:

```mermaid
erDiagram
    sync_records {
        text user PK "the Access login (email)"
        text data_key PK "the web entry, e.g. @fit_fuel_dishes"
        text part PK "the item: a dish or ingredient id, a date, or empty for a whole entry"
        text value "the item as JSON; NULL once deleted (a tombstone)"
        int updated_at "when it changed; the newer change wins"
        int seq "per-user change counter the devices pull from"
    }
```

A row's `value` is one domain object as the app uses it: a dish with its ingredient lines and
totals, one day of the meal plan with its slots, the profile. The relations of the diagram above
are ids inside that JSON (a planned meal's `dishId`, a dish line's `ingredientId`).

Why not the relational tables in the cloud too: the sync then needs to know nothing about the
domain. A new field or a new kind of data syncs without a migration on the server, and the web
backend, the sync and the MCP tools all read the same shape. The cost is that a question across
items ("every dish with Skyr") loads and filters JSON instead of running one SQL join; at one
person's data that is a few hundred rows. [ADR 0016](../adr/0016-sync-records-of-the-web-storage.md)
has the full reasoning, and the alternatives it rejected.

Ids: the native tables count ids up from 1, while the web backend and the cloud use the save time
in milliseconds, so two devices never hand out the same id. The native app does not sync
([ADR 0013](../adr/0013-every-users-data-in-the-cloud-local-first.md)).
