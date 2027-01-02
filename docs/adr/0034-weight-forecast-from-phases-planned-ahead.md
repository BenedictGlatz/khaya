# 0034. The weight forecast follows phases planned ahead

- **Status:** Accepted; the app switches the phase by itself since [ADR 0098](0098-planned-phases-start-by-themselves.md); where the phases are planned and how the chart marks them, see [ADR 0091](0091-one-card-for-the-goal-phase-and-the-weight.md); a phase's own goal, see [ADR 0092](0092-a-phase-can-have-a-goal-of-its-own.md)
- **Date:** 2026-12-22

## Context

The weight chart shows the past only. The user wants to see where the weight is heading (#333), and
to plan phases ahead, such as cut until March, then maintenance, then bulk. Until now there was one
phase with a start and an end, in the profile's settings.

## Decision

The phases after the current one are a list `plannedPhases` in the profile's settings, each a phase
and a number of weeks (at most six, 1 to 52 weeks). Their dates are not stored: the first starts the
day after the current phase ends, or today when that is over, and each next one after the one before.
They are edited in Settings → Profile & goals.

The app never switches the phase by itself. When the user, or Claude through `set_phase`, switches to
the phase planned next, it starts that day, runs its planned weeks and leaves the list.

The chart draws a dashed line from the end of the trend, 14 days ahead in the month view and up to a
year in the year view, with a dot where each phase ends. Its pace (`@core/calculations/weightForecast`):

- smart target on: the pace set for the phase, but never faster down than eating 1200 kcal gives;
- smart target off: what the phase's calorie target is above or below the TDEE, 7700 kcal a kg.

It ends with the last planned phase; an overrun phase with nothing planned goes on for twelve weeks.

## Consequences

- The plan syncs and is backed up with the profile, without a new table or record.
- Moving the current phase's end moves the whole plan, and there can be no gaps or overlaps.
- The line is a plain extrapolation: the TDEE of today is used throughout, and the tracker's limit of
  800 kcal is not modelled. It says "about" for that reason.

## Alternatives considered

- Start and end dates for each planned phase: gaps and overlaps to check, and all to move by hand.
- Switching phases by itself on the planned day: the calorie target would change without a word.
- Working out the phases for a goal weight by a date: left for later; the line answers it by trying.
