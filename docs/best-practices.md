# Best practices used in Fit Fuel

A short tour of the practices this codebase follows: what each one is, why it is here, and where it
is written down or enforced. The binding rules for day-to-day work are in
[`../CLAUDE.md`](../CLAUDE.md); this page explains the *why*.

## The big picture

```mermaid
mindmap
  root((Fit Fuel))
    Code
      TypeScript strict
      Feature folders
      Layered storage
      Platform split .native / .web
      Constants, no magic numbers
      Theme via useTheme
      i18n for every string
      Structured logger
      Small files, max 400 lines
    Quality
      ESLint
      Type check
      Jest unit and component tests
      Maestro end-to-end
      Tests next to the code
    Process
      Issues and milestones
      Short branches, PR into protected main
      Pre-push hook and CI
      Conventional Commits
      Keep a Changelog and SemVer
    Knowledge
      CLAUDE.md
      ADRs
      Roadmap and next steps
      Mermaid diagrams
```

## How a change travels

Every practice has a place in the life of a change. The checks on the right are the gates: a
change that fails one does not move on.

```mermaid
flowchart LR
    A["Issue #n<br/>in a milestone"] --> B["Branch<br/>feat/n-name<br/>from main"]
    B --> C["Write code<br/>TS strict · feature folder<br/>i18n · constants · theme"]
    C --> D["Write tests<br/>Name.test.ts<br/>next to the code"]
    D --> E{"Local checks<br/>lint · typecheck · test"}
    E -- fails --> C
    E -- passes --> F["Commit + push<br/>Conventional Commits<br/>+ CHANGELOG + docs"]
    F --> G{"Pull request<br/>CI: same checks"}
    G -- fails --> C
    G -- passes --> H["Squash merge<br/>into main<br/>issue closes"]
    H -.-> V["Release<br/>tag vX.Y.Z"]
```

## Code

| Practice | What it means here | Why |
|---|---|---|
| **TypeScript, strict** | New files are `.ts`/`.tsx`; old `.js` files move over feature by feature ([ADR 0007](adr/0007-typescript-incremental-migration.md)). | Wrong data shapes and unhandled `null`s fail at `npm run typecheck`, not on the phone. |
| **Group by feature** | `src/features/<area>/` per app area, `src/shared/` for UI used by two or more features, `src/core/` for logic without UI ([ADR 0006](adr/0006-feature-based-folder-layout.md)). | Changing a feature touches one folder; nothing becomes a junk drawer. |
| **Component = folder** | `Button/Button.tsx`, `Button.test.tsx`, `index.ts` barrel. | Code, test and public entry point always sit together. |
| **Path aliases** | `@core/…`, `@shared/…`, `@features/…` instead of `../../../`. Defined in `babel.config.js`, `tsconfig.json` and Jest's `moduleNameMapper`. | Imports stay readable and survive moving a file. |
| **Layered storage** | Screens import only `@core/storage`. Its `api/` modules call `database`, which resolves to the SQLite queries in `native/` or the AsyncStorage ones in `web/`. | The UI never knows which database it talks to; the backend can change underneath. |
| **Platform split by file name** | `database.native.ts` / `database.web.ts`; Metro picks the right one. Both implement one `StorageBackend` interface, and the type checker proves it. | One import, two implementations, no `if (Platform.OS)` in business logic. |
| **No magic numbers** | Named values in `src/core/constants/`, colors in `src/theme/colors.ts`. | A number with a name explains itself and changes in one place. |
| **Theme through context** | Colors come from `useTheme()`, never from a static import. | Light and dark mode work everywhere, not only where someone remembered. |
| **i18n for every user-facing string, next to its component** | `<Name>.i18n.ts` holds `en` and `de` side by side; the type demands the same keys in both, `t()` only accepts existing keys ([ADR 0010](adr/0010-translations-next-to-components.md)). | A component's texts are in its folder, and a missing German text fails the type check instead of showing up in the app. |
| **Structured logger** | `createLogger('Module')` instead of `console.log`. | Timestamps, levels and module names; quiet in production builds. |
| **Small files** | No source file over 400 lines; big ones are split into hooks, sub-components and `.styles` modules. | A file you can read in one sitting is a file you can review and test. |
| **JSDoc on exports** | Every exported function has a description, `@param` and `@returns` text. In TS files the types live in the signature, not the comment. | The "why" and the units (kcal, grams, cm) are not in the type system. |
| **Naming** | `PascalCase` for components, `camelCase` for everything else, `kebab-case.md` for docs, `snake_case` only in SQL. | You can tell what a file is from its name. |

