# 0007. Move to TypeScript, one slice at a time

- **Status:** Accepted
- **Date:** 2026-12-13

## Context

The app is about 14,000 lines of JavaScript. Types lived only in JSDoc comments, which nothing
checked: a renamed field or a `null` from the database surfaces at runtime, on the phone. The
roadmap adds a sync layer and an MCP server (M4, M5) that pass the same data shapes across three
places (app, Worker, Claude), which is exactly where unchecked shapes break.

TypeScript is the default for new Expo and React Native projects, and Expo supports it without
extra build steps: Metro and Babel strip the types; `tsc` only checks.

## Decision

- TypeScript with `strict: true` plus `noUncheckedIndexedAccess`, configured in `tsconfig.json`
  (extends `expo/tsconfig.base`).
- **Incremental:** `allowJs` is on, so `.js` and `.ts` files coexist and import each other. Files
  move over in slices, bottom-up: `core` first (it defines the domain shapes everything else
  uses), then `shared`, then one feature at a time. The order is queued in
  [next-steps.md](../next-steps.md).
- **New files are always `.ts` / `.tsx`.** A file is converted with `git mv` so its history
  follows it.
- `npm run typecheck` (`tsc --noEmit`) is a required check, next to lint and tests.
- JSDoc stays required on exports, but carries only descriptions: types belong in the signature.
  ESLint enforces this with `plugin:jsdoc/recommended-typescript` on `.ts` files.
- Once no `.js` file is left in `src/`, `allowJs` is switched off.

## Consequences

- Wrong shapes, missing fields and unhandled `null`s fail at `npm run typecheck`, before the app
  runs. Editor autocomplete and rename work across the codebase.
- The storage layer's types (M1/M2 slices) become the contract the sync layer and the MCP server
  will share later.
- Cost: every converted file needs real types, not `any`. During the migration two kinds of file
  live side by side, and JS files are not type-checked (`checkJs` is off).

## Alternatives considered

- **Big-bang conversion of all files at once.** One unreviewable diff and a long period where
  nothing else can merge.
- **`checkJs` with JSDoc types, no `.ts` files.** Gets some checking, but the JSDoc type syntax is
  clumsy for the generic, union and mapped types the data layer needs.
- **Stay on JavaScript.** Free today, but every later milestone adds more untyped boundaries.
