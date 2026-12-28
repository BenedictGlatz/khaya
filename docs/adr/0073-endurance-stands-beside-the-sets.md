# 0073. Endurance stands beside the sets: minutes for health, a word at the muscle, no sign on the figure

- **Status:** Accepted, extends [0063](0063-sports-and-exercises-by-time.md)
- **Date:** 2026-12-28

## Context

Boxing, running or climbing demand muscles but hardly build them, and the app only counted sets. So endurance did not show at the
muscles at all. Turning rounds into sets would have been wrong: the app would then have advised to drop the exercises that build the
muscle. Two rounds of design put a sign for endurance on the figure (a wave, a dot, stripes, a rim). Every one of them made the
figure too dense, and a switch between two figures hides one half and reads as either-or, while the WHO recommends both.

## Decision

- **Two values, never mixed.** Sets say whether a muscle grows. Endurance has minutes for the whole week, and at a muscle only a
  rough step: light, medium or high. It never counts as sets, and `muscles` (shares of a set) stays apart from `demands`.
- **What the figure shows follows from the plan** (`planFocus`): sets, as ever; endurance in steps of one neutral tone when no muscle
  gets a set. With both it stays with the sets. There is no setting.
- **With both, endurance is one line** with its minutes against the WHO's 150 moderate or 75 vigorous minutes a week, and a word at the
  muscles, left out for "light". For health the minutes count, not the muscle; which muscle matters for recovery alone.
- **A sport of the user is asked for what the app cannot know:** what it trains, how strenuous it mostly is and, if they like, which
  muscles it demands ("demands it", "strongly"). Its next exercise has the first two already. The app's own sports are filled in.
- **How strenuous a training was** is one tap in the workout and stored only when it differs.
- **Two trainings in a row** that demand the same muscle a lot, one of them by endurance, get one calm hint above the schedule.
  Closed, it stays away (`training_tired_closed`, on the device).
- **No figure of a load is ever shown,** as there is none to rely on. The steps, the demands of the app's own exercises and when the
  hint comes are assumptions, marked as such in `endurance.ts`, `backToBack.ts` and `exerciseLibrary.ts`.

## Consequences

- A plan with strength alone looks and works as before.
- A sport of the user from before counts as endurance of medium effort until they say otherwise, when it goes by minutes or rounds.
- What rests on studies has its note and sources under "show studies" (`StudyNote`); the list with what was checked is in
  [`docs/design/endurance-briefing/ergebnis.md`](../design/endurance-briefing/ergebnis.md).
- Effort in the log is only recorded, for the user and Claude. It does not change the plan's week.

## Alternatives considered

- **A sign on each muscle:** see above; on 150 points it is noise.
- **Two figures side by side:** calmer, but twice the drawing for a value that is one number.
- **A switch above the figure:** half of it is always out of sight.
- **One load score for sets and endurance:** an invented precision, and it would tell people to train less for the wrong reason.
