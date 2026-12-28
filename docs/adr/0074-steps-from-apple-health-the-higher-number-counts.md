# 0074. Steps come from Apple Health too, and the higher number counts

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

The steps card ([ADR 0072](0072-steps-with-cycling-in-their-place.md)) takes the day's steps typed in. Apple Health knows them,
and an iOS Shortcut can send them the way it sends the weight ([ADR 0014](0014-weight-from-apple-health-through-a-shortcut.md)).
A day can then have two numbers. The phone misses steps while it is not carried, so the owner decided that the higher one counts
(#546). But who typed too much must still be able to lower it, and the server keeps sending the same total.

## Decision

- **The Shortcut sends totals of days** to `POST /api/shortcut/steps`, with the import key of the weight: one day, or up to 31 at
  once. It sends the last seven days each time, so that the rest of an evening arrives with the next run. The server keeps one
  total per day (`health_steps`); a newer one replaces it and is never added.
- **The day is the one the phone names.** The date is taken from the text as sent, without converting the time; a time in UTC is
  refused, as it does not say which day it was for the user. So is a day sent twice: those are single samples, not totals.
- **The app takes the higher number.** It keeps `steps`, and beside them the highest total it took note of, `healthSteps`. Only a
  total above that is looked at, and `steps` becomes the higher of the two.
- **So a number changed by hand stays,** also a lower one, until Apple Health has a higher total than before. On a past day that
  is for good; today, walking on brings the phone's total back.
- **The app asks after a sync,** when Start is shown or the app comes back. The steps are a field of the day's record, and a
  device that was away would otherwise push its old water, stress and cycling of that day over newer ones.

## Consequences

- The app never lowers steps by itself. If Apple Health corrects a day downwards, the day has to be lowered by hand; in return a
  day of which the Shortcut only catches a part does no harm.
- A leaked key now lets someone add steps as well as weights, until a new key is made.
- The database creates the new table itself. The path is already past the login, as all of `api/shortcut` is.
- When the Shortcut can run has to be tried on the iPhone: Health is probably not readable while the phone is locked, so opening
  an often used app is the suggested trigger, not a fixed time at night.

## Alternatives considered

- **The later entry wins, as with the weight:** the phone's total would replace a higher typed one the next time it is sent.
- **Both numbers kept, the higher one shown:** nothing could be lowered below Apple Health's total.
- **A record of its own for Apple Health's totals:** no waiting for the sync, but a table on both backends for one number.
