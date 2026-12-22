# 0035. The caffeine card suggests a bedtime from a half-life and a threshold

- **Status:** Accepted
- **Date:** 2026-12-22

## Context

An optional card on Start logs caffeine and suggests the earliest bedtime (#332). That needs two
numbers: how fast the body breaks caffeine down, and how little may be left at bedtime. The issue
assumed about 5 h and about 50 mg, to be checked against sources.

- **Half-life:** about 5 h on average in healthy adults, but 1.5 to 9.5 h from person to person
  ([Institute of Medicine](https://www.ncbi.nlm.nih.gov/books/NBK223808/)). Oral contraceptives
  make it clearly longer ([7.9 h against 5.4 h](https://pubmed.ncbi.nlm.nih.gov/4029248/)).
- **Threshold:** we found no agreed amount. A review of 24 studies
  ([Gardiner et al. 2023](https://pubmed.ncbi.nlm.nih.gov/36870101/)) gives cut-off times instead:
  107 mg at least 8.8 h before bed, 217.5 mg at least 13.2 h. With a half-life of 5 h, that leaves
  32 mg and 35 mg.

## Decision

- Each intake halves once per half-life (`@core/calculations/caffeine.ts`), and all of them add up.
  It counts in full at once; the time until it is absorbed is left out.
- The defaults are 5 h and **35 mg**, not 50 mg: 50 mg would allow bed 5.5 h after 107 mg, well
  before the review's cut-off. Both are synced settings (2–10 h, 10–100 mg).
- The bedtime is when the sum has fallen to the threshold, rounded up to five minutes. The card
  calls it an estimate.
- The usual amounts per drink are [EFSA's](https://www.efsa.europa.eu/en/topics/topic/caffeine);
  pre-workout is a common serving of 200 mg.
- An intake is kept in the `daily_data` of its local day as `caffeineIntakes`, like water and
  stress, so it needs no new table and syncs with the day. The last three days count.

## Consequences

- The card works offline and follows a changed setting for past intakes too.
- Two devices that log on the same day while offline conflict as one day's record, as with water.
- The same review found no cut-off for a cup of tea (47 mg), while the card asks for about 2.5 h
  after one. We accept being careful there.

## Alternatives considered

- **Fixed cut-off times per drink:** they do not add up over several drinks or follow a person's
  half-life.
- **A model with absorption:** more exact in the first hour only, which hardly moves the bedtime.
