# How Start's cards influence each other

Read this before changing a card on Start: it shows which other cards show something else afterwards.
**Current.** An arrow means "changes what the other one shows"; its label says how.

```mermaid
flowchart LR
    subgraph inputs["What the user does"]
        training["Training<br/>today's training"]
        activity["Activity<br/>today's hours"]
        sauna["Sauna<br/>minutes and °C"]
        weight["Weight<br/>weigh-ins, body fat"]
        phase["Goal phase<br/>bulk, cut, maintenance,<br/>refeed days"]
        stress["Stress<br/>level of the day"]
        meals["Planner<br/>meals ticked off"]
    end

    subgraph targets["What follows from it"]
        smart["Smart calorie target<br/>(a note, no card)"]
        today["Today<br/>eaten against the target"]
        water["Water<br/>glasses against the goal"]
    end

    subgraph alone["On their own"]
        caffeine["Caffeine<br/>bedtime it suggests"]
        steps["Steps<br/>and easy cycling"]
    end

    training -- "training or rest day" --> activity
    activity -- "energy used today" --> today
    activity -- "strenuous hours raise the goal" --> water
    sauna -- "sweat raises the goal" --> water
    weight -- "recommended amount" --> water
    weight -- "energy used, macros" --> today
    phase -- "surplus or deficit" --> today
    phase -- "planned line in the chart" --> weight
    weight -- "trend of three weeks" --> smart
    phase -- "pace aimed at" --> smart
    stress -- "stressful days count less" --> smart
    smart -- "adds or takes kcal" --> today
    meals -- "what was eaten" --> today
```

What the arrows leave out:

- **Training → Activity** needs training and rest days switched on in the profile. A plan in a rhythm then decides the
  kind of day; with a plan on weekdays the profile's own weekdays do, until the user leaves a training out or trains on a rest day.
- **Activity → Water** can be switched off, and **Sauna → Water** counts only while the sauna card is shown.
- **Weight → Water** counts only while the user has set no goal of their own.
- **Steps** change no calories: the activity hours already contain walking
  ([ADR 0072](../adr/0072-steps-with-cycling-in-their-place.md)).
