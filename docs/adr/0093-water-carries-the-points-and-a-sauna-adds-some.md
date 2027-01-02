# 0093. Water carries the day's points, and a sauna adds some

- **Status:** Accepted
- **Date:** 2027-01-02

## Context

Water gave no points, and no reason was written down for it (#622). The owner wants a certain amount to belong to the foundation, like
not smoking, and what is above it to give points. What a sauna adds should lie on top as a bonus (#623).

Studies only show links. 7 to 8 drinks a day, coffee and tea included, went with the lowest mortality in the UK Biobank; a meta-analysis
of seven cohorts found no sure link with all-cause mortality, but one with fewer cardiovascular deaths
([PMID 34525269](https://pubmed.ncbi.nlm.nih.gov/34525269)). Frequent saunas went with a lower mortality in Finnish men
([PMID 25705824](https://pubmed.ncbi.nlm.nih.gov/25705824/)).

## Decision

1. **The foundation is 1.5 l**, which the app already takes as the least to recommend, or the goal when that is lower. Below it the
   points count by the share drunk, as alcohol does by grams. Not all or nothing: in the morning nobody has drunk 1.5 l, and the tree
   can be watered several times a day.
2. **3 points** lie between the foundation and the usual goal, taken from energy (15 to 12). More than the goal gives nothing.
3. **Who does not count loses nothing.** A passive card counts as reached. With its tick taken away only the 3 points go, as long as no
   amount is entered. An active card counts what is entered, also none: it was chosen to be filled in.
4. **The usual goal counts, without what sport and the sauna add to it.** Nobody should lose points for having trained.
5. **The sauna fills gaps.** Up to 5 points, never beyond 100: nobody needs a sauna for a full day, and the tree grows as fast as before.
   The foundation counts for the bonus too.
6. **It starts on 3 January 2027.** The days before keep their points, as nobody could know that the glasses would count.

## Consequences

- A forgotten glass on an active card costs points for good after two days, when a day is no longer worked out again (ADR 0086).
- Cups of coffee logged on the caffeine card are not added to the glasses; they count when they are noted as a glass.
- `DayScore` names the foundation and the bonus, for the pyramid that explains the points.
