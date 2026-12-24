# 0059. A training plan can be a rhythm

- **Status:** Accepted
- **Date:** 2026-12-24

## Context

ADR 0057 ties each training day to weekdays and left out a rotation, because it fits no fixed week. That is just what
some plans want: push, pull, legs, rest takes four days, so it moves by a day each time round (#489).

## Decision

- **A plan is either by weekdays or a rhythm** (`TrainingSplit.rhythm`). In a rhythm the days follow one another in their
  order, each with its rest days after it (`TrainingDay.restAfter`, 0 to 6). Switching keeps what was set for the other.
- **The last workout says what comes next**, not a start date: the following day is due after the rest days. A training put
  off stays due and moves the others along; one done out of turn goes on from there.
- **Weekly sets count how often a day comes round:** 7 divided by the length of the rhythm, or its number of weekdays.
  Before, each day counted once, also with two weekdays.

## Consequences

- Nothing but the plan's JSON changed: no table, no record of the sync.
- Workouts that are not logged do not move the rhythm on.
- Calories and water keep to the weekdays of the profile (ADR 0038), which a rhythm does not fit; single days can be
  changed on Start.

## Alternatives considered

- **A start date and a fixed calendar:** one training missed and every day after it is wrong until the date is set anew.
- **Rest days as entries of their own in the plan:** every place that lists days would have to leave them out.
