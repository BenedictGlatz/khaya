# 0080. A day changed on two sides is merged, and Claude logs without writing over anything

- **Status:** Accepted
- **Date:** 2026-12-31
- **Amends:** [0016](0016-sync-records-of-the-web-storage.md), point 4, for the days' tracking data only

## Context

Claude gets tools to log on Start's cards (#560). All cards of a day share one record of
`@fit_fuel_daily_data`: water, caffeine, sauna, stress, steps, activity and sleep. With "newer wins per
record", a glass noted on the phone and a coffee Claude logs a moment later are two versions of the same
record, and one of them would be lost. That was rare between a phone and a PC. With Claude it is the
ordinary case: people log on the phone while they talk to Claude.

It can happen in three places: Claude reads the day, the phone pushes, Claude writes; the phone has a
change that is not pushed yet when it pulls Claude's; Claude writes between the phone's pull and its push.

## Decision

1. **The server replaces a day only if it is still the version it read** (`replaceRecord`, by `seq`).
   Otherwise the change is worked out again on the new version (`changePart`). It is always dated later
   than what it replaces, also when a device's clock runs ahead.
2. **A device merges a day that both sides changed** (`mergeDay.ts`), field by field against the state at
   the last sync. A field one side changed takes that change. Where both did: glasses add up, caffeine
   entries come together by their id, the higher steps count (ADR 0074), and otherwise the newer side wins.
   The merged day is pushed like any change. A change the server refuses as older is merged the same way.
3. **Every other record still goes to the newer side.**
4. **Claude never replaces what Apple Health measured.** Steps and nights are refused on a day that has
   measured ones, also when the app has not taken them in yet. In the app the user can still correct them.
5. **Each tool changes its own fields; deleting takes one named entry** (`delete_day_entry`). There is no
   tool that clears a day. A caffeine time comes with the user's UTC offset, since the server cannot
   know their local day.

## Consequences

- The stored format stays as it is, so there is nothing to migrate.
- An app that was not reloaded yet still lets the newer side win until it is.
- When the app is closed or the network lost in the middle of a sync, a glass can be counted twice. It
  is shown and can be taken back; a lost one would go unnoticed.
- A new field of a day is merged by itself, by "newer wins". One that holds a list or a count needs its
  rule in `MERGED_FIELDS`.
- The older tools (meals, dishes, training plans) still read and write without that check.

## Alternatives considered

- **One record per card or entry.** Cleaner, but it changes the stored format, the backup and both
  backends, and old data would have to be moved.
- **An inbox on the server that devices take Claude's entries from**, as with Apple Health. Claude would
  not see its own entries until a device had been opened, and correcting them would need a second way.
- **Only the check on the server.** The phone's own unsent change would still be lost on its next pull.
