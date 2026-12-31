# 0082. The score of a day shares out the points of what is not counted

- **Status:** Proposed
- **Date:** 2026-12-31

## Context

A day gives 0 to 100 points that water the tree (#563, #564). The owner decided how many points each part has, that everybody can
reach 100 whatever cards they show, that unknown values never cost points, and that the page can explain the points later. Several
cards the score needs do not exist yet, and nobody fills in everything every day. What is missing must neither cost points
unfairly nor pay for entering nothing. The score must not reward what is unhealthy either.

## Decision

- **A pure module, `@core/score`.** `dayScore()` takes what the existing modules give (plan history, workouts, steps, targets, the sums
  of eaten meals, nights) and returns the points. It reads and stores nothing. The heart, contacts, smoking and alcohol are inputs
  that may be null.
- **The parts are a tree.** What is switched off or unknown is null and gets no points; the others of its group take them over by their
  weight. A group of which nothing is known leaves its points to the other groups. One rule covers every such case.
- **Null is not 0.** Null is "not counted", 0 is "not reached". Steps, food and, with a plan, training are never null, so a day without any
  entry gives 0 and not 100.
- **Whole tenths.** Points are shared out as a running sum, so the parts add up to exactly 100.
- **`earned` and `total`.** Smoking and alcohol change only the total; the points a day would have had stay visible.
- **Every limit is a named constant** in `constants/dayScore.ts`. Those marked as a proposal wait for the owner; the list is in
  [longevity-score.md](../architecture/longevity-score.md#proposals-to-confirm).

## Consequences

- A new card only has to turn its day into a number from 0 to 1.
- The fewer cards are on, the more each remaining part weighs: a rest day gives 20 points with all cards and 35 with only training, steps and food.
- Entering a night later can lower a day's points. The tree does not shrink then ([ADR 0080](0080-the-tree-is-the-sum-of-its-waterings.md)).
- Whoever connects the score has to pass eaten meals only, and the targets kept for that day ([ADR 0058](0058-a-day-keeps-its-targets.md)).

## Alternatives considered

- **Missing parts give 0:** simple, but without a sleep or contacts card nobody could reach 100.
- **Missing parts give everything:** a day without entries would be a perfect one.
- **The score out of what was entered that day only:** leaving out the bad meal or night would pay off.
- **Training takes over the steps' points when they are unknown:** a rest day with nothing entered would give 62 points.
