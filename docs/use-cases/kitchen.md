# Use cases: ingredients, dishes and shopping

Keeping the ingredients and recipes the planner draws on, and buying what the week needs.

```mermaid
flowchart LR
    you["👤 You"]
    claude["🤖 Claude"]

    subgraph kitchen["Ingredients, dishes, shopping"]
        addIngredient(["Add an ingredient<br/>(Claude: also from a label photo)"])
        editIngredient(["Correct an ingredient"])
        recalc(["Recalculate the dishes that use it"])
        addDish(["Add a dish from ingredients"])
        editDish(["Change a dish"])
        delete(["Delete ingredients or dishes<br/>(several at once)"])
        search(["Search ingredients or dishes"])
        list(["List ingredients and dishes"])
        shopping(["Get the shopping list<br/>from the shopping day on"])
        stock(["Keep track of what is in stock"])
        promote(["Turn a one-off meal into a dish,<br/>adding missing ingredients"])
    end

    you --- addIngredient & editIngredient & addDish & editDish & delete & search
    you --- shopping & stock & promote
    list & addIngredient & editIngredient & addDish & editDish & promote --- claude

    editIngredient -. includes .-> recalc
    promote -. includes .-> addDish
```

Notes:

- Claude cannot delete ingredients or dishes; that stays in the app.
- *Turn a one-off meal into a dish* starts from a one-off meal in the planner (see
  [planning.md](planning.md)). Claude does it with `make_dish_from_one_off`, after adding the
  missing ingredients with `add_ingredient`; the dish then takes the one-off meal's place.
