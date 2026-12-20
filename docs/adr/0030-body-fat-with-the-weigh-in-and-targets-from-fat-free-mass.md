# 0030. Body fat is kept with the weigh-in of its day, and the targets use the fat-free mass

- **Status:** Accepted; the protein per kg of fat-free mass replaced by [0031](0031-protein-per-kg-as-a-setting.md)
- **Date:** 2026-12-20

## Context

The targets knew only the body weight ([ADR 0029](0029-macro-targets-as-minimums-from-body-weight.md)).
Two people of the same weight can carry very different amounts of fat, and the energy a body
burns at rest and the protein it needs follow its fat-free mass, not its fat. The body fat comes
from a smart scale through Apple Health, a tape measure, a skinfold caliper or is typed in (#319),
mostly on a day the user also weighs in.

## Decision

- A body fat value is kept **with the weigh-in of its day**: `WeightRecord.bodyFat` holds
  `{ percent, source }`, where `source` is `manual`, `health`, `tape` or `caliper`. Native adds
  the columns `body_fat` and `body_fat_source` to `weight_history`; the web keeps it in the same
  record, so the sync, a deletion and moving a weigh-in to another day take it along.
- Saving a weight without saying anything about the body fat keeps the day's body fat; `null`
  removes it. A new weight from Apple Health or the dialog on Start therefore does not wipe a
  caliper value of the same morning.
- The targets use the body fat of the **latest weigh-in that has one, if it is at most 90 days
  old** (`currentBodyFat`). Then:
  - BMR by **Katch–McArdle** (370 + 21.6 × fat-free mass) instead of Harris–Benedict.
  - Protein **2.4 g per kg fat-free mass** in a bulk and in maintenance, **2.7 g** in a cut: the
    same intake as 2.0 / 2.2 g per kg body weight at a usual body fat, within the 2.3–3.1 g/kg of
    fat-free mass recommended in a cut.
  - Fat **1 g per kg fat-free mass**.
- Without a recent body fat everything stays as in ADR 0029.

## Consequences

- One place keeps a day's body composition, and no new table, sync key or deletion list was needed.
- A body fat cannot be stored for a day without a weigh-in. Measuring body fat without stepping on
  a scale is rare, and the fat-free mass needs the weight anyway.
- Different methods disagree by several percent; the latest value counts whatever its source, and
  the list shows the source next to it.
- Apple Health and the tape and caliper calculators fill the same field in later changes.

## Alternatives considered

- A table of its own for body fat: a second sync key, a second deletion list and a join, for
  values that almost always share their day with a weigh-in.
- The latest body fat however old: a value from last year would quietly steer today's targets.
- An average of the methods: hides which measurement the targets rest on.
