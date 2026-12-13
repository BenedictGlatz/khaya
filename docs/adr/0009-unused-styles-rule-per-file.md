# 0009. Keep `no-unused-styles`, switch it off only where styles come from a theme factory

- **Status:** Accepted
- **Date:** 2026-12-13

## Context

`react-native/no-unused-styles` reported 64 warnings, 63 of them false positives. All 63 came
from the five files that build their styles with a `createStyles(colors)` factory (so the styles
can use theme colors): the rule only understands `const styles = StyleSheet.create({...})` and
cannot follow a factory call, so it reports every style in those files. In the other files the
rule works and is useful: it found one genuinely unused style (`inputError` in `InputField`).

## Decision

- Keep the rule on for the codebase.
- In each file that uses `createStyles(colors)`, disable it with a file-level comment that states
  the reason and points here.
- New files that adopt the factory pattern add the same comment.

## Consequences

- The lint shows only real problems, so it can reach zero (M1).
- Unused styles in factory files are not detected. Accepted: the factory files are few, and
  splitting them (M1) makes leftovers easy to see in review.

## Alternatives considered

- **Turn the rule off everywhere.** Loses the check in the files where it works.
- **Rewrite the factory files to static styles plus inline theme colors.** Restructures working
  code to please a lint rule.
- **Leave the warnings.** 63 permanent false positives hide every real warning.
