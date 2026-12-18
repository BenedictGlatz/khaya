# 0021. Ticking a meal off takes from the stock what the shopping list buys for it

- **Status:** Accepted
- **Date:** 2026-12-18

## Context

Each ingredient has a stock (`gramsInStock`). Until now it only went up: marking a shopping list
item as bought adds its packages. Eating never took anything out, so the stock grew with every
purchase and the shopping list underestimated what to buy (issue #245).

The owner plans once and sticks to the plan, then ticks the meals off, often a whole week at once,
and wants the stock to follow. The shopping list counts every planned dish as cooking its **whole
recipe**: the dish's ingredient lines, a tuned meal's amounts per portion scaled up to the recipe's
portions (`plannedMealShoppingLines`, ADR 0019). One-off meals buy nothing.

## Decision

1. **A tick takes exactly what the shopping list buys for that meal.** Ticking a planned dish off
   lowers each ingredient's stock by `plannedMealShoppingLines` of that meal; unticking puts the
   same amounts back. Buying and eating balance out, and the two never disagree about a meal's
   amounts. One-off meals take nothing.
2. **Only a changed tick moves the stock.** Ticking an eaten meal again, or unticking one that is
   not ticked, changes nothing, so the stock is never taken twice. The backends report which
   entries changed (`setMealsConsumedInDB`), and the app and the MCP server share the arithmetic
   (`stockAfterMeals` in `@core/calculations`).
3. **The stock never goes below 0, and unticking does not remember a clamp.** If there was less in
   stock than a meal took, unticking adds the meal's full amounts back. Remembering what each tick
   really took would need a new stored field on every planned meal for a rare case.

## Consequences

- The cart's shopping list now accounts for what was already eaten.
- The amounts follow the meal as it is when the tick changes: changing the portions or tuning of a
  meal that is already ticked does not touch the stock until it is unticked and ticked again.
- How meal prep (one cook, several days of a dish, #241) is counted is decided there; it builds on
  this arithmetic.
