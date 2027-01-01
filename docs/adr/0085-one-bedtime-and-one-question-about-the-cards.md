# 0085. One bedtime for all days, and one question about the cards

- **Status:** Accepted
- **Date:** 2027-01-01

## Context

The cards and the points need two things the profile does not ask for (#566): when somebody usually goes to bed, and which cards
they want, active or passive. People who already have a profile have never seen the new cards.

## Decision

1. **One bedtime for all seven days.** A steady rhythm matters most, at the weekend too, and a field for each day would suggest
   otherwise. A line beside the field says so, with the study where studies are shown.
2. **The setup is one page after the profile** (`CardSetup`), not part of its form. Every choice saves itself; *Done* leads on at
   any moment, so the whole page can be skipped. New cards start off, as before.
3. **Existing profiles get a note on Start**, once, that opens the same page. `card_setup_seen` is set as soon as the page opens or
   the note is closed, and syncs, so a second device does not ask again. Nobody is sent through the profile again.
4. **A passive sleep card goes by the bedtime** for a night without times, as ADR 0083 left open. Nothing is stored for it, and the
   card shows the bedtime, not a made-up length.
5. **The bedtime is an app setting**, not a column of the profile: it needs no migration and syncs as its own record.

## Consequences

- Without a bedtime a passive sleep card says nothing about a night it does not know.
- A later round of new cards needs its own flag, or this one raised to a version number.
