# 0069. A running workout is a list in any order that ends by itself

- **Status:** Accepted
- **Date:** 2026-12-26

## Context

The page of a running strength workout showed every set of every exercise at once, and the pause as a small bar. In a gym a
machine is often taken, so exercises are done in another order than planned; the phone lies beside the bench and is read from
a distance; and every tap is one with sweaty hands.

## Decision

- **A list, one exercise open.** Any exercise can be opened at any time; it shows its next set with weight and repetitions in
  large fields and one wide button that ticks it off. What is done goes grey and has no card of its own.
- **After the last set of an exercise the next one opens by itself** (`core/training/workoutFlow.ts`): one already begun,
  else the next open one below, else the first open one.
- **The pause is worked out from the clock** ([ADR 0067](0067-the-timer-goes-by-the-clock.md)) out of the sets ticked off
  (`runningRest`), never saved. It is a large ring on a sheet, which a swipe or a tap beside it shrinks to a capsule above
  the tab bar; a setting lets it start small.
- **While the pause runs the button of the next set is only an outline,** so a filled one always means that it is time. It can
  still be used, for whoever starts early.
- **When the pause is over it just disappears.** There is no message and nothing to confirm: a sound, and the button of the
  next set turns to the accent and lights up once. The sound is a further exception to [ADR 0047](0047-sounds-and-haptics-only-confirm.md), for the
  same reason as the timer's.
- **After the last set the workout ends by itself.** "Done!" lies over the whole app for about two seconds
  (`WorkoutDoneHost`, mounted in `App.tsx`): a circle grows out of the last tick, the chameleon leaps among flying leaves, and
  the circle shrinks into the hole in the tree out of which the branch grows, with what was lifted more than last time. A tap
  skips it, its arrow goes back to the workout. The page is changed behind it, and the tree says where the circle has to go;
  if it does not, "Done!" fades.

## Consequences

- With the screen locked the pause goes on but nothing is heard when it ends.
- An ended workout cannot be gone on with. Who wants more sets adds them before ticking off the last one, or goes back by the
  arrow on "Done!".
- The workout page, "Done!" and the tree know of each other through a small store (`workoutDoneStore.ts`).
- Finishing always leads to the Training tab, also when the workout was started from Start.

## Alternatives considered

- **One exercise per page, in the plan's order:** wrong as soon as a machine is taken.
- **A page "Done!" with a button at the end:** one more tap for nothing the tree does not show.
- **Going straight to the tree:** too abrupt for the end of an hour's work.
- **Asking to confirm that the pause is over:** a tap per set.
