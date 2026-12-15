# Use cases: the meal planner

Planning the week's meals, eating them and reusing a good week as a preset, by hand in the app or
by asking Claude.

```mermaid
flowchart LR
    you["👤 You"]
    claude["🤖 Claude"]

    subgraph planner["Meal planner"]
        plan(["Plan a dish in a meal slot"])
        portions(["Change the portions of a planned meal<br/>(slider in 0.1 steps)"])
        clear(["Remove a planned meal"])
        checkOff(["Check off a meal as eaten"])
        dayTotals(["Compare a day with the daily target"])
        weekAverage(["See the week's average per day"])
        turnWeek(["Turn the week (arrows or swipe)"])
        readPlan(["Read the plan of some days"])
        savePreset(["Save a week as a preset"])
        applyPreset(["Apply a preset to a week"])
        createPreset(["Create or delete a preset"])
        fitPreset(["Adapt a preset to the daily target<br/>#182"])
        tune(["Fine-tune a planned dish<br/>(e.g. Bolognese with less pasta)"])
        oneOff(["Plan a one-off meal<br/>(e.g. from a photo), not saved as a dish"])
    end

    you --- plan & portions & clear & checkOff & dayTotals & weekAverage & turnWeek
    you --- savePreset & applyPreset & createPreset & tune & oneOff
    readPlan & plan & portions & clear --- claude
    savePreset & applyPreset & createPreset --- claude
    fitPreset & tune & oneOff -. "#182" .- claude

    fitPreset -. includes .-> applyPreset
    fitPreset -. includes .-> tune

    classDef planned stroke-dasharray: 5 5
    class fitPreset planned
```

Notes:

- A dashed use case or line is planned, with its issue. Claude reads tuned and one-off meals today
  (they count in the totals it sees), but sets them only with #182.

- *Fine-tune a planned dish*: the portion dialog lists one portion's ingredients, each with its
  grams; a changed amount applies to that meal only, the others follow the dish
  ([ADR 0019](../adr/0019-tuned-and-one-off-planned-meals.md)).
- *Adapt a preset to the daily target* works today only by changing portions; keeping the dishes
  and changing how much of each ingredient goes in needs *fine-tune a planned dish*.
- A one-off meal can later become a dish of its own: *Turn a one-off meal into a dish*, in
  [kitchen.md](kitchen.md).
- Claude creates a preset by saving a week (*save a week as a preset*); creating one from empty
  days is done in the app.
