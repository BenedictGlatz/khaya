# 0037. The weight plan is a line among the weigh-ins

- **Status:** Accepted; replaces where the line of [ADR 0034](0034-weight-forecast-from-phases-planned-ahead.md) starts. Before the phase, see [ADR 0040](0040-the-plan-line-follows-the-average-before-the-phase.md)
- **Date:** 2026-12-22

## Context

The dashed forecast started where the weight curve ended. A weigh-in two kilos off, which water alone
can cause, moved the whole forecast by nearly as much (#398). It also said nothing about whether the
weight follows the plan so far.

## Decision

`weightPlanLine` draws one line at the current phase's pace, from the start of the phase (or the
chart's first day, if later) to today, and on through the planned phases as before.

Its height comes from the phase's weigh-ins of the last 28 days: each is carried to today at the
phase's pace, and the median of them is the planned weight today. A phase with fewer than three
weigh-ins uses the latest five, those before the phase counted without a change.

The line lies behind the curve in the colour of muted text, so the two are told apart.

## Consequences

- One odd day hardly moves the line, and the curve can be read against it: above or below plan.
- The line does not meet the curve's end, and the forecast text names the plan, not today's weight.
- Before the phase began there is no line, since the app does not keep past phases.

## Alternatives considered

- **The mean of the weigh-ins:** a day two kilos off among ten moves it by 0.2 kg.
- **A line fitted to the weigh-ins:** shows what happened, not the plan, and turns with few points.
