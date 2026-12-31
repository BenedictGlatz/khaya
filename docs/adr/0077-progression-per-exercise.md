# 0077. An exercise gets harder by reps or by a percent cycle, chosen per exercise

- **Status:** Accepted, extends [0049](0049-training-plans-and-sets-per-muscle.md) and [0054](0054-workouts-are-logged-on-their-own.md)
- **Date:** 2026-12-28

## Context

A workout was filled in from the last time, so the app never said when to lift more (#529). Most people go by reps and then weight.
Powerlifters plan the weight as a share of a calculation max that rises every week, with a deload week after some weeks.

## Decision

- **Off, reps, or percent, per planned exercise** (`PlannedExercise.progression`), for sets of reps only. Off is the default. It is read through
  `progressionOf`, which takes anything missing, broken or unknown as off, so no migration is needed.
- **Reps, then weight:** once every planned set of the last workout reached the top of the range at its heaviest weight, the next one proposes
  one step more at the bottom. With bodyweight only it keeps the goal and says that the range is reached: only the user knows whether there is weight to add. Else the weight stays, with one rep more. No fixed deload: after 3 workouts without progress a note
  offers a week with about 10 % less weight and one set fewer.
- **Percent cycle:** percentage *points* of the calculation max are added per week. The deload week goes back to the start with one set fewer.
  More than 100 % is only warned about.
- **The calendar counts the weeks,** from the first day of the week the cycle began in, kept at each exercise (`from`). Exercises in the same week of an
  equally long cycle are in step: restarting, moving or repeating a week changes all of them, in every training of the plan.
- **A new calculation max is asked for, never set.** The next cycle begins with the old one, and a note suggests what the best set of the last cycle
  gives by Epley (kg × (1 + reps / 30), up to 10 reps). `from` stays at the old cycle until the user answers, which is how the app knows that it still has to ask.
- **The proposal only fills in.** Its reason is kept with the logged exercise (`LoggedExercise.reason`) for the line in the workout, and so that a
  lighter or deload week is not taken for a step back.
- Claude reads and sets the same through the plan tools, within the same limits.

## Consequences

- Nothing runs in the background: the week and the weight follow from the date and the log.
- An exercise added later starts in week 1 of its own cycle. Its week can be moved to join the others.
- A training logged with one tap counts as done as proposed, so it moves the progression on.
- Exercises by time do not progress yet.

## Alternatives considered

- **One cycle for the whole plan:** simpler, but an accessory exercise often has another length or start.
- **Counting trainings instead of weeks:** a missed training would shift one exercise against the others.
- **Setting the new max by itself:** one set logged wrong would change weeks of training.
