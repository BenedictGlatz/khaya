# Claude integration — target

How Claude changes meal plans without the app ever calling the Claude API. Decisions:
[ADR 0002](../adr/0002-claude-through-subscription-via-mcp.md) (why MCP and the subscription) and
[ADR 0003](../adr/0003-cloud-sync-on-cloudflare.md) (why Cloudflare and how sync works).

## A voice request, end to end

```mermaid
sequenceDiagram
    actor You
    participant CA as Claude iOS app
    participant C as Claude (Anthropic)
    participant M as Worker /mcp
    participant D as D1 database
    participant S as Worker /sync
    participant A as Fit Fuel app

    You->>CA: "Plan pasta for Tuesday dinner"
    CA->>C: message
    C->>M: list_dishes(search: "pasta")
    M->>D: SELECT dishes
    D-->>M: rows
    M-->>C: [{id, name, kcal}, ...]
    C->>M: set_meal(date, slot: "dinner", dish_id)
    M->>D: UPSERT meal_plans, updated_at = now
    M-->>C: ok
    C-->>CA: "Done — Tuesday dinner is pasta (640 kcal)"
    Note over A: later: app opens or pull-to-refresh
    A->>S: pull changes since last sync
    S->>D: rows with updated_at > cursor
    S-->>A: changed rows
    A->>A: write into local SQLite, re-render
```

## The MCP tools (first set)

Kept small on purpose: every tool is one clear action with a strict input schema, so Claude cannot
produce a half-broken plan.

| Tool | Does |
|---|---|
| `get_week_plan(start_date)` | Meals for 7 days, with dish names and nutrition |
| `list_dishes(search?)` | Dishes Claude may plan, with per-serving macros |
| `get_targets()` | Daily calorie and macro targets (computed on the phone, pushed on sync) |
| `set_meal(date, meal_slot, dish_id, servings?)` | Put a dish in a slot |
| `clear_meal(date, meal_slot)` | Empty a slot |
| `add_dish(name, ingredients[])` | Create a dish from existing ingredients |

## Sync between app and cloud

```mermaid
flowchart LR
    subgraph phone["Phone"]
        ui["Screens"] --> storage["@core/storage"]
        storage --> local[("SQLite")]
        storage -- "marks row dirty" --> queue["sync module<br/>(new, core/sync)"]
    end
    queue -- "push dirty rows" --> sync["Worker /sync"]
    sync -- "pull rows changed<br/>since cursor" --> queue
    queue --> local
    sync <--> d1[("D1")]
    mcp["Worker /mcp"] <--> d1
```

Rules (details in ADR 0003):

- The phone works offline; sync runs on app open, pull-to-refresh and shortly after a local edit.
- Every synced row carries a globally unique id and `updated_at`. On conflict, the newer
  `updated_at` wins.
- Deletions are soft (`deleted_at`) so they sync like any other change.
- Profile, weight and daily data never leave the phone.

## Who gets in

Once the app is on the App Store, anyone can install it, but the cloud is invite-only. Every
request to either Worker must carry a verified identity that is on the allowlist; everyone else
gets the local-only app. Decision: [ADR 0005](../adr/0005-cloud-access-owner-only.md).

```mermaid
flowchart TB
    req["Request to /sync or /mcp"] --> auth{"Valid token?<br/>(signature, expiry)"}
    auth -- no --> r401["401 — rejected"]
    auth -- yes --> allow{"Identity on the<br/>ALLOWED_USERS list?"}
    allow -- no --> r403["403 — rejected,<br/>nothing stored"]
    allow -- yes --> scope["Run the request,<br/>every query scoped<br/>to that user_id"]

    subgraph identity["Where the identity comes from"]
        s1["Stage 1–2 (sideloaded, owner only):<br/>app — personal sync token<br/>Claude — OAuth via GitHub login"]
        s3["Stage 3 (App Store):<br/>app — Sign in with Apple<br/>Claude — OAuth via Sign in with Apple"]
    end
```

In the App Store build, the cloud section in Settings appears only after a successful sign-in by
an allowed user. Everyone else never sees a sync or Claude option that cannot work for them.
