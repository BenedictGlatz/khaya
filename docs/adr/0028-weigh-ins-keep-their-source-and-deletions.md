# 0028. Weigh-ins keep where they came from, and a deleted day is remembered

- **Status:** Accepted
- **Date:** 2026-12-20

## Context

The weight page (#259) lists every weigh-in with where it came from (typed in or Apple Health) and
lets the user correct or delete one. Two things were missing in storage. A weigh-in did not say
where it came from. And there was no deleting: the Apple Health import ([ADR 0014](0014-weight-from-apple-health-through-a-shortcut.md))
fetches the server's recent weigh-ins on every load and stores any day the history lacks, so a
deleted day would come straight back. The MCP tool `get_weight_history` merges those weigh-ins the
same way.

## Decision

- A weigh-in carries an optional `source`, `'manual'` or `'health'`. Weigh-ins saved before have none
  and count as typed in. Native adds a `source` column to `weight_history`; the web entry gains the
  field. A corrected weigh-in keeps its source.
- Deleting a weigh-in removes it and notes the day with the time of deletion: the web entry
  `@fit_fuel_weight_deletions` (date → time, synced per date like the history) and the native table
  `weight_deletions`. The import, and `get_weight_history` on the server, skip an Apple Health
  weigh-in measured before its day was deleted. One measured later is taken as usual.
- Moving a weigh-in to another day saves it there and deletes the old day.

## Consequences

- The deletion marks grow by one entry per deleted day; that is small and needs no clean-up.
- Every reader of the weigh-ins that merges Apple Health data has to pass the deletions to
  `weighInsToSave`; today those are the app's import and the MCP tool.
- Typing a weight by hand on a deleted day works as before; its mark only blocks older imports.

## Alternatives considered

- Deleting on the server too (the `health_weights` rows): the server keeps a short window it sends
  to every device, and the deletion would still have to reach devices that imported the day already.
- A `deleted` flag inside the weight history entry: every reader of the history (chart, averages,
  targets, MCP) would have to learn to skip it.
