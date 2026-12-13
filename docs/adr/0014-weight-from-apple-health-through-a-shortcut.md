# 0014. The weight comes from Apple Health through an iOS Shortcut and a key of its own

- **Status:** Accepted
- **Date:** 2026-12-14

## Context

The owner's scale app writes every weigh-in to Apple Health. Fit Fuel should pick it up without
typing it in. HealthKit is only open to installed native apps; the iPhone uses the web app
([ADR 0012](0012-web-app-is-the-iphone-path.md)), which cannot read Health at all. The Shortcuts
app can: it reads the newest weight sample and can send it over HTTPS, and an automation runs it
each time the scale app is closed or left, without asking.

A Shortcut cannot pass the Cloudflare Access login that protects the web app and its functions
([ADR 0013](0013-every-users-data-in-the-cloud-local-first.md)).

## Decision

1. **A Shortcut sends the weight** as `POST /api/shortcut/weight` with `{ "kg": …, "date": … }`,
   the measurement's time in ISO 8601.
2. **That one path is let past Access** (a Bypass application for `api/shortcut`, like the icon).
   Instead, the request must carry a **personal import key** (`Authorization: Bearer <key>`); the
   key decides whose weight it is. Without a valid key: `401`.
3. **The key is made in the app**, Settings → Apple Health, behind the login, so the server knows
   the user's e-mail. It is 32 random bytes, shown once; the database keeps only its SHA-256 hash.
   A new key turns off the old one.
4. **Each measurement is stored once** (user + measurement time), so the Shortcut may send the same
   newest sample every time the scale app is left.
5. **The app pulls** the imported weigh-ins (`GET /api/imported-weights`, behind Access) when the
   dashboard's weight card loads, and adds the newest one per day to the local weight history,
   unless that day's weight was saved after the measurement. These calls live in
   `@core/healthImport` and fail quietly offline; when the sync module (#99) arrives, they move into it.
6. Server code lives in `server/` (tested with Jest), `functions/` holds only the route files.

## Consequences

- Weighing in is enough: the weight appears in Fit Fuel the next time the dashboard opens.
- One more open door: the bypassed path accepts anything carrying a valid key, so a leaked key lets
  someone add weights (only weights, only for that user) until a new key is made.
- Works only once the D1 database and the Access audience tag are in place (#97); until then the
  functions answer `503` and the app shows nothing new.
- The native Android app does not take part, as with the sync.
- Each user sets up the Shortcut once by hand; Shortcuts cannot be handed out unsigned.

## Alternatives considered

- **A native iOS app with HealthKit.** Needs a Mac and the paid developer account; deferred (ADR 0012).
- **An Access service token in the Shortcut.** Proves a caller, not which user; needs a mapping
  maintained by the owner for every friend.
- **The scale maker's cloud API (e.g. Withings).** Depends on the scale brand and its OAuth; Health
  already collects the weight from any scale.
- **The Shortcut opening the web app with the weight in the URL.** The home-screen app and Safari
  keep separate storage, and the app would pop up every time the scale app is left.
