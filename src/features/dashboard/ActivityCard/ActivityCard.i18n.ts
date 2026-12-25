import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of Start's activity card, its tile and its sheet. */
export default defineTranslations('ActivityCard', {
    en: {
        title: 'Activity',
        allHours: 'All hours',
        normal: 'Normal',
        training: 'Training',
        rest: 'Rest day',
        basis_normal: 'Your usual day is counted already. Enter only what was different today.',
        basis_training: 'Your training is counted already. Enter only what you did on top.',
        basis_rest: 'Counted as a rest day. Enter only what you did on top.',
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
        basis_normal: 'Dein üblicher Tag ist schon eingerechnet. Trag nur ein, was heute anders war.',
        basis_training: 'Dein Training ist schon eingerechnet. Trag nur ein, was du zusätzlich gemacht hast.',
        basis_rest: 'Als Ruhetag eingerechnet. Trag nur ein, was du zusätzlich gemacht hast.',
        target: 'Ziel heute {{target}} kcal',
        change: '{{change}} kcal',
        reset: 'Wie üblich',
        noProfile: 'Richte dein Profil ein, um deinen Tag zu sehen.',
        openProfile: 'Profil öffnen',
    },
});
