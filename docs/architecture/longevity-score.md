# The longevity score and its tree

How the cards add up to one score a day that waters a tree (#563, #564). The calculation is built, `dayScore()` in
`@core/score`, and `@core/dayPoints` gathers what it needs and keeps the result for the tree
([ADR 0086](../adr/0086-the-points-of-a-day-follow-for-two-days.md)). The
points are decided, the curves are [proposals](#proposals-to-confirm). Why it is built this way:
[ADR 0082](../adr/0082-the-score-shares-out-what-is-not-counted.md).

```mermaid
flowchart TB
    subgraph points["Points: 100 for everyone, whatever cards are shown"]
        movement["Movement 40<br/>training 20, steps 15,<br/>heart 5"]
        food["Food 25<br/>energy 12, macros 7.5,<br/>water 3, micronutrients 2.5"]
        sleep["Sleep 20<br/>regular times 12,<br/>duration 8"]
        contacts["Contacts 15<br/>friends and family"]
    end

    plan["Plan history, workouts,<br/>steps card"] --> movement
    eaten["Meals ticked off,<br/>the targets of that day"] --> food
    nights["Nights of the last week"] --> sleep
    cards["Heart and contacts<br/>cards (0 to 1)"] -.-> movement
    cards -.-> contacts

    movement --> earned["earned<br/>0 to 100"]
    food --> earned
    sleep --> earned
    contacts --> earned

    sauna["Bonus: a sauna, up to 5,<br/>only what is missing to 100"] --> earned
    earned --> factor{"Foundation<br/>Smoked: nothing<br/>Alcohol: 0 to 1<br/>Water below 1.5 l: the share drunk"}
    factor --> total["total<br/>waters the tree"]
    earned --> page["Points pyramid<br/>“?” on the tree card and<br/>the points page"]
    factor -. "why points do not count" .-> page
```

## How the points are worked out

Counted in tenths; the total is a whole number. Every part says how many points it gave, the most it could give that
day, and whether it was counted.

| Part | Points | All of them | None |
|---|---|---|---|
| Training, on a training day | 20 | every training of the day done, or made up within two days | none done |
| Training, on a rest day or ill | 20 | the plan was kept regularly | no training in four weeks |
| Steps, cycling included | 15 | the user's goal | 0 steps, or none known |
| Heart | 5 | input | input |
| Energy | 12 | within 10 % of the target | 50 % below or above |
| Water | 3 | the usual goal | 1.5 l |
| Protein | 2.5 | 90 % of the minimum | 0 g |
| Sugar | 2 | up to the day's limit | twice the limit |
| Fibre | 2 | 30 g | 0 g |
| Fat, carbohydrates | 0.5 each | 90 % of the minimum | 0 g |
| Micronutrients | 2.5 | none is low | average of all that can be judged |
| Regular times | 12 | 30 minutes average deviation | 2 hours |
| Duration | 8 | 7 to 9 hours (8 to 10 below 18) | 3 hours outside |
| Contacts | 15 | input | input |

In between, the points follow a straight line.

**What is not counted** leaves its points to the rest of its own group, by their size, and a whole group to the other groups:

- Heart switched off: training and steps share 40. Without a training plan: the steps have all 35.
- Unknown sugar or fibre: to the other macros. Unknown micronutrients: to energy and macros.
- Fewer than three nights in the week: the duration has all 20. No night in the week, or the card off: sleep goes to the other groups.
- Contacts switched off: to the other groups.

Training, food and steps are always counted (#565), so a day on which nothing was done gives no points for them.

**Passive cards** (#565, [ADR 0083](../adr/0083-passive-cards-assume-and-store-only-what-differs.md)) count by what they assume, also while
they are hidden: the goal for water and steps, the weekly days for the sauna, a yes for contacts and for a smoke-free day (`readTick` in
`@core/utils/tickCards`), and no alcohol. What alcohol leaves of the points is worked out by `alcoholFactor`
(`@core/utils/alcohol`), by grams in the last seven days: below 27 g all, up to 81 g half, above that or from five drinks on the
day nothing. A day without alcohol always counts in full. A measured value always counts first.

**Water** (#622, [ADR 0093](../adr/0093-water-carries-the-points-and-a-sauna-adds-some.md)) is part of the foundation up to 1.5 l, or up to the goal when that is
lower: below it all points count by the share drunk, so half of it leaves half. From there to the usual goal it gives its 3 points, and
more gives nothing. What sport and the sauna add to the goal costs no points. An active card counts its glasses, also none. A passive one counts as reached; with its tick
taken away the foundation still holds, and only an amount entered counts as drunk. It counts from 3 January 2027 on.

**A sauna** (#623) gives up to 5 points, but only what is missing to 100, so nobody needs one for a full day. The weekly days of a passive
card count by themselves.

**A day without any entry** gives 20 points at most, whatever the passive cards assume (#577). An entry is anything typed, ticked or
measured, a meal ticked off or a finished workout.

**A smoke-free month** gives back once what the days with smoking in the 30 days up to the last one would have given
(`smokeFreeBonus()` in `@core/tree`), when there were at least seven. It lies among the tree's points as the record `smokeFree`.

**A training made up** within the two days after it counts for its own day in full. A workout makes up for one training only, the
earliest. On a day marked as **ill** no training was due: the day counts like a rest day and is not missed in the four weeks.

**The heart** gives all its points in the good range, in the first four weeks, and above the range to somebody who did 80 % of the
planned trainings of the last four weeks (`heartShare` in `@core/utils/heart`, `trainingRegularity` in `@core/score`).

## The pyramid that explains them

The small “?” on the tree card, and on the page with the points, opens the sheet *Your points today* (`PointsPyramid`, #623). It is drawn
from the same calculation: `readTodaysScore()` in `@core/dayPoints` gives today's score with its input and keeps nothing, and the sheet
works it out again with each change of the day while it is open.

```mermaid
flowchart LR
    read["readTodaysScore()<br/>score and input"] --> day["pyramidDay()<br/>whole numbers that add up,<br/>what took points"]
    day --> words["pyramidWords<br/>names and sentences"]
    day --> layout["pyramidLayout, cone<br/>places and paths"]
    words --> sheet["PointsPyramid<br/>tip, layers, foundation"]
    layout --> sheet
```

- **Tip:** the bonus. It is gold and glows with a sauna, otherwise it says what one could give.
- **Layers:** contacts, sleep, meals, movement, each filled by its share. A tap opens what it consists of. One that is not counted is left
  out, and the others share its height.
- **Foundation:** smoke-free, alcohol, and water in litres. Water that nobody counts stands as reached.
- **Points that do not count** turn the layers dry, with one line that says why: smoking, then alcohol that takes everything, then water
  (with the alcohol), then alcohol, then a day without an entry.

## Example days

They are tests (`dayScore.test.ts`). A target of 2,400 kcal, 1,900 in the cut, 8,000 steps, training on three days a week.

| Day | Training | Steps | Heart | Energy | Water | Macros | Micros | Regular | Duration | Contacts | Total |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Very good | 20 | 15 | 5 | 12 | 3 | 7.5 | 2.5 | 12 | 8 | 15 | **100** |
| Ordinary: trained, 5,500 steps, 2,850 kcal, later at the weekend, nobody met | 20 | 10.3 | 5 | 9.4 | 3 | 6.2 | 2.2 | 10.3 | 8 | 0 | **74** |
| The same without heart and contacts cards | 26.9 | 13.9 | – | 11 | 3.5 | 7.4 | 2.5 | 12.1 | 9.4 | – | **87** |
| Bad: training missed, 2,000 steps, 3,400 kcal, 5 hours of sleep | 0 | 3.8 | 0 | 2.5 | 3 | 3.8 | 1.3 | 4.3 | 2.7 | 0 | **21** |
| Rest day in a cut: 1,850 kcal, 9,000 steps | 20 | 15 | 5 | 12 | 3 | 7.4 | 2.5 | 12 | 8 | 15 | **100** |
| Rest day with a good night and nothing else | 20 | 0 | 0 | 0 | – | 0 | 0 | 12 | 8 | 0 | **40** |
| Rest day, nothing entered, the other cards off | 35.1 | 0 | – | 0 | – | 0 | – | – | – | – | **35** |
| Empty, no plan | – | 0 | – | 0 | – | 0 | – | – | – | – | **0** |

## Proposals to confirm

All are constants in `src/core/constants/dayScore.ts` or a line in `@core/score`.

1. **Curves:** the limits in the table above.
2. **Regular training:** 80 % of the trainings planned in the last 28 days (decided, #556); below, a share of the
   points. A workout on another day makes up for a missed one. With fewer than three trainings planned so far, a rest day gives everything.
3. **More than planned gives nothing extra,** neither training nor steps, so the score never asks for overtraining.
4. **Macros have no upper end.** Protein, fat and carbohydrates are minimums ([ADR 0029](../adr/0029-macro-targets-as-minimums-from-body-weight.md)),
   and most days hold twice the 130 g of carbohydrates. Too much of them shows in the energy.
5. **Eating too little is no merit:** below 1,200 kcal the energy never gives everything, and sugar and micronutrients count only
   as far as enough was eaten. A nutrient above its upper limit gives nothing.
6. **Gaps in the sugar, fibre and micronutrients:** a sum with something missing counts only when it is enough already, or sugar too high already.
7. **Under 18:** more than the energy target costs nothing, also in a cut. Sugar, fibre and micronutrients are not counted, as the
   sources mean adults.
8. **A missing night** is stood in for by the average of the others in the week.
9. **Parts switched off** leave their points to the rest, so everybody can reach 100. Without steps the training does not take over
   theirs: a rest day with nothing entered would give 62 points.
10. **No meals ticked off** gives no points for food, also to somebody who never plans meals.

## The tree

`TreeScene` shows one tree at a height ([ADR 0078](../adr/0078-the-tree-is-drawn-in-the-page-and-its-height-is-centimetres.md)).
The page `Tree` around it adds the state up from the stored records
([ADR 0080](../adr/0080-the-tree-is-the-sum-of-its-waterings.md)) and lets the user choose a seed first.
The large card on Start holds the same scene and waters there ([ADR 0096](../adr/0096-the-tree-is-watered-on-start.md)).

```mermaid
flowchart LR
    score["@core/dayPoints<br/>after each change,<br/>today and two days back"] -- "savePointsOfDay(date, points)" --> records[("Plantings, waterings<br/>by day and device,<br/>points by day")]
    records -- "treeOf(): the sum" --> card["Large card on Start<br/>sack, then the tree"]
    records -- "treeOf(): the sum" --> tile["Small tile on Start<br/>height, waiting points"]
    card -- "tap on the sack" --> page
    tile -- "tap" --> page
    card -- "tap on the tree: waterTree" --> records
    card -- "props, rests while<br/>Start is not shown" --> scene
    records -- "treeOf(): the sum" --> page["Tree page<br/>seed, height in cm,<br/>waiting points"]
    page -- "plantSeed, waterTree" --> records
    records <-- "sync" --> cloud["Other devices"]
    page -- "no seed yet" --> choice["SeedChoice"]
    page -- "props" --> scene["TreeScene"]
    scene -- "onWater(points),<br/>onShown(height)" --> page
    scene -- "onWater(points),<br/>onShown(height)" --> card
    scene -- "web" --> web["TreeScene.web<br/>loads when opened"]
    scene -- "Android, native iOS" --> native["Picture of the stage,<br/>grows and fades softly"]
    web --> engine["engine/<br/>clock, layers, canvas, SVG"]
    web --> tree["data/ + pictures/<br/>of this one tree, generated"]
    native --> tree
    engine --> core["@core/tree<br/>stages, limits, points to cm"]
    native --> core
```
