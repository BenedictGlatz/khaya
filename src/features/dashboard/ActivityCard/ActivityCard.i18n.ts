import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of Start's activity card; the kinds of day are also used by its tile. */
export default defineTranslations('ActivityCard', {
    en: {
        title: 'Activity',
        adjust: 'Adjust',
        normal: 'Normal',
        training: 'Training',
        rest: 'Rest day',
        target: 'Today\'s target {{target}} kcal',
        planned: 'Planned: {{type}}',
        setUp: 'Set up weekdays',
        setUpHint: 'Say in your profile which weekdays are training or rest days.',
    },
    de: {
        title: 'Aktivität',
        adjust: 'Anpassen',
        normal: 'Normal',
        training: 'Training',
        rest: 'Ruhetag',
        target: 'Ziel heute {{target}} kcal',
        planned: 'Geplant: {{type}}',
        setUp: 'Wochentage einrichten',
        setUpHint: 'Leg im Profil fest, welche Wochentage Trainings- oder Ruhetage sind.',
    },
});
