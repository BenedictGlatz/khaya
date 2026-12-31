# 0079. Sugar has an upper limit, fibre a minimum, and unknown is never 0

- **Status:** Accepted
- **Date:** 2026-12-31

## Context

The user wants to see sugar and fibre beside the macros (#567), and the score of a day is to count them later (#564). Labels in the EU
state sugar, while fibre is voluntary, so many values will be missing or estimated.

## Decision

- **Known or unknown, as vitamins and minerals are** ([0076](0076-vitamins-and-minerals-as-marked-estimates.md)): grams per 100 g of an
  ingredient, or per portion of a one-off meal, each `typed` or an `estimate`. Whatever Claude sets is an estimate, and it leaves typed
  values alone unless asked. They have a field of their own (`sugarFibre`), as they are no micronutrients and count in g.
- **A dish stores no sums.** They are worked out from its ingredients, so a value added later reaches every plan, and no stored dish had to
  be changed.
- **An eaten meal keeps its own** ([0055](0055-eaten-meals-keep-what-they-were.md)): one portion's grams, whether an estimate is in them, and
  whether a part had no value.
- **Gaps are counted in meals.** One-off meals and eaten ones have no ingredients to count, so the sheet says for how many of the meals
  a value is missing.
- **All sugar, at most 90 g at 2,000 kcal** (Regulation (EU) No 1169/2011, annex XIII), scaled with the day's energy target. The WHO's limit is
  for free sugars, which no label states.
- **Fibre, at least 30 g** (DGE), the same for every adult. EFSA sets no upper limit, so the app names none and only says to raise it slowly.
- **The sugar bar is not to be filled.** The amount is grey, the limit a mark at three quarters of the bar, and only what is above it takes the
  warning colour, with a line that names the grams and nothing else.

## Consequences

- Meals ticked off before this have no sugar and fibre in their record and stay unknown, until they are unticked and ticked again. The same
  holds for a meal ticked off before its ingredients got their values.
- Sugar from fruit and from sweets counts the same.
- As with vitamins, minors see amounts without a comparison.

## Alternatives considered

- **Two more micronutrients:** no new field, but an eaten meal would not keep them, and a one-off meal could not have them.
- **Free sugars:** the stricter limit, but estimated for every single ingredient.
- **Ingredients without carbs as 0 g sugar:** fewer gaps, but the app would claim a value nobody entered.
