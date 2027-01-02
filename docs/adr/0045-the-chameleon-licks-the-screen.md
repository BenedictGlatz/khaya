# 0045. The chameleon licks the screen on a layer over the whole app, with sounds on the web

- **Status:** Accepted; nothing starts a lick since [ADR 0091](0091-one-card-for-the-goal-phase-and-the-weight.md), what becomes of it is open (#621)
- **Date:** 2026-12-23

## Context

Stroked five to eight times, the chameleon on Start shoots its tongue at the screen; rarely the screen
breaks, very rarely a black hole swallows the page (#444). That reaches beyond Start's card: over the
bottom bar, and it moves the cards and the bar themselves. The app must stand and work exactly as before
afterwards, and pay nothing for it while nothing happens.

## Decision

- **One layer paints, `LickHost`,** in `App.tsx` over pages and bar and under the app's messages. It is
  there only during a lick, takes every touch meanwhile, and ends itself on any error.
- **The page is only moved, never changed.** Each piece the hole can swallow is wrapped in `SuctionPiece`,
  a plain view that gets a `transform` during the show and none afterwards.
- **The picture is pure arithmetic:** `lickScene.ts` gives the shapes for a moment, so it is tested without
  a screen. Shapes, colours and times come from the approved design, as the chameleon's drawing does (ADR 0033).
- **Sounds only on the web**, through Web Audio, since the app reaches the iPhone as the web app (ADR 0012).
  They were made for the app, mix with the user's music, keep quiet on a muted iPhone and can be turned
  off in Settings → General. `expo-asset` gives their address in the build.
  Since #450 they play through `@core/sound` ([ADR 0047](0047-sounds-and-haptics-only-confirm.md)).
- With *reduce motion* none of it happens.

## Consequences

- A new card on Start needs its `SuctionPiece`, or the black hole leaves it standing.
- `black-hole.mp3` is cut to the times in `suction.ts`; changing those needs a new recording.
- A sync that brings new data in the middle of a lick mounts Start afresh, which ends the lick.

## Alternatives considered

- **Taking a picture of the page and moving that:** the browser offers none, and a copy can go stale.
- **Drawing it inside Start's card:** the scroll view would clip it, and the bar lies above.
