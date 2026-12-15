# 0020. The web app has end-to-end tests of its own, with Playwright

- **Status:** Accepted
- **Date:** 2026-12-15

## Context

The web app is how Fit Fuel reaches the iPhone (ADR 0012), and the planner, the tab pager and the
sync behave differently there than on Android: react-native-web draws the screens, the pager is a pan
responder with a patch of ours (ADR 0018), the data lives in localStorage, and only the web app syncs
(ADR 0013). Jest renders components without a browser, and Maestro (`.maestro/`) drives only the
Android app. So the path most users take had no automatic test beyond rendering; a broken swipe, a
lost tap or a layout bug on the web was found by hand, if at all. One was found only by the new tests:
Chrome scrolled the tab pager sideways when a button got the focus (#192).

## Decision

End-to-end tests of the web app live in `e2e-web/` and run with Playwright:

- They drive the exported web build (`npx expo export --platform web`), served by
  `scripts/serve-web.js` the way Cloudflare Pages serves it; `/api/*` answers 404, so the app runs
  as when the cloud cannot be reached.
- Each test runs in an iPhone-sized window with touch, in Chromium and in WebKit (Safari's engine).
- A test starts the app with its data written into localStorage, instead of clicking through forms
  that other tests cover, and checks both the screen and what the app stored.
- Swipes are touch events sent from the page, since Playwright has a tap but no drag.
- `npm run test:web` builds and runs them; the GitHub workflow `web-e2e.yml` does the same on every
  pull request. It is not part of the required `ci` check, which stays a few minutes long.

## Consequences

- The iPhone's path is tested on every pull request, in both browser engines, in about a minute.
- Elements the tests use get a `testID` (a `data-testid` on the web), as for Maestro; the visible
  label of an `InputField` is now also its accessible name, which screen readers needed anyway.
- A change to a web screen can turn the workflow red without failing `ci`; it is fixed like any
  other failing test, never skipped.
- WebKit in Playwright is not Safari on an iPhone: real-device checks (`docs/guides/testing.md`)
  stay for things like the keyboard, haptics and the home-screen app.

## Alternatives considered

- Maestro for the web: its web support is in beta and drives only Chromium.
- Cypress: its WebKit support is experimental, and touch gestures need plugins.
- Detox or Appium against Safari on a simulator: needs a Mac, which this project does not have.
- More Jest tests with react-native-web: no real layout, focus, scrolling or touch, which is where the
  web bugs are.
