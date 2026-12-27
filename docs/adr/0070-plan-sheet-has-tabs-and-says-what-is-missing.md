# 0070. The plan's sheet has tabs, and one says what the plan lacks

- **Status:** Accepted, the schedule's part superseded by [0071](0071-a-day-is-a-key-and-a-rhythm-starts-on-a-date.md)
- **Date:** 2026-12-27

## Context

The sheet with the training plan was a line of four steps: plan, schedule, day, exercises. A plan is made once and then changed
in one place or another, so steps suggested an order that is not there. And nothing in the sheet said whether the plan trains
every muscle enough: that was only on the page with the weekly sets, away from where exercises are added.

## Decision

- **Three tabs side by side: Plan, Schedule, Muscles.** A training and the exercises to add open from the schedule, with an
  arrow back; the tab leads back too. A sideways swipe turns to the tab beside the one shown, not from an open training.
- **In the schedule a tap on a training opens it.** By weekdays the arrows beside a day choose its trainings, and trainings
  without a weekday are listed below. In a rhythm a tap on a day's number makes it today, which the name did before.
- **The tab "Muscles" carries the number of parts that are not at their best range,** and it follows every change at once.
- **More than the best range has a status of its own, `high`, "potentially too much".** It is a hint, not a warning: the
  ranges are averages, and some do well with more.
- **Suggestions are worked out on the device** (`core/training/planAdvice.ts`), without a server or Claude: one exercise after the
  other that closes most gaps at once, into the training that already works these muscles, and for a part with too many sets
  one exercise with fewer or none, as long as no other part then lacks some. What was followed keeps its place, to take it back.
- **Orange says too little, blue too much, the accent that it fits.** Where the user's accent is close to orange or blue, pink
  takes that colour's place (`figureColors.ts`). "Too little" is striped too, so that it can be told without its colour.

## Consequences

- The open training is a draft that is stored a moment later. The tab and the suggestions work on the plan with that draft, and
  a change to the open training has to go through it.
- A training without a weekday still counts once a week, as before.
- The colours are chosen by the hue of `colors.primary`, so a new accent needs nothing.

## Alternatives considered

- **The trainings themselves as tabs:** quick to switch, but confusing with five of them.
- **No tabs, only an arrow and a title:** most room, but nobody sees what else there is.
- **Red for too much:** looks like a mistake, which it need not be.
- **Asking Claude for suggestions:** needs a network and an account, and the arithmetic is simple.
