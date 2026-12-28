# System context

Who and what Khaya talks to. Read this first.

## Current — local first, the web app synced with your account

The native app keeps everything on the device. The web app reads and writes its local copy too, so it
works offline, and `@core/sync` keeps that copy in step with your records in D1 through
`/api/sync`, behind the Access login ([ADR 0016](../adr/0016-sync-records-of-the-web-storage.md)).

```mermaid
flowchart LR
    user([You])
    subgraph device["iPhone home screen / browser"]
        app["Khaya web app"]
        local[("Local copy<br/>IndexedDB")]
    end
    subgraph cloudflare["Cloudflare"]
        access["Access login"]
        sync["/api/sync<br/>pull since a cursor, push changes"]
        d1[("D1: sync_records<br/>one row per record, per user")]
    end
    user -- taps --> app
    app <--> local
    app -- "on open, on return, online again,<br/>10 s after a change" --> access --> sync <--> d1
```

## Target — your data in the cloud, Claude can plan meals

You open the web app from the iPhone home screen (or any browser), behind the Cloudflare Access
login ([ADR 0012](../adr/0012-web-app-is-the-iphone-path.md)). Everything you enter is kept in a
cloud database under your login, and each device keeps a local copy so the app works offline
([ADR 0013](../adr/0013-every-users-data-in-the-cloud-local-first.md)). Friends you let in get their
own, separate data. Later you talk to Claude in Anthropic's Claude app, on your normal
subscription, and it reaches your meal data through a small MCP endpoint of our own
([ADR 0002](../adr/0002-claude-through-subscription-via-mcp.md)).

```mermaid
flowchart TB
    user([You, or a friend you let in])

    subgraph anthropic["Anthropic — covered by the Claude subscription"]
        claudeApp["Claude iOS app<br/>voice or chat"]
        claude["Claude<br/>chooses which tool to call"]
    end

    subgraph cloudflare["Cloudflare — free tier"]
        access["Cloudflare Access<br/>login: GitHub or e-mail code"]
        pages["Pages: the web app"]
        sync["Pages Function /api/sync<br/>pull / push, scoped to your e-mail"]
        healthIn["/api/shortcut/weight, /steps and /sleep<br/>past the login, own import key"]
        mcp["/api/mcp<br/>meal-planning tools for Claude<br/>own OAuth login"]
        d1[("D1 database<br/>every row belongs to one user")]
    end

    subgraph device["iPhone or PC"]
        health["Apple Health<br/>filled by the scale app<br/>the phone's step counter<br/>and the sleep tracking"]
        shortcut["iOS Shortcuts<br/>run when an app is opened or left"]
        app["Khaya web app<br/>(home screen)"]
        local[("Local copy<br/>works offline")]
    end

    user -- taps --> app
    app <--> local
    app -- "loads, signs in" --> access
    access --> pages
    app -- "HTTPS sync on open,<br/>when online again, after edits" --> access
    access --> sync
    sync <--> d1
    health --> shortcut
    shortcut -- "newest weight, last days' steps and sleep, HTTPS" --> healthIn
    healthIn --> d1
    user -- "Put pasta on Tuesday dinner" --> claudeApp
    claudeApp --> claude
    claude -- "MCP over HTTPS" --> mcp
    mcp <--> d1
```

All of a person's data syncs: profile, weight history, daily data, ingredients, dishes, meal plans,
presets and settings. Weigh-ins from Apple Health, with a smart scale's body fat, the days' steps and the nights' sleep arrive through iOS Shortcuts
([ADR 0014](../adr/0014-weight-from-apple-health-through-a-shortcut.md), [ADR 0074](../adr/0074-steps-from-apple-health-the-higher-number-counts.md), [ADR 0075](../adr/0075-sleep-typed-nights-before-apple-health.md)). See [claude-integration.md](claude-integration.md) for the details.
