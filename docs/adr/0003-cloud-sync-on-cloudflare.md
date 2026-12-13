# 0003. Planning data syncs to Cloudflare Workers + D1

- **Status:** Superseded by [0013](0013-every-users-data-in-the-cloud-local-first.md)
- **Date:** 2026-12-13

## Context

ADR 0002 needs the planning data where Claude's MCP calls can reach it. Until now Fit Fuel had no
backend and no network calls, which is the reason it is simple and works offline. The owner wants
this to cost nothing.

## Decision

1. **Hosting:** one Cloudflare Workers project on the free tier, with two routes, `/mcp` (for
   Claude) and `/sync` (for the app), sharing one **D1** database (SQLite in the cloud). It lives in
   this repository under `server/`, in its own package, so the app's package and tests are
   unaffected.
2. **Local first:** the phone keeps its SQLite database as the copy it reads and writes. The app
   stays fully usable offline; sync is an add-on.
3. **What syncs:** planning data only: `ingredients`, `dishes`, `dish_ingredients`, `meal_plans`,
   `week_presets`, `week_preset_days`, `dynamic_slots`. Profile, activities, weight history, daily
   data and app settings stay on the phone. Targets needed by `get_targets` are pushed as one
   computed summary row, not the raw profile.
4. **Sync rules:**
   - Every synced row gets a globally unique id (UUID), because two databases handing out
     auto-increment integers would collide. Existing integer ids are migrated through an
     `ensure*Schema()` helper.
   - Every synced row carries `updated_at`; on conflict the newer write wins, per row.
   - Deletes are soft (`deleted_at`) so they travel like any other change.
   - The app pulls everything changed since its last cursor, then pushes its dirty rows. It syncs
     on app open, on pull-to-refresh and shortly after a local edit.
5. **Platform parity:** the sync module talks to `@core/storage` only, so native and web behave the
   same.

## Consequences

- The "no backend, no network" rule in `CLAUDE.md` becomes: no network calls **except** through
  the sync module, and only when cloud sync is switched on.
- Planning data leaves the device. Weight and profile do not.
- Free tier: 100,000 Worker requests a day and 5 GB of D1 storage, far above one person's use. If
  the free terms change, Workers Paid is about $5 a month.
- New things to maintain: a second package, a schema migration for UUIDs and `updated_at`, and
  sync tests.

## Alternatives considered

- **Supabase free tier.** Pauses projects after a week without use, which suits occasional use
  badly.
- **Firebase.** Heavier SDK in the app and a different data model (documents, not SQL).
- **Making the cloud the only copy.** Simpler sync, but the app would stop working offline.
