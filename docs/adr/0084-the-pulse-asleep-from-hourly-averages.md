# 0084. The pulse asleep comes from hourly averages, matched with the nights on the server

- **Status:** Accepted
- **Date:** 2027-01-01

## Context

The heart card (#556) goes by the pulse during sleep. Apple Health has no such value, only the heart rate of the whole day, and
an iOS Shortcut can filter by day but not by the hours slept. Single samples of a week are thousands.

## Decision

1. **The Shortcut sends the heart rate grouped by hour** for the last seven days to `POST /api/shortcut/heart`, with the watch's
   estimates of the cardio fitness if wanted. Single samples work too: the server averages them by the phone's own hour.
2. **The server keeps the hours** (`health_pulse`) and works a night's pulse out when the app asks (`GET /api/imported-heart`),
   from the hours that lie wholly within the night of `health_sleep`. So it does not matter which Shortcut ran first. With fewer
   than two such hours, or without the night, there is no value rather than a guess.
3. **The app keeps one value a day** in the day's tracking data: `healthPulse`, `healthCardio`, and `restingPulse` for one counted
   by hand. The two kinds of pulse are never mixed: with a night in the last four weeks the nights count, else those by hand.
4. **The level is the average of four weeks**, against a range for each kind: up to 60 asleep, below 70 at rest. The first four
   weeks only measure. `heartShare()` turns it into the points: all in the range, while measuring, or with regular training.
5. **Regular training is 80 % of what was planned in four weeks** (`trainingRegularity()`), the same rule the points of a rest day
   follow. The card shows the share with a mark at 80 % and says what the mark is for.

## Consequences

- The Shortcut for the sleep is needed as well. The settings say so.
- 60 asleep is the upper end of what is usual, not a limit from a study. The study note says so.
- The cardio fitness is shown but does not change the points: there is no range by age and sex yet.
- Blood pressure is not on the card. It needs a cuff and gives no points.
