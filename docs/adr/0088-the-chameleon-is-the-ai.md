# 0088. The chameleon is the app's AI, and answers in a speech bubble

- **Status:** Accepted; the second chameleon on Start is gone, see [ADR 0091](0091-one-card-for-the-goal-phase-and-the-weight.md); holding it opens the page with the conversation, see [ADR 0095](0095-the-conversation-stays-on-the-device.md)
- **Date:** 2027-01-01

## Context

The AI of #559 was to be a round button with stars that answers by voice. The voice of a phone does not go with the chameleon, and every answer already has something to look at: what was logged, *undo*, the question before deleting.

## Decision

- The chameleon sits on the bottom bar of all five tabs (in the pantry on the button above the bar), in the web app. A tap speaks to it, holding it opens a field to write in. Without a key it explains how to set one up, or goes away until Settings → AI chat brings it back: who uses only Claude's connector has no use for it.
- It answers in writing, in a bubble above it with a thick dark grey rim, red only before deleting, while the rest of the app is darkened. It babbles for a second at most. The text is there at once.
- The bubble names what was changed from the tool calls themselves, not from what the AI says about them. The same goes for the question before something is deleted or replaced.
- The end of speech is noticed by how loud it is (`speechEnd.ts`). The recording goes to the user's provider, which turns it into text with Whisper, and is not kept.
- *Undo* puts back the records as they were before the request (`undoChanges.ts`), but not those that changed once more since.
- The layer lies outside the part that is mounted afresh after a sync, so the bubble outlives its own changes.

## Consequences

- It needs the network and a synced device: the tools work on the account's data.
- Start has two chameleons for now, this one and the one on the goal phase. That card is to be reworked.
- Whether an iPhone gives the microphone to the app on the Home Screen, and hands the speaker back afterwards, has to be tried on a real one.

## Alternatives considered

- **Spoken answers:** a break in style, started by iOS only straight after a tap, and slower than reading.
- **Undo by a tool of its own for each tool:** thirty ways back instead of one.
