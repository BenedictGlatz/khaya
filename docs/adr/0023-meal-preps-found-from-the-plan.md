# 0023. Meal preps are found in the plan, with a mark for meals cooked fresh

- **Status:** Accepted
- **Date:** 2026-12-18

## Context

The owner cooks dinners for two days at once and wants the cooking day to say how much to cook
(#241). A meal prep could be stated explicitly ("cook on Saturday for Saturday to Monday"), which
needs a new kind of stored item and a way to make it, or found in the plan as it is. The owner
preferred finding it automatically, but pointed out that the same dish on two days may also be
cooked twice. Since ADR 0022 the shopping list buys the planned portions, so how meals are grouped
into cooks changes what to cook when, never what to buy.

## Decision

1. **A meal prep is found in the plan**: the same dish in the same slot on days that follow each
   other is one cook, on the first of those days, covering every planned portion of those meals
   (each with its own tuning). One-off meals are never prepped. A run of one day is no prep. Only a
   recipe of more than one portion is prepped: a muesli or a shake of one portion is made each time,
   however often it is planned, so it gets no note.
2. **A meal can be marked as cooked fresh** (`freshlyCooked` on the planned meal: a field of the web
   entry, synced with it, and a `freshly_cooked` column on native). It is not eaten from the day
   before's prep; a new cook starts there. Clearing the mark puts it back into the prep.
3. **One pure function finds the preps** (`findMealPreps`, `mealPrepRoles` in
   `@core/calculations/mealPrep.ts`), used by the planner and the MCP server. The planner reads two
   weeks either side of the shown day, so a prep cooked before the week or lasting past it is found.
4. **The planner shows it under the meal**: on the cooking day "cook N portions for Sat–Mon", with
   the grams of each ingredient on a tap; on the days after, the day it was cooked and *Prepare fresh*;
   on a meal cooked fresh, a way back to the prep. Claude reads the preps in `get_week_plan`
   (`mealPreps`) and sets the mark with `set_meal_prep`.

## Consequences

- Planning a prep is just planning the dish on following days, in the planner, by preset or through
  Claude; nothing extra to enter.
- Two portions on one day are cooked that day; a dish in a different slot the next day (dinner, then
  lunch) is not taken as a prep. Both can be revisited if the owner plans that way.
- Presets do not keep the mark: a preset laid over a week finds its preps anew.
