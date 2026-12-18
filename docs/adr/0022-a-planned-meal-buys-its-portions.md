# 0022. A planned meal buys its portions, not its whole recipe

- **Status:** Accepted
- **Date:** 2026-12-18

## Context

Since meals got a portion count, the shopping list still counted every planned dish as cooking its
**whole recipe** (`plannedMealShoppingLines`), whatever portions the meal stood for. ADR 0021 made
ticking a meal off take the same amounts from the stock.

The owner plans dinners for two from recipes that yield two portions, one portion on each of two
days: cooked once, eaten twice (meal prep, #241). The list bought the recipe twice, and ticking both
days took it from the stock twice. Asked how much a meal prep should cook and buy, the owner chose
"exactly the planned portions", not whole recipes rounded up.

## Decision

1. **A planned dish buys the ingredients of the portions it stands for**: one portion's lines
   (tuned amounts where the meal is tuned, ADR 0019) times its `servingsEaten`. Two portions of a
   recipe for four buy half the recipe; a recipe for two planned on two days with one portion each
   buys the recipe once.
2. **The stock follows the same amounts** (ADR 0021 stands: a tick takes what the list buys for that
   meal, which is now its portions).
3. The backends and the MCP server hand the shopping list each planned dish with its portions
   (`PlannedDishUse.servingsEaten`, left out when it is one), built by one helper,
   `toPlannedDishPortions`, so web, native and server read the same.

## Consequences

- Whether a dish was prepped on one day or cooked fresh each day no longer changes what is bought:
  the list depends only on the planned portions. Telling cooking days apart (#241) is a matter of
  what to cook when, not what to buy.
- A meal planned with one portion of a recipe for four buys a quarter of the recipe. Who cooks the
  whole pot plans its portions (or the other days) accordingly.
- Meals ticked off before this change took the whole recipe from the stock; unticking them now puts
  back only their portions. A one-time difference, corrected by setting the stock once.
