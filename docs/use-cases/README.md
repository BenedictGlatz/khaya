# Use cases

What people (and Claude) do with Fit Fuel, one diagram per area of the app. Read them to see what
exists, what is planned and who does what, before going into the code or the
[architecture](../architecture/README.md).

| Diagram | Covers |
|---|---|
| [planning.md](planning.md) | The meal planner: planning, eating, week presets |
| [kitchen.md](kitchen.md) | Ingredients, dishes and the shopping list |
| [body.md](body.md) | Profile, weight, goal phases and the daily target |
| [account.md](account.md) | Sign-in, cloud sync, backups, settings and connecting Claude |

## How to read them

- **You** is the person using the app; **Claude** acts through the Fit Fuel connector (MCP, see
  [claude-integration.md](../architecture/claude-integration.md)) on the same data.
- A solid box is a use case that works today. A **dashed** box is planned or an idea; it links
  to its issue once there is one.
- A dotted arrow labelled *includes* means one use case always does the other as part of it.

## Keeping them true

A change that adds, removes or changes what a user can do updates the diagram in the same commit,
and a planned use case turns solid when it ships. Keep each diagram under about 20 use cases;
split an area before it grows past that.
