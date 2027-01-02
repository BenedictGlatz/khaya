# 0095. The conversation stays on the device, and holding the chameleon opens it

- **Status:** Accepted
- **Date:** 2027-01-02

## Context

An answer of the chameleon was gone once its bubble was closed ([ADR 0088](0088-the-chameleon-is-the-ai.md)). The owner wants a page to read up on what was said and to go on writing (#614). What is said there is private, and the key it is paid with lies on this device only ([ADR 0087](0087-the-ai-key-stays-on-the-device.md)).

## Decision

- **Holding the chameleon opens the page** *Conversation*, in place of the field in the bubble. A tap still listens at once. Writing in the bubble stays, behind *Write*.
- **The conversation is kept on this device**, under `@app_ai_conversation`, outside the `@fit_fuel_` keys, so neither the sync nor a backup carries it. The last 100 turns are kept: what was said, the answer or why there is none, and what was changed. Photos are not kept; the page shows them until the app is closed.
- **It is deleted** by a button on the page, with all data, and when a key is removed, whichever provider's it is. The model forgets with it. What was logged stays.
- **The page shows more than the model knows.** What goes along with a request stays as short as it was, because it is paid for each time: the talk of the last ten minutes, and nothing from before the app was started. A line with day and time stands where a new talk begins.
- **One state for both.** `AssistantProvider` holds the only chameleon; the bubble and the page show the same turn. What is going on when the page is left goes on in the bubble.
- **The chameleon sits on its newest answer** on the page and scrolls with it, so none sits on the bar there. Older answers are plain text.
- A change can be taken back until the next one is made, also after questions in between.
- An example on the empty page goes into the field. It is not sent by itself, as it would log something.

## Consequences

- Each device has its own conversation. Whoever can open the app on the device can read it.
- After a pause the user may refer to something that is on the page and the model no longer knows. The line above the new talk is the only sign of it.
- Someone who uses a screen reader learns of the page from the hint on the chameleon; everyone else from the settings.

## Alternatives considered

- **Keeping it in the synced data:** the same on every device, but private talk in the database and in every backup.
- **Not keeping it at all:** nothing to look up the next day.
- **The chameleon on the field at the foot of the page,** as on the bar: it covered what was behind it while scrolling, and took a row of its own on a small screen.
