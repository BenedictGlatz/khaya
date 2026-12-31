# 0076. Vitamins and minerals: estimated by Claude or typed, unknown is never 0

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

Whoever chooses a supplement wants to know what their food lacks (#528). Packages rarely list vitamins and minerals, so most values
have to be estimated. The app itself does not call the Claude API ([0002](0002-claude-through-subscription-via-mcp.md)).

## Decision

- **Values belong to the ingredient,** per 100 g, each with its origin: `estimate` or `typed`. Claude sets estimates over MCP
  (`set_ingredient_micronutrients`), the user types in the ingredient's form. Claude does not replace a typed value unless asked to.
- **A missing value is unknown, never 0.** The planner's sheet says for each nutrient how many ingredients have none, shows no bar when
  nothing is known, and names meals without a recipe, which cannot be counted.
- **Twelve nutrients to start with,** those people commonly lack or supplement, in one list (`@core/constants/micronutrients.ts`).
- **Reference amounts and upper limits are EFSA's,** each with its source beside it. For adults only: a minor sees amounts without a
  comparison. Iron uses EFSA's "safe level of intake", as there is no upper limit. For magnesium and folate the limit counts only added
  amounts, so it is held against the supplements slot alone.
- **The week's average comes first,** over the days with meals. An empty day is one not planned yet and would make everything look low.
- **The words stay neutral:** "could be low according to your entries", no diagnosis and no advice to buy anything.

## Consequences

- Eaten meals keep their name, calories and macros ([0055](0055-eaten-meals-keep-what-they-were.md)), but no vitamins and minerals. Those
  follow the dish and the ingredients as they are now, so a value added later also fills in past weeks.
- Three assumptions are ours and marked in the code: an amount counts as low below 75 % of the reference; zinc uses EFSA's values at
  600 mg phytate a day; and women count as past menopause from 51, the age D-A-CH used for iron, since EFSA names none.
- Food that was fortified counts as food, as the app cannot tell it apart, so a limit for added amounts can be passed unnoticed.
- The native app stores the values too, but only the web app syncs, so Claude's estimates reach the web app alone.

## Alternatives considered

- **A food database:** better figures, but matching the user's ingredients to its entries is work for them, and it needs a network
  service or a large file in the app.
- **0 for a missing value:** simpler sums, but every gap in the data would look like a gap in the diet.
