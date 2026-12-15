import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the list that tunes a planned dish's ingredients. */
export default defineTranslations('MealTuningList', {
    en: {
        title: 'Ingredients per portion',
        reset: 'As in the dish',
        grams: 'Grams of {{name}} per portion',
        leaveOut: 'Leave out {{name}}',
        restore: 'Bring back {{name}}',
        changed: 'changed',
    },
    de: {
        title: 'Zutaten pro Portion',
        reset: 'Wie im Gericht',
        grams: 'Gramm {{name}} pro Portion',
        leaveOut: '{{name}} weglassen',
        restore: '{{name}} wieder aufnehmen',
        changed: 'geändert',
    },
});
