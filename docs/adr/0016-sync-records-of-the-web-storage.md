# 0016. The sync moves records of the web app's stored entries, found by comparing with the last synced state

- **Status:** Accepted
- **Date:** 2026-12-14
- **Amends:** [0013](0013-every-users-data-in-the-cloud-local-first.md), point 5 and its consequence for the native app

## Context

ADR 0013 keeps every user's data in D1 and a synced copy on each device, with ADR 0003's rules:
UUIDs, `updated_at` on every row, soft deletes, pull then push. Issue #96 read that as a schema
migration of all 12 tables on both backends. Three facts make that the wrong cut:

- Only the web app can sync. The native app cannot pass the Access login (ADR 0013, consequences),
  so a native migration would be work for a sync that does not happen.
- The web backend does not have rows: it keeps each collection as one AsyncStorage entry
  (all ingredients in one text, the meal plans as one date → day map). Every write site replaces a
  whole entry. Tracking single rows there means rewriting every web storage module.
- The backup already treats the web data generically: every `@fit_fuel_` key except the migration
  flags, as stored text. Restore and Clear all data write those entries directly.

## Decision

1. **The unit of sync is a record of a stored entry.** List entries (ingredients, dishes, week
   presets) are split one record per item, by its `id`; map entries (weight history, daily data,
   meal plans) one record per key, mostly a date; every other entry (profile, settings, snack slots
   per day) is one whole record. `src/core/sync/records.ts` splits and joins. An entry that cannot be
   split safely (unreadable, or items without an id) stays whole, so nothing is lost. Items that
   share an id (older versions could give two items one id) each keep a record, the later ones as
   `<id>~2`, `<id>~3`: a list kept whole would lose another device's change to one of its items,
   since item records win over a whole one (#224).
2. **Ids stay as they are.** Web ids are the time of creation in milliseconds (`nextId`), presets add
   a random suffix: two devices would have to create an item in the same millisecond to collide. The
   references between dishes, ingredients and meal plans therefore keep working unchanged. No UUIDs.
3. **Local changes are found by comparison, not by hooks.** The sync keeps a shadow copy of the
   records as last synced. Records that differ from it are the device's changes, whichever code wrote
   them (a form, Restore, Clear all data). A change is dated when the sync first notices it, and the
   sync looks every few seconds while the app is open.
4. **Newer wins per record; deletions are tombstones.** The server keeps a removed record with
   `value = NULL` and its time, so other devices remove it too. A local change older than the server's
   version of the same record loses.
5. **The server stores records, not tables:** one D1 table `sync_records (user, data_key, part, value,
   updated_at, seq)`, with a per-user counter for `seq`, the cursor a device pulls from. A push writes
   all its records in one statement over `json_each`, since the free plan allows 50 queries per
   function call.
6. **The native app stays local-only.** `applyDataEntries` exists on both backends (platform parity)
   but does nothing on native. If native ever gets a sign-in, it needs a mapping of its tables to these
   records; the record format is the contract.

## Consequences

- No change to the stored formats, the backup format or any screen: the sync sits beside the
  storage layer and uses `exportAllData` and `applyDataEntries`.
- Restore and Clear all data on a synced web app reach the account as well: what they remove is
  removed everywhere. The settings texts say so.
- Two devices editing the same record between syncs: the later edit wins, the other is lost. For one
  person with a phone and a PC this is rare; different records never conflict.
- The shadow copy doubles the space the data takes in the browser (kilobytes for typical use).
- For Claude over MCP (ADR 0002), the server reads and writes the same records; it has to know the
  entry formats the web backend uses, which become a contract to keep stable.

## Alternatives considered

- **Migrate all 12 tables on both backends to UUIDs and soft deletes (issue #96 as written).** Most of
  the work would be for native, which cannot sync, and every web module would need rewriting.
- **Sync whole entries.** Simplest, but an ingredient added on each of two devices would overwrite
  the other one.
- **Mark changes in every write function.** Easy to forget in a new write path, and Restore and Clear
  write entries directly; the comparison catches everything.
