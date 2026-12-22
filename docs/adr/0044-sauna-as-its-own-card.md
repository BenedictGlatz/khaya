# 0044. The sauna has its own card, and its water follows time and heat

- **Status:** Accepted
- **Date:** 2026-12-22

## Context

A sauna day was a chip on the water card that added a flat litre (#368). How much someone sweats
depends on how long and how hot the session is, and the user wants both recorded (#433).

## Decision

The sauna is a card of its own on Start, large or compact, with a switch, minutes and temperature. The
usual session (20 minutes at 90 °C until changed) and the weekly sauna days are in its settings. A day
keeps only what differs from them, as `saunaDay` and `saunaSession`.

The water goal grows by 25 ml per minute at 90 °C, scaled by how much hotter the air is than the body
(37 °C), in whole glasses, one at least and 2 l at most. It counts only while the card is shown.

Whoever had sauna days on the water card gets the new card right after it.

## Consequences

- 20 minutes at 90 °C now add 0.5 l instead of 1 l; 40 minutes add 1 l.
- 25 ml per minute rests on young men losing about half a litre in two rounds of 10 minutes
  ([Boraczyński et al. 2018](https://scielo.br/j/rbme/a/338DDxbrDj3tFhZ889DG7Lc/abstract/?lang=en)).
  Another study found less, 0.6–1 kg an hour ([1988](https://pubmed.ncbi.nlm.nih.gov/3218894/)).
  The scaling by temperature is a rule of thumb without a study behind it.
- Nothing is said about cold showers: no study was found that tests whether one undoes the benefit.

## Alternatives considered

- **Two more fields on the water card:** it would carry a second subject, also for people without a sauna.
- **A target of minutes to reach:** the studies show links, not what an individual should do.
