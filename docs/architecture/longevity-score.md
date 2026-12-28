# The longevity score and its tree

How the cards would add up to one score a day that waters a tree (#530). **Target, still a proposal:** the
points and the limits are not decided yet, and nothing of it is built.

```mermaid
flowchart TB
    subgraph foundation["Foundation, the roots: every one must hold"]
        smoking["No smoking"]
        alcohol["No heavy drinking"]
    end

    subgraph points["Points: 100 for everyone, whatever cards are shown"]
        movement["Movement 40<br/>training, steps"]
        food["Food 25<br/>processed meat, soft drinks,<br/>plants"]
        sleep["Sleep 20<br/>regular times"]
        contacts["Contacts 15<br/>friends and family"]
    end

    caffeine["Caffeine card"] -. "bedtime it suggests" .-> sleep
    planner["Planner"] -. "meals ticked off" .-> food

    movement --> score["Score of the day<br/>0 to 100"]
    food --> score
    sleep --> score
    contacts --> score

    score --> check{"Foundation<br/>held?"}
    smoking --> check
    alcohol --> check
    check -- "yes" --> drop["Drop as large as the score<br/>crown and roots grow"]
    check -- "no" --> lost["Nothing grows, nothing shrinks<br/>shows the points that did not arrive"]
```
