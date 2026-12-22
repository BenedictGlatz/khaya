import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of Start's activity card, its tile and its sheet. */
export default defineTranslations('ActivityCard', {
    en: {
        title: 'Activity',
        allHours: 'All hours',
        normal: 'Normal',
        training: 'Training',
        rest: 'Rest day',
        target: 'Today\'s target {{target}} kcal',
        change: '{{change}} kcal',
        reset: 'Back to the usual',
        noProfile: 'Set up your profile to see your day.',
        openProfile: 'Open the profile',
    },
    de: {
        title: 'Aktivität',
        allHours: 'Alle Stunden',
        normal: 'Normal',
        training: 'Training',
        rest: 'Ruhetag',
        target: 'Ziel heute {{target}} kcal',
        change: '{{change}} kcal',
        reset: 'Wie üblich',
        noProfile: 'Richte dein Profil ein, um deinen Tag zu sehen.',
        openProfile: 'Profil öffnen',
    },
});
