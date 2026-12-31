# 0083. Passive cards assume a day, and only what differs is stored

- **Status:** Accepted
- **Date:** 2026-12-31

## Context

Every card on Start is to be tracked actively or passively (#565). An active card starts the day open. A passive
one starts it ticked, and the user only takes the tick away. The daily score (#564) counts a passive card by what it
assumes. An assumption must never look like a measurement, neither in an average nor to Claude.

## Decision

1. **The card setting says which cards are active** (`HomeCards.active`). It lists only cards with a choice: water, sauna,
   stress, steps, sleep. Meals and training are always active. Phase, weight, caffeine and activity stand with the passive
   cards without a choice: there is nothing to tick off, and the activity follows the profile until it is changed.
2. **An active card is always shown.** One that was switched off comes back compact.
3. **What is assumed is worked out when it is read and never written.** Stored is only the exception, in the day's tracking
   data: `waterMissed`, `stepsMissed` (`assumedCards.ts`). A day with steps, typed or from Apple Health, needs no assumption,
   so the measured value wins by itself.
4. **What each card assumes:** water and steps, the goal; the sauna, its weekly days, which an active card ignores; the stress,
   an ordinary day; the sleep, the bedtime of the profile, once the profile has one (#566).
5. **Start keeps one order across both groups.** Sorting in the settings moves a card within its group; its sheet moves it
   past any neighbour. Otherwise a compact active and a compact passive card could no longer stand side by side.
6. **Settings from before keep working as they did:** a shown card becomes active where it was filled in, and passive where it
   went by itself (water set to *Only show*, weekly sauna days, stress). *Only show* is read once for that and no longer written.

## Consequences

- Claude's tools mark such goals with `assumed`, and refuse to log glasses on a passive water card.
- Changing a card between active and passive also changes how days in the past read. The score therefore has to be saved with
  the day when it is connected (`savePointsOfDay`), not worked out again later.
- Cards that are one tick a day (contacts, sunscreen, smoke-free) store the user's yes or no in a field of their own
  (`tickCards.ts`); nothing noted is what the card assumes. A new card adds itself to `TRACKING_CHOICE_CARDS`.
