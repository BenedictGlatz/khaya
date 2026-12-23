# 0054. A workout is a copy of its day, stored with every change

- **Status:** Accepted
- **Date:** 2026-12-23

## Context

A training day could be planned but not trained: there was no place for the weights, and so no progress to look at. The
log is meant to be read years later, when plans and exercises have long changed.

## Decision

- **Starting a day makes a workout** (`Workout` in `@core/training`), one JSON text by id in the `workouts` table and
  the synced `@fit_fuel_workouts` entry. It holds a copy of the day's name, its exercises with their names and rests, and
  each set with weight, reps and when it was ticked off. Changes to the plan do not reach it.
- **It is stored with every change** and stays open (`endedAt: null`) until it is ended, so a closed app or a sync that
  mounts the page afresh loses nothing. One is under way at a time; after 12 hours an open one counts as forgotten.
- **Ending keeps only the ticked sets.** The next workout is filled in from the last one with that exercise.
- **No weight means bodyweight.** Progress is the heaviest weight of each workout, or the most reps without any weight.
- **The rest is suggested by joints, not by muscle size:** 3 minutes for exercises that move several joints, 2 for one.
  With near-maximal weights, 3–5 minutes kept the performance at the bench press and 2 were enough at the machine fly
  ([Senna et al. 2016](https://pubmed.ncbi.nlm.nih.gov/26907842/)); for growth, more than 90 seconds made no appreciable
  difference ([Singer et al. 2024](https://pubmed.ncbi.nlm.nih.gov/39205815/)). No study was found that compares rests by
  the size of the muscle. The user can set a rest of their own per exercise.

## Consequences

- When a rest ends is worked out from the last ticked set, so it survives leaving the page. The web app cannot make a
  sound while the phone is locked.
- Workouts add up in the browser's small storage; moving it is #470.

## Alternatives considered

- **Referring to the planned day:** changing the plan would change the past.
- **A table of sets in SQL:** easier to query on native, but the web has no SQL and syncs whole records.
