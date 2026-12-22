# 0033. Chameleon B3: exported drawing data, one logo

- **Status:** Accepted
- **Date:** 2026-12-22

## Context

The chameleon was drawn by hand in several places that had drifted apart: a full figure
(`Chameleon.tsx`), a face for avatars (`ChameleonFace.tsx`), a rig of its own in the accent picker,
and an inline SVG in `public/index.html`. Each needed its own centring offsets, and a change to the
figure meant redrawing it in each place. The app icon was the face alone. The design settled on a
final form, "B3": a small round body whose tail is a leaf (#360).

## Decision

- **The drawing is data exported from the design, not code drawn by hand.**
  `@shared/Chameleon/chameleonArt.ts` holds the shapes of every view: the badge scenes (walking,
  happy, sleeping, front) in a 180 × 180 box the size of the round wash, the figure on Start's
  branch per phase (feet at 0 0), and the front view for avatars. The turn of the accent picker is
  `chameleonFrames.ts`, worked out by `chameleonRig.ts` and `chameleonWalk.ts`. These files are
  taken over unchanged. To change the figure, change the design and export it again; never edit
  the numbers.
- **Every shape names a tone, not a colour.** The skin is always `colors.primary`.
  `chameleonTones()` derives the shade, dark, deep, eye and ink tones from it, so the figure
  follows the accent everywhere. `ChameleonShapes` paints shapes in those tones.
- **No offsets at the call sites.** A scene is already centred in its box, so `ChameleonBadge`
  draws it at the wash's size. The HTML loading screen embeds the same walking scene and is
  pixel-identical with `StartupScreen`.
- **One logo.** The app icon, favicon, Apple touch icon and splash show the B3 figure in the lime
  on dark `#1F1D1A`, for light mode too. It never follows the accent. The source SVGs are in
  `assets/logo/`.

## Consequences

- The old drawing and its exports (`CHAMELEON_VIEW`, `INK`, `BLUSH`, `ChameleonPose`, …) are gone.
  `mixColors` lives only in `@theme/colorMix`. `TONGUE` and `WHITE` stay in `@shared/Chameleon`.
- The figures are long path strings: the files are large but are not meant to be read line by line.
- The accent picker's chameleon runs a frame loop while its page is shown (breathing, blinking).
  Its skin changes only once the tongue has caught the new colour.
- An iPhone keeps the old home-screen icon until the web app is removed from the home screen and
  added again.
