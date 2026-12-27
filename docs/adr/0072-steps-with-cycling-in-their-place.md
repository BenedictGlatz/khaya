# 0072. Steps have a card, and cycling counts in their place

- **Status:** Accepted
- **Date:** 2026-12-27

## Context

The user wants the day's steps on Start, and to know at any time how long they could cycle instead (#542). 10,000 steps are widely
repeated, but the studies behind steps do not single that number out, and the app already asks for the hours spent walking.

## Decision

- **An optional card, large or compact, with the last seven days.** Steps and minutes of cycling are entered by hand for any of
  them, as totals of the day (`steps` and `cyclingMinutes` in the day's tracking data).
- **The goal is 8,000 steps until changed.** The risk of dying falls up to about 8,000–10,000 steps under the age of 60 and
  6,000–8,000 from 60 ([Paluch et al. 2022](https://pubmed.ncbi.nlm.nih.gov/35247352/)).
- **1,000 steps are 7 minutes of easy cycling.** 100 steps a minute are moderate walking
  ([Tudor-Locke et al. 2011](https://doi.org/10.1186/1479-5868-8-79)), which is 3 MET; easy cycling is 4.3 MET
  ([Compendium 2024](https://pacompendium.com/bicycling/)): 10 min × 3 / 4.3.
- **What is missing is always said both ways,** rounded up, so that doing either reaches the goal. Cycling is drawn paler and
  written on its own, so that it never passes for steps.
- **Steps do not change the calorie target.** The activity hours already contain walking and would count it twice.

## Consequences

- The conversion fits easy cycling. Who rides faster needs less time, which the card does not know.
- Apple Health can fill in `steps` later through a Shortcut, as it does the weight
  ([ADR 0014](0014-weight-from-apple-health-through-a-shortcut.md)): a day's total replaces the one before.

## Alternatives considered

- **Minutes of cycling turned into steps and added up:** one number, but it claims steps nobody walked.
- **10,000 as the goal:** known to everyone, but a round number rather than a finding.
- **Calories from steps:** the hours of the profile would have to leave walking out first.
