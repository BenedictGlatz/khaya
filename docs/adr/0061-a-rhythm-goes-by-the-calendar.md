# 0061. A rhythm goes by the calendar

- **Status:** Accepted
- **Date:** 2026-12-25

## Context

ADR 0059 let the last logged workout say what comes next. A training not logged then stayed due, and since ADR 0060 every
such day also counted as a training day for calories and water. Logging is optional for the user (#496).

## Decision

- **The rhythm goes on day by day, whether or not anything is logged.** This replaces the second decision of ADR 0059 and
  the first two consequences of ADR 0060. A workout logged on a rest day still makes that day a training day.
- **It is counted from one training on one date** (`TrainingSplit.rhythmFrom`). A plan without it starts with its first day
  on the day it was made.
- **The user moves it by tapping what today is** in the row of its steps on the Training tab.
- **A change of the plan leaves today what it is** (`keepRhythmToday`), in the app and through Claude; only the days after
  it change.

## Consequences

- A training put off does not move the others by itself.
- The days ahead no longer change their calories because a training was missed.
- Nothing but the plan's JSON changed.

## Alternatives considered

- **Logged workouts move the rhythm, missing ones do not:** then a single one logged late or out of turn shifts everything,
  and the user could not tell why.
