# 0006. Source is grouped by feature, tests sit next to their module

- **Status:** Accepted (records the restructure already merged in `8c4af5f`)
- **Date:** 2026-12-13

## Context

The app originally had `src/components/`, `src/screens/` and a separate `src/__tests__/` tree.
Finding the tests for a module meant searching a parallel folder, and a flat `components/` folder
grows into a junk drawer where nobody can tell which feature owns what.

The question came up: is a single `components/` folder (screens being components too) with
colocated tests the better practice?

## Decision

Keep the current layout:

- `src/features/<area>/` per app area (dashboard, diet, dishes, ingredients, cart, profile,
  settings). Screens and components of that area live there.
- `src/shared/` for UI used by two or more features; `src/core/` for non-UI logic.
- **Every component or screen is a folder** with its module, its `<Name>.test.js` and an
  `index.js` barrel. The test always sits right next to the code it covers.
- A folder ending in `Screen` is a navigator route; everything else is a component. They are both
  components technically, but a route has different responsibilities (navigation params, data
  loading), so the name makes the role visible.

## Consequences

- Colocated tests: what the "one components folder" idea aims for is already in place.
- Grouping by feature rather than by kind matches what most React and React Native style guides
  recommend once an app has more than a handful of screens. Deleting or changing a feature touches
  one folder.
- Cost: deciding whether something is feature-local or shared; the rule is "used by two or more
  features → `shared/`".

## Alternatives considered

- **One flat `components/` folder with screens inside.** Fine for very small apps; at about 20
  components it stops telling you which part of the app a file belongs to.
- **Separate `screens/` and `components/` folders (the old layout).** Splits a single feature
  across two trees.
- **Expo Router (`app/` folder as routes).** File-based routing is a different navigation model;
  switching would be a migration of its own with no current benefit.
