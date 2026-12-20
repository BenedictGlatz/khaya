import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the first screen a new user sees. */
export default defineTranslations('WelcomeScreen', {
    en: {
        appName: 'Fit Fuel',
        tagline1: 'Plan smart.',
        tagline2: 'Eat better.',
        subtitle: 'Your companion for your fitness goals: plan meals, shop, see your progress.',
        getStarted: 'Get started',
    },
    de: {
        appName: 'Fit Fuel',
        tagline1: 'Smart planen.',
        tagline2: 'Besser essen.',
        subtitle: 'Der Begleiter für deine Fitnessziele: Mahlzeiten planen, einkaufen, Fortschritt sehen.',
        getStarted: 'Loslegen',
    },
});
