# 0089. Start shows main, active and passive cards, in this order

- **Status:** Accepted; the weight now shares the goal phase's card, see [ADR 0091](0091-one-card-for-the-goal-phase-and-the-weight.md)
- **Date:** 2027-01-02

## Context

Since [#565](https://github.com/BenedictGlatz/khaya/issues/565) the settings have an active and a passive group, but Start mixed both in one order of its own. Nobody could tell why a card stood where it did. *Today* and *Training* were always shown, also to somebody who keeps both on their own tabs.

## Decision

- There is a third group, the **main cards**: tree, goal phase, today and training. They are about the other tabs, or about everything together.
- Start shows the groups one after the other: main, active, passive. Within a group the user sorts.
- A main card stays in its group and can be switched off. An active card still cannot: what is to be filled in has to be there.
- The stored setting keeps one list. `normalizeHomeCards` sorts it by group whenever it is read, so older settings fall into place and Claude's tools see the same.

## Consequences

- A card can no longer be put between cards of another group.
- The weight stays passive until it shares a card with the goal phase, which is planned.

## Alternatives considered

- **Headings for the groups on Start:** more to read on a page that is full already.
- **One free order:** what there was, and what nobody understood.
