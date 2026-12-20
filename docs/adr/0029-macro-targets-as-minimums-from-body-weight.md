# 0029. Macro targets are minimums worked out from the body weight

- **Status:** Accepted; the protein per kg amended by [0031](0031-protein-per-kg-as-a-setting.md)
- **Date:** 2026-12-20

## Context

The app split the calorie target into fixed shares: 30 % protein, 45 % carbs, 25 % fat. That ties
the protein to the calories, not to the body: in a cut, when protein matters most to keep the
muscle, the target fell with the calories. The 45 % of carbs read as an amount to reach, although
the recommended minimum of carbs (about 130 g a day, the brain's glucose) is far lower, and the
rest of the calories can come from any macro.

## Decision

The three targets are minimums (#318), worked out in `calculateMacros(targetCalories, weightKg,
phase)`:

- **Protein:** g per kg of body weight by phase (`PROTEIN_GRAMS_PER_KG`): 2.0 in a bulk and in
  maintenance, 2.2 in a cut, within the usual 1.6–2.2 g/kg of body weight.
- **Fat:** 1 g per kg of body weight (`FAT_GRAMS_PER_KG`) while the body fat is unknown. Once the
  body fat is known (#319) it becomes 1 g per kg of fat-free mass.
- **Carbs:** the recommended minimum of 130 g (`MINIMUM_CARBS_GRAMS`), or only what the calories
  leave after protein and fat when that is less.

The app shows each target as "≥ X g". Claude's `get_targets` says the macros are minimums; its rule
for a planned day (protein at least the target, calories within the tolerance) is unchanged.

## Consequences

- Protein follows the body, and rises in a cut instead of falling.
- A day is no longer told to eat a fixed share of carbs; the calories left over are free.
- A very low calorie target with a heavy body can leave no carbs at all; the target then says 0.
- #319 will swap the body weight for the fat-free mass where the body fat is known.

## Alternatives considered

- Keep the fixed shares: protein would still fall in a cut.
- Protein per kg of fat-free mass from the start: the app does not know the body fat yet (#319).
- Carbs as all calories left over: reads as a target to reach, not the minimum the body needs.
