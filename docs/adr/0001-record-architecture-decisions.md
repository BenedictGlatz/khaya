# 0001. Record architecture decisions as ADRs

- **Status:** Accepted
- **Date:** 2026-12-13

## Context

The project is developed AI-first: most changes are made by Claude Code sessions that start without
memory of earlier conversations. Decisions that only live in a chat are lost, and a new session may
undo them because it cannot see why they were made.

## Decision

Significant decisions are written down as Architecture Decision Records in `docs/adr/`, in the
short Context / Decision / Consequences form. "Significant" means: it changes the architecture, adds
an outside service or dependency with lasting effects, or is something a newcomer would plausibly
undo.

## Consequences

- A session reads the ADR index before proposing structural changes.
- Settled questions stay settled unless new information appears; then a new ADR supersedes the old.
- Small cost: a page of writing per decision.
