# 0015. The five bottom-bar screens live side by side in a pager

- **Status:** Accepted; the shopping list and the ingredients share one tab since [ADR 0048](0048-one-pantry-tab.md);
  the bar is now drawn above all pages, see [ADR 0043](0043-one-bottom-bar-above-all-pages.md)
- **Date:** 2026-12-14

## Context

Every screen was its own route in one stack, and each drew the bottom bar itself. A sideways swipe
(#104) was recognised by a gesture handler on each screen and then jumped to the neighbour without
any movement. The owner wants the swipe to feel like turning a page, as in Instagram: the screen
follows the finger, and halfway through half of each screen is visible.

That needs the neighbouring screen to exist while the finger moves, which separate stack routes
cannot give: the neighbour is not mounted until it is navigated to.

## Decision

1. The five bottom-bar screens (Planner, Cart, Home, Dishes, Ingredients) move into one nested
   navigator, `Tabs`, built with `@react-navigation/material-top-tabs` (`react-native-tab-view`):
   a pager, `react-native-pager-view` on iOS and Android, a pan responder on the web.
2. The pager's pages follow the bar's saved order, including a rearranged one; the ends do not wrap
   around. The neighbours of the shown page are rendered ahead, so they are there mid-swipe.
3. The bar is drawn once, below the pager, as its tab bar (`PagerTabBar` wrapping `BottomNav`). It
   highlights the page that fills most of the screen, so the highlight moves as soon as a swipe
   passes halfway, and a short indicator line slides with the finger. Pressing a tab jumps without
   sliding through the pages in between.
4. Welcome, profile setup and settings stay routes of the root stack.

## Consequences

- Swiping looks and feels like a pager; the custom swipe gesture and its tuning constants are gone.
- Up to three tab screens are mounted at once, each loading its data on mount; `useFocusEffect`
  still reloads a screen when its page is shown.
- Navigating into a tab from a stack screen names the navigator: `navigate('Tabs', { screen: 'Cart' })`.
- One more native module (`react-native-pager-view`); an Android or iOS build is needed to pick it up.
- A horizontal drag inside a screen (for example on a slider) competes with the pager on the web.

## Alternatives considered

- **Animate the old swipe gesture over a snapshot of the next screen.** The neighbour still would not
  exist; faking it means rendering screens twice.
- **`react-native-pager-view` directly.** No web support, and the navigation state, focus events and
  typed routes would have to be rebuilt by hand.
