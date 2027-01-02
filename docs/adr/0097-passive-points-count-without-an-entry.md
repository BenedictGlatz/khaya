# 0097. Passive points count without an entry

- **Status:** Accepted
- **Date:** 2027-01-02

## Context

ADR 0086 gave a day without any entry 20 points at most, so that passive cards would not feed a tree nobody looks after. It was a
proposal (#577). Since most cards are passive, an ordinary morning has no entry: the page showed 52 points reached and credited 20,
which the owner took for a bug, twice (#633).

## Decision

**What the parts show is what is credited.** There is no limit for a day without an entry. Only smoking, alcohol and too little water
take points, and each is named.

## Consequences

- Points are only worked out for today and the two days before (ADR 0086, point 1). Weeks without opening the app still give nothing.
- Who marks a card as passive gets its points by opening the app at least every third day.
- Supersedes point 5 of ADR 0086; the rest of it stands.
