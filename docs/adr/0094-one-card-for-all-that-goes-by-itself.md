# 0094. One card for all that goes by itself

- **Status:** Accepted
- **Date:** 2027-01-02
- **Changes:** [ADR 0083](0083-passive-cards-assume-and-store-only-what-differs.md), [ADR 0089](0089-start-in-three-groups.md)

## Context

Start got crowded (#612). Moving steps and activity to the Training tab would have taken their choice between active, passive and off
away, or needed a further category. Most of the room went to passive cards, which ask for nothing on most days.

## Decision

1. **Every passive card with a choice is a tick in one card**, *Goes by itself*. It stands where the first passive card stood: below the
   active ones, above those that only show something (caffeine, activity, heart).
2. **One tap takes the tick away, at once.** Where the answer changes points or a value, a sheet then asks for it: steps, water, sleep,
   stress, alcohol. It can be closed without an answer. Sauna, contacts, sunscreen and smoke-free are a yes or no.
3. **After an answer the value stands beside the tick**, and a tap opens it again. Measured values win as before.
4. **No sizes.** In the settings a passive card is on or off; it becomes small when it is made active.
5. The water asked for is stored as glasses (`waterGlasses`) beside `waterMissed`. Glasses from a time when the card was active count
   only once the tick is gone.

## Consequences

- The single cards and tiles know only the active way any more.
- What a passive card said beside its tick, such as the litres to drink today, is no longer on Start; who wants it makes the card active.
