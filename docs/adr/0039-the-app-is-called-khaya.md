# 0039. The app is called Khaya

- **Status:** Accepted
- **Date:** 2026-12-22

## Context

"Fit Fuel" is a common name and speaks of food only, while the app also covers weight, water, sleep
and stress, with training to come. The repository is public now, so the name is seen by others (#410).

## Decision

The app and the repository are called **Khaya**. *Ikhaya* is Zulu for home, and Khaya is a genus of
trees, the African mahoganies: the app is the chameleon's home.

Every name a person sees changes: the app's title and icon label, its texts, the MCP server's name,
the sign-in page and the backup's file name.

Names that data or logins hang on keep "fit fuel":

- the storage keys `@fit_fuel_…` and `@fitfuel_…`, which are also the keys of the synced records
- the SQLite file `fitfuel.db` and the D1 database `fit-fuel`
- the mark `fit-fuel-mobile` inside a backup file
- the bundle ids `com.fitfuel.mobile` and Expo's slug
- the Cloudflare Pages project with its address `fit-fuel-mobile.pages.dev`, the Access applications
  and the GitHub OAuth app
- the service worker's cache

## Consequences

- No data moves, older backups still restore, and nobody has to sign in or connect Claude again.
- An app already on a home screen keeps its old label until it is added again, and a connector in
  Claude keeps the name the user gave it.
- Two names live in the code. This record and a note in `CLAUDE.md` say which is which.

## Alternatives considered

- **Renaming everything:** a migration of every stored and synced key, a new address and new logins,
  for names nobody sees.
