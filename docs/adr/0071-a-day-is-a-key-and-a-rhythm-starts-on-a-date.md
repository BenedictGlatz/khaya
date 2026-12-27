# 0071. A day of the plan is a key, a rhythm starts on a date, and the first plan has an introduction

- **Status:** Accepted, supersedes the part of [0070](0070-plan-sheet-has-tabs-and-says-what-is-missing.md) about the schedule
- **Date:** 2026-12-27

## Context

In the schedule a pair of arrows beside each day chose its trainings. They read as "sort", and every other sign tried in their
place looked crowded seven times over. In a rhythm a tap on a number made that day today, which only a hint explained, and nobody
could see on which weekdays the days would fall. And a new user met an empty sheet with three tabs.

## Decision

- **The day itself is a key.** Left the day, to choose its trainings; right the training, to open it. No signs. Today is the one
  key in the accent. The numbers of a rhythm are the same keys.
- **The choice grows out of its key,** one outline with it, to the right where the training stood (`DayChoice`). So it needs no
  heading. It opens down, up for the last days, and slides up only as far as needed where neither fits. The other days turn pale and
  can still be pressed. The accent marks only what is chosen, not the frame. In a rhythm it also sets the rest days.
- **A training can be made without a day,** from a button that is always there. It is not listed on its own: each day's choice has it.
- **A rhythm starts on a date** (`rhythmFrom.isStart`). A date to come means that nothing is due before it. Below it stand the next
  two weeks. This replaces "make this day today".
- **An exercise shows its muscle close up, in the colour of the week,** without words: it is a pointer to the tab "Muscles".
- **The first plan has an introduction in four steps,** in which the user makes that plan rather than reading about it. Which step
  it is follows from where the sheet is and what the plan has (`introSteps.ts`), so leaving and coming back needs nothing stored but
  "begun" and "over", on the device (`training_plan_intro`). Who has a plan sees one hint instead.

## Consequences

- A plan whose trainings have no weekday, such as an example plan, shows a week of rests until a day is tapped.
- `rhythmStepOn` can be null for a plan with days: before its rhythm starts.
- What the introduction points at is marked with `IntroTarget`, in views that do not depend on it otherwise.
- `BottomSheet` takes an `overlay`, as nothing outside a modal can lie over it.

## Alternatives considered

- **A plus, a pencil, or both beside each day:** seven more signs, and two of them for one thing.
- **A menu below the key, or inline between the days:** covers the next days, or moves all of them.
- **An accent outline around the open day:** draws the eye to a frame instead of to what is chosen.
- **A list of trainings without a day:** one more section to explain something the choice already says.
