# 0038. Activity hours by kind of day

- **Status:** Accepted
- **Date:** 2026-12-22

## Context

One set of activity hours stood for every day, so a training day and a rest day had the same calorie
target (#401). The user also wants to change a day quickly when a training is left out.

## Decision

There are three kinds of day: normal, training and rest. Normal keeps the profile's own hours; the
other two have hours of their own, and each weekday is one of the three. This is stored with the
profile's settings as `activityWeek`, with a switch, and off by default.

A day can be made another kind than its weekday, on Start's optional activity card. That is kept in
the day's tracking data as `dayType`, and removed when the day is set back to its weekday's kind.

The target of a day (Start, the planner's day, Claude's check of a plan) uses that day's hours.
Everything that is about no single day (forecast, previews in the settings, the planner's week,
the top of `get_targets`) uses the average over the week.

The rules are in `src/core/calculations/activityWeek.ts`, shared by the app and the MCP server.

## Consequences

- With the switch off nothing changes, and hours that do not make up 24 are never used.
- A day left out changes that day's target only, not the forecast.
- An older version of the app ignores the two fields and works with the normal hours.

## Alternatives considered

- **Six hours for each of the seven weekdays:** 42 values to fill in, and no simple way to say
  "no training today".
- **A fixed number of kcal more on training days:** simpler, but a second way to say how active a
  day is, beside the hours.
