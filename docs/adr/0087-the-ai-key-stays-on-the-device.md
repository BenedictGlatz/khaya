# 0087. The AI key stays on the device, and the app calls the provider itself

- **Status:** Accepted
- **Date:** 2027-01-01

## Context

The app gets a chat with an AI, paid with an API key of the user's own (#559), next to the connector for Claude of [ADR 0002](0002-claude-through-subscription-via-mcp.md). Whoever has the key can spend the user's money. So far only `@core/sync` and `@core/healthImport` may use the network.

## Decision

- The key is kept on the device under `@app_ai_settings`, outside the `@fit_fuel_` keys, so neither the sync nor a backup carries it. It is never logged, and shown with its last four characters only. Clearing all data deletes it.
- `@core/ai` is the third module that may use the network, and only for what the user starts. It calls the provider straight from the device. No server of ours sees the key or a message.
- Each provider has its own key, models and, for others than NEAR AI, address. A key never goes to another provider. Only `https` addresses are taken, and redirects are refused.
- Any provider that speaks the OpenAI format works. NEAR AI Cloud is the one the app knows by name.
- A key is tested with a tiny question. The list of models is public at NEAR AI and proves nothing.

## Consequences

- On the web the key lies in the browser's storage, readable by any script of the app's own page. The app loads no scripts of others; that has to stay so.
- It has to be entered on each device.
- A provider that takes no calls from web pages (CORS) does not work in the web app. NEAR AI reports having allowed them in autumn 2026 (nearai/cloud-api#1162); it has not been tried from the app yet.

## Alternatives considered

- **Passing calls through our server:** it would see the key and every message.
- **Keeping the key in the synced settings:** comfortable, but a copy in the database and in every backup.
