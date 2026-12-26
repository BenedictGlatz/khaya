# 0064. A calendar day holds up to four trainings

- **Status:** Accepted; replaces the sentence of [ADR 0057](0057-weekdays-belong-to-the-training-plan.md) that a weekday belongs to one day of the plan
- **Date:** 2026-12-26

## Context

Someone who runs in the morning and lifts in the evening, or stretches after every training, could not plan that: a
weekday belonged to one training, and a rhythm had one per day (#508).

## Decision

- **Up to four trainings share a calendar day** (`MAX_UNITS_PER_DAY`), as many as the tree on the Training tab can show.
- **On weekdays, their order is kept per weekday** (`TrainingSplit.unitOrder`); only `withUnitsOn()` changes it. One that is
  not in the order comes last.
- **In a rhythm, `TrainingDay.sameDay` puts a training on the day of the one before it.** The rest days are those of the
  first training of the day.
- **A day is done when all its trainings are.** Until then the next open one is today's. A workout of another training fills
  the next open one, so that swapping two days is held against nobody.

## Consequences

- Both fields are optional and part of the plan's JSON: no migration, no new record of the sync.
- Claude's tools read and write them, and refuse a fifth training.
- The first training of a plan must never have `sameDay`; whatever moves or removes trainings has to see to it.

## Alternatives considered

- **Calendar days that hold trainings, as a level of its own:** cleaner, but every plan, workout and tool would need a migration.
- **No limit:** the tree and the weekday menu would have to scroll for something hardly anybody does.
