# Next steps

The work queue: the next few concrete tasks, top first. A Claude Code session that is asked to
"continue with the roadmap" takes the first open task here.

**Upkeep:** when a task is finished, delete it here in the same commit (git history and
`CHANGELOG.md` keep the record), and pull the next tasks up from [roadmap.md](roadmap.md). Keep
about five tasks queued; more goes stale.

## For the owner (needs you, not code)

These can happen alongside the coding tasks and remove risk early.

- [ ] **Test voice with a connector before M5 is built.** In the Claude iOS app, add any public
      remote MCP connector, then try to use it in voice mode. If voice mode cannot call
      connectors, the plan stays but you will dictate into the chat box instead.
- [ ] **Create a Cloudflare account** (free plan). Needed for M4.
- [ ] **Install SideStore on the iPhone** following its official setup guide (needs a Windows PC
      once for pairing). Needed for M2.

## For a coding session

### 1. M1: Clear the genuine lint warnings

- Run `npm run lint`; fix the five genuine `react-native/no-unused-styles` hits (reported as
  `styles.<name>`), the `no-unused-vars` warnings and the `react-hooks/exhaustive-deps` warnings.
- Leave the `undefined.<name>` false positives for task 2.
- Done when: only false positives and `logger.js` `no-console` remain; tests still pass. Update the
  baseline table in `CLAUDE.md`.

### 2. M1: Decide how to silence the false positives

- Options: disable `react-native/no-unused-styles` for files using `createStyles(colors)` with a
  comment, or drop the rule. Write a short ADR for the choice.

### 3. M1: Split `DietScreen.js` (1003 lines)

- Extract hooks (data loading, date handling) and sub-components along its `// =====` sections.
  Behaviour must not change; existing tests must pass, and the extracted hooks get tests.

### 4. M2: Prepare `app.json` for iOS

- Add `ios.bundleIdentifier` (for example `com.fitfuel.mobile`, matching Android),
  `userInterfaceStyle: "automatic"`, `ios.buildNumber`.
- Done when: `npx expo config --type public` shows the values and `npm run web` still starts.

### 5. M2: Cloud build of an unsigned `.ipa`

- Add a GitHub Actions workflow on `macos-latest` that runs `npx expo prebuild --platform ios` and
  builds an unsigned archive, uploading the `.ipa` as an artifact. Trigger: manual
  (`workflow_dispatch`) and tags `v*`.
- Watch the macOS minutes: they count ten times against the free allowance on private repositories.
  EAS Build's free tier is the alternative if the minutes run short.
