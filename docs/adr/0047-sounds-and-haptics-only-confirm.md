# 0047. Sounds and haptics only confirm what the user did

- **Status:** Accepted
- **Date:** 2026-12-23

## Context

The chameleon's lick brought sounds into the app (ADR 0045), and a few buttons already tick on the iPhone.
Both help in more places (#450), but an app that keeps making noise is soon muted. Safari on the iPhone
knows a single haptic tick, and only for a real tap on a native switch.

## Decision

- **A sound only when something is done, poured or saved, or the chameleon is touched.** Moving between
  pages, scrolling, opening and closing, typing, deleting, cancelling, errors and the sync stay silent.
- **The pitch tells the progress:** each tick of a list is a step higher, the last one a chord; water sounds
  higher the fuller the drop is. A weigh-in always sounds the same, whether the weight rose or fell.
- **One module, `@core/sound`,** plays them all: which sound and how high is pure arithmetic
  (`soundChoice.ts`), a single `AudioContext` wakes with the first touch and sleeps after 20 s. It mixes with
  the user's music and keeps quiet on a muted iPhone. Native is silent. *App sounds* and *Chameleon sounds*
  are two switches in Settings → General, both on by default.
- **Haptics are one tick under the finger**, on buttons that change something: no patterns, no strengths,
  nothing from animations or timers, and no way round Safari's limits. The bottom bar, back, links, text
  fields and opening or closing something stay without. The parts are `haptic` on `Button` and `IconButton`,
  `withTapFeedback` with `HapticTap` in any other pressable, `Toggle` for a switch, and `HapticDrag` where
  the finger pulls instead of tapping: the chameleon's tongue on the screen and in the colour picker (#452).
- On the web `withTapFeedback` runs the handler right after the click. Safari ticks only once the click has
  been handled, and the handler may take the button off the page.

## Consequences

- A new feature follows the same rule: a sound only where something is finished, chosen from the list there is.
- The first sound after opening the app may be missing, since the first touch only starts the loading.

## Alternatives considered

- **Vibration patterns and strengths:** the iPhone's browser has none.
- **A sound for every tap:** tiring, and it says nothing.
