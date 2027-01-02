# 0032. A smart calorie target moves the daily target from the weight trend

- **Status:** Accepted; a phase's own goal sets the pace instead, see [ADR 0092](0092-a-phase-can-have-a-goal-of-its-own.md)
- **Date:** 2026-12-20

## Context

The calculated target rests on estimates (BMR formula, activity hours). A person's real energy
use can differ by a few hundred kcal. The weigh-ins show the real balance: a kg of body weight is
about 7700 kcal. Stress makes the body hold water, which the scale reads as weight (#317). That
makes the weight look too high in every phase, so a tracker would wrongly cut calories.

## Decision

`@core/calculations/smartTracker.ts`, pure and shared by the app and the MCP server (#316):

- **Modes:** off (default), ask first, automatic. They are kept as `settings.smartTracker` with
  the profile and synced.
- **Pace per phase:** per week, in % of the body weight or in kg, as the user chooses. The other
  unit and the kcal a day are shown beside it. Defaults: cut −0.5 %, bulk +0.25 %,
  maintenance +0.05 %.
- **Trend:** a weighted straight line through the weigh-ins of the last 21 days. It needs at least
  6 weigh-ins spanning 14 days. A weigh-in on a day rated stress 4–5 counts half.
- **Step:** (pace − trend) × 7700 / 7 kcal a day, rounded to 10. Differences under 50 kcal are
  noise. A step is at most ±150 kcal, at most once every 7 days, and the total is at most
  ±800 kcal. A turned-down suggestion waits 7 days too.
- **Stress:** if the last seven days average 4 or more, the target is not lowered. A day that was not
  rated counts as 3, so that only unusual days need a tap (2026-12-26; before, only rated days counted).
  Raising it stays allowed, since the water hides a too-fast loss rather than faking one.
- **Applying it:** the change is its own value (`adjustment`, tied to its phase), added to the
  manual offset before the 1200 kcal floor. Switching the phase (on Start, or through Claude's
  `set_phase`) drops it, so the new phase starts from its calculated target.
- **On Start:** a note under the phase card. Asking first, it gives the reason (the real pace and
  the one aimed at) and offers *Change* or *Not now*. Automatic, it makes the change when Start
  opens and says so until the user has read it (`unseenChange`). After a stressful week it explains
  why the target stays.
- No fixed "water kg" is subtracted on stressful days: the amount differs from person to person.

## Consequences

- `dailyTargets` includes the change, so Start, the planner and Claude's `get_targets` all use the
  adjusted target.
- The trend reacts slowly, by design: at most 150 kcal a week keeps one heavy weekend from
  steering the target.

## Alternatives considered

- Estimating the expenditure from logged intake (as some apps do): the app knows planned and ticked
  meals, not what was really eaten.
- Changing the target daily: chases water and noise.
