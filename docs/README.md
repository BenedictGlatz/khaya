# Khaya docs

Everything about where the project stands and where it is going. Written for humans and for Claude
Code sessions alike: a session starts with no memory, so what is not written here is lost.

| Read | When |
|---|---|
| [roadmap.md](roadmap.md) | You want to know the plan: milestones M0–M7 and what "done" means for each |
| [GitHub Issues](https://github.com/BenedictGlatz/khaya/issues) | You are about to start work: the queue of concrete tasks, grouped by milestone |
| [guides/development-workflow.md](guides/development-workflow.md) | You want to make a change or release a version: issue → branch → PR → merge → tag |
| [guides/testing.md](guides/testing.md) | You want to test: automatic tests, end-to-end, and trying the app by hand with a checklist |
| [guides/web-hosting.md](guides/web-hosting.md) | You want the app in the browser on any device, behind the owner-only login: Cloudflare Pages and Access setup |
| [use-cases/](use-cases/) | You want to know what people and Claude can do with the app, today and planned |
| [architecture/](architecture/) | You need the big picture: Mermaid diagrams of the system, app layers, data model, Claude integration and iOS delivery |
| [adr/](adr/) | You are wondering why something is built the way it is, or want to change it |
| [design/training-briefing/briefing.md](design/training-briefing/briefing.md) | You want the brief for Claude Design on the Training screens and the pantry switch, with screenshots (in German) |
| [design/endurance-briefing/briefing.md](design/endurance-briefing/briefing.md) | You want the brief for Claude Design on telling endurance from strength on the muscles, with screenshots (in German) |
| [best-practices.md](best-practices.md) | You want the short version of every practice this codebase follows, and why |

How to *work* in the code (commands, conventions, hard rules) is in [`../CLAUDE.md`](../CLAUDE.md).


## Keeping it true

- A change that alters the architecture updates the matching diagram in the same commit.
- A finished task is an issue closed by its PR (`Closes #n`); milestones are ticked in
  `roadmap.md`.
- A new significant decision gets an ADR before or with the code, not after.
