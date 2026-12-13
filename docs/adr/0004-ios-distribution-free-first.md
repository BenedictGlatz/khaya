# 0004. iOS: sideload free first, paid account later, unlisted App Store at the end

- **Status:** Superseded by [0012](0012-web-app-is-the-iphone-path.md)
- **Date:** 2026-12-13

## Context

The owner wants Fit Fuel running permanently on their iPhone, without having to re-install it
regularly. They do not have a Mac yet (one may arrive later) and do not want to pay at first.

Facts that shape this:

- A free Apple ID can sign apps for 7 days at most, and allows 3 sideloaded apps.
- The Apple Developer Program costs $99 a year. With it, TestFlight builds last 90 days and ad-hoc
  builds last a year.
- Only an App Store app never expires on the device. Unlisted App Store distribution keeps the
  app out of search; it is reachable only by link but still goes through App Review.
- No Mac is required for any of this: iOS builds can run on cloud macOS machines (EAS Build or
  GitHub Actions), and EAS manages certificates and signing.

## Decision

Three stages:

1. **Now, free:** CI builds an unsigned `.ipa`; SideStore on the iPhone signs it with the owner's
   free Apple ID and re-signs it automatically every 7 days.
2. **Later, $99/year:** EAS Build + TestFlight internal testing (no App Review) to prove the signed
   release pipeline.
3. **End state:** unlisted App Store release via EAS Submit. This is the "permanent" install.

## Consequences

- Stage 1 depends on SideStore's background refresh working; if it fails for 7 days the app stops
  opening until it is re-signed. Data is not lost.
- Sign in with Apple needs the paid account, which is why stage 1–2 cloud access uses other sign-in
  methods (ADR 0005).
- Stage 3 brings App Store obligations: App Review, a privacy policy URL, privacy labels, a demo
  account for the reviewer, and in-app account deletion once accounts can be created.
- The membership must still be renewed yearly. If it lapses, the app leaves the store, but the
  installed copy keeps working.

## Alternatives considered

- **Install the web build as a home-screen web app.** Free and permanent, but the web build uses the
  weaker AsyncStorage implementation and has no native SQLite.
- **Skip straight to the App Store.** Possible, but costs money before the app is ready for review.
