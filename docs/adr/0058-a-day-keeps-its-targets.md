# 0058. A day keeps the targets it had

- **Status:** Accepted
- **Date:** 2026-12-24

## Context

An eaten meal keeps its nutrition (ADR 0055), but the target it is compared with was worked out from today's profile,
phase and weight. Looking back, a day in a cut was judged by a bulk's target. Nothing runs while the app is closed, so no
moment says that a day is over.

## Decision

- **Today's targets are written down while the day runs** (`DayTargets`: calories, macros and the phase), again whenever
  they change. What stands there at midnight stays: a past day's record is never changed.
- **Days the app was not opened on** get theirs at the next start, from the profile as it is then. Days before the first
  record get none and go on being worked out from today's profile, since nobody knows what their targets were.
- **On the web this runs only after a sync,** as with the eaten meals: a device that was away first learns what the
  others kept. On native it runs at the start and whenever the app comes or goes.
- **An entry of its own** (`@fit_fuel_day_targets`, the table `day_targets`), one record per day. In the day's tracking
  data, the write at the start could replace the water another device noted.
- The planner and Claude's checks use the record for past days, the planner with the tolerance of that day's phase.

## Consequences

- Changing the phase, the weight or the settings no longer reaches past days.
- A change made less than a sync before closing the app for the day is missed by that day's record.

## Alternatives considered

- **A history of the profile:** every setting that touches the targets would need one, and the formulas could not change.
- **Freezing all earlier days once:** it would write today's phase into days that had another.
