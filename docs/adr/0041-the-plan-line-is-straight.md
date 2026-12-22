# 0041. The plan line is straight

- **Status:** Accepted; supersedes [ADR 0040](0040-the-plan-line-follows-the-average-before-the-phase.md)
- **Date:** 2026-12-22

## Context

Before the phase the dashed line followed the average weight. After a cut that made it fall, while the
bulk it stands for should rise. The user reads the line as "how much to gain on average this month" (#419).

## Decision

The line is one straight line at the current phase's pace. It reaches back a month, or to the start of
the phase if that is longer ago, and never before the chart's first day. Its height comes from the
weigh-ins as [ADR 0037](0037-the-weight-plan-is-a-line-among-the-weigh-ins.md) says. It only bends in
the future, where a planned phase has another pace.

## Consequences

- In the month the line runs through the whole chart and shows the direction of the phase.
- Right after a change of phase its first part is no record of the past: the curve is.
- In the year it covers only the last part of the chart.

## Alternatives considered

- **Straight through the whole year:** a bulk's pace carried back a year lies many kilos off and
  squeezes the curve.
