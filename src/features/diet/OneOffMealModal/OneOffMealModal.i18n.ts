import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the dialog that plans a meal without a dish. */
export default defineTranslations('OneOffMealModal', {
    en: {
        title: 'One-off meal',
        forSlot: 'for {{slot}}',
        add: 'Add',
        hint: 'Counts towards the day without becoming a dish, e.g. a meal out. Values for one portion.',
        name: 'Name',
        namePlaceholder: 'e.g. Döner at the station',
        calories: 'Calories',
        protein: 'Protein',
        carbs: 'Carbs',
        fat: 'Fat',
    },
    de: {
        title: 'Einmalige Mahlzeit',
        forSlot: 'für {{slot}}',
        add: 'Hinzufügen',
        hint: 'Zählt zum Tag, ohne ein Gericht zu werden, z. B. ein Essen auswärts. Werte für eine Portion.',
        name: 'Name',
        namePlaceholder: 'z. B. Döner am Bahnhof',
        calories: 'Kalorien',
        protein: 'Protein',
        carbs: 'Kohlenhydrate',
        fat: 'Fett',
    },
});
