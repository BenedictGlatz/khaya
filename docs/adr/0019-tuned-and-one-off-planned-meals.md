# 0019. A planned meal may tune its dish's amounts per portion, or be a one-off without a dish

- **Status:** Accepted
- **Date:** 2026-12-15

## Context

A planned meal today is a dish and a number of portions. Two things people want do not fit that
(issue #181):

- **Tuning:** today's Bolognese with 80 g pasta instead of 125 g, without creating a second dish.
- **One-off meals:** a lunch at a restaurant, estimated from a photo, that has no recipe and is not
  worth saving as a dish, but must count towards the day. It may become a dish later.

The meal plan is stored in three shapes: one AsyncStorage entry on the web (date → slot → entries),
the `meal_plans` table on native, and one sync record per day in D1, which the MCP server reads and
writes (ADR 0016). Its format is a contract between the app, older cached copies of the web app and
the server. Dishes are recipes: their ingredient lines hold grams for the whole recipe, which yields
`servings` portions.

## Decision

1. **A tuned meal stores only what differs, per portion.** A planned dish may carry `tuning`:
   ingredient id → grams in **one portion**. A listed ingredient of the dish takes that amount; `0`
   leaves it out; an ingredient the dish does not have is added. Every other line is the dish's own,
   divided by its portions. The meal's portions (`servingsEaten`) multiply the result, so the
   portion slider keeps working on a tuned meal.
2. **Untouched lines follow the dish, tuned lines keep their grams.** When the dish is edited later,
   its planned meals change with it, except for the amounts the user set by hand. Per portion, so
   that a change of the dish's portion count does not change a tuned amount.
3. **A one-off meal has no dish:** `oneOff: { name, calories, protein, carbs, fat }` for one
   portion, and no `dishId`. It counts towards the day and the week like any meal, adds nothing to
   the shopping list and is marked as one-off in the planner. Making a dish of it later replaces
   `oneOff` with the new dish's id.
4. **Additive fields, old entries unchanged.** On the web and in sync records, `tuning` and `oneOff`
   are new optional fields of a stored entry; an entry without them means what it meant before.
   Native gets the same through `ensureMealPlanSchema`: a `meal_plan_tuning` table (meal plan id,
   ingredient id, grams per portion), the one-off columns on `meal_plans`, and `dish_id` made
   nullable by rebuilding that table once.
5. **One function works out a planned meal's nutrition** from the entry, its dish and the
   ingredients, in `@core/calculations`, used by both backends and the MCP server alike, and one
   works out a planned meal's ingredient lines for the shopping list.
6. **Week presets keep tuning and one-offs.** A preset's slot may hold, beside plain dish ids, entry
   objects with `dishId`, `servingsEaten`, `tuning` or `oneOff`; saving a week copies them, applying
   a preset copies them back.

## Consequences

- A tuned meal's nutrition needs the ingredient list, not only the dish's totals: reading a day
  loads both, which costs nothing on the web (both are already in memory) and one more query on
  native.
- An older cached copy of the web app shows a tuned meal untuned and leaves out a one-off meal until
  it updates; it keeps the fields when it writes the day back, since it edits entries in place.
  Nothing is lost.
- The shopping list keeps counting the whole recipe per planned dish, now with the tuned amounts
  scaled to the recipe's portions; one-off meals are not in it.
- The MCP server has to understand both fields to report correct day totals (issue #182 adds tools
  to set them).

## Alternatives considered

- **Copy the whole recipe into the planned meal when it is tuned.** Simpler to read, but later fixes
  to the dish (a corrected ingredient, a renamed dish) would never reach it.
- **Store tuned amounts for the whole recipe, like dish lines.** Changing the dish's portion count
  would silently change what the tuned meal contains.
- **A one-off meal as a hidden dish.** It would need hiding from the dish list, the picker, Claude's
  list and the backup, and cleaning up when the meal is removed.
