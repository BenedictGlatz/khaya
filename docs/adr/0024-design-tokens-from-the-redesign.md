# 0024. The look comes from a few design tokens, worked out in Claude Design

- **Status:** Accepted
- **Date:** 2026-12-19

## Context

The owner wanted a friendlier, more distinctive look (#243): more contrast, elements that sit
naturally on the page, and a cuter style, inspired by nutrition trackers such as Yazio without
copying them. The direction was worked out with the owner in Claude Design over several rounds; the
canvas *Fit Fuel Redesign* holds the chosen Start screen and a sheet of design values. The app had
one lime accent on near-black, thin grey text and no shared shapes: every component chose its own
radius and border.

## Decision

1. **Colours** (`src/theme/colors.ts`): neutral, slightly warm greys, dark by default; one accent
   colour in three roles: `primary` as a fill, `primaryText` for links and accent figures on a card
   (it differs from the fill in light mode, where the fill would be too faint as text), and
   `onPrimary` for text on the fill. New roles `navBar`, `line`, `edge`, `track` and `primarySoft`.
   The accent becomes the user's choice later (#256), so nothing else may depend on it being lime.
2. **Type** (`src/theme/typography.ts`, `fonts.ts`): Fredoka for headings and big figures, Nunito for
   the rest, both from Google Fonts. The six files are kept in `assets/fonts/` with their licences
   (SIL Open Font License), not imported from `@expo-google-fonts`: the web export would put them
   under `assets/node_modules/`, a folder Cloudflare Pages does not upload, and a Playwright test
   checks they are never fetched from such a path. Each weight is its own family name
   and loaded on its own; styles set `fontFamily`, never `fontWeight`. `App.tsx` waits for the fonts
   with the database; a font that fails to load falls back to the system font.
3. **Shapes** (`src/theme/surfaces.ts`): cards with 28 pt corners and, in dark mode, a 5 pt neutral
   rim; in light mode a soft shadow instead. Small elements inside a card get a 2 pt rim; the tab bar
   none, it floats with a shadow. The rim is never in the accent colour.
4. **Screen by screen**: the tokens land first; each screen then moves to them in its own pull
   request, Start first. The chameleon mascot is drawn separately and replaces a placeholder later.

## Consequences

- The design values live in three small files next to the theme; a component takes them from there
  instead of writing its own numbers.
- Until a screen is redesigned it keeps its old layout in the new colours.
- Two font families add six font files (about 0.6 MB) to the app; only the weights used are loaded.

## Alternatives considered

- Keeping the system font: cheapest, but most of the "cute" look comes from the round typeface.
- A rim in light mode too: on a light page a thick rim looked heavy; a shadow separates as well.
- Redesigning every screen at once: too large to review; tokens first keeps each step small.
