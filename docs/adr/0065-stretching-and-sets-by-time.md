# 0065. Stretching, and sets that are held

- **Status:** Accepted; adds to [ADR 0063](0063-sports-and-exercises-by-time.md)
- **Date:** 2026-12-26

## Context

Planks and stretches are held for seconds, often once per side. ADR 0063 knows sets of reps, sessions in minutes and
rounds; none of them fits (#508).

## Decision

- **A fourth measure, `holds`:** sets of some seconds. In a plan, a strength or stretching exercise can be switched between
  reps and time for that training alone (`PlannedExercise.by`); cardio and boxing cannot.
- **Holds count as sets of the muscles,** unlike minutes and rounds: planks train the abs.
- **Stretching is a sport of the app** with 12 stretches. They train no muscle, so they are listed by area of the body.
- **"Each side" logs two sets, left and right,** that count as one.
- **The timer goes by the clock** (`holdTimer.ts`), not by counting ticks, so it is right after the phone was locked.

## Consequences

- Entries without the new fields stay as they are.
- The rest after a hold is 10 seconds unless set otherwise, long enough to change sides.

## Alternatives considered

- **Holds as very short rounds:** rounds count for no muscle and have no sides.
- **Counting stretches for the muscle they stretch:** the weekly sets are about building muscle.
