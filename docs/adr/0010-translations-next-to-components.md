# 0010. Keep translations next to the component, both languages in one typed file

- **Status:** Accepted
- **Date:** 2026-12-13

## Context

All texts lived in one `translation.json` per language, about 370 keys each, grouped by screen.
Finding which texts a component shows meant searching a large file, a missing German text was
only noticed in the running app, and a key typo silently rendered the key itself.

Large studios split their source strings by feature or component (colocated with the code) and
hand the other languages to translators through a translation-management system that writes
per-language files. This project has no translators: the owner writes English and German
alike, so the per-language split buys nothing, while seeing both languages together does.

## Decision

- Each component that shows text gets `<Name>.i18n.ts` in its folder, created with
  `defineTranslations('<Name>', { en: {…}, de: {…} })`. The `de` table must have exactly the
  keys of `en`; the type rejects a missing or an extra key.
- Each file is its own i18next namespace, registered when the file is first imported. i18next
  therefore initialises synchronously; the saved language is applied right after and `App.js`
  waits for it (`i18nReady`) together with the database.
- Components translate with `const { t } = useTranslations(strings)`. `t` only accepts the file's
  keys (plus the bare form of plural keys) and the shared words as `common:<key>`.
- Words used everywhere (Cancel, Save, units, nutrients) live once in `src/i18n/common.i18n.ts`.
- `src/i18n/translations.test.ts` finds every `*.i18n.ts` and checks equal keys, non-empty texts,
  matching `{{placeholders}}` and unique namespaces; it also keeps the remaining
  `translation.json` files in step.
- `translation.json` shrinks area by area as each feature is migrated, and is deleted when empty.

## Consequences

- A component's texts are in its folder; a missing German text or a wrong key fails
  `npm run typecheck`.
- Two systems coexist until the migration ends: old code calls `t('cart.title')` against
  `translation.json`, migrated code uses `useTranslations()`.
- A word a second component starts using moves to `common` rather than being duplicated.
- Adding a third language means adding a column to every `*.i18n.ts`; acceptable for a two-language
  app, and the type then demands it everywhere.

## Alternatives considered

- **Keep one file per language.** The status quo, with the problems above.
- **One JSON file per component and language** (`Button.en.json`, `Button.de.json`). Colocated, but
  the languages are still apart and nothing checks their keys at compile time.
- **Typed keys via i18next's `CustomTypeOptions` over the JSON files.** Catches typos, but keeps
  the large files and does not check that German is complete.
