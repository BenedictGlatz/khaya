# 0005. The cloud is invite-only, enforced on the server

- **Status:** Accepted for `/mcp`, its allowlist (point 2) amended by [0017](0017-claude-signs-in-through-github-oauth.md); the app side is superseded by [0013](0013-every-users-data-in-the-cloud-local-first.md)
- **Date:** 2026-12-13

## Context

Once Fit Fuel is on the App Store (ADR 0004), strangers can install it. The Cloudflare backend
(ADR 0003) is meant for the owner only: other users must not reach it, read the owner's data or use
up the free quota. Anything hidden only in the app can be bypassed by calling the URL directly, so
the rule has to be enforced by the server.

## Decision

1. **Every request to `/sync` and `/mcp` must carry a verified identity.** Without one: `401`.
2. **The Worker checks that identity against an allowlist** (`ALLOWED_USERS`, a Cloudflare secret,
   not in the repository). Not on the list: `403`, and nothing is stored about the caller.
3. **Every query is scoped by `user_id`.** Even allowed users only ever see their own rows. That
   keeps the reviewer's demo account apart from the owner's data, and lets the allowlist grow
   later without a redesign.
4. **Where the identity comes from:**

   | | App → `/sync` | Claude → `/mcp` |
   |---|---|---|
   | Stage 1–2 (sideloaded, owner only) | Personal sync token, generated once, stored in the iPhone keychain (`expo-secure-store`) | OAuth, logging in through GitHub, allowlisted by GitHub user id |
   | Stage 3 (App Store) | Sign in with Apple, token verified by the Worker | OAuth, logging in through Sign in with Apple, same Apple user id |

5. **Local-only by default.** The app works fully without signing in. The cloud and Claude section
   in Settings only appears after an allowed user signs in, so other users never see a feature that
   cannot work for them.

## Consequences

- Strangers get a complete, local-only meal planner; the backend refuses them.
- App Review needs a demo account on the allowlist, with its own isolated data.
- Apple requires in-app account deletion once accounts can be created; deleting removes that
  user's rows from D1.
- Secrets (allowlist, OAuth client secrets, token signing key) live in Cloudflare secrets and are
  never committed.
- If Sign in with Apple is ever offered alongside other third-party logins in the app, Apple's
  login rules have to be checked again.

## Alternatives considered

- **Hiding the feature in the app only.** The URL would still be open to anyone who finds it.
- **A shared password in the app.** Anyone who extracts it from the app binary gets in.
- **Cloudflare Access in front of the Workers.** Strong, but does not fit Claude's connector OAuth
  flow or a native app without extra work.
- **A separate private build for the owner.** Would put the owner back on expiring TestFlight
  builds.
