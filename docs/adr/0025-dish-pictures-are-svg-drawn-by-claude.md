# 0025. Dish pictures are SVG drawn by Claude over MCP

- **Status:** Accepted
- **Date:** 2026-12-20

## Context

The redesign shows a small picture for every dish. The app cannot know what a dish is (the user
names dishes freely), so until now the picture followed the meal slot (muesli, bread, noodles) or
showed the dish's first letter. The user wants each dish to have a picture of its own, drawn in one
consistent style.

Claude already edits the user's data through the Fit Fuel MCP connector ([ADR 0002](0002-claude-through-subscription-via-mcp.md)),
reading and writing the same sync records as the devices ([ADR 0016](0016-sync-records-of-the-web-storage.md)).
The app is local first and may only call the network through `@core/sync` and `@core/healthImport`.

## Decision

A dish picture is a short SVG text in a new field `image` on the dish, drawn by Claude through the
MCP tools `get_dish_image_style`, `set_dish_image` and `clear_dish_image`. It syncs, and is backed
up, like every other field of the dish.

Every picture passes `validateDishImage` (`src/core/dishImage/`), a strict checker shared by the
server and the app. It accepts only a small subset of SVG (`svg`, `g`, `path`, `circle`, `ellipse`,
`rect`, `line`, `polyline`, `polygon`; a fixed attribute list; `viewBox="0 0 48 48"`; at most 30
elements and 6 KB; stroke widths 1 to 3) and only the colours of `DISH_IMAGE_PALETTE`. Anything
else is an error naming the problem, so Claude can correct the drawing, never silently dropped.
What is stored is the picture as the checker writes it anew (known elements and attributes in a
fixed order, short numbers), never the text Claude sent. The app checks again before saving and
before drawing, and falls back to the old placeholder for a picture that does not pass.

Four reference drawings and the style rules come with `get_dish_image_style`, and the description
of `set_dish_image` asks Claude to read them first, so pictures drawn in different conversations
look like one set.

**Amended (#290, 2026-12-22):** `set_dish_image` no longer replaces the picture at once. It stores the
drawing in a second field, `pendingImage`; the app shows it beside the old one at the top of the
dishes, and it becomes `image` only when the user takes it there.

## Consequences

- No image service, API key, cost, file store or new network call: the picture is data like a name.
- Pictures look alike: the palette, the size and the references keep them in one style. Extending
  the palette happens in `src/core/constants/dishImagePalette.ts` only.
- Rendering stays safe: the app only ever draws SVG that the shared checker wrote itself, with no
  links, scripts, text, references or styles in it.
- The checker is a hand-written parser for this subset (Workers have no DOMParser). It must stay in
  step with what `react-native-svg`'s `SvgXml` draws.
- The native app stores the field (column `image`, added by `ensureDishSchema`) but has no way to
  get a picture until it syncs; the edit sheet can only remove one.

## Alternatives considered

- An image generation API: costs money, needs a key on the server, breaks the network rule and gives
  pictures in a style of its own.
- Image files in a store (R2 or similar): a second storage path to sync, back up and clean up.
- Accepting any SVG and sanitising it: silently changed pictures, and a sanitiser is easy to get wrong.
