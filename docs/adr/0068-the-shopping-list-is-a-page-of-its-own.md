# 0068. The shopping list is a page of its own

- **Status:** Accepted; replaces the two views of [ADR 0048](0048-one-pantry-tab.md), whose one tab stays
- **Date:** 2026-12-26

## Context

The pantry tab held the ingredients and the shopping list behind a switch where every other tab has its title. Which of the
two it opened on depended on the weekday and on the last choice, so nobody could know before the tap (#514).

## Decision

- **The Pantry tab is the ingredients,** with a title like every other tab.
- **A button right above the bottom bar opens the shopping list,** the route `Shopping`, and says how many items are to buy.
- **The list has a back arrow.** Its *Confirm purchase* stands where the button was, from the first tick on.
- **Both use one part,** `BarButton` in `@shared`, which brings the fade the list above it runs out in.
- **The tab no longer opens on the list on the shopping day.**

## Consequences

- The list is always two taps away, on every day the same.
- The status bar takes the list's accent as that of a page over the tabs; it no longer blends in with a swipe.
- The view chosen last (`@app_pantry_view`) is no longer read.

## Alternatives considered

- **Keeping the switch:** one page fewer, but it takes the title's place and hides which view comes up.
- **Opening the page by itself on the shopping day:** a page that slides in unasked, over a tab one just tapped.
