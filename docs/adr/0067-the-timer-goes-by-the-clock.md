# 0067. The timer goes by the clock and may be heard

- **Status:** Accepted
- **Date:** 2026-12-26

## Context

Stretches and boxing rounds are done by time, hands and eyes elsewhere (#512). A phone locks itself meanwhile, and a locked
browser runs no timers. Sounds only confirm what the user did ([ADR 0047](0047-sounds-and-haptics-only-confirm.md)), but a
countdown nobody hears is of no use.

## Decision

- **The timer is worked out from the clock,** never counted: `core/training/holds.ts` says what is on at a given moment.
  After a locked screen everything that ran out meanwhile is ticked off at once, with one sound.
- **Each side is saved in the workout the moment it ends,** so closing the timer or the app loses nothing.
- **It is a sheet over the workout,** not a route: it belongs to the open workout and has no address of its own.
- **The last three seconds tick and the end of a set sounds:** an exception to ADR 0047 for a timer the user started. The app
  sounds switch turns them off too, and there is no haptic, since Safari ticks only for a real tap.
- **The screen is kept awake** with the browser's Wake Lock while the timer runs (`useKeepAwake`). Where there is none,
  nothing happens; the native app has none yet, as it would need a new dependency.

## Consequences

- With the screen locked nothing is heard: the sets are right, the countdown is missing.
- Another timer in the app uses the same parts and the same exception.

## Alternatives considered

- **Counting down in an interval:** wrong after every pause of the browser.
- **Notifications for the end of a set:** need permission and a server, for seconds.
