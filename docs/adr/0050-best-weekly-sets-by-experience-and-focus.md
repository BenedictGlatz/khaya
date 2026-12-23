# 0050. The best range of weekly sets by experience and weak points

- **Status:** Accepted
- **Date:** 2026-12-23

## Context

The weekly sets had one frame for everybody: 12–20 per muscle group, from Baz-Valle et al. 2022, which studied
trained young men. Beginners grow on far fewer sets, and muscles that lag behind may get more than the others.
Jeff Nippard's [guide](https://jeffnippard.com/blogs/news/how-many-sets-do-you-need) gives ranges by experience.

## Decision

- **One ladder of ranges**, all from the guide: 1–5, 4–12, 8–15, 12–20, 15–25.
- **The level picks the step:** under 12 months 4–12, 1 to 4 years 8–15, more 12–20. Without the experience it
  stays 12–20.
- **The experience is stored as a start date** (`settings.trainingSince` in the profile), so the level rises by itself.
- **A weak point is one step up, a strong one a step down**, set per muscle group, and per muscle for the legs.
  An app setting of its own (`muscle_focus`), synced.
- **Helping muscles keep counting in part** by their shares ([ADR 0049](0049-training-plans-and-sets-per-muscle.md)).
  Pelland et al. 2026 found that counting indirect sets as half fits muscle growth best.

## Consequences

- The ranges are a coach's reading of the studies, not a study's result; the source link names him.
- Moving sets from strong to weak points is his advice too. The study he links (Enes et al. 2024) compared
  rising with constant sets for the legs of trained men, and found no clear difference in muscle growth.
- The app does not check that the sets added and taken away are equal; a hint says so.

## Alternatives considered

- **Asking for the level itself:** one tap less, but it goes stale and people rate themselves differently.
- **Ranges by muscle size:** the guide has none, and Baz-Valle et al. do not distinguish either.
