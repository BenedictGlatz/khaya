# Use cases: account, sync and settings

Signing in, keeping the data on every device, backups, the app's settings, and letting Claude in.

```mermaid
flowchart LR
    you["👤 You"]
    claude["🤖 Claude"]

    subgraph account["Account, sync, settings"]
        signIn(["Sign in to the web app<br/>(Cloudflare Access)"])
        autoSync(["Sync automatically<br/>(open, return, network back, local change)"])
        syncStatus(["See the sync status"])
        syncNow(["Sync now by hand"])
        firstSync(["Choose which data to keep<br/>on a new device"])
        backup(["Save or restore a backup"])
        clearAll(["Clear all data"])
        tabOrder(["Arrange the tab bar"])
        look(["Choose theme and language"])
        shoppingDay(["Set the shopping day<br/>(the planner's week start)"])
        connect(["Connect Claude<br/>(GitHub sign-in)"])
        planner(["Use the Fit Fuel tools"])
    end

    you --- signIn & syncStatus & syncNow & firstSync & backup & clearAll
    you --- tabOrder & look & shoppingDay & connect
    connect & planner --- claude

    signIn -. includes .-> autoSync
    syncNow -. includes .-> autoSync

    classDef planned stroke-dasharray: 5 5
    class syncNow planned
```

Notes:

- The native app keeps its data on the device and does not sync (ADR 0013).
- *Use the Fit Fuel tools* is everything Claude does in the other diagrams; its changes reach a
  device on that device's next sync.
