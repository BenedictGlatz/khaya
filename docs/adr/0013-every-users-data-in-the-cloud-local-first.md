# 0013. Every user's data lives in the cloud under their login; each device keeps a synced local copy

- **Status:** Accepted; point 5 amended by [0016](0016-sync-records-of-the-web-storage.md)
- **Date:** 2026-12-13
- **Supersedes:** [0003](0003-cloud-sync-on-cloudflare.md); the app side of
  [0005](0005-cloud-access-owner-only.md)

## Context

Until now each device keeps its own data and nothing else: removing the home-screen app, clearing
the browser or changing phones loses it, and a backup file is the only way to carry it over. With
the web app as the main way in ([ADR 0012](0012-web-app-is-the-iphone-path.md)) and friends using
it, the owner wants all of a person's data kept in a database under that person's login, and the app
to keep working without a network.

[ADR 0003](0003-cloud-sync-on-cloudflare.md) planned a cloud copy of the planning data only, behind a
separate Worker with its own sync token ([ADR 0005](0005-cloud-access-owner-only.md)). Both assumed a
native app on the App Store. The web app already sits behind Cloudflare Access, which proves who is
calling on every request: Access adds a signed token (`Cf-Access-Jwt-Assertion`) carrying the
verified e-mail address.

## Decision

1. **All user data goes to the cloud,** not only the planning data: profile, activities, weight
   history, daily data, ingredients, dishes, meal plans, presets, snack slots and settings. Each
   row carries the owning user.
2. **The user is the e-mail address Access verified,** lower-cased. Whoever signs in with the same
   address, through GitHub or the e-mail code, gets the same data.
3. **Server: Cloudflare Pages Functions** in this repository (`functions/api/`), deployed with the
   web app to the same Pages project, with a **D1** database bound to them. Same origin as the app,
   so the Access cookie travels with every call; no CORS, no token in the app.
4. **Every request is checked on the server:** the Access token's signature (against the team's
   public keys), audience and expiry. Without a valid token: `401`. Every query is scoped by the
   user. Who may sign in at all is the Access policy.
5. **Local first, as before:** each device keeps its local database as the copy it reads and
   writes, so the app works offline. The sync rules of ADR 0003 stay: globally unique ids (UUIDs),
   `updated_at` on every row with the newer change winning per row, soft deletes (`deleted_at`),
   pull then push.
6. **Sync runs** on app open, as soon as the network returns, and shortly after every local edit.
   While changes exist only on the device, the app says so ("2 changes not saved yet").
7. **First sign-in on a device:** an empty account receives the device's data. An account that
   already has data replaces the device's data, after the app has offered to export it to a file.
8. **The web app works offline:** a service worker keeps the app itself on the device, so it starts
   without a network. Changing data offline syncs later; signing in again once a month needs a
   network.

## Consequences

- Removing and re-adding the home-screen app, clearing the browser or a new phone loses nothing
  that was synced: sign in and the data returns. The phone and the PC show the same data.
- The one way to lose data: change it offline, then remove the app before it could sync. The
  "not saved yet" note is there to make that unlikely.
- The data leaves the devices. It lives in the owner's Cloudflare account, so the owner could read
  friends' data in D1; friends should know that.
- The web storage needs rework: it keeps whole collections as key-value blobs, while sync needs to
  track each row. The schema migration (UUIDs, `updated_at`, `deleted_at`) touches both backends.
- The native Android app cannot pass the Access login and stays local-only until it gets its own way
  to sign in.
- The no-network rule in `CLAUDE.md` becomes: network calls only through the sync module. The app
  must still work fully offline.
- For Claude ([ADR 0002](0002-claude-through-subscription-via-mcp.md)), the `/mcp` endpoint cannot sit
  behind the Access login, since Claude's servers call it. It keeps its own OAuth sign-in from ADR
  0005, needs an Access bypass for its path, and maps the signed-in person to the same e-mail key.
- Free tier: 100,000 function calls a day and 5 GB in D1, far above a handful of users.

## Alternatives considered

- **The cloud as the only copy (online only).** Simpler, no conflicts, nothing lost by removing the
  app; but nothing works without a network, not even ticking off a meal. The owner chose offline.
- **A separate Worker with its own sync token (ADR 0003 and 0005).** A second login to manage, a
  token to keep on each device, and CORS; Access already proves who is calling.
- **Planning data only in the cloud.** Then a new device or a re-added app still loses the profile
  and the weight history.
