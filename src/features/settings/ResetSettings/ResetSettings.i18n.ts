import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the reset page. */
export default defineTranslations('ResetSettings', {
    en: {
        intro: 'Each of these asks first. What a reset deletes cannot be brought back, except from a backup.',
        resetPlanner: 'Empty the planner',
        resetPlannerDescription: 'Removes every planned meal. Dishes, ingredients and week presets stay.',
        resetDishes: 'Reset dishes',
        resetDishesDescription: 'Deletes all dishes, with the planner and the week presets. Ingredients stay.',
        resetIngredients: 'Reset ingredients & store sections',
        resetIngredientsDescription: 'Deletes all ingredients and store sections, with the dishes, the planner and the week presets.',
        clearAllData: 'Clear all data',
        clearAllDataDescription: 'Deletes everything, your profile and weights too, and starts the app over.',
    },
    de: {
        intro: 'Jede dieser Aktionen fragt vorher nach. Was gelöscht wird, lässt sich nur aus einem Backup zurückholen.',
        resetPlanner: 'Planer leeren',
        resetPlannerDescription: 'Entfernt alle geplanten Mahlzeiten. Gerichte, Zutaten und Wochenvorlagen bleiben.',
        resetDishes: 'Gerichte zurücksetzen',
        resetDishesDescription: 'Löscht alle Gerichte, samt Planer und Wochenvorlagen. Zutaten bleiben.',
        resetIngredients: 'Zutaten & Abteilungen zurücksetzen',
        resetIngredientsDescription: 'Löscht alle Zutaten und Abteilungen, samt Gerichten, Planer und Wochenvorlagen.',
        clearAllData: 'Alle Daten löschen',
        clearAllDataDescription: 'Löscht alles, auch Profil und Gewichte, und startet die App neu.',
    },
});
