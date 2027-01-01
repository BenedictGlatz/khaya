# Architecture diagrams

The big picture of Khaya, as Mermaid diagrams. GitHub and VS Code (with a Mermaid preview
extension) render them directly.

| Diagram | Shows | Status |
|---|---|---|
| [system-context.md](system-context.md) | Khaya, the user, Claude and every outside system it talks to | Current + target |
| [app-layers.md](app-layers.md) | How the app is built inside: entry point, providers, features, storage | Current |
| [data-model.md](data-model.md) | The SQLite tables and how they relate; how the web app and the cloud keep the same data | Current |
| [card-influences.md](card-influences.md) | Which card on Start changes what another one shows | Current |
| [longevity-score.md](longevity-score.md) | How the cards would add up to a daily score that waters a tree | The calculation and the tree are built, not connected yet |
| [claude-integration.md](claude-integration.md) | Claude editing meal plans through the MCP server, syncing each user's data, and who may get in | Target |
| [ai-chat.md](ai-chat.md) | The chameleon: what goes to the AI provider and what to our server, which three models take part, and what it costs | Current |
| [ios-delivery.md](ios-delivery.md) | From a commit to the app on the iPhone: the web app now; the native stages, deferred | Current + deferred |

Each diagram is marked **Current** (describes code that exists) or **Target** (describes what the
[roadmap](../roadmap.md) is building towards). When a target piece ships, the diagram switches to
current in the same commit.

## Rules for keeping them true

- **A change that alters a diagram updates the diagram in the same commit.** A wrong diagram is
  worse than none.
- One diagram per file, with one short paragraph above it saying what to read it for.
- Show what a reader needs for the big picture, not every function. If a diagram needs more than
  about 15 boxes, split it.
- The reason behind a structural choice goes in an ADR ([../adr/](../adr/)), not in the diagram file.
