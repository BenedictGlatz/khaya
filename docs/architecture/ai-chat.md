# The chameleon and the AI provider

**Current.** Read this for what happens between a tap on the chameleon and its answer: which computer is asked what, which three models take part and why, and what it costs. The reasons behind it are in [ADR 0087](../adr/0087-the-ai-key-stays-on-the-device.md) (the key stays on the device), [ADR 0088](../adr/0088-the-chameleon-is-the-ai.md) (the chameleon and its bubble) and [ADR 0095](../adr/0095-the-conversation-stays-on-the-device.md) (the page with the conversation). Claude's own way in is another one, see [claude-integration.md](claude-integration.md).

## Who talks to whom

```mermaid
flowchart LR
    U([User]) -->|speaks or writes| A[Khaya on the iPhone<br/>holds the API key]
    A -->|key, recording, text,<br/>tool descriptions and answers| P[NEAR AI Cloud<br/>OpenAI format]
    A -->|sync and tool calls,<br/>never the key| S[Khaya's server<br/>Cloudflare]
    S --> D[(The account's data, D1)]
    P --- W[Whisper: hears]
    P --- C[Chat model: understands<br/>and chooses tools]
```

The app stands in the middle. The provider never reaches the data by itself: it asks for a tool, the app has our server run it, and hands the answer back. Our server never sees the key or the conversation.

## One spoken sentence, step by step

```mermaid
sequenceDiagram
    actor U as User
    participant A as App
    participant W as Whisper (provider)
    participant C as Chat model (provider)
    participant S as Our server

    U->>A: taps the chameleon and speaks
    Note over A: notices by itself when it is quiet
    A->>W: POST /audio/transcriptions (recording, language)
    W-->>A: "Zwei Gläser Wasser"
    A->>S: sync, so the server knows what was entered a moment ago
    A->>S: POST /api/tools: which tools are there?
    S-->>A: tools and the planning notes
    A->>C: POST /chat/completions (rules, tools, sentence)
    C-->>A: "use log_water with 2"
    opt the tool deletes or overwrites
        A->>U: asks first
    end
    A->>S: log_water(2)
    S-->>A: done
    A->>C: the same conversation again, with the tool's answer
    C-->>A: "Zack, geschnappt: zwei Gläser."
    A->>U: bubble with the change and Undo
```

A few things follow from this:

- **One sentence is at least two chat requests:** one in which the model chooses the tool, one in which it answers. Each further tool can add one. After 16 the app stops.
- **Every request carries everything again.** The provider remembers nothing between two requests, so the rules, the tools and the conversation go along each time. That is why so much more goes in than comes out.
- **A photo** goes straight to the chat model, with the words or without. The app first makes it at most 1024 pixels wide or high and draws it anew, which leaves out the place a camera writes into the file. It goes along once more with the next question, then only the word "photo" stays. Nothing keeps it.
- **Writing instead of speaking** leaves out Whisper; the rest is the same.
- The list of models (`GET /models`) is fetched once after the app starts. It tells the app what each model can do and costs.
- A conversation goes on for ten minutes after the last answer. Of older questions only what was said goes along, not what the tools answered.

## The bubble, the page and what is remembered

```mermaid
flowchart TD
    T([Tap]) --> B[Bubble on the bar]
    H([Hold]) --> P[Page Conversation]
    B <--> S[AssistantProvider: one state,<br/>one turn at a time]
    P <--> S
    S --> D[(This device:<br/>the last 100 turns, no photos)]
    S --> M[Memory of the model:<br/>this talk only]
    M -->|with every request| C[Chat model]
```

- A turn is stored when it begins and again when it ends, also when it fails or is cancelled. Something that was not understood is not stored.
- A talk ends ten minutes after its last answer, or when the app is closed. The page shows day and time where the next one begins. The model is never sent what was said before that.
- The button on the page, *Clear all data* and removing a key delete the turns, and the model's memory with them.

## The three models on the bill

| Model | What for | Who chose it | Why this one |
|---|---|---|---|
| **whisper-large-v3** | Turns the recording into text. One request for each spoken sentence. | The app: the first model in the list named Whisper or "transcribe" (`hearingModel`). | The chat model takes text and pictures, but no sound. Whisper is made for speech, understands German, and is counted by the second: 17 seconds cost far less than a cent. |
| **DeepSeek-V4.1-Flash-1214** | Understands the sentence, chooses the tools and words the answer. Nearly the whole bill. | The user, in Settings → AI chat. | The settings offer only models that can call tools and read pictures (for photos of meals). A "Flash" model is quick and cheap, and a sentence such as "two glasses of water" needs no larger one. |
| **glm-5.3-flash** | Only the test of the key: it was asked "Hi" once, with an answer of 16 tokens at most. | The app: the cheapest model that could chat (`testModels`). | When the key was tested, no chat model was chosen yet. The list of models cannot prove a key, as NEAR AI gives it to everybody. Once a model is chosen, the test asks that one. |

