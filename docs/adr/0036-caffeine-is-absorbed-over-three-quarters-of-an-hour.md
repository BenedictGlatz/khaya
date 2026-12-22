# 0036. Caffeine is absorbed over three quarters of an hour

- **Status:** Accepted; replaces "counts in full at once" in [ADR 0035](0035-caffeine-from-half-life-and-threshold.md)
- **Date:** 2026-12-22

## Context

The caffeine card counted an intake in full the moment it was logged, so its curve jumped (#397).
The body takes some time to absorb caffeine, and breaks it down from the start.

- 99 % is absorbed within about 45 minutes
  ([Institute of Medicine](https://www.ncbi.nlm.nih.gov/books/NBK223808/)).
- Saliva levels peak 42 minutes after coffee, 39 after cola and 67 after a capsule
  ([Liguori et al. 1997](https://pubmed.ncbi.nlm.nih.gov/9329065/)).

## Decision

- `caffeineInBody` uses one compartment with first-order absorption (the Bateman function). The
  absorption rate is the one that takes up 99 % in 45 minutes: 6.1 per hour. With a half-life of 5 h
  an intake then peaks after about 38 minutes at some 92 % of its amount.
- `caffeineBedtime` works from the intakes, not from the amount in the body now: right after a coffee
  that amount is still near 0 while the bedtime has already moved.
- While the amount rises, the card says so and shows the curve, even at 0 mg.
- One rate for every drink. A capsule peaks later, but the bedtime hardly depends on it.

## Consequences

- The bedtime moves back by about ten minutes at the default settings.
- After an intake is logged the figure starts near 0 and climbs, which the label explains.

## Alternatives considered

- **A straight rise over 30 minutes:** simpler, but the peak has a corner that no measurement shows.
- **A rate per kind of drink:** the figures per drink come from a single small study.
