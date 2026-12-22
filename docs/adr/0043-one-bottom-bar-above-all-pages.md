# 0043. One bottom bar above all pages

- **Status:** Accepted; replaces point 3 of [ADR 0015](0015-tab-screens-in-a-pager.md)
- **Date:** 2026-12-22

## Context

The tabs, the settings and the profile each drew a bottom bar. Since pages slide in, the settings'
bar slid over the one of the tabs, and the two sat at different heights (#423, #429).

## Decision

`AppNavigator` draws one bar, `BottomBar`, above the root stack. Pages slide under it. The pager
(`PagerTabBar`) hands it the tab on display and its position through `pagerBar.ts`, since the bar lies
outside the pager's tree. Every page leaves room with `BottomBarSpace`, which also draws the fade.

The bar shows as soon as there are tabs (`barPlace.ts`): not on the welcome screen or in the first
profile setup. Over a page opened from a tab, that tab stays highlighted, and pressing a tab goes back
to the tabs underneath. The weight log, which had no bar, has it too.

## Consequences

- The bar cannot differ between pages, and stands still while they move.
- A new page over the tabs needs `TAB_SCREEN_EDGES` and `BottomBarSpace`, or its end lies under the bar.
- Pages name every safe-area edge: on the web the library pads the ones left out (#424).

## Alternatives considered

- **Moving each page's bar against the slide:** looks alike, but only on the web, and two bars with
  different highlights would still cross.
- **The settings as pages inside the pager's tree:** a swipe between tabs would reach them.
