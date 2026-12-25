# 0062. The training card says what today is

- **Status:** Accepted
- **Date:** 2026-12-25

## Context

The hours of a normal, a training and a rest day are entered once in the profile (ADR 0038), and a rhythm decides which day
is which (ADR 0060). Start still asked for the kind of day on the activity card, beside a training card that knew it. A
training left out had to be entered as an activity (#500).

## Decision

- **The training card says how today went:** done as planned with one tap, left out, or trained on a rest day. The last two
  set the day's kind (`dayType`), whose hours come from the profile. Nothing asks for the length of a training.
- **With the training card on Start, the activity card is only for what was done on top.** Without it, it still offers the
  kinds of day, since nothing else would.
- **What was entered on top stays when the kind changes** (`carryOverHours`): the difference to the old kind is laid on the new one.
- **A workout logged with one tap is marked `quick`**, since how long it took is not known. Only such a one can be taken
  back on Start.
- **Starting or logging a workout makes a day that was left out a training day again.**

## Consequences

- A training of another length than usual is still corrected on the activity card.
- A training neither logged nor left out counts as done, as ADR 0061 wants it.

## Alternatives considered

- **Only the everyday hours in the profile, each training adding its length:** the time has to be taken from somewhere, and the
  app cannot know from which activity. The profile's training day answers that once.
