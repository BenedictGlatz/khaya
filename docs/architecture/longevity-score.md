# The longevity score and its tree

How the cards would add up to one score a day that waters a tree (#530). **Target, still a proposal:** the
points and the limits are not decided yet, and the score is not built. The tree itself is (below), but nothing leads to it yet.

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

## The tree

`TreeScene` shows one tree at a height ([ADR 0078](../adr/0078-the-tree-is-drawn-in-the-page-and-its-height-is-centimetres.md)).
The page `Tree` around it adds the state up from the stored records
([ADR 0080](../adr/0080-the-tree-is-the-sum-of-its-waterings.md)) and lets the user choose a seed first.

```mermaid
flowchart LR
    score["Score of the day (#564)"] -. "savePointsOfDay(date, points)" .-> records[("Plantings, waterings<br/>by day and device,<br/>points by day")]
    records -- "treeOf(): the sum" --> page["Tree page<br/>seed, height in cm,<br/>waiting points"]
    page -- "plantSeed, waterTree" --> records
    records <-- "sync" --> cloud["Other devices"]
    page -- "no seed yet" --> choice["SeedChoice"]
    page -- "props" --> scene["TreeScene"]
    scene -- "onWater(points),<br/>onShown(height)" --> page
    scene -- "web" --> web["TreeScene.web<br/>loads when opened"]
    scene -- "Android, native iOS" --> native["Picture of the stage,<br/>grows and fades softly"]
    web --> engine["engine/<br/>clock, layers, canvas, SVG"]
    web --> tree["data/ + pictures/<br/>of this one tree, generated"]
    native --> tree
    engine --> core["@core/tree<br/>stages, limits, points to cm"]
    native --> core
```
