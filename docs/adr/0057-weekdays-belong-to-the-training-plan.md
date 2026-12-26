# 0057. Weekdays belong to the training plan

- **Status:** Accepted; that a weekday belongs to one day is replaced by [ADR 0064](0064-up-to-four-trainings-a-day.md)
- **Date:** 2026-12-24

## Context

Start should lead to today's training with one tap. The profile already knows which weekdays are training days, for the
calories and the water (ADR 0038, ADR 0042), but not what is trained on them.

## Decision

- **A day of a plan holds its weekdays** (`TrainingDay.weekdays`), chosen in its form. A weekday belongs to one day of the
  plan: choosing it for another moves it there. Changing the plan in use changes the week with it.
- **The training card on Start** reads the plan in use: today's training, the workout under way, the one done today, or
  on a rest day the next one. A tap opens the day's form, from where the workout starts, so none starts by accident.
- **Calories and water stay with the profile's activity days.** The plan does not change them.

## Consequences

- The weekdays are part of the plan's JSON, so no table and no record of the sync changed.
- Someone who trains on other weekdays than the profile says sets both.

## Alternatives considered

- **Weekdays in the profile:** they would have to be set again with each change of the plan.
- **Letting the plan make training days of the activity:** two places would decide about the calories.
- **A rotation without weekdays (the day after the last one trained):** fits no fixed week.
