# 0052. Optional muscles have no limits

- **Status:** Accepted
- **Date:** 2026-12-23

## Context

[ADR 0051](0051-a-minimum-of-weekly-sets-and-legs-by-muscle.md) gave every body part a minimum and a best range. That called
adductors, calves and forearms "too few" in sensible plans, though many leave them out on purpose and no study
used here measured them.

## Decision

- **Quads, hamstrings and glutes** keep a row with limits each. **Adductors and calves share a row**, "other leg muscles".
- **That row and the forearms are optional:** their sets are counted, without a minimum, a range or a weak or strong point.

This changes the part of ADR 0051 on adductors and calves; the rest of it stands.

## Consequences

- Someone who wants bigger calves or forearms gets no target for them.
- A weak or strong point set earlier on one of them stays stored and is not used.

## Alternatives considered

- **Letting the user choose what is optional:** one more setting; can follow if someone asks for it.
