/**
 * The i18next instance and its setup.
 *
 * Translations come from two places while the app migrates:
 * - `locales/<language>/translation.json`, the original one-file-per-language
 *   store (namespace `translation`, the default), shrinking area by area;
 * - `<Name>.i18n.ts` files next to the components, each its own namespace,
 *   registered through `defineTranslations()` when the file is first imported.
 *
 * Initialisation is synchronous so namespaces can be registered at import
 * time. The language starts as the device language; an explicit choice saved
 * in the settings is applied right after, and `i18nReady` resolves once it is.
 */
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import AsyncStorage from '@react-native-async-storage/async-storage';

import en from './locales/en/translation.json';
import de from './locales/de/translation.json';

/** AsyncStorage key under which an explicit language choice is remembered. */
export const LANGUAGE_STORAGE_KEY = '@app_language';

/** A language the app ships translations for. */
export type SupportedLanguage = 'en' | 'de';

/** The languages the app ships, in the order the settings list them. */
export const SUPPORTED_LANGUAGES: readonly SupportedLanguage[] = ['en', 'de'];

const FALLBACK_LANGUAGE: SupportedLanguage = 'en';

// Narrows an arbitrary language code to one the app supports.
const isSupportedLanguage = (code: string | null | undefined): code is SupportedLanguage =>
    SUPPORTED_LANGUAGES.some(language => language === code);

// The device's preferred language, if the app supports it, else English.
const getDeviceLanguage = (): SupportedLanguage => {
    const deviceLanguage = getLocales()[0]?.languageCode;
    return isSupportedLanguage(deviceLanguage) ? deviceLanguage : FALLBACK_LANGUAGE;
};

i18n.use(initReactI18next).init({
    resources: {
        en: { translation: en },
        de: { translation: de },
    },
    lng: getDeviceLanguage(),
    fallbackLng: FALLBACK_LANGUAGE,
    supportedLngs: [...SUPPORTED_LANGUAGES],
    // Resources are in memory, so nothing needs to load: finish init before returning.
    initAsync: false,
    // No promotional console line from i18next on every start.
    showSupportNotice: false,
    interpolation: {
        escapeValue: false,
    },
    react: {
        useSuspense: false,
    },
});

// Applies an explicit language choice from the settings, if one was saved.
const applySavedLanguage = async (): Promise<void> => {
    try {
        const savedLanguage = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
        if (isSupportedLanguage(savedLanguage) && savedLanguage !== i18n.language) {
            await i18n.changeLanguage(savedLanguage);
        }
    } catch {
        // ignore – keep the device language
    }
};

/** Resolves once a saved language choice has been applied. App.js waits for it before rendering. */
export const i18nReady: Promise<void> = applySavedLanguage();

/** One translation table: key to text, flat, for a single language. */
export type TranslationTable = Readonly<Record<string, string>>;

/**
 * Adds a namespace in every supported language. Called by `defineTranslations()`;
 * components do not call it themselves.
 * @param namespace - The namespace, unique across the app
 * @param tables - The translation table for each language
 */
export const registerTranslations = (
    namespace: string,
    tables: Readonly<Record<SupportedLanguage, TranslationTable>>,
): void => {
    for (const language of SUPPORTED_LANGUAGES) {
        i18n.addResourceBundle(language, namespace, tables[language], true, true);
    }
};

export default i18n;
