# 0027. The accent colour is derived from one hue the user picks

- **Status:** Accepted
- **Date:** 2026-12-20

## Context

The redesign (#243, [ADR 0024](0024-design-tokens-from-the-redesign.md)) builds the look on one
accent colour; everything else is neutral. #256 lets the user choose that accent, and the design
("Einstellungen-Darstellung", "FarbZunge") does it with a band of every hue that the chameleon
catches with its tongue, not with a few fixed swatches. An accent has four roles
(`primary`, `primaryText`, `onPrimary`, `primarySoft`), each in a dark and a light variant, and
text on a fill or an accent text on a card must stay readable (WCAG AA, 4.5 : 1) for any hue.

## Decision

- The choice is stored as one number, the **hue** (0–359), or nothing for the default. It is an
  app setting (`accent_hue`), so the web app syncs it to every device of the account like the
  other settings. The mode (dark, light, as the device) stays on the device (`@app_theme`).
- `src/theme/accent.ts` derives the four roles from the hue for the current mode: the fill and
  text start at the design's saturation and lightness and are moved in 2 % steps of lightness
  until the dark colour on the fill and the accent text on the card both reach 4.5 : 1.
  A unit test checks this for every 15° of hue in both modes.
- Without a choice the palettes in `colors.ts` stay untouched, so the default keeps the exact lime
  of the design rather than the derived colour nearest to it.
- `ThemeProvider` applies the accent to the palette; components keep taking `colors.primary` and
  its kin from `useTheme()`, so nothing else changes. The chameleon already takes `colors.primary`.

## Consequences

- Any colour of the wheel works, and contrast is guaranteed by construction rather than checked
  per swatch.
- A synced accent that arrives from another device shows from the next start of the app: the
  provider reads it once when it mounts.
- Colours that never were the accent (macros, phases, warnings) are fixed and may sit close to
  some accents (a pink accent near the protein colour). That is accepted.

## Alternatives considered

- **Four preset accents** (the first idea in #256): simpler, but not what the design asks for.
- **Storing the four derived colours**: duplicates what the hue already says and goes stale if the
  derivation improves.
