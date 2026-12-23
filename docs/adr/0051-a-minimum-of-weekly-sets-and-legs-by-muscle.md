# 0051. A minimum of weekly sets, and the legs by muscle

- **Status:** Accepted
- **Date:** 2026-12-23

## Context

The weekly sets framed the best range ([ADR 0050](0050-best-weekly-sets-by-experience-and-focus.md)), but did not say
what keeps a muscle when time is short. The legs were one sum with ranges hidden behind a tap.

## Decision

- **The minimum is 3 sets a week, 4 for advanced lifters** or when the experience is unknown. It is a line on every bar;
  a muscle below it is named "too few".
  - [Bickel et al. 2011](https://pubmed.ncbi.nlm.nih.gov/21131862/) (read in full): after 16 weeks with 27 weekly sets for
    the quads, 3 a week kept the muscle for 32 weeks in adults of 20 to 35.
  - Those people were new to training. For advanced lifters it is the lower end of the 4–8 sets
    Jeff Nippard gives for keeping muscle.
- **Quads, hamstrings, glutes, adductors and calves count one by one**, each with a row, a range and a focus. Plans' days and
  the exercise list keep the group "Legs" ([ADR 0049](0049-training-plans-and-sets-per-muscle.md)).

## Consequences

- The minimum was measured at the quads with the same weights as before; for other muscles it is assumed.
- In adults of 60 to 75 even 9 sets did not keep all the muscle in that study, while 3 did in five older men
  ([Trappe et al. 2002](https://pubmed.ncbi.nlm.nih.gov/11909878/)). The app does not raise the minimum with age.
- That each leg muscle needs 12–20 sets is taken over from the quads, the only leg muscle in Baz-Valle et al. 2022.

## Alternatives considered

- **Hiding the minimum behind the studies switch:** the user wants it as the least to reach, so it is always shown.
