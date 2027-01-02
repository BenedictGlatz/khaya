# 0087. The AI key stays on the device, and the app calls the provider itself

- **Status:** Accepted
- **Date:** 2027-01-01

## Context

The app gets a chat with an AI, paid with an API key of the user's own (#559), next to the connector for Claude of [ADR 0002](0002-claude-through-subscription-via-mcp.md). Whoever has the key can spend the user's money. So far only `@core/sync` and `@core/healthImport` may use the network.

## Decision

- The key is kept on the device under `@app_ai_settings`, outside the `@fit_fuel_` keys, so neither the sync nor a backup carries it. It is never logged, and shown with its last four characters only. Clearing all data deletes it. What the key cost is kept the same way, under `@app_ai_spending` (#613).
- `@core/ai` is the third module that may use the network, and only for what the user starts. It calls the provider straight from the device. No server of ours sees the key or a message; it only sees the tool calls.
- Each provider has its own key, models and, for others than NEAR AI, address. A key never goes to another provider. Only `https` addresses are taken, and redirects are refused.
- Any provider that speaks the OpenAI format works. NEAR AI Cloud is the one the app knows by name.
- A key is tested with a tiny question. The list of models is public at NEAR AI and proves nothing.

- The chat uses the tools Claude has ([ADR 0002](0002-claude-through-subscription-via-mcp.md)), run by our server on the account's data. `/api/mcp` is let past the Access login and has its own, so the app calls them under `/api/tools`, behind the login. There is one set of rules for both, and the chat needs the web app.
- Before a tool runs that deletes or overwrites something, the app asks the user. That is decided by the tool's label, not by the AI.
- All tools together take about 13,000 tokens with every request. The chat starts with those of everyday and the AI opens further groups when it needs them (`toolGroups.ts`).

## Consequences

- On the web the key lies in the browser's storage, readable by any script of the app's own page. The app loads no scripts of others; that has to stay so.
- It has to be entered on each device.
- A provider that takes no calls from web pages (CORS) does not work in the web app. NEAR AI allows them since autumn 2026 (nearai/cloud-api#1162), and the app has used it since 1 January 2027. The whole way is drawn in [ai-chat.md](../architecture/ai-chat.md).

## Alternatives considered

- **Passing calls through our server:** it would see the key and every message.
- **Keeping the key in the synced settings:** comfortable, but a copy in the database and in every backup.
