# 0011. The iPhone uses the web app on Cloudflare Pages, behind Cloudflare Access, while sideloading is blocked

- **Status:** Accepted
- **Date:** 2026-12-13

## Context

Stage 1 of [ADR 0004](0004-ios-distribution-free-first.md) puts the native app on the iPhone with
SideStore. SideStore needs the LocalDevVPN app, which Apple removed from the App Store around
10 December 2026, so a new SideStore setup is not possible for now (#23). The owner wants to use
the app on the iPhone anyway. Expo already builds a web version of the same code
(`expo export --platform web`), and a Cloudflare account is planned for M4
([ADR 0003](0003-cloud-sync-on-cloudflare.md)). The site must not be open to anyone, and the login
should work with the owner's password manager (Bitwarden).

## Decision

1. **Publish the web build to Cloudflare Pages** (project `fit-fuel-mobile`,
   `https://fit-fuel-mobile.pages.dev`) from GitHub Actions after every merge to `main`
   (`.github/workflows/web-deploy.yml`).
2. **Put Cloudflare Access in front of it**, with **GitHub as the only login method** and a policy
   that allows only the owner. GitHub credentials, 2FA and passkey live in Bitwarden, so logging in
   is a Bitwarden autofill. This matches [ADR 0005](0005-cloud-access-owner-only.md), which already
   uses GitHub as the owner's identity for `/mcp`.
3. **The native app stays the target.** ADR 0004 is not superseded: once SideStore (or AltStore
   Classic / Sideloadly with refresh from the PC) works again, the `.ipa` route continues.

## Consequences

- The app runs on the iPhone today, in Safari or from the home screen, with no 7-day expiry.
- Until M4, the login guards only the app itself: the data lives in the browser's storage on each
  device (the web backend, AsyncStorage over `localStorage`), not on Cloudflare. Clearing Safari's
  website data deletes it; *Export Data* is the backup. Each browser has its own data.
- The web backend becomes a daily-use path, so its parity with native
  (`web/webBackend.test.ts`) matters more.
- Two repository secrets (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`) and the Access setup are
  owner tasks; until the secrets exist the deploy workflow skips itself.

## Alternatives considered

- **AltStore Classic or Sideloadly:** native app, but the PC has to refresh it every 7 days; kept as
  a fallback.
- **Apple Developer Program now ($99/year):** solves it properly, but is M6 and costs money.
- **Own login page in the app or a Worker:** more code and a password store of our own, for no gain
  over Access.
- **Access with a one-time e-mail PIN:** works, but is not the Bitwarden login the owner asked for.