So three models do not work on each sentence. It is two when speaking, one when writing, and the third appears only when a key is tested.

## What it costs, by the first evening

From NEAR AI's own table for 1 January 2027, between 20:00 and 22:00:

| | Requests | In | Out | US dollars |
|---|---|---|---|---|
| Whisper | 4 | 17 seconds | – | 0.0000002 |
| DeepSeek | 11 | 130,200 tokens, 64 % of them from the cache | 6,427 tokens | 0.0222 |
| GLM | 1 | 13 tokens | 16 tokens | 0.000009 |

That is about 0.2 cents for a chat request, with close to 12,000 tokens going in. Most of these are always the same: the rules and the tools' descriptions. Two things keep them down:

- **Tools in groups.** All tools together take about 13,000 tokens. Only those of everyday go along from the start; the model opens *planning*, *food*, *pictures*, *training* or *history* when it needs one (`toolGroups.ts`).
- **The cache.** The unchanging part stands first, so the provider can recognise it. NEAR AI lists it as "cache read".

`runTurn` works out what a turn cost from the listed prices, with the lower price for cached input where the provider lists one (`input_cache_read`) and says how much came from the cache (`cached_tokens`). Without these, cached input counts in full and the sum comes out a little high.

Dish pictures (#615) count in the same sum. The user starts them in a dish's editor or, for all dishes without one, in Settings → AI chat, where the app says beforehand what it will cost about. Each is a request of its own to the model for pictures, with the house style, the palette and four examples, and without any tools or conversation (`dishPicture.ts`). The app checks the SVG by the rules Claude's tool uses and has it mended up to twice. Every picture waits at the top of Dishes for a yes. The run goes on while the user walks through the app, and ends when it is closed (`pictureRun.ts`).

The turns are added up for each calendar month (`spending.ts`), also those that failed or were cancelled half-way. Settings → AI chat shows the month's amount and a limit the user can set, off at first. After the first answer over the limit the chameleon says so, once a month; nothing is blocked. Like the key, the sum and the limit stay on this device (`@app_ai_spending`), so another device counts its own.

Not in the sum: Whisper and the test of a key (together far below a cent), a request that was cancelled before its answer came, since nobody tells its tokens, and every turn with a model for which the provider lists no price. In that last case the settings say so.

## What can go wrong, and what the app does

| The provider answers | The chameleon says | Tried again? |
|---|---|---|
| 401, 403 | The key is not accepted, with a way to the settings | No |
| 402 | The credit is used up | No |
| 429, 5xx | Too busy | No, the user decides |
| Nothing within 2 minutes, or no network | No network | No |

What was already changed stays, is listed and can be undone. On the page the reason stays in the conversation.

## Where it is in the code

| File | What it does |
|---|---|
| `src/core/ai/provider.ts` | Every call to the provider, and the only place where the key is used |
| `src/core/ai/models.ts` | Reads the list of models, and says which one is for what |
| `src/core/ai/conversation.ts` | The loop of request, tool and answer |
| `src/core/ai/spending.ts` | What the month cost, and when its limit is passed |
| `src/core/ai/toolbox.ts`, `toolGroups.ts` | The tools from our server, and which of them go along |
| `src/core/ai/persona.ts` | The rules: how the chameleon talks, and how it works |
| `src/core/ai/photo.ts` | The browser's picker for a photo, and making it small |
| `src/core/ai/recorder.ts`, `speechEnd.ts` | The microphone, and when a sentence is over |
| `src/features/assistant/useAssistant.ts` | Puts all of it together |
| `src/features/assistant/useTurns.ts`, `src/core/storage/api/aiConversation.ts` | The conversation as it is kept on the device |
| `src/features/assistant/AssistantProvider/` | The one state of the bubble and the page |
| `src/features/assistant/ConversationScreen/`, `conversationNow.ts` | The page, and what the chameleon says at its end |
| `functions/api/tools.ts`, `server/mcp/appTools.ts` | Our server's side: the same tools Claude has |
