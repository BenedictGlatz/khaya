# 0012. The web app is how Fit Fuel reaches the iPhone; the native iOS release is deferred

- **Status:** Accepted
- **Date:** 2026-12-13
- **Supersedes:** [0004](0004-ios-distribution-free-first.md)

## Context

[ADR 0004](0004-ios-distribution-free-first.md) planned three stages for the iPhone: free
sideloading with SideStore, then a $99-a-year developer account with TestFlight, then an unlisted
App Store release. Stage 1 is blocked since Apple removed LocalDevVPN (#23). As a stopgap,
[ADR 0011](0011-web-app-on-cloudflare-pages-behind-access.md) put the web build of the same code on
Cloudflare Pages behind a Cloudflare Access login.

In daily use the web app does what the owner needs: added to the home screen it opens full screen
with its own icon, the login runs through GitHub (Bitwarden fills it in), haptics work on iOS 18,
and every merge reaches the phone without installing anything. It costs nothing. Friends can use it
too: the owner adds their e-mail address to the Access policy (free for up to 50 users).

## Decision

1. **The web app is the way onto the iPhone**, for the owner and for friends the owner lets in. It
   stays on Cloudflare Pages behind Cloudflare Access (ADR 0011). Who may open it is the Access
   policy, nothing else.
2. **The native iOS release is deferred, not dropped:** no SideStore, no developer account, no App
   Store for now. Milestones M6 and M7 stay in the roadmap, marked deferred.
3. **The code stays native-capable.** It is still one Expo codebase; Android builds and the Maestro
   end-to-end tests on the emulator keep running, so a native release later costs only the release
   work itself.

## Consequences

- No yearly $99, no 7-day re-signing, no App Review.
- Without more work the app needs the network to start: the page loads from Cloudflare each time.
  The offline part is decided in [ADR 0013](0013-every-users-data-in-the-cloud-local-first.md).
- Things only a native app can do stay out of reach: widgets, a watch app, Siri, background
  reminders. If one of them is wanted, this ADR is reopened.
- Web quirks matter more now: Safari has no vibration API (haptics rely on an iOS 18 behaviour), iOS
  takes the home-screen icon only when the app is added, and a home-screen app keeps its own storage
  apart from the browser tab.
- Friends receive every merge on their next launch, bugs included.

## Alternatives considered

- **Wait for SideStore to work again.** Fragile even when it works (7-day signatures), and the date
  is unknown.
- **Pay for the developer account now.** $99 a year for what the web app already does for one person
  and a few friends.
