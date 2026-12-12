# 0002. Claude edits meal plans through the subscription, via our own MCP server

- **Status:** Accepted
- **Date:** 2026-12-13

## Context

The owner wants Claude to read and change meal plans, ideally by voice, paid for by their existing
Claude subscription rather than per-token API billing.

A Claude subscription covers Anthropic's own apps only (claude.ai, the Claude apps, Claude Code,
Claude in Excel). A third-party app such as Fit Fuel cannot call Claude on a subscription login;
the only supported way for our code to call Claude is the API with its own key and token billing.

Anthropic's apps can, however, use outside tools through **custom connectors** (remote MCP
servers). In that direction Claude runs inside Anthropic's app, under the subscription, and our
code only supplies data and actions.

## Decision

Fit Fuel does not call Claude. Instead we run our own remote MCP server exposing a small set of
meal-planning tools (`get_week_plan`, `list_dishes`, `get_targets`, `set_meal`, `clear_meal`,
`add_dish`). The owner adds it as a custom connector in the Claude app and talks to Claude there,
by voice or text.

Tools are narrow, single-purpose and use strict input schemas, so Claude edits through validated
actions instead of rewriting raw data.

## Consequences

- No API key in the app, no token bill; tool use counts against the subscription's usage limits.
- Requires the planning data to be reachable from the internet, so it needs a cloud copy and a
  sync (ADR 0003) and server-side access control (ADR 0005).
- Voice depends on what Claude's voice mode supports. If voice mode cannot use connectors,
  dictating into the normal chat with the keyboard microphone is the fallback. Verify this in the
  Claude app before building.
- Interaction happens in the Claude app, not inside Fit Fuel.

## Alternatives considered

- **Claude API called from the app.** Works, but bills per token, and the key would sit in the app.
- **Copy-paste JSON between the Claude app and Fit Fuel.** Free and simple, but a manual round trip
  on every change. Kept as a possible fallback; the JSON shapes are the same as the tool payloads.
- **JSON file on OneDrive via the Microsoft 365 connector.** No own server, but it depends on that
  connector being able to write files on the owner's plan, Claude would edit raw JSON instead of
  calling validated tools, and the app would need Microsoft sign-in and conflict handling anyway.
- **Using the subscription login from our own app.** Not permitted by Anthropic's terms.
