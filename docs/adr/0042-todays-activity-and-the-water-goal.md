# 0042. Today's hours can be changed, and the water goal follows them

- **Status:** Accepted; adds to [ADR 0038](0038-activity-hours-by-kind-of-day.md)
- **Date:** 2026-12-22

## Context

Start's activity card only switched between kinds of day, and only after they were set up. The user
wants to see today's hours, change them when a training is left out or a day is spent lying down, and
have the calories follow (#420). Hard work also makes thirsty, which the water goal left out (#421).

## Decision

A day can have activity hours of its own, kept as `activityHours` in its tracking data. They win over
the kind of day; without them the day follows the profile. A tap moves half an hour, and sitting makes
up for it, so the day always has 24 hours. Hours equal to the usual ones are not stored.

The day's water goal grows by 0.5 l per strenuous hour, 2 l at most, on top of the recommended or the
user's own goal. A switch in the water settings turns it off; it is on by default.

## Consequences

- The card works for everyone with a profile. Start, the planner and Claude use the same target.
- 0.5 l is a rule of thumb. How much people sweat varies widely, so the app names no study for it.
- Whoever has strenuous hours on a usual day gets a higher water goal than before.

## Alternatives considered

- **Free hours that must add up to 24:** two taps for every change, and wrong in between.
- **Only the hours above a usual day count for water:** the recommended goal comes from the body
  weight alone, so a daily training would never count.
