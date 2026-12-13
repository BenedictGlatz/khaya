# Roadmap

Where Fit Fuel is going, in order. Each milestone has a goal and a "done when" so it is clear when
to move on. The concrete next tasks are GitHub issues in the milestone of the same name; the reasons behind the
big choices live in [adr/](adr/).

**Status legend:** ✅ done · 🔄 in progress · ⏳ planned

## M0 — Track what was eaten ✅

Meal check-off (`consumed_at`), portions per entry (`servings_eaten`), and the Dashboard **Today**
card showing consumed vs target. Merged in `de6a204`.

## M1 — Codebase health 🔄

Goal: a clean base before the app grows a backend.

- ~~Lint at zero warnings.~~ Done in #18; `npm run lint` now fails on any warning.
- ~~The files over 400 lines split into hooks and sub-components.~~ Done; the meal planner last, in #16.
- ~~`confirmAlert` strings moved into i18n.~~ Done in #7.
- ~~TypeScript migration ([ADR 0007](adr/0007-typescript-incremental-migration.md)).~~ Done in
  #17: no JavaScript left outside the tool config files, `allowJs` off.

Done when: `npm run lint` shows 0 problems (genuine ones fixed, false positives suppressed with a
reason), no source file is over 400 lines, no `.js` file is left in `src/` (`allowJs` off), and
`npm run typecheck` and all tests pass.

## M2 — Fit Fuel on the iPhone, free ⏳

Goal: the app runs on the owner's iPhone without a Mac and without paying. Stage 1 in
[ADR 0004](adr/0004-ios-distribution-free-first.md).

- `app.json`: iOS bundle identifier, follow the system light/dark setting, real icon and splash.
- A cloud build (EAS Build, or GitHub Actions on a macOS runner) that produces an unsigned `.ipa`.
- SideStore set up on the iPhone; the app installed and auto-refreshing. **Blocked** since
  2026-12-10: Apple removed LocalDevVPN, which SideStore needs (#23).
- Meanwhile ([ADR 0011](adr/0011-web-app-on-cloudflare-pages-behind-access.md)): the web build on
  Cloudflare Pages after every merge, behind Cloudflare Access with GitHub login (#67, owner setup
  #68, how-to [guides/web-hosting.md](guides/web-hosting.md)).

Done when: the app has run on the iPhone for 14 days, surviving two 7-day refreshes. Interim goal:
the web app opens on the iPhone behind the login.

## M3 — Backup and restore ⏳

Goal: the database can leave the device safely. M4 changes the schema, so this comes first.

- Export to a file via the share sheet; import from a file. ✅ Export (#57): one JSON file
  (`src/core/backup/`) with every user-data table's rows (native) or every data entry (web), read
  through SQLite, so the WAL needs no checkpoint. ✅ Restore (#58): replaces all data in one
  transaction, ids kept; a backup restores on the kind of platform (native or web) that made it.
  Still to do: try it once on a device (export, *Clear All Data*, restore).
- Same on web.

Done when: a backup made on one install restores completely on a fresh install.

## M4 — Cloud sync foundation ⏳

Goal: the planning data has a cloud copy that the app keeps in sync. See
[ADR 0003](adr/0003-cloud-sync-on-cloudflare.md) and
[architecture/claude-integration.md](architecture/claude-integration.md).

- Schema migration: UUIDs, `updated_at`, `deleted_at` on the synced tables.
- `server/` package: Cloudflare Worker + D1, `/sync` route, personal sync token,
  `ALLOWED_USERS` check, every query scoped by `user_id` ([ADR 0005](adr/0005-cloud-access-owner-only.md)).
- `src/core/sync/` in the app: pull, then push, on open, refresh and after edits. Off by default;
  switched on in Settings.

Done when: an edit on the phone shows up in D1 and an edit in D1 shows up on the phone, including
after a period offline.

## M5 — Claude plans meals ⏳

Goal: the owner talks to Claude in the Claude app and the meal plan changes. See
[ADR 0002](adr/0002-claude-through-subscription-via-mcp.md).

- `/mcp` route with the first tool set (`get_week_plan`, `list_dishes`, `get_targets`, `set_meal`,
  `clear_meal`, `add_dish`).
- OAuth for the connector, logging in through GitHub, allowlisted.
- Connector added in the Claude app; voice tested.

Done when: "plan next week's dinners from my dishes, around 700 kcal each" in the Claude app results
in a correct plan in Fit Fuel after a refresh.

## M6 — Signed builds, $99/year ⏳

Goal: prove the signed release pipeline. Stage 2 in ADR 0004.

- Apple Developer Program membership; EAS Build with managed credentials; TestFlight internal
  testing.

Done when: a TestFlight build installs on the iPhone and replaces the sideloaded copy.

## M7 — Unlisted App Store release ⏳

Goal: a permanent install. Stage 3 in ADR 0004; access rules in ADR 0005.

- Sign in with Apple in the app and as the connector's OAuth login; cloud section hidden until an
  allowed user signs in.
- In-app account deletion (removes the user's rows from D1).
- Privacy policy page, App Store privacy labels, demo reviewer account on the allowlist.
- EAS Submit, App Review, unlisted distribution.

Done when: the app is installed from the App Store link and sync and Claude still work.

## Out of scope

- A public, listed App Store app with open sign-up (the backend stays invite-only).
- A watchOS companion.
- Calling the Claude API from the app (token billing; see ADR 0002).
