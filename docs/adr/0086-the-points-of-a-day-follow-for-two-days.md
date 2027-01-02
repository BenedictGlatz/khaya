# 0086. The points of a day follow its changes for two days, then stay

- **Status:** Accepted; point 5 superseded by [0097](0097-passive-points-count-without-an-entry.md)
- **Date:** 2027-01-01

## Context

`dayScore()` works a day's points out (ADR 0082) and the tree adds them up (ADR 0080), but nothing connected the two. Points should
come in over the day, so that the tree can be watered several times. A passive card, a goal or a target changed today must not
change how days in the past count (ADR 0083). And #577 decided that a training made up within two days counts in full.

## Decision

1. **`@core/dayPoints` gathers and keeps.** `scoreInput()` is pure and turns the stored data into the score's input;
   `refreshDayPoints()` reads the storage, works out **today and the two days before** and calls `savePointsOfDay`. Two days are what
   making up a training needs, and enough for a night or the steps that arrive late. Older days keep the points they have.
2. **The storage says when a day changed** (`onDayChange`): after a card, a meal ticked off or a workout was stored. The points follow
   within half a second, also at the start of the app, after a sync and when the app comes back.
3. **Points count from the day the seed is planted.** Without a planting nothing is worked out.
4. **A day without targets is left out** rather than given nothing: the food could not be judged (ADR 0058).
5. **A day without any entry gives 20 points at most,** on training days too. Passive cards would otherwise give most points to
   an app nobody opens.
6. **Ill is a mark of its own** (`ill` in the day's tracking data), set on the training card. The day counts like a rest day. Leaving the
   training out of the score instead would have moved its points to the steps, which is the wrong thing to ask of somebody ill.
7. **A day with smoking keeps what it would have given** (`missedPoints`), for the card and for the bonus after a smoke-free month.

8. **A day keeps where its points came from** (`scoreParts`: points and most of training, steps, heart, meals, sleep and contacts), so that
   a month can be looked at by part. It could be worked out again later, but not with the goals and cards of that day.

## Consequences

- A card switched today changes the points of two past days at most.
- Who corrects a day from last week does not change its points.
- With *Count the plan as eaten* the planned meals count, as on Start.
