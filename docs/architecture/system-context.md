# System context

Who and what Fit Fuel talks to. Read this first.

## Current — everything on the device

No backend, no accounts, no network calls. The database never leaves the phone.

```mermaid
flowchart LR
    user([You])
    subgraph phone["iPhone / Android / browser"]
        app["Fit Fuel app<br/>(Expo, React Native)"]
        db[("Local database<br/>SQLite on native,<br/>AsyncStorage on web")]
    end
    user -- taps --> app
    app <--> db
```

## Target — Claude can plan meals

You talk to Claude in Anthropic's own Claude app (voice or text), on your normal Claude
subscription. Claude reaches your meal data through a small MCP server of our own on Cloudflare's
free tier. The app keeps its local database and syncs with the same cloud database. Why it is built
this way: [ADR 0002](../adr/0002-claude-through-subscription-via-mcp.md) and
[ADR 0003](../adr/0003-cloud-sync-on-cloudflare.md).

```mermaid
flowchart TB
    user([You])

    subgraph anthropic["Anthropic — covered by the Claude subscription"]
        claudeApp["Claude iOS app<br/>voice or chat"]
        claude["Claude<br/>chooses which tool to call"]
    end

    subgraph cloudflare["Cloudflare — free tier"]
        mcp["Worker: /mcp<br/>meal-planning tools for Claude<br/>OAuth login"]
        sync["Worker: /sync<br/>pull / push for the app<br/>token auth"]
        d1[("D1 database<br/>shared copy of dishes,<br/>ingredients, meal plans")]
    end

    subgraph phone["iPhone"]
        app["Fit Fuel app"]
        local[("Local SQLite<br/>works offline")]
    end

    user -- "Put pasta on Tuesday dinner" --> claudeApp
    claudeApp --> claude
    claude -- "MCP over HTTPS" --> mcp
    mcp <--> d1
    sync <--> d1
    app -- "HTTPS sync on open,<br/>pull-to-refresh, after edits" --> sync
    app <--> local
    user -- taps --> app
```

What stays on the phone only: the profile, weight history and daily data. Only the planning data
(dishes, ingredients, meal plans, week presets) is synced. See
[claude-integration.md](claude-integration.md) for the details.
