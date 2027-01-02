# App layers

How the app is put together inside. Read this before changing anything structural.

## Start-up and rendering

On the web, `public/index.html` already draws the loading screen (the chameleon and a sweeping bar)
as plain HTML, so it shows from the first moment while the script downloads. `App.tsx` imports
i18n first (translations must exist before anything renders), then shows `StartupScreen`, which
looks exactly like that HTML and replaces it without a visible change, until the database is open,
the saved language is applied (`i18nReady`) and the fonts are loaded; then it mounts the providers
under it, and the loading screen (`StartupOverlay`) fades out, though not before it has shown for
`STARTUP_MIN_VISIBLE_MS` since the page opened, so a quick start shows it calmly instead of as a flash.
A change to one of the two loading screens needs the same change in the other
(`e2e-web/startup.spec.ts` checks they line up). On Android and iOS the native splash screen covers
the time before the script runs.
Component translation files (`<Name>.i18n.ts`) register their namespaces when first imported. Screens can assume the database is open and the theme is
available.

```mermaid
flowchart TB
    html["public/index.html (web)<br/>loading screen as plain HTML"] -. "replaced when React mounts" .-> loading
    index["index.ts"] --> app["App.tsx"]
    app --> i18n["src/i18n/i18n<br/>imported first, for its side effect"]
    app --> loading["StartupOverlay → StartupScreen<br/>the same loading screen, fades out"]
    loading --> init["initDatabase() + i18nReady + fonts<br/>loading gate"]
    init --> providers["GestureHandlerRootView<br/>→ SafeAreaProvider<br/>→ ThemeProvider"]
    providers --> nav["AppNavigator<br/>native stack, no tabs"]
    nav -- "profile with name exists" --> dashboard["DashboardScreen"]
    nav -- "otherwise" --> welcome["WelcomeScreen"]
    nav --> others["Training, Diet, Dishes, Pantry,<br/>Settings, WeightLog, Workout, Exercises,<br/>WeeklySets, TrainingCalendar, Shopping, ProfileSetup, CardSetup, Tree, Points, Conversation"]
    providers --> lick["LickHost, over pages and bar<br/>empty until a chameleon licks the screen; none does now (#621)"]
    providers --> done["WorkoutDoneHost, over pages and bar<br/>empty until the last set of a workout is ticked off"]
    providers --> alerts["AlertHost, over everything<br/>questions and messages"]
```

## Who may import whom

Imports only point downwards. A feature never imports another feature; anything two features need
moves to `shared/` (UI) or `core/` (logic).

```mermaid
flowchart TB
    nav["navigation/"] --> features
    subgraph features["features/ — one folder per app area"]
        direction LR
        dashboard["dashboard"]
        diet["diet"]
        dishes["dishes"]
        ingredients["ingredients"]
        cart["cart"]
        pantry["pantry"]
        training["training"]
        profile["profile"]
        settings["settings"]
        tree["tree"]
    end
    features --> shared["shared/<br/>Button, InputField,<br/>ConfirmModal, BottomNav"]
    features --> core
    shared --> theme["theme/ + i18n/"]
    features --> theme
    subgraph core["core/"]
        storage["storage"]
        calculations["calculations"]
        constants["constants"]
        logger["logger"]
        utils["utils"]
    end
```

## Storage — one API, two implementations

Metro picks the implementation by platform extension. Nothing imports `database.native.ts` or
`database.web.ts` directly. Both implement the `StorageBackend` interface in `types.ts`; the type
checker proves it (`database.contract.ts`).

```mermaid
flowchart TB
    screens["Screens and hooks"] -- "import from '@core/storage'" --> storage["storage.ts<br/>+ api/ (one file per table group)<br/>owns ensureDbInitialized()"]
    storage -- "import './database'" --> pick{"Metro platform<br/>extension"}
    pick -- "iOS / Android" --> native["database.native.ts + native/<br/>expo-sqlite, real tables,<br/>foreign keys, joins, WAL"]
    pick -- "web" --> web["database.web.ts + web/<br/>IndexedDB key-value,<br/>joins faked in JS"]
```

The two sides are **not** equivalent: a one-line join on native can be a load-and-filter on web.
The signatures are checked; equal behaviour is not, so every change to one side needs the
matching change on the other.
