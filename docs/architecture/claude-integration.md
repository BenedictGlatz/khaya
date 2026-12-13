# Claude integration — target

How Claude changes meal plans without the app ever calling the Claude API. Decisions:
[ADR 0002](../adr/0002-claude-through-subscription-via-mcp.md) (why MCP and the subscription) and
[ADR 0013](../adr/0013-every-users-data-in-the-cloud-local-first.md) (every user's data in D1,
synced with each device).

## A voice request, end to end

```mermaid
sequenceDiagram
    actor You
    participant CA as Claude iOS app
    participant C as Claude (Anthropic)
    participant M as Worker /mcp
    participant D as D1 database
    participant S as Pages Function /api/sync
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
    Note over A: later: app opens, or the network returns
    A->>S: pull changes since last sync
    S->>D: rows with updated_at > cursor
    S-->>A: changed rows
    A->>A: write into the local copy, re-render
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
    subgraph device["Phone or PC (web app)"]
        ui["Screens"] --> storage["@core/storage"]
        storage --> local[("Local copy<br/>works offline")]
        storage -- "marks row dirty" --> queue["sync module<br/>(new, core/sync)"]
    end
    queue -- "push dirty rows" --> sync["Pages Function /api/sync<br/>behind Cloudflare Access"]
    sync -- "pull rows changed<br/>since cursor" --> queue
    queue --> local
    sync <--> d1[("D1<br/>every row has its user")]
    mcp["/mcp<br/>own OAuth, Access bypass"] <--> d1
```

Rules (details in ADR 0013):

- Every device works offline; sync runs on app open, when the network returns and shortly after a
  local edit. While changes are only on the device, the app says so.
- Every synced row carries a globally unique id and `updated_at`. On conflict, the newer
  `updated_at` wins.
- Deletions are soft (`deleted_at`) so they sync like any other change.
- All user data syncs: profile, weight and daily data included.

## Who gets in

The web app sits behind Cloudflare Access: only people on the Access policy can open it, and every
call to `/api/sync` carries Access's signed token with their verified e-mail address. That address
is the user; every query is scoped to it. Claude's `/mcp` cannot pass Access, so it keeps its own
OAuth sign-in ([ADR 0005](../adr/0005-cloud-access-owner-only.md)) and maps to the same address.

```mermaid
flowchart TB
    req["Call to /api/sync"] --> access{"Cloudflare Access:<br/>on the policy?"}
    access -- no --> login["Login page,<br/>never reaches the function"]
    access -- yes --> auth{"Function checks the<br/>Access token<br/>(signature, audience, expiry)"}
    auth -- no --> r401["401 — rejected"]
    auth -- yes --> scope["Run the request,<br/>every query scoped<br/>to that e-mail"]

    mcpreq["Call to /mcp<br/>(from Claude)"] --> oauth{"Valid OAuth token,<br/>allowlisted?"}
    oauth -- no --> r401b["401 / 403"]
    oauth -- yes --> scope
```
