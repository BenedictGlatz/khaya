# 0040. The plan line follows the average weight before the phase

- **Status:** Superseded by [0041](0041-the-plan-line-is-straight.md); added to [ADR 0037](0037-the-weight-plan-is-a-line-among-the-weigh-ins.md)
- **Date:** 2026-12-22

## Context

The dashed line began with the current phase, since the app keeps no past phases. In a chart that
begins earlier it was cut off, and the user wants it through the whole chart (#417).

## Decision

From the chart's first day to the start of the phase the line follows the average weight: a point
every four weeks, the median of the weigh-ins up to two weeks around it. It meets the plan on the
phase's first day. From there on nothing changes.

## Consequences

- The line has no gap, in the month and in the year.
- Its first part shows what was, not what was planned.

## Alternatives considered

- **The current pace carried back:** half a year before a bulk it would lie many kilos off, and
  stretch the chart.
- **Keeping past phases:** the true plan of that time, but nothing is recorded for the past so far.
