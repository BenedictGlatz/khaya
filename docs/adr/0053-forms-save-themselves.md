# 0053. Forms of existing things save themselves

- **Status:** Accepted
- **Date:** 2026-12-23

## Context

Changes to a training day, an exercise, an ingredient, a dish or the profile were lost without a tap on "Save". Most
settings already save at once.

## Decision

- **Editing saves itself** through `useAutoSave` (`@shared`): half a second after the last change, and at once when the
  form closes. `AutoSaveNote` takes the button's place.
- **While something needed is missing** (a name, a price), nothing is saved; the note says what, and the last saved
  state stays.
- **Creating keeps its button**, so half-filled forms do not turn into entries. A training day is the exception: it is
  valid from the start and is stored when it is added.
- **Pages load once more after a form closed** that saved something (`onClosingSave`, heard by `useLoadWhenShown`): they
  often load while the form still slides away.

## Consequences

- There is no way to leave a form without keeping the changes.
- Small dialogs that ask for one value (a weigh-in, a name) keep their button: there it is the answer to a question.

## Alternatives considered

- **Saving only when the form closes:** a killed app loses everything typed.
