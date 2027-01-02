# 0091. One card for the goal phase and the weight, with the planned phases in its chart

- **Status:** Accepted; the phase's name opens the plan since [ADR 0098](0098-planned-phases-start-by-themselves.md)
- **Date:** 2027-01-02

## Context

Start had a card for the goal phase, a branch a chameleon walked along, and one for the weight. Both are about the same thing, and
Start is full ([#611](https://github.com/BenedictGlatz/khaya/issues/611)). Since ADR 0088 there were two chameleons on the page. The
next phases were planned in the settings, far from the curve that shows them, and the curve only marked them with dots.

## Decision

- **One main card, `phase`**: the phase as a menu button and how long it still runs, the current weight (a tap logs one), the chart,
  and the way to every weigh-in. Start and end date are in the sheets that change them, no longer on the card.
- **The chart has a third range, *Phases*:** from a little before today to the end of the last planned phase. It is the first one
  shown as soon as a phase is planned. One weigh-in is enough for it, since the plan is what it is about.
- **A vertical line stands at the last day of a phase** in every range it falls into, with the phases' names above and the date below.
  A name without room is shortened or left out. The weights have a margin on the right that no line enters.
- **The next phases are planned in a sheet behind *Plan*** on that card. The section in the settings is gone; the percentages per
  phase stay there. What is stored did not change (ADR 0034).
- **The card key `weight` is gone.** `normalizeHomeCards` drops it when it reads an older setting. Whoever showed the weight but had
  the goal phase switched off gets the phase card back, since it holds the weight now.
- **The branch and its chameleon are gone.** The chameleon that licked the screen sat there, so nothing starts that now. Its code is
  kept until it is decided where it goes (#621).

## Consequences

- The card cannot be a small tile. Who had the weight as one sees the large card.
- A device still on the old version shows a weight card of its own beside the phase, until it loads the new one. If it stores its
  cards while the phase is switched off on purpose, the phase card comes back once.
- German calls the phases *Bulk*, *Cut* and *Erhaltung* everywhere, as the card does.

## Alternatives considered

- **The phases as buttons under the curve,** each with its expected weight: more to read, and the curve did not show where they begin.
- **Keeping the key `weight` as a second switch for half of the card:** two switches for one card.
