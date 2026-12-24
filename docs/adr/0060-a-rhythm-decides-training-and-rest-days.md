# 0060. A rhythm decides the training and rest days

- **Status:** Accepted
- **Date:** 2026-12-24

## Context

Calories and water go by the kind of each day, which the profile gives per weekday (ADR 0038). A training plan can be a
rhythm that moves through the weekdays (ADR 0059), so the two disagreed. The user wants the rhythm to count (#493).

## Decision

- **While the plan in use is a rhythm, it decides which days are training and rest days**, instead of the weekdays. This
  replaces the last consequence of ADR 0059. A plan by weekdays changes nothing: the profile's weekdays stay.
- **Only with training and rest days switched on in the profile**, since their hours come from there. The profile then
  shows no weekdays to choose, but keeps them for later.
- **A day with a workout is a training day, a past one without is a rest day.** From today on the rhythm is counted on
  from the training that is due. A kind or hours the user gave a day on Start still win.
- **Whatever is about no single day** (forecast, previews, the top of `get_targets`) uses the rhythm's average day.
- `rhythmDaysOf` (`@core/training`) is shared by the app and the MCP server; nothing new is stored.

## Consequences

- A training put off moves the targets of the days after it, also of days whose meals are already planned.
- A due training stays due until it is logged, so without logging, each today counts as a training day.
- Past days keep the targets they had (ADR 0058).

## Alternatives considered

- **Writing the kinds into the days:** they would have to be rewritten with every workout, on every device.
- **Weekdays of a training plan decide as well:** the profile also knows normal days, which a plan does not.
