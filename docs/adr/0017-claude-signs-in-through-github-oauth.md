# 0017. Claude's connector signs in through GitHub, and an account with synced data may use it

- **Status:** Accepted
- **Date:** 2026-12-14
- **Amends:** [0005](0005-cloud-access-owner-only.md), point 2 (the `ALLOWED_USERS` allowlist) for `/api/mcp`

## Context

Claude's servers call `/api/mcp` (#138), so it cannot sit behind the Access login: a connector in the
Claude app signs in with the MCP authorization flow, OAuth 2.1 with PKCE, and Claude registers
itself as a client on its own (dynamic client registration). ADR 0005 asks for a GitHub login and
an allowlist kept as a Cloudflare secret. Since ADR 0013, though, the Access policy already is the
list of who may use Fit Fuel, and every user's data is keyed by the lower-cased e-mail Access
reports, which comes from the same GitHub login. A second list would have to be kept in step with
the first by hand.

## Decision

1. **Fit Fuel is its own small OAuth server** for `/api/mcp` (`server/oauth/`): the metadata at
   `/.well-known/oauth-protected-resource` and `/.well-known/oauth-authorization-server`, open client
   registration, authorize, token and refresh. Only PKCE with S256; tokens are random, kept only
   as SHA-256 hashes; an access token lasts an hour, a refresh token 30 days and is replaced on use.
2. **Signing in is a GitHub login** (a GitHub OAuth app, `user:email`), whose client id and secret
   are Pages secrets. The user is the verified GitHub e-mail, lower-cased, exactly as Access names
   them.
3. **An account with synced data may connect.** A verified e-mail with a row in `sync_counters`,
   so one that has synced through the Access login at least once, is allowed; any other is refused.
   The Access policy stays the only list.
4. **Clients may only send the code back to Claude** (`claude.ai`, `claude.com`) or to the local
   machine (`localhost`, `127.0.0.1`, for Claude Code). A stranger's app registered as a client
   can therefore not collect a code meant for Claude.
5. `/api/mcp` takes either such a token or, as before, the Access login.

## Consequences

- Nothing works until the owner creates the GitHub OAuth app, stores its id and secret as Pages
  secrets and lets `/api/mcp` and `/.well-known/` past Access (#139). Until then Access answers
  every call as before.
- Removing a friend from the Access policy does not end their Claude sign-in on its own: their
  synced data still lets them in until it is deleted. The owner deletes their rows (and tokens) too.
- A user who never opened the web app cannot connect Claude yet; the refusal page says so.

## Alternatives considered

- **`ALLOWED_USERS` secret (ADR 0005 as written).** A second list to keep in step with Access.
- **Cloudflare Access as the OAuth server (Access for SaaS / MCP portals).** Ties the flow to
  Access features of the paid plans or to beta products; our own server is a few hundred lines.
- **A long-lived personal token pasted into the connector.** The Claude app's custom connectors
  sign in through OAuth; they offer no field for a static token.
