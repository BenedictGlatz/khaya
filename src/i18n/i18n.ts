import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import AsyncStorage from '@react-native-async-storage/async-storage';

import en from './locales/en/translation.json';
import de from './locales/de/translation.json';

/** AsyncStorage key under which an explicit language choice is remembered. */
export const LANGUAGE_STORAGE_KEY = '@app_language';

const resources = {
    en: { translation: en },
    de: { translation: de },
};

/** A language the app ships translations for. */
export type SupportedLanguage = keyof typeof resources;

const SUPPORTED_LANGUAGES: SupportedLanguage[] = ['en', 'de'];
const FALLBACK_LANGUAGE: SupportedLanguage = 'en';

// Narrows an arbitrary language code to one the app supports.
const isSupportedLanguage = (code: string | null | undefined): code is SupportedLanguage =>
    SUPPORTED_LANGUAGES.some(language => language === code);

// The device's preferred language, if the app supports it, else English.
const getDeviceLanguage = (): SupportedLanguage => {
    const deviceLanguage = getLocales()[0]?.languageCode;
    return isSupportedLanguage(deviceLanguage) ? deviceLanguage : FALLBACK_LANGUAGE;
};

// Registers the translations. An explicit choice from the settings wins over the device language.
const initI18n = async (): Promise<void> => {
    let savedLanguage: string | null = null;
    try {
        savedLanguage = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
    } catch {
        // ignore – fall back to device language
    }

    await i18n.use(initReactI18next).init({
        resources,
        lng: isSupportedLanguage(savedLanguage) ? savedLanguage : getDeviceLanguage(),
        fallbackLng: FALLBACK_LANGUAGE,
        supportedLngs: SUPPORTED_LANGUAGES,
        interpolation: {
            escapeValue: false,
        },
        react: {
            useSuspense: false,
        },
    });
};

initI18n();

export default i18n;
