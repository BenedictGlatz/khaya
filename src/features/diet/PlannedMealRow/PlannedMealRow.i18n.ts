import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of a planned meal row. */
export default defineTranslations('PlannedMealRow', {
    en: {
        eaten: 'Eaten',
        notEaten: 'Not eaten',
        portions: 'Portions',
        kcalProtein: '{{calories}} kcal • {{protein}}g Protein',
        remove: 'Remove',
        oneOff: 'one-off',
        tuned: 'adjusted',
        adjust: 'Adjust this meal',
    },
    de: {
        eaten: 'Gegessen',
        notEaten: 'Nicht gegessen',
        portions: 'Portionen',
        kcalProtein: '{{calories}} kcal • {{protein}}g Protein',
        remove: 'Entfernen',
        oneOff: 'einmalig',
        tuned: 'angepasst',
        adjust: 'Diese Mahlzeit anpassen',
    },
});
