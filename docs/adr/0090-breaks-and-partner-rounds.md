# 0090. Breaks between rounds count as easy endurance, and a partner's round is one of them

- **Status:** Accepted, extends [0073](0073-endurance-stands-beside-the-sets.md)
- **Date:** 2027-01-02

## Context

The endurance of a week counted the rounds without their breaks. In interval training the break belongs to it: the pulse comes down from a high zone and goes up again. Besides, boxing is often done in a pair: one hits, the other holds the bag, and then they change. The app knew only one person, so its timer was wrong for both.

## Decision

- **Breaks between rounds count as easy minutes,** once toward the WHO's 150, while a hard round counts twice. There is none after the last round. The length of a training includes them.
- **The muscles go by the rounds alone.** A break asks nothing of them.
- **A planned exercise in rounds can be "in a pair"** (`withPartner`). The timer runs: own round, change, partner's round, change. The planned rest is the change, and the partner's round is as long as one's own. Only the own rounds are ticked off.
- **The partner's rounds count like a break:** holding the bag is work, but easy.
- It stays an app for one person: the partner has no name, no log and no plan.

## Consequences

- Weeks with rounds show more minutes than before, in the plan and in looking back.
- Counting breaks as easy endurance is an assumption of the owner's, drawn from no study. Nothing in the app claims otherwise.

## Alternatives considered

- **Several breaks of any length in a row:** it would do the same with more to set up, and the timer could not say whose turn it is.
- **Counting breaks like hard minutes:** too much; the recommendation would be met by resting.
