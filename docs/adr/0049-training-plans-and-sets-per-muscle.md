# 0049. Training plans, and sets counted by the share of each muscle

- **Status:** Accepted
- **Date:** 2026-12-23

## Context

The app replaces a spreadsheet that planned workouts as well as meals (#447). It knew splits, training days,
and exercises with a share for each of 18 muscles, and added up the weekly sets per muscle. Training gets a tab
of its own; logging, progress and Claude's tools follow later and build on what is stored now.

## Decision

- **A split has days, a day has exercises** with sets, reps and drop sets. Every day is trained once a week.
  One split is the active one, an app setting.
- **The exercises are in the code** (`@core/training`), with translated names. Only what the user adds or changes
  is stored: a stored exercise with a library id lies over the library's.
- **A set counts by share.** A set of bench press is 1 set for the chest and 0.7 for the triceps. The shares are
  the spreadsheet's estimates and can be changed.
- **18 muscles are counted, 8 groups shown.** A group gets the share of its most trained muscle, not the sum:
  a set of rows is one set for the back, not almost three.
- **A drop set counts as a whole set, shown apart** ("12 + 2"), so each reader can weigh it.
- **Stored as whole JSON texts by id:** on native two tables with `id` and `data`, on the web two maps, synced
  one record per split and exercise. A split is only ever read and written whole.

## Consequences

- Two devices changing different splits both keep their change; in the same split the later one wins.
- SQL cannot look into a day. The log will be stored by date, not inside a split.
- The library can grow with an update without touching stored data. An id in it is never renamed.

## Alternatives considered

- **Relational tables for days and entries:** more code on both platforms, and nothing queries them.
- **Copying the library into the storage on first use:** corrections and new exercises would not reach anyone.
- **Counting only the main muscle:** simpler, but arms would look untrained in a plan full of presses and rows.
