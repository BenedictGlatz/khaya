# Development workflow

How a change gets from an idea onto `main`, and how a version is released. The reasons are in
[ADR 0008](../adr/0008-solo-trunk-workflow-with-issues.md).

```mermaid
flowchart LR
    I["Issue #12<br/>in a milestone"] --> B["Branch<br/>feat/12-short-name<br/>from main"]
    B --> C["Commit<br/>Conventional Commits"]
    C --> P["git push"]
    P -- "pre-push hook:<br/>lint · typecheck · test" --> R["Pull request<br/>Closes #12"]
    C -. more commits .-> C
    R -- "CI: the same checks" --> M["Squash merge<br/>into main"]
    M --> X["Issue closed<br/>branch deleted"]
    M -. "when it is time" .-> V["Release PR<br/>then tag vX.Y.Z"]
```

## First-time setup on a machine

```bash
git clone https://github.com/BenedictGlatz/fit-fuel-mobile.git
cd fit-fuel-mobile
npm install          # also activates the pre-push hook (core.hooksPath = .githooks)
npm run check        # lint + typecheck + tests; should be green on a fresh clone
```

Node version: see `.nvmrc`. The GitHub CLI (`gh`) makes the PR steps below one-liners.

## Planning: issues and milestones

- **Every piece of work is an issue.** Use the *Task* or *Bug* template. Quick ideas can be filed
  from the GitHub app on the phone.
- **Milestones = roadmap.** Each roadmap milestone (M1, M2, …) is a GitHub milestone. The open
  issues of the current milestone are the queue; lower numbers first.
- **Labels:** `bug`, `enhancement` (new feature), `refactor`, `chore`, `documentation`, and
  `owner` for things only you can do (accounts, devices, decisions). Claude skips `owner` issues.

```bash
gh issue list --milestone "M1: Codebase health"        # what is queued
gh issue create --template task.yml                     # new task
```

## Making a change

```bash
git switch main && git pull
git switch -c feat/12-ios-bundle-id                     # <type>/<issue>-<short-name>

# … work, then commit (Conventional Commits) …
git commit -m "feat(app): add iOS bundle identifier"
git push -u origin HEAD                                 # push after every commit

gh pr create --fill --body "Closes #12"                 # open the PR
gh pr merge --squash --auto --delete-branch             # merges by itself once CI is green
```

Branch types match the commit types: `feat`, `fix`, `refactor`, `chore`, `docs`, `test`, `perf`.

**The PR title becomes the commit on `main`**, so it must be a good Conventional Commit:
`feat(diet): check off meals in the planner`. The single commits of the branch end up in the
squash commit's body.

### When a check fails

- **Pre-push hook fails:** the push is stopped. Run `npm run check`, fix, commit, push again.
  Never `--no-verify`.
- **CI fails on the PR:** open the failed run (`gh pr checks`), fix on the same branch, push. The
  PR updates and auto-merge continues.

## What protects `main`

A GitHub ruleset on `main`:

| Rule | Effect |
|---|---|
| Pull request required | No direct pushes; 0 approvals needed. |
| Status check `ci` required | The CI workflow must be green before merging. |
| No force-push | History on `main` cannot be rewritten. |
| No deletion | `main` cannot be deleted. |

Repository settings: squash merge only, auto-merge allowed, branches deleted after merge.

## Releasing a version

Versions follow [SemVer](https://semver.org/): `MAJOR.MINOR.PATCH`. A breaking change to stored
data bumps MAJOR, a new feature MINOR, a fix PATCH.

1. Branch `chore/release-1.1.0`.
2. Bump `version` in `package.json` and `app.json`.
3. In `CHANGELOG.md`, rename `[Unreleased]` to `[1.1.0] - YYYY-MM-DD` and start a new empty
   `[Unreleased]` above it.
4. PR titled `chore(release): v1.1.0`, merge as usual.
5. Tag the merged commit and publish the release notes:

```bash
git switch main && git pull
git tag v1.1.0
git push origin v1.1.0
gh release create v1.1.0 --generate-notes   # lists the merged PRs since the last tag
```

## Working with Claude Code

Claude follows the same workflow; the rules are in [`CLAUDE.md`](../../CLAUDE.md). Useful prompts:

| You say | Claude does |
|---|---|
| "Work on #12" | Branches, implements, tests, pushes, opens the PR with auto-merge. |
| "Continue with the roadmap" | Takes the lowest-numbered open issue without the `owner` label in the current milestone. |
| "File an issue for …" | Creates an issue with the Task template in the right milestone. |
| "Release 1.1.0" | Runs the release steps above, including the tag. |

Claude may push branches, open PRs and enable auto-merge without asking. It never bypasses the
hook, the ruleset or CI.
