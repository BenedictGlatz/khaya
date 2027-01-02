# 0092. A phase can have a goal of its own

- **Status:** Accepted
- **Date:** 2027-01-02

## Context

The calories of a phase came from one percentage per kind of phase in the settings. Before a competition a single cut should go further,
or end at a certain weight, and the app should say when that is too fast ([#611](https://github.com/BenedictGlatz/khaya/issues/611)).

## Decision

- **A goal is what the user set last:** a weight at the end, or calories in % of the TDEE. Only that is stored; the other one follows,
  also when the length changes. Without a goal the general percentage counts, as before.
- **It lies with its phase:** `plannedPhases[].goal` and, for the running phase, `phaseGoal` with the phase, the day it was set and the
  weight of that day. Starting a planned phase takes its goal along; switching to another phase drops it (`phaseSwitch.ts`, which the app
  and Claude's `set_phase` share). A goal noted for another phase is ignored, since an older version may have left it there.
- **A goal weight is a straight line** from the day it was set to the end of the phase. The daily calories therefore do not jump with each
  weigh-in. It starts from the median of the latest weigh-ins. Moving the end, or changing the goal, starts a new line today.
- **One place turns it into kcal,** `phaseTargetCalories` (`ownGoal.ts`): the daily target, the planner, the forecast, `get_targets` and the
  sheet all ask it. A goal weight says itself what to eat, so the manual offset of the profile does not count there.
- **The limits:** never below `MINIMUM_TARGET_CALORIES`, nor further than 50 % from the TDEE. The sheet then says which weight comes of it.
- **The smart target aims at the goal's pace** in place of the one set for the phase, and goes on adjusting. It starts over when the goal
  changes and looks only at weigh-ins since then, so its first word comes after two weeks.
- **The judgement:** a cut is good at 0.5 to 1 % of the body weight a week (Helms 2014, PMC4033492), a bulk at 0.25 to 0.5 % (Iraki 2019,
  PMC6680710). Faster can still be planned; the app offers more weeks or a nearer weight.
- **The sheet stores with its button,** unlike other forms (ADR 0053): each tap on the way would change today's target.

## Consequences

- No new table or record; backup and sync carry it with the profile. A device still on an older version goes by the general percentage,
  and drops the goals of planned phases if it changes the plan.
- Who is behind the plan does not get fewer calories by themselves; the smart target or a new goal does that.
- Refeed days put the goal off by about a day each, as before.

## Alternatives considered

- **Working the calories out from today's weight each day:** near the end a kilo of water would halve the target.
- **Storing the kcal:** they would no longer follow the weight, the activity or another length.
