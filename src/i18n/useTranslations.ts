import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { TOptions } from 'i18next';
import type common from './common.i18n';
import type { Translations } from './defineTranslations';

// i18next stores plurals as `<key>_one`, `<key>_other`, … and is called with
// the bare `<key>` plus a `count`, so both spellings are valid keys.
type PluralSuffix = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other';
type CallableKey<Key extends string> = Key extends `${infer Base}_${PluralSuffix}` ? Base | Key : Key;

/** A key of the shared `common` namespace, written `common:<key>`. */
export type CommonKey = `common:${CallableKey<keyof typeof common.en & string>}`;

/** The typed `t` a component gets: its own keys, plus the shared `common:` ones. */
export type TranslateFunction<Key extends string> = (
    key: CallableKey<Key> | CommonKey,
    options?: TOptions,
) => string;

/**
 * Translates a component's own texts, declared with `defineTranslations()`.
 * Re-renders when the language changes, like `useTranslation()`.
 * @param strings - The default export of the component's `<Name>.i18n.ts`
 * @returns `t`, checked against that file's keys and the `common:` words, and the active language
 * @example
 * const { t } = useTranslations(strings);
 * t('title'); t('common:cancel');
 */
export const useTranslations = <Key extends string>(
    strings: Translations<Key>,
): { t: TranslateFunction<Key>; language: string } => {
    const { t, i18n } = useTranslation(strings.namespace);
    const translate = useCallback<TranslateFunction<Key>>(
        (key, options) => t(key, options ?? {}),
        [t],
    );
    return { t: translate, language: i18n.language };
};
