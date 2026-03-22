import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import AsyncStorage from '@react-native-async-storage/async-storage';

import en from './locales/en/translation.json';
import de from './locales/de/translation.json';

const LANGUAGE_STORAGE_KEY = '@app_language';

const resources = {
    en: { translation: en },
    de: { translation: de },
};

const getDeviceLanguage = () => {
    const locales = getLocales();
    const deviceLang = locales?.[0]?.languageCode ?? 'en';
    return Object.keys(resources).includes(deviceLang) ? deviceLang : 'en';
};

const initI18n = async () => {
    let savedLanguage = null;
    try {
        savedLanguage = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
    } catch (e) {
    // ignore – fall back to device language
    }

    await i18n.use(initReactI18next).init({
        resources,
        lng: savedLanguage || getDeviceLanguage(),
        fallbackLng: 'en',
        supportedLngs: ['en', 'de'],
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
export { LANGUAGE_STORAGE_KEY };
