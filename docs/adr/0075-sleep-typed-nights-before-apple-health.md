# 0075. Sleep is one night per day, and a typed night counts before Apple Health's

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

Khaya should know how long and how regularly the user sleeps (#530); a longevity score is to use it later. The owner decided that
the times come from Apple Health through an iOS Shortcut, as the steps do ([ADR 0074](0074-steps-from-apple-health-the-higher-number-counts.md)),
and that each night can also be typed or corrected. Apple Health has no nights, only samples that overlap: in bed, awake, core,
deep and REM sleep, possibly from several apps. And with sleep, unlike with steps, the higher number is not the better one.

## Decision

- **A day has one night, the one the user woke up from that day.** It is two local clock times, `asleep` and `awake`; when the
  second is earlier on the clock, midnight lay between. Duration and regularity are worked out from them, never stored.
- **What was typed and what Apple Health says are kept apart,** as `sleep` and `healthSleep` in the day's tracking data. The typed
  night counts. Once it is removed, Apple Health's shows again at once, also offline.
- **The server puts the samples together** (`server/sleepNights.ts`) and keeps only the nights. In bed and awake are left out when
  the Shortcut sends the kinds, by their English and German names. Sleep with at most two hours awake in between is one block; the
  longest block that ends on a day is its night, so naps do not count.
- **The minutes really asleep** are stored too (`minutes`) when the kinds were sent. They then count as the night's length.
- **A newer version of a night replaces the older one,** except for the oldest night of a request: the seven days may begin in the
  middle of it, so it only replaces a shorter one.
- **Regularity is the average deviation** of the times of falling asleep and waking up from their own average over the last seven
  nights, from three nights on. The average is taken on the circle of the day, so 23:30 and 00:30 lie around midnight.
- **Days and times are the phone's own.** A time in UTC is refused, as with the steps, and the app asks only after a sync.

## Consequences

- The card compares nights with each other and states the deviation; it has no goal and does not rate a night.
- On a phone set to another language than English or German, time in bed counts as sleep until its words are added.
- A typed night over a change of the clocks is an hour off. Apple Health's is right when it has the minutes.
- After a journey, the phone writes earlier nights in its new time zone, and the last seven move with it.
- The calorie calculation still takes the hours of sleep from the profile. Whether it should follow the measured ones is open.
- What the Shortcut sends has to be tried on an iPhone: the names of the kinds, and whether times come with their offset.

## Alternatives considered

- **One field with a mark of where it came from:** after removing a typed night, Apple Health's would be missing until the next sync.
- **The longer night counts, as with the steps:** a night that Apple Health has too long could not be corrected.
- **The single samples stored:** exact, but hundreds of records a week for two times and a sum.
