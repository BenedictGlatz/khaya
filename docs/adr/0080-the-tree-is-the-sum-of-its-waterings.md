# 0080. The tree is the sum of its waterings, and each device plays what it has not shown

- **Status:** Accepted; the card on Start is now the scene itself, see [ADR 0096](0096-the-tree-is-watered-on-start.md)
- **Date:** 2026-12-31

## Context

A seed is chosen once, points of each day water it, and its height never falls (#563). The data lives on several devices that can be
offline, and the sync lets the newer change of a record win ([ADR 0016](0016-sync-records-of-the-web-storage.md)). One stored height
would lose a watering whenever two devices water before they sync. A new stage is a reward and must be seen. What a day earns comes
later from the score (#564), and may still change afterwards.

## Decision

- **Records that add up.** `tree_waterings` holds what one device poured on one day, by day and device: only that device ever changes
  the record, so two of them never overwrite each other, and a year has a few hundred records, not one for every tap.
  `tree_plantings` holds a planting by device, `tree_points` the points by day.
- **`treeOf` in `@core/tree` adds them up.** Height is everything poured, today is what was poured on today's date, and what waits is
  everything earned less everything poured, never below nothing. Points do not expire.
- **A correction never shrinks the tree.** If a day earns less than was poured, or two devices offline poured the same points,
  the height stays, and the next points earned make up for it.
- **The first planting counts.** `plantSeed` does nothing when a seed is planted. Should two devices plant offline, all of them agree
  on the earlier one. An unreadable record is reported and never taken for "nothing planted".
- **The day is the local day of watering,** by the clock and time zone of the device that pours.
- **Each device remembers the height it last showed** (`@app_tree_shown`, with a made-up `@app_device_id`; neither is synced nor in a
  backup). If the tree is higher when the page opens, it starts at the height last shown, waits until the page is at rest, and
  grows there once by itself. That is calmer than waiting for a tap: the number would be wrong until then. A tap before that
  pours the waiting points in the same movement. The height is noted when the movement has ended, so one that was
  interrupted is played again. A device that never showed the tree takes it as it is.
- **The page `Tree`** shows the seed choice until a seed is planted, then the tree. The choice is drawn in React Native, so it is the
  same on every platform; it follows the approved preview, whose drawings `scripts/tree/exportSeedChoice.js` takes over. The sack
  is drawn in layers (`Sack.tsx`, `sack.generated.json`), each tied and open, so the seeds rise between its inner side and its front wall.
- **Its card on Start leads there** (#563, step 4): the sack until a seed is planted, then the tree as a still picture in a low window,
  with the points that wait. The card is on for everybody, at the top, and can be moved, made small or switched off like the others.

## Consequences

- The three tables and entries are new; no existing data is read or changed. Clear all data and a restored backup cover them, and
  an older backup restores an older, lower tree, as it restores everything else.
- `savePointsOfDay(date, points)` is all the score has to call, also for an earlier day.
- A device that forgets its id, because the browser's storage was cleared, gets a new one and goes on beside its old records.
- The sync has to know the new entries as maps (`MAP_KEYS`) on every device before one of them writes. They
  come a step before the page can be reached, for that reason too.
- The pages look the same in light and dark mode, like the drawings; only the bar and the back button follow the theme.

## Alternatives considered

- **One height, the higher one wins:** two devices offline on the same day would count only one of them.
- **One record per watering:** the same sum with many times the records, over decades of use.
- **Waterings that name the day whose points they pour:** the same points could not be poured twice, but a watering would become a
  list of days, for a case the next day's points settle by themselves.
- **Growth from elsewhere only at the next tap:** nothing moves by itself, but until then the page shows an old height.
