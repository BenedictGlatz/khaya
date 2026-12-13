import { registerTranslations } from './i18n';
import type { TranslationTable } from './i18n';

/**
 * The texts of one component (or one shared group of words) in every language.
 * `Key` is the set of keys, so `t()` can be type-checked against it.
 */
export interface Translations<Key extends string> {
    readonly namespace: string;
    readonly en: Readonly<Record<Key, string>>;
    readonly de: Readonly<Record<Key, string>>;
}

/**
 * Declares a component's texts in both languages side by side and registers
 * them with i18next as their own namespace.
 *
 * English defines the keys; German must have exactly the same ones — a missing
 * or an extra German key fails `npm run typecheck`. Interpolation (`{{name}}`)
 * and plurals (`items_one` / `items_other`) work as everywhere in i18next.
 * @param namespace - Unique name, by convention the component's name (`'ConfirmModal'`)
 * @param tables - `en` and `de` tables with the same keys
 * @returns The tables with their namespace, to pass to `useTranslations()`
 * @example
 * export default defineTranslations('BottomNav', {
 *     en: { home: 'Home' },
 *     de: { home: 'Start' },
 * });
 */
export const defineTranslations = <English extends TranslationTable>(
    namespace: string,
    tables: { en: English; de: { [Key in keyof English]: string } },
): Translations<keyof English & string> => {
    registerTranslations(namespace, tables);
    return { namespace, en: tables.en, de: tables.de };
};