## Quality checks

| Check | Command | What it catches |
|---|---|---|
| **Lint** | `npm run lint` | Style, unused code, broken hook rules, missing JSDoc. |
| **Type check** | `npm run typecheck` | Wrong types, missing fields, unhandled `null`/`undefined`. |
| **Unit and component tests** | `npm test` | Calculation errors and broken components (Jest + React Native Testing Library). Required for every calculation and data transformation. |
| **End-to-end tests** | `npm run test:e2e` | Real navigation and native rendering (Maestro, on an emulator). |
| **Coverage** | `npm run test:coverage` | Code no test touches. |

Tests sit **next to the module** they test (`calculations.ts` → `calculations.test.ts`). Details in
[`guides/testing.md`](guides/testing.md).

## Process

| Practice | What it means here | Why |
|---|---|---|
| **Issues as the task queue** | Every piece of work is a GitHub issue in a milestone that mirrors the roadmap. | Work is visible, links to its PR and closes itself on merge. |
| **Protected trunk** | One long-lived branch, `main`. Changes arrive only as pull requests from short branches (`feat/12-name`), squash-merged when CI is green. No force-push, no deletion. ([ADR 0008](adr/0008-solo-trunk-workflow-with-issues.md)) | `main` always works, and its history is one line per finished issue. |
| **Push early** | A branch is pushed after every commit. | Nothing is lost when a machine or folder is. |
| **Checks before and after push** | A pre-push hook runs lint, type check and tests locally; GitHub Actions CI runs the same on every PR. | Problems are found in seconds on your machine, and nothing red reaches `main`. |
| **Releases are tags** | A release PR bumps the version and closes the changelog section; then `vX.Y.Z` is tagged. | Every installed build maps to an exact commit. |
| **Conventional Commits** | `feat(diet): …`, `fix(theme): …`, `refactor: …`, `docs: …`. | The history reads like a changelog and tools can derive versions from it. |
| **Keep a Changelog + SemVer** | User-visible changes go under `[Unreleased]` in `CHANGELOG.md`, in the same commit. Versions follow `MAJOR.MINOR.PATCH`. | What changed and whether an update is breaking is answered in one place. |
| **Atomic commits** | One finished, working change per commit. | Each commit can be understood, reverted or cherry-picked alone. |

## Knowledge

| Practice | What it means here | Why |
|---|---|---|
| **CLAUDE.md** | Commands, conventions and hard rules for anyone working in the code, human or AI. | An AI session starts with no memory; what is not written down is lost. |
| **ADRs** | One short file per significant decision in [`adr/`](adr/). Never edited in substance, only superseded. | Settled questions stay settled, and the reasoning survives the conversation. |
| **Roadmap and issues** | Milestones and their "done when" in [`roadmap.md`](roadmap.md); the concrete tasks as GitHub issues. | Any session can pick up where the last one stopped. |
| **Guides** | How-tos in [`guides/`](guides/): the [development workflow](guides/development-workflow.md) and [testing](guides/testing.md). | The steps are written once, not rediscovered. |
| **Diagrams as code** | Mermaid in [`architecture/`](architecture/), updated in the same commit as the change. | Diagrams live in Git, render on GitHub and never drift from a lost image file. |
