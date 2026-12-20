import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the profile card at the top of the settings. */
export default defineTranslations('ProfileHero', {
    en: {
        bulk: 'Bulk',
        cut: 'Cut',
        maintenance: 'Maintenance',
        phaseDay: '{{phase}} · Day {{day}} of {{total}}',
        caloriesPerDay: 'kcal a day',
        weight: 'Weight',
        protein: 'Protein',
        noWeight: '–',
        grams: '{{grams}} g',
        edit: 'Edit profile & goals',
    },
    de: {
        bulk: 'Aufbau',
        cut: 'Diät',
        maintenance: 'Erhaltung',
        phaseDay: '{{phase}} · Tag {{day}} von {{total}}',
        caloriesPerDay: 'kcal am Tag',
        weight: 'Gewicht',
        protein: 'Protein',
        noWeight: '–',
        grams: '{{grams}} g',
        edit: 'Profil & Ziele bearbeiten',
    },
});
