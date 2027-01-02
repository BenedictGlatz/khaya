# 0096. The tree is watered on Start, in the scene itself

- **Status:** Accepted
- **Date:** 2027-01-02
- **Changes:** the card on Start in [ADR 0080](0080-the-tree-is-the-sum-of-its-waterings.md)

## Context

The approved prototype was one thing: a large living tree, a drop with the waiting points, a tap that waters. Start showed a still
picture with two buttons instead, and a tap on the tree opened the points of the month (#618). Watering took a second page.

## Decision

- **The large card is `TreeScene`,** the same component as on the page `Tree`, with `isCard`: no safe area, the smaller texts of a low
  scene, and a heading that only names the stage, as the card's heading names the tree. It is at least 440 points high, which every
  stage of the three trees fits into.
- **A tap waters there,** through the same `useTree` and `usePouring` as the page. A change of stage plays inside the card; it does not open the page.
- **The drop stands beside the "?"** of the points pyramid, which keeps its corner.
- **Where the points come from** is behind *Today 62 points* in the heading, and behind the "?". The list of bars left the card.
- **Nothing plays unseen.** The scene is told when Start is not the shown page (`isResting`) and watches itself how much of it is on the
  screen (`engine/sight.ts`). Out of sight its clock stands still, and what was playing goes on afterwards. Growth from another
  device waits until most of the card is in view.
- **Only a tap waters.** A finger that scrolls or swipes, and a mouse that drags, do not (`engine/taps.ts`).
- **The small tile leads to the page `Tree`,** since it has no room for the scene.

## Consequences

- The page `Tree` is still there for choosing a seed, for the tile and behind the points page. Two scenes can be in the page at once; the
  covered one rests.
- Start loads the engine and one tree as parts of their own after it is shown. On a slowed-down processor Start opened as fast as before.
- All pictures of the user's tree are now fetched a few seconds after Start opened, once, not only after the page was opened.

## Alternatives considered

- **Open the page for a change of stage:** more room, but the tree would jump to another place in the middle of the tap.
- **The "?" at the lower right:** it would stand in the way of the hint, and the owner asked for the upper corner.
- **The drop below the "?":** it would lie over the crown of the large trees.
