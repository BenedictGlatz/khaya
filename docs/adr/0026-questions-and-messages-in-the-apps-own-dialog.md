# 0026. Questions and messages in the app's own dialog

- **Status:** Accepted
- **Date:** 2026-12-20

## Context

Every question ("Delete these dishes?", "Tick off the week?") and message ("No connection") goes
through `confirmAlert()` and `messageAlert()` (`@core/utils/confirmAlert`). They used the
platform's dialog: `window.confirm`/`window.alert` on web, `Alert.alert` on native. On the web app,
which is how the app reaches the iPhone ([ADR 0012](0012-web-app-is-the-iphone-path.md)), that is
the browser's grey box, with the site's address on top. The redesign (#243) draws every one of them
as the app's own dialog: an icon on a soft wash, the title in Fredoka, the app's buttons.

`@core` must not depend on React components, and some 30 call sites already use the two functions.

## Decision

`confirmAlert` and `messageAlert` keep their signatures and gain an optional icon (and, for a
question, whether it is about a loss, which is the default). They hand each request to a
*presenter* registered with `setAlertPresenter()`. `@shared/AlertHost`, mounted once in `App.tsx`,
registers itself as that presenter and shows the requests one after another in the shared `Dialog`
(a question through `ConfirmModal`, a message with an OK button).

Without a presenter, the functions fall back to the platform's dialog as before. That covers the
component tests, which render no host, and the native iOS app: iOS presents one modal at a time
from the root, so a dialog asked for over an open sheet would not show; the host does not register
there.

## Consequences

- Every question and message of the web app and Android looks like the design, with no change at
  the call sites beyond naming an icon.
- Playwright tests answer the app's dialog (`alert-confirm`, `alert-ok`) instead of the browser's
  `dialog` event.
- The native iOS app still shows the system alert, until it is released (M6) and the host can
  present over a sheet.

## Alternatives considered

- **A dialog component per screen**, as the presets have (`PresetDialogModal`): each screen would
  hold its own dialog state and markup; the 30 call sites would all change.
- **A React context with a `useAlert()` hook**: call sites outside components (`useDataActions`,
  storage callbacks) would need the hook passed in; the module-level presenter reaches them as they
  are.
