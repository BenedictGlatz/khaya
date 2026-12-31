# 0078. The tree is drawn straight into the page, and its height is whole centimetres

- **Status:** Accepted
- **Date:** 2026-12-31

## Context

Points water a tree that grows from a seed to 50 years (#563). Three trees with nine stages each, the watering of every day and
24 changes of stage were designed as a web prototype and approved as they are: the app has to look and move exactly the same.
Every moment of a change moves up to a hundred shapes, the files of the three trees are 3.6 MB, and the iPhone runs the web app
([ADR 0012](0012-web-app-is-the-iphone-path.md)).

## Decision

- **Height is stored in whole centimetres.** 100 points are one metre, so a point is a centimetre and adding up never drifts.
  Stages, their limits and the progress within them are pure functions in `@core/tree`.
- **`TreeScene` shows one tree at a height and takes the tap.** It gets seed, height, today's growth and the waiting points, and
  calls `onWater(points)` when they are poured. It stores nothing. It finds out by itself whether a tap waters, changes the stage
  or skips what is playing; a height that changes without a tap is shown at once.
- **On the web an engine of its own draws** (`features/tree/engine/`): pictures, canvas and SVG straight in the page, without
  React. One clock runs, and every frame is worked out from the seconds since it began, so skipping never leaves anything half done.
- **Android and native iOS show the picture of the stage,** put together from the same layers, which grows softly and fades to the
  next one. The props are the same (`TreeScene.types.ts`). The engine's sums would serve there too; only the drawing is missing.
- **A tree is loaded when it is opened,** as a part of the app of its own: the engine (26 kB compressed), then the shapes of that one tree
  (about 135 kB) and its pictures (about 1 MB). A few seconds later the rest of its pictures is fetched, so it is
  there offline. The service worker keeps parts loaded later as long as a bundle of the page names them.
- **The data are generated, the drawing programs stay outside.** `scripts/tree/exportTree.js` reads the approved prototype,
  translates its names and writes `data/*.generated.*` and `pictures/`. The Python programs that made the prototype
  need the drawing sheets and paths of the machine they were written on; neither the app nor CI ever runs them.
  When something happens in a change is written by hand in `skeleton/morphPlans.ts`.
- **A page for trying it out, `/#tree-lab`,** is only in builds with `EXPO_PUBLIC_TREE_LAB=1`, which is what `npm run test:web`
  makes. Metro leaves the import out everywhere else; such builds have a cache of their own (`metro.config.js`).

## Consequences

- The scene's colours belong to the drawings, not to the theme: a tree looks the same in light and dark mode.
- Its style sheet and elements are plain CSS and DOM, the one place in the app where that is so.
- A drawing can only be changed with the prototype at hand. Without it the generated files are the source.
- After a deploy that changes a tree, it has to be opened once online before it is there offline again.
- The tests build a little more than people get. Without the variable the script bundle came out the same, byte for byte, as
  before the tree.
- There is no sound yet; [ADR 0047](0047-sounds-and-haptics-only-confirm.md) allows one for pouring.

## Alternatives considered

- **`react-native-svg` on every platform:** one drawing for all, but too slow for this many shapes on the web.
- **A film for each change:** no sums on the phone, but 24 films in every screen size, and none could start at the tree's own height.
- **Height in metres with decimals:** what the user reads, but 0.1 + 0.2 is not 0.3, and a stage's limit could be missed by a hair.
