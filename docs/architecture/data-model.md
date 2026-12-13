# Data model

The native SQLite schema (`src/core/storage/native/connection.js`). The web side stores the same
data as key-value blobs. Only key columns are shown; nutrition and price columns are left out.

```mermaid
erDiagram
    user_profile ||--o{ user_activities : "has"
    dishes ||--o{ dish_ingredients : "made of"
    ingredients ||--o{ dish_ingredients : "used in"
    dishes ||--o{ meal_plans : "planned as"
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
    }
    dishes {
        int id PK
        text name
        int servings
        real total_calories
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
        int dish_id FK
        real servings_eaten
        text consumed_at "null until checked off"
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
        int dish_id "no FK constraint"
    }
```

Tables with no relations: `weight_history`, `daily_data`, `dynamic_slots` (keyed by date) and
`app_settings` (key-value).

**Note for the cloud sync:** the tables use auto-increment integer ids (the web backend uses the save time). Two copies of the
database (phone and cloud) would hand out the same id for different rows. Before sync is built,
synced rows need ids that are unique everywhere. See
[ADR 0013](../adr/0013-every-users-data-in-the-cloud-local-first.md).
