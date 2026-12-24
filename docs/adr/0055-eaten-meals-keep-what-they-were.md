# 0055. An eaten meal keeps what it was

- **Status:** Accepted
- **Date:** 2026-12-24

## Context

A planned meal refers to its dish, so its name and nutrition follow the recipe. That is right for a plan and wrong for
the past: changing a dish changed the calories of every day it was ever eaten, and deleting it removed the meal. The
user collects this data to analyse it later.

## Decision

- **Ticking a meal off records its dish as it is then** (`EatenMeal` in `@core/calculations`): the name and the calories,
  macros and price of **one portion**, with the meal's tuning worked in. An eaten meal is shown and counted by that
  record; its portions can still be changed. One-off meals have their own values and need none.
- **Unticking drops the record**, so the meal follows its dish again. If the dish is gone, the record stays and the meal
  with it. Changing an eaten meal's amounts records it afresh.
- **Stored with the meal:** `eaten` in the web's entry and the sync record, the `eaten_json` column on native. The app
  and Claude's `check_meal`, `tune_meal` and `make_dish_from_one_off` use the same functions.
- **Meals eaten before this get their record once** (`keepEatenMeals`), with what their dish is worth today. On the web
  this runs only after a sync: a device that was away would otherwise write to days that changed elsewhere meanwhile.

## Consequences

- Past days no longer change. A corrected mistake in a recipe does not reach them either, until the meal is unticked and
  ticked again.
- What a recipe change did to earlier days before this cannot be undone.
- A day's targets are still worked out from today's settings; keeping them is a task of its own (#473).

## Alternatives considered

- **Versions of dishes:** every reader would have to find the right one, and each edit would add a whole dish.
- **Recording at midnight:** nothing runs in the web app when it is closed.
