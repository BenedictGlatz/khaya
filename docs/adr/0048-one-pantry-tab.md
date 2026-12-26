# 0048. The ingredients and the shopping list share one Pantry tab

- **Status:** Accepted; changes the five screens of [ADR 0015](0015-tab-screens-in-a-pager.md). Its two views and their switch are superseded by [0068](0068-the-shopping-list-is-a-page-of-its-own.md)
- **Date:** 2026-12-23

## Context

The bottom bar was full with five tabs, and the workout planner (#447) needs one. The ingredients and the
shopping list belong together: what is missing goes on the list, what is bought goes into the stock.

## Decision

- **One tab, *Pantry*,** with two views, *Ingredients* and *Shopping*. The bar is Planner · Start · Dishes ·
  Pantry, and Training will be put first.
- **The switch is tapped and stands in for the title,** in the same place on both views. A sideways swipe
  still changes the tab.
- **It opens on the view chosen last,** kept on the device, not synced: the phone in the shop and the laptop
  may show different ones. On the shopping day it opens on the list, until another view is chosen that day.
- **Both views stay mounted,** the other one hidden, so switching shows no empty page. They keep their
  folders, `IngredientsScreen` and `CartScreen`, and load again when they come on display.
- **In a sorted bar the pantry takes the ingredients' place,** and the shopping list's is dropped.

## Consequences

- The shopping list is two taps away when the ingredients were shown last, except on the shopping day.
- Nothing in the app linked to either screen, so no link had to change.

## Alternatives considered

- **Six tabs:** too narrow on a phone.
- **Switching the views with a swipe:** it would fight the pager's.
- **A title above the switch:** it says nothing the switch does not, and costs a row.
