# Use cases: body, goals and the daily target

Where the daily calorie and macro target comes from: the profile, the weight and the goal phase.

```mermaid
flowchart LR
    you["👤 You"]
    claude["🤖 Claude"]
    health["⌚ Apple Health<br/>(through a Shortcut)"]

    subgraph body["Body and goals"]
        profile(["Set up the profile<br/>(age, height, sex, activities)"])
        weigh(["Enter today's weight"])
        importWeight(["Import weigh-ins"])
        history(["See the weight history and chart"])
        phase(["Choose the goal phase<br/>(bulk, cut, maintenance)"])
        planPhases(["Plan the next phases<br/>(which, how long, in what order,<br/>to which weight or with which calories)"])
        target(["Work out the daily target<br/>(kcal and macros)"])
        readTarget(["Read the daily target"])
    end

    you --- profile & weigh & history & phase & planPhases
    importWeight --- health
    readTarget --- claude

    profile -. includes .-> target
    phase -. includes .-> target
    planPhases -. includes .-> target
    history -. shows .-> planPhases
    weigh -. includes .-> target
    readTarget -. includes .-> target
```

Notes:

- The weight import works in the web app only (ADR 0014).
- Phase, weight and plan share one card on Start ([ADR 0091](../adr/0091-one-card-for-the-goal-phase-and-the-weight.md)); the phases are
  planned in the sheet behind its *Plan*.
- Switching phase before the current one's end date asks first and shows the target before and
  after.
