# 0098. Planned phases start by themselves

- **Status:** Accepted
- **Date:** 2027-01-02

## Context

ADR 0034 left the switch to the user, so that the calorie target never changes without a word. In use it looked like a mistake: the
first phase had ended, the second was planned from today, and Start still showed the first (#637). Two sheets were also about the
same thing: one behind the phase's name, which switched the kind and both dates, and the plan behind *Plan*.

## Decision

1. **The next planned phase starts the day after the running one ends,** with its weeks and its goal, from the weight of that day.
2. **It is worked out when the profile is read, not switched at midnight.** `profileOnDay(profile, date, weighIns)` starts every phase
   whose turn has come by a day; `loadUserProfile()` and the server's `loadProfileRecord()` go through it. So it also holds when
   the app was closed for weeks, and for Claude before the app was opened. It is stored with the next change of the profile.
3. **Each day goes by its own phase:** days to come in the planner, and the targets kept for days the app was not opened on.
4. **The phase's name opens the plan.** The sheet that switched the phase is gone.
5. **What was is not changed.** Of the running phase only the end can be moved, to today at the earliest, and its goal (ADR 0092).
   Another phase now means: end the running one and plan one after it, which starts tomorrow.
6. **A phase planned after one that is long over starts today.** The old one went on until then, so its end becomes yesterday
   (`changePlan`). It starts when the plan is closed, so that it can still be changed or removed before.

## Consequences

- With nothing planned, a phase goes on past its end, as before.
- Who chose the wrong kind for the running phase can only end it. Claude's `set_phase` still switches at once.
- Phase dates are stored as noon UTC, so the server, which runs in UTC, reads the same day.

## Alternatives considered

- **Writing the switch at the start of the app:** every reader would depend on that having run first, and two devices would each write.
- **Asking before the switch:** the user has already said when by planning it.
