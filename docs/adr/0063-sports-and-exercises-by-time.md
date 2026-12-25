# 0063. Sports, and exercises by time

- **Status:** Accepted
- **Date:** 2026-12-25

## Context

Cardio was one exercise without sets, so nothing about it could be planned or logged. The user also boxes, and wants a
routine with exercises of their own, mixed freely with the strength training (#501).

## Decision

- **An exercise has a sport and a measure.** The sport is `strength`, `cardio`, `boxing` or any name the user gives; it is
  stored on the exercise, so there is no list of sports to look after. The lists show one sport at a time.
- **The measure is sets of reps, one session in minutes, or rounds.** The last two share one shape: `seconds` on the planned
  exercise and on each logged set, with the sets as rounds. A session may have a distance and an average heart rate.
- **A sport is no plan of its own.** Any day of a plan mixes exercises of every sport, so weekdays, rhythm, the training
  card and one-tap logging work for all of them.
- **Exercises by time are no sets of a muscle.** They do not count towards the weekly sets.
- **An entry follows the measure of its exercise when it is read** (`asMeasured`), so plans from before it, and those whose
  exercise was changed, need no migration. Cardio without a length shows as 20 minutes.

## Consequences

- The training day's calories still come from the profile's hours, not from the minutes planned (ADR 0062).
- Heart rate is typed in. Whether an iOS Shortcut can bring workouts over from Apple Health has to be tried on the iPhone.

## Alternatives considered

- **A plan for each sport:** two plans at once would each need a rhythm, and Start would have to show both.
- **A calorie or muscle share for each cardio machine:** nothing measured backs such figures here.
