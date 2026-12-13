# App layers

How the app is put together inside. Read this before changing anything structural.

## Start-up and rendering

`App.tsx` imports i18n first (translations must exist before anything renders), waits for the
database and for the saved language to be applied (`i18nReady`), then mounts the providers.
Component translation files (`<Name>.i18n.ts`) register their namespaces when first imported. Screens can assume the database is open and the theme is
available.

```mermaid
flowchart TB
    index["index.ts"] --> app["App.tsx"]
    app --> i18n["src/i18n/i18n<br/>imported first, for its side effect"]
    app --> init["initDatabase() + i18nReady<br/>loading gate"]
    init --> providers["GestureHandlerRootView<br/>→ SafeAreaProvider<br/>→ ThemeProvider"]
    providers --> nav["AppNavigator<br/>native stack, no tabs"]
    nav -- "profile with name exists" --> dashboard["DashboardScreen"]
    nav -- "otherwise" --> welcome["WelcomeScreen"]
    nav --> others["Diet, Dishes, Ingredients,<br/>Cart, Settings, ProfileSetup"]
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
        profile["profile"]
        settings["settings"]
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
    pick -- "web" --> web["database.web.ts + web/<br/>AsyncStorage key-value,<br/>joins faked in JS"]
```

The two sides are **not** equivalent: a one-line join on native can be a load-and-filter on web.
The signatures are checked; equal behaviour is not, so every change to one side needs the
matching change on the other.
