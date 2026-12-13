# Fit Fuel docs

Everything about where the project stands and where it is going. Written for humans and for Claude
Code sessions alike: a session starts with no memory, so what is not written here is lost.

| Read | When |
|---|---|
| [roadmap.md](roadmap.md) | You want to know the plan: milestones M0–M7 and what "done" means for each |
| [next-steps.md](next-steps.md) | You are about to start work: the queue of concrete next tasks |
| [architecture/](architecture/) | You need the big picture: Mermaid diagrams of the system, app layers, data model, Claude integration and iOS delivery |
| [adr/](adr/) | You are wondering why something is built the way it is, or want to change it |
| [best-practices.md](best-practices.md) | You want the short version of every practice this codebase follows, and why |

How to *work* in the code (commands, conventions, hard rules) is in [`../CLAUDE.md`](../CLAUDE.md).
Testing details are in [`../TESTING.md`](../TESTING.md).

## Keeping it true

- A change that alters the architecture updates the matching diagram in the same commit.
- A finished task is removed from `next-steps.md` in the same commit; milestones are ticked in
  `roadmap.md`.
- A new significant decision gets an ADR before or with the code, not after.
