# 0018. A bug in a dependency is fixed with a patch-package patch

- **Status:** Accepted
- **Date:** 2026-12-14

## Context

On the web app, the tab pager is react-native-tab-view's `PanResponderAdapter` (ADR 0015). It tells
the navigator a swiped-to page only once the spring animation has come fully to rest, about a second
after the page looks settled. A swipe in that second stops the animation (`finished: false`), so the
navigator keeps the old page: the drag then clamps against the wrong index, the page jumps instead of
following the finger, and later swipes can land on a tab that is not the neighbour (issue #158).

The adapter is internal to react-native-tab-view: neither it nor `@react-navigation/material-top-tabs`
lets the app supply its own pager, and the faulty code is in private gesture handlers.

## Decision

Fix such a bug in the dependency itself with [patch-package](https://github.com/ds300/patch-package):
the change lives in `patches/<package>+<version>.patch`, and the `postinstall` script applies it after
every `npm install` / `npm ci`, locally, in CI and in the Pages build. The patched lines carry a
comment naming the issue, and a test (`src/navigation/pagerPatch.test.ts`) fails if the patch is not
applied.

The pager patch: a swipe that starts while a page is still settling reports that page to the
navigator first, the drag bounds use the pager's own index, and the gesture's start resets the
animated value to zero after moving it into the offset.

## Consequences

- The fix is small, visible in one reviewed file, and applied the same way everywhere.
- Upgrading a patched package needs a look at its patch: patch-package fails the install when the
  patch no longer applies, and the guard test fails if it silently stops applying. If upstream fixed
  the bug, the patch is deleted.
- Patches stay the exception, for bugs that cannot be worked around from the app.

## Alternatives considered

- Work around it from outside (navigate from `onSwipeStart`): depends on render timing inside the
  library, and the drag bounds would still read the stale index.
- Copy the adapter into the app and point Metro at it: 250 lines of someone else's code to maintain,
  wired in through a resolver trick.
- Wait for an upstream fix: the bug is in daily use now; a patch can be dropped when one lands.
