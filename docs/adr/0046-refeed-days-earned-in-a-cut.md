# 0046. Refeed days are earned in a cut, saved up and spent

- **Status:** Accepted
- **Date:** 2026-12-23

## Context

A long cut is easier with days at maintenance in between (#446). What was tested in trained people is a
whole week: after every 3 weeks of cut ([Peos et al. 2021](https://pubmed.ncbi.nlm.nih.gov/33587549/),
61 people) or every 2 ([Siedler et al. 2023](https://pubmed.ncbi.nlm.nih.gov/37181269/), 38 women). Fat
loss and muscle were the same as without breaks; in the first there was less hunger, in the second the
tendency to disinhibited eating rose only without breaks. Two refeed days a week rest on one small study
([Campbell et al. 2020](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7739314/), 27 people). No study says
which rhythm is best, so the rule below is a choice, not a finding.

## Decision

- **Rule** (`@core/calculations/refeed.ts`, pure, shared with the MCP server): every 14 days of cut earn 2
  refeed days; refeed days do not count. Up to 7 are saved, more is lost. At most 2 fall within any 7 days,
  except a whole week, which takes all 7. They expire when the phase changes.
- **Stored** are only the switch and the days taken, `refeedOn` and `refeedDays` in the profile's settings,
  which sync as they are. What is saved is worked out by going through the cut day by day, so it cannot
  drift, and a day planned ahead may be paid for by days still to be earned.
- **On a refeed day** `dailyTargets` gives the day's TDEE with the user's manual offset, never less than the
  cut's target; protein and fat stay, the extra is carbs. Every caller that passes a date follows.
- **Weight plan and smart target** expect no loss on refeed days. The smart target is not lowered in the
  7 days after one, since the carbs hold water.
- **Shown:** off by default (Settings → Profile & goals). Taken on Start's phase card, up to two weeks ahead;
  marked in the planner; Claude has `set_refeed_days`. The app says that each day costs about a day, that a
  saved-up week is closest to the studies, and how little stands behind the weekend.

## Consequences

- The count starts at the phase's first day: moving that date changes what is saved. Days taken before are
  kept, also when they are then no longer paid for.
- The end of the phase does not move by itself.

## Alternatives considered

- One day for every 3 days of cut: too often, and untested.
- A week after every 3 weeks, as tested: 7 more on top of days still saved would allow a refeed every third
  day for weeks.
