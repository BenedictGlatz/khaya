import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the meal planner screen. */
export default defineTranslations('DietScreen', {
    en: {
        mealPlanner: 'Meal Planner',
        presets: 'Presets',
        dailyGoal: 'Daily Goal',
        weeklyAvg: 'Ø Weekly Avg',
        deleteCategory: 'Delete Category',
        deleteCategoryMessage: 'Are you sure you want to delete this category? All meals in it will be removed.',
        breakfast: 'BREAKFAST',
        lunch: 'LUNCH',
        dinner: 'DINNER',
        snack: 'SNACK {{num}}',
        addSnack: 'Add snack',
    },
    de: {
        mealPlanner: 'Essensplaner',
        presets: 'Vorlagen',
        dailyGoal: 'Tagesziel',
        weeklyAvg: 'Ø Wochenschnitt',
        deleteCategory: 'Kategorie löschen',
        deleteCategoryMessage: 'Bist du sicher, dass du diese Kategorie löschen möchtest? Alle Mahlzeiten darin werden entfernt.',
        breakfast: 'FRÜHSTÜCK',
        lunch: 'MITTAGESSEN',
        dinner: 'ABENDESSEN',
        snack: 'SNACK {{num}}',
        addSnack: 'Snack hinzufügen',
    },
});
