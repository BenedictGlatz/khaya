# 0008. One protected main, issues as the task queue, push early

- **Status:** Accepted
- **Date:** 2026-12-13

## Context

Fit Fuel has one human owner; Claude Code sessions do most of the coding. The workflow so far was
borrowed from team setups: a `dev` integration branch, `main` only for releases, local `--no-ff`
merges, and a rule that nothing is pushed unless asked. On 2026-12-13 that last rule nearly cost
about 30 unpushed commits when the local folder was deleted; they survived only as leftover files
in the Recycle Bin. Nothing checked the code automatically outside the machine, and the task queue
was a Markdown file.

## Decision

- **One long-lived branch, `main`.** `dev` is removed. Short-lived branches
  `<type>/<issue>-<name>` (e.g. `feat/12-ios-bundle-id`) are cut from `main`.
- **Push early.** A branch is pushed after every commit; nothing exists only on one machine.
- **`main` is protected by a ruleset:** changes only through a pull request, the `ci` check must
  pass, no force-push, no deletion. **No approvals are required**: there is nobody to approve.
- **CI** (`.github/workflows/ci.yml`) runs lint, type check and tests on every pull request and on
  `main`. A **pre-push hook** (`.githooks/pre-push`, activated by `npm install`) runs the same
  checks locally, so CI is rarely the first to find a problem.
- **Squash merge only.** One issue → one pull request → one commit on `main`, titled with the
  PR title in Conventional Commits form; the branch's individual commits are kept in the squash
  commit's body. Branches are deleted on merge.
- **GitHub Issues are the task queue**, grouped into milestones that mirror
  [roadmap.md](../roadmap.md). A PR says `Closes #n`, so merging closes the issue.
- **Releases are tags.** A `chore(release): vX.Y.Z` PR bumps the version and closes the changelog
  section; after it merges, `vX.Y.Z` is tagged on `main`.
- Claude Code may push branches, open pull requests and enable auto-merge without asking. It never
  uses `--no-verify` and never changes the ruleset or CI to get a red check green.

## Consequences

- Work survives a lost laptop; every change on `main` has passed the same checks.
- The history of `main` reads as a list of finished issues.
- Cost: every change, even a typo fix, goes through a PR and waits for CI (a few minutes).
  Auto-merge makes that wait hands-off.
- The ruleset requires GitHub Pro (or a public repository) to be enforced on a private repository.

## Alternatives considered

- **Keep `dev` + `main`.** Two branches to keep in sync with no second person or staging
  environment to justify them.
- **Direct pushes to `main`, CI only as a signal.** Simpler, but a red build would already be on
  `main`.
- **Required approvals.** Nobody else to approve; it would only add a self-approval click.
- **Merge commits or rebase merging.** Merge commits clutter `main` with "Merge pull request"
  entries; rebase merging keeps every small commit. Squash gives one readable line per issue.
- **Task list in `next-steps.md`.** Works, but issues link to PRs and commits, close themselves,
  and can be filed from the phone.
