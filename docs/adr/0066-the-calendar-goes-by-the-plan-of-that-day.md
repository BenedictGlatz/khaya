# 0066. The training calendar goes by the plan of that day

- **Status:** Accepted
- **Date:** 2026-12-26

## Context

A calendar shows which trainings were done and which were missed. Plans change, and only the current one was stored:
moving a training from Monday to Tuesday would have marked all past Mondays anew (#508).

## Decision

- **Every change of the schedule is kept with the day it began,** in the setting `training_plan_history`: names, weekdays,
  rest days and order, without the exercises. Several changes on one day leave one version.
- **It is written whenever the plans are loaded,** not only when the app saves one: another device or Claude may have
  changed the plan.
- **A device without any plan starts no history,** so that a new one cannot replace the synced history before its first sync.
- **Days before the first version are neutral** unless something was trained.

## Consequences

- The history is one record of the sync and part of the backup, as every setting. When two devices change it at once, the
  later one wins.
- The calendar can tell nothing about missed trainings from before this change.

## Alternatives considered

- **Storing the status of every day:** it would have to be written on days the app is not opened.
- **Judging the past by the plan of today:** simple, and wrong after every change.
